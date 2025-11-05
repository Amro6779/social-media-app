import type { Request, Response } from "express";
import IUser, {
  IAttachment,
  ProviderEnum,
  TwoStepVerificationEnum,
} from "../../interfaces/user.interface.js";
import { compareHash, generateHash } from "../../utils/security/hash.security";
// import { generateLoginToken, generateToken } from "../../utils/security/token.security";
import { AppError } from "../../utils/response/error.response";
import { emailEvent } from "../../utils/events/email.event";
import { UserModel } from "./../../DB/models/userModel/User.model";
import { UserRepository } from "../../DB/repository/user.repository";
import {
  IConfirmEmailBodyInputsDto,
  IForgotCode,
  IGmail,
  ILoginBodyInputsDto,
  IResetCode,
  IVerifyCode,
} from "./Dto/auth.dto.js";
import { generateLoginCredentials } from "../../utils/security/token.security.js";
import { OAuth2Client, type TokenPayload } from "google-auth-library";
import { generateOtpNumber } from "../../utils/otp.js";
import { successResponse } from "../../utils/response/success.response.js";
import { ILoginResponse } from "./auth.entities.js";

class AuthenticationService {
  private userModel = new UserRepository(UserModel);
  constructor() {
    // this.login = this.login.bind(this);   <<<<< another way to access the private from a class
  }

  private async verifyGmailAccount(idToken: string): Promise<TokenPayload> {
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.WEB_CLIENT_IDS?.split(",") || [],
    });
    const payload = ticket.getPayload();
    if (!payload?.email_verified) {
      throw new AppError("fail to verify the account", 400);
    }
    return payload;
  }

  signupWithGmail = async (req: Request, res: Response): Promise<Response> => {
    const { idToken }: IGmail = req.body;
    const { email, family_name, given_name, picture } =
      await this.verifyGmailAccount(idToken);
    const user = await this.userModel.findOne({
      filter: { email },
    });
    if (user) {
      if (user.provider === ProviderEnum.GOOGLE) {
        return await this.loginWithGmail(req, res);
      }
      throw new AppError(
        `email exist with another provider ::: ${user.provider}`,
        409
      );
    }

    const [newUser] =
      (await this.userModel.create({
        data: [
          {
            firstName: given_name as string,
            lastName: family_name as string,
            email: email as string,
            profileImage: picture as unknown as IAttachment,
            confirmedAt: new Date(),
            provider: ProviderEnum.GOOGLE,
          },
        ],
      })) || [];

    if (!newUser) {
      throw new AppError(
        "failed to signup with gmail please try again later",
        400
      );
    }

    const credentials = await generateLoginCredentials(newUser);
    return process.env.MOOD === "development"
      ? successResponse({ res, data: credentials })
      : successResponse({ res });
  };

  loginWithGmail = async (req: Request, res: Response): Promise<Response> => {
    const { idToken }: IGmail = req.body;
    const { email } = await this.verifyGmailAccount(idToken);
    const user = await this.userModel.findOne({
      filter: { email, provider: ProviderEnum.GOOGLE },
    });
    if (!user) {
      throw new AppError(
        `email dose not exist or registered with another provider`,
        404
      );
    }

    const credentials = await generateLoginCredentials(user);
    return process.env.MOOD === "development"
      ? successResponse({ res, data: credentials })
      : successResponse({ res });
  };

  signup = async (req: Request, res: Response): Promise<Response> => {
    //  await validators.signup.body.parseAsync(req.body).catch((error)=>{
    //   return res.status(400).json({ error , message : JSON.parse(error.message) });
    //  })
    // const validationResult = await validators.signup.body.safeParse(req.body);
    // return res.json({validationResult});

    // try {
    //     validators.signup.body.parse(req.body);
    // } catch (error : any) {
    //  return res.status(400).json({ error , message : JSON.parse(error.message) });
    // }

    const { fullName, email, phone, gender, password }: Partial<IUser> =
      req.body;

    const existingUser = await this.userModel.findOne({
      filter: { email },
    });

    if (existingUser) {
      throw new AppError("user already exist", 409, "email duplicated");
    }

    const otp: string = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires: Date = new Date(Date.now() + 2 * 60 * 1000);

    const user =
      (await this.userModel.createUser({
        data: [
          {
            fullName,
            email,
            phone,
            gender,
            password,
            confirmEmailOTP: String(otp),
            emailOTPExpiration: otpExpires,
          } as IUser,
        ],
        options: { validateBeforeSave: true },
      })) || [];
    console.log(user);

    return process.env.MOOD === "development"
      ? successResponse({ res, data: user })
      : successResponse({ res });
  };

  confirmEmail = async (req: Request, res: Response): Promise<Response> => {
    const { email, otp }: IConfirmEmailBodyInputsDto = req.body;

    const user = await this.userModel.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        confirmEmailOTP: { $exists: true },
      },
    });

    if (!user) {
      throw new AppError("user not found", 404);
    }

    const match = await compareHash({
      plainText: otp,
      hashValue: user.confirmEmailOTP as unknown as string,
    });

    if (!match) {
      throw new AppError("in-valid otp number", 400);
    }

    await this.userModel.updateOne({
      filter: { email },
      update: {
        $set: { confirmEmail: Date.now() },
        $unset: { confirmEmailOTP: 1, emailOTPExpiration: 1 },
      },
    });

    return res.status(200).json({ message: "email confirmed" });
  };

  login = async (req: Request, res: Response): Promise<Response> => {
    const { email, password }: ILoginBodyInputsDto = req.body;

    const user = await this.userModel.findOne({
      filter: { email, provider: ProviderEnum.SYSTEM },
    });

    if (!user) {
      throw new AppError("user not found", 404);
    }

    if (!user?.confirmEmail) {
      throw new AppError("please verify your account first", 403);
    }

    if (user?.freezedAt || user?.freezedBy) {
      throw new AppError("this user is deleted", 400);
    }

    if (
      !(await compareHash({ plainText: password, hashValue: user.password }))
    ) {
      throw new AppError("wrong email or password", 400);
    }

    if (user.twoStepVerification === TwoStepVerificationEnum.enabled) {
      const otp = generateOtpNumber();

      await this.userModel.updateOne({
        filter: { email: user.email },
        update: {
          twoStepVerificationOtp: await generateHash({
            plainText: String(otp),
          }),
          twoStepVerificationOTPExpiration: Date.now() + 10 * 60 * 1000,
        },
      });

      emailEvent.emit("sendTwoStepVerificationOtp", {
        to: user.email,
        otp,
      });

      return successResponse({ res, message: "OTP sent, please verify" });
    }

    const credentials = await generateLoginCredentials(user);

    return successResponse<ILoginResponse>({ res, data: { credentials } });
  };

  loginWithTwoStepVerification = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const { email, otp }: { email: string; otp: string } = req.body;

    const user = await this.userModel.findOne({
      filter: { email },
    });

    if (!user) {
      throw new AppError("invalid Account", 400);
    }

    if (!user.twoStepVerificationOtp) {
      throw new AppError("please send the otp for confirming", 400);
    }
    if (!user.twoStepVerificationOTPExpiration) {
      throw new AppError("OTP expired", 400);
    }

    if (
      !(await compareHash({
        plainText: otp,
        hashValue: user.twoStepVerificationOtp as string,
      }))
    ) {
      throw new AppError("wrong otp number", 400);
    }

    await this.userModel.updateOne({
      filter: { email: user.email },
      update: {
        $unset: {
          twoStepVerificationOtp: 1,
          twoStepVerificationOTPExpiration: 1,
        },
      },
    });

    const credentials = await generateLoginCredentials(user);

    return successResponse({ res, data: { credentials } });
  };

  sendForgotCode = async (req: Request, res: Response): Promise<Response> => {
    const { email }: IForgotCode = req.body;

    const user = await this.userModel.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });

    if (!user) {
      throw new AppError(
        "invalid account Due to not registered or invalid provider or unconfirmed account",
        404
      );
    }

    const otp = generateOtpNumber();
    const result = await this.userModel.updateOne({
      filter: { email },
      update: {
        resetPasswordOtp: await generateHash({ plainText: String(otp) }),
      },
    });

    if (!result.matchedCount) {
      throw new AppError("failed to send the otp number", 400);
    }

    emailEvent.emit("resetPassword", { email, otp });

    return res.status(200).json({
      message: "Done",
    });
  };

  verifyForgotPassword = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const { email, otp }: IVerifyCode = req.body;

    const user = await this.userModel.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });

    if (!user) {
      throw new AppError(
        "invalid account Due to not registered or invalid provider or unconfirmed account",
        404
      );
    }

    if (
      !(await compareHash({
        plainText: otp,
        hashValue: user.resetPasswordOtp as string,
      }))
    ) {
      throw new AppError("in-valid otp", 409);
    }

    return res.status(200).json({
      message: "Done",
    });
  };

  resetForgotPassword = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const { email, otp, password }: IResetCode = req.body;

    const user = await this.userModel.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });

    if (!user) {
      throw new AppError(
        "invalid account Due to not registered or invalid provider or unconfirmed account",
        404
      );
    }

    if (
      !(await compareHash({
        plainText: otp,
        hashValue: user.resetPasswordOtp as string,
      }))
    ) {
      throw new AppError("in-valid otp", 409);
    }

    const result = await this.userModel.updateOne({
      filter: { email },
      update: {
        password: await generateHash({ plainText: password }),
        changeCredentialsTime: new Date(),
        $unset: { resetPasswordOtp: 1 },
      },
    });

    if (!result.matchedCount) {
      throw new AppError("failed to reset the password", 400);
    }

    return res.status(200).json({
      message: "Done",
    });
  };
}

export default new AuthenticationService();
