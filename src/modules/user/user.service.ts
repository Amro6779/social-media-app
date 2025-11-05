import { Request, Response } from "express";
import { IAuthUser } from "../../middlewares/authentication.middleware";
import {
  ICloudProfilePictureDto,
  IFreezeAccountDto,
  IHardDeleteAccountDto,
  ILogoutDto,
  IRestoreAccountDto,
  IVerifyCode,
} from "./user.dto";
import {
  createRevokeToken,
  generateLoginCredentials,
  LogoutEnum,
} from "../../utils/security/token.security";
import { UpdateQuery } from "mongoose";
import IUser, {
  RoleEnum,
  TwoStepVerificationEnum,
} from "../../interfaces/user.interface";
import { UserRepository } from "../../DB/repository/user.repository";
import { HUserDocument, UserModel } from "../../DB/models/userModel/User.model";
import {
  deleteFolderByPrefix,
  deleteResources,
  destroyFile,
  uploadFile,
  uploadFiles,
} from "../../cloudinary/cloud.multer";
import { AppError } from "../../utils/response/error.response";
import { successResponse } from "../../utils/response/success.response";
import { compareHash, generateHash } from "../../utils/security/hash.security";
import { emailEvent } from "../../utils/events/email.event";
import { generateOtpNumber } from "../../utils/otp";
import { Types } from "mongoose";
import { ChatRepository } from "../../DB/repository/chat.repository";
import { ChatModel } from "../../DB/models/chatModel/chat.model";
import { PostRepository } from "../../DB/repository/post.repository";
import { PostModel } from "../../DB/models/postsModel/post.model";
import { FriendRequestRepository } from "../../DB/repository/friendRequest.repository";
import { FriendRequestModel } from "../../DB/models/friendRequest/friendRequest.model";

export class UserService {
  private userModel = new UserRepository(UserModel);
  private chatModel = new ChatRepository(ChatModel);
  private postModel = new PostRepository(PostModel);
  private friendRequestModel = new FriendRequestRepository(FriendRequestModel);
  constructor() {}

  profile = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const profile = await this.userModel.findOne({
      filter: {
        email: authReq.user?.email,
      },
      options: {
        populate: [
          {
            path: "friends",
            select: "firstName lastName email gender profilePicture",
          },
        ],
      },
    });
    const groups = await this.chatModel.find({
      filter: {
        participants: { $in: authReq.user?._id },
        group: { $exists: true },
      },
    });

    if (!profile) {
      throw new AppError("fail to find user profile", 404);
    }
    return process.env.MOOD === "development"
      ? successResponse({ res, data: { user: profile, groups } })
      : successResponse({ res });
  };

  dashBoard = async (req: Request, res: Response): Promise<Response> => {
    const result = await Promise.allSettled([
      this.userModel.find({ filter: {} }),
      this.postModel.find({ filter: {} }),
    ]);

    return successResponse({
      res,
      data: { result },
    });
  };

  changeRole = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { userId } = authReq.params as unknown as { userId: Types.ObjectId };
    const { role }: { role: RoleEnum } = authReq.body;
    const denyRoles: RoleEnum[] = [role, RoleEnum.superAdmin];
    if (authReq.user?.role === RoleEnum.admin) {
      denyRoles.push(RoleEnum.admin);
    }
    const user = await this.userModel.findOneAndUpdate({
      filter: {
        _id: userId as Types.ObjectId,
        role: { $nin: denyRoles },
      },
      update: {
        role,
      },
    });

    if (!user) {
      throw new AppError("fail to find matching result", 404);
    }
    return process.env.MOOD === "development"
      ? successResponse({ res, data: { user } })
      : successResponse({ res });
  };

  logout = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { flag }: ILogoutDto = req.body;
    let statusCode = 200;

    const update: UpdateQuery<IUser> = {};

    switch (flag) {
      case LogoutEnum.all:
        update.changeCredentialsTime = new Date();

        break;

      default:
        await createRevokeToken(authReq.decoded);
        statusCode = 201;
        break;
    }

    await this.userModel.updateOne({
      filter: { _id: authReq.decoded?._id },
      update,
    });

    return successResponse({ res, statusCode });
  };

  refreshToken = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const credentials = await generateLoginCredentials(
      authReq.user as HUserDocument
    );
    await createRevokeToken(authReq.decoded);

    return process.env.MOOD === "development"
      ? successResponse({ res, data: credentials })
      : successResponse({ res });
  };

  profileImage = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    // if (!req.file) {
    //   throw new AppError("no image uploaded", 404);
    // }

    // if (!req.file.path) {
    //   throw new AppError("missing image path", 404);
    // }

    // await cloud().uploader.upload(req.file.path);

    if (!req.file) {
      throw new AppError("No image uploaded", 400);
    }
    const { secure_url, public_id }: ICloudProfilePictureDto = await uploadFile(
      {
        file: req.file,
        path: `user/${authReq.user._id}`,
      }
    );

    const user = await this.userModel.findOneAndUpdate({
      filter: { _id: authReq.user._id },
      update: {
        profileImage: { secure_url, public_id },
      },
      options: {
        new: true,
      },
    });

    if (user?.profileImage?.public_id) {
      await destroyFile({ public_id: user.profileImage.public_id });
    }

    return process.env.MOOD === "development"
      ? successResponse({ res, data: user })
      : successResponse({ res });
  };

  cloudUploadImages = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;

    if (!req.files) {
      throw new AppError("no Images found", 404);
    }
    const attachments = await uploadFiles({
      files: req.files as Express.Multer.File[],
      path: `user/${authReq.user._id}/cover`,
    });

    const coverImages = attachments.map((file) => ({
      secure_url: file.secure_url,
      public_id: file.public_id,
    }));

    const user = await this.userModel.findOneAndUpdate({
      filter: { _id: authReq.user._id },
      update: {
        coverImages,
      },
      options: {
        new: true,
      },
    });

    if (user?.coverImages?.length) {
      await deleteResources({
        public_id: user.coverImages.map((ele) => ele.public_id),
      });
    }

    return process.env.MOOD === "development"
      ? successResponse({ res, data: user })
      : successResponse({ res });
  };

  freezeAccount = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

    const { userId } = (req.params as IFreezeAccountDto) || {};

    if (userId && authReq.user.role !== RoleEnum.admin) {
      throw new AppError("not authorized user", 403);
    }

    const user = await this.userModel.updateOne({
      filter: {
        _id: userId || authReq.user?._id,
        freezedAt: { $exists: false },
      },
      update: {
        freezedAt: new Date(),
        freezedBy: authReq.user._id,
        changeCredentialsTime: new Date(),
        $unset: {
          restoredAt: 1,
          restoredBy: 1,
        },
      },
    });

    if (!user.matchedCount) {
      throw new AppError("user Not found", 404);
    }

    return res.status(200).json({ message: "Account Freezed ✅" });
  };

  restoreAccount = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

    const { userId } = req.params as IRestoreAccountDto;

    const user = await this.userModel.updateOne({
      filter: {
        _id: userId,
        freezedBy: { $ne: userId },
      },
      update: {
        restoredAt: new Date(),
        restoredBy: authReq.user._id,
        $unset: {
          freezedAt: 1,
          freezedBy: 1,
        },
      },
    });

    if (!user.matchedCount) {
      throw new AppError("user Not found", 404);
    }

    return res.status(200).json({ message: "Account Restored ✅" });
  };

  hardDeleteAccount = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const { userId } = req.params as IHardDeleteAccountDto;

    const user = await this.userModel.deleteOne({
      filter: {
        _id: userId,
        freezedAt: { $exists: true },
      },
    });

    if (!user.deletedCount) {
      throw new AppError("user Not found", 404);
    }

    await deleteFolderByPrefix({ prefix: `user/${userId}` });

    return res.status(200).json({ message: "Account deleted successfully ✅" });
  };

  updateBasicInfo = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

    const updatedUser = await this.userModel.findOneAndUpdate({
      filter: { _id: authReq.user._id },
      update: {
        $set: authReq.body,
        $inc: { __v: 1 },
      },
    });

    return process.env.MOOD === "development"
      ? successResponse({ res, data: updatedUser })
      : successResponse({ res });
  };

  updatePassword = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword) {
      throw new AppError("must enter old password", 400);
    }

    if (!newPassword) {
      throw new AppError("must enter new password", 400);
    }

    if (
      !(await compareHash({
        plainText: oldPassword,
        hashValue: authReq.user.password,
      }))
    ) {
      throw new AppError("in-valid old password", 400);
    }

    const hashNewPassword = await generateHash({ plainText: newPassword });
    const updatedPassword = await this.userModel.updateOne({
      filter: { _id: authReq.user._id },
      update: {
        $set: { password: hashNewPassword, changeCredentialsTime: Date.now() },
        $inc: { __v: 1 },
      },
    });

    return process.env.MOOD === "development"
      ? successResponse({ res, data: updatedPassword })
      : successResponse({ res });
  };

  updateEmail = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { email, newEmail } = authReq.body;

    if (!newEmail) {
      throw new AppError("please enter the new email", 404);
    }

    const checkEmailExists = await this.userModel.findOne({
      filter: { email: newEmail },
    });

    if (newEmail === authReq.user.email || checkEmailExists) {
      throw new AppError("this email already exist", 409);
    }

    const oldOtp = generateOtpNumber();
    const newOtp = generateOtpNumber();

    await this.userModel.updateOne({
      filter: { _id: authReq.user?._id, email: authReq.user.email },
      update: {
        $set: {
          tempEmail: newEmail,
          oldEmailOTP: await generateHash({ plainText: String(oldOtp) }),
          newEmailOTP: await generateHash({ plainText: String(newOtp) }),
          emailOTPExpiration: Date.now() + 10 * 60 * 1000,
        },
        $unset: { confirmEmail: 1 },
      },
    });

    emailEvent.emit("sendConfirmEmail", { email, otp: oldOtp });
    emailEvent.emit("sendConfirmEmail", { email: newEmail, otp: newOtp });

    return successResponse({ res });
  };

  changeEmail = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { oldOtp, newOtp } = authReq.body;

    if (!oldOtp || !newOtp) {
      throw new AppError("old and new otps are required", 400);
    }

    const user = await this.userModel.findOne({
      filter: {
        _id: authReq.user._id,
        tempEmail: { $exists: true },
        emailOTPExpiration: { $gt: Date.now() },
      },
    });

    if (!user) {
      throw new AppError("No pending email change request or OTP expired", 400);
    }

    const validOldOtp = await compareHash({
      plainText: oldOtp,
      hashValue: String(user?.oldEmailOTP),
    });

    const validNewOtp = await compareHash({
      plainText: newOtp,
      hashValue: String(user?.newEmailOTP),
    });

    if (!validOldOtp || !validNewOtp) {
      throw new AppError("Invalid OTP(s)", 400);
    }

    const result = await this.userModel.updateOne({
      filter: { _id: authReq.user._id },
      update: {
        $set: {
          email: user.tempEmail,
          confirmEmail: new Date(),
          changeCredentialsTime: Date.now(),
        },
        $unset: {
          tempEmail: 1,
          oldEmailOTP: 1,
          newEmailOTP: 1,
          emailOTPExpiration: 1,
        },
      },
    });

    if (!result.modifiedCount) {
      throw new AppError("Email update failed", 500);
    }

    return successResponse({
      res,
      message: "Email updated successfully. Please log in again.",
    });
  };

  sendTwoStepVerificationOtp = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;

    const user = await this.userModel.findOne({
      filter: { email: authReq.user.email, confirmEmail: { $exists: true } },
    });

    if (!user) {
      throw new AppError("not Registered Account", 400);
    }

    const otp = generateOtpNumber();

    await this.userModel.updateOne({
      filter: { email: authReq.user.email },
      update: {
        twoStepVerificationOtp: await generateHash({ plainText: String(otp) }),
        twoStepVerificationOTPExpiration: Date.now() + 10 * 60 * 1000,
      },
    });

    emailEvent.emit("sendTwoStepVerificationOtp", {
      to: authReq.user.email,
      otp,
    });
    return successResponse({ res, message: "email sent ✅" });
  };

  verifyTwoStepVerificationOtp = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { otp }: IVerifyCode = req.body;

    const user = await this.userModel.findOne({
      filter: {
        email: authReq.user.email,
        confirmEmail: { $exists: true },
      },
    });

    if (!user) {
      throw new AppError("not Registered account", 400);
    }

    if (
      !compareHash({
        plainText: otp,
        hashValue: user.twoStepVerificationOtp as string,
      })
    ) {
      throw new AppError("wrong otp number", 400);
    }

    await this.userModel.updateOne({
      filter: { email: authReq.user.email },
      update: {
        $set: { twoStepVerification: TwoStepVerificationEnum.enabled },
        $unset: {
          twoStepVerificationOtp: 1,
          twoStepVerificationOTPExpiration: 1,
        },
      },
    });

    return successResponse({ res, message: "2-step-verification enabled ✅" });
  };

  sendFriendRequest = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { userId } = authReq.params as unknown as { userId: Types.ObjectId };

    const checkFriendRequestExist = await this.friendRequestModel.findOne({
      filter: {
        createdBy: { $in: [authReq.user?._id, userId] },
        sendTo: { $in: [authReq.user?._id, userId] },
      },
    });
    if (checkFriendRequestExist) {
      throw new AppError("friend Request Already exists", 409);
    }

    const user = await this.userModel.findOne({
      filter: { _id: userId },
    });
    if (!user) {
      throw new AppError("invalid user", 404);
    }

    const [friendRequest] =
      (await this.friendRequestModel.create({
        data: [
          {
            createdBy: authReq.user?._id,
            sendTo: userId,
          },
        ],
      })) || [];

    if (!friendRequest) {
      throw new AppError("failed to send friendRequest", 404);
    }

    return process.env.MOOD === "development"
      ? successResponse({ res, statusCode: 201, data: { friendRequest } })
      : successResponse({ res });
  };

  unfriend = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { userId } = authReq.params as unknown as { userId: Types.ObjectId };

    const checkFriendExist = await this.userModel.findOne({
      filter: {
        _id: userId,
        friends: { $in: [userId] },
      },
    });
    if (!checkFriendExist) {
      throw new AppError("this person is not in your friends list", 404);
    }

    await Promise.all([
      this.userModel.updateOne({
        filter: {
          _id: authReq.user?._id,
        },
        update: {
          $pull: { friends: userId },
        },
      }),

      this.userModel.updateOne({
        filter: {
          _id: userId,
        },
        update: {
          $pull: { friends: authReq.user?._id },
        },
      }),
    ]);

    return successResponse({ res });
  };

  acceptFriendRequest = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { requestId } = authReq.params as unknown as {
      requestId: Types.ObjectId;
    };
    const friendRequest = await this.friendRequestModel.findOneAndUpdate({
      filter: {
        _id: requestId,
        sendTo: authReq.user?._id,
        acceptedAt: { $exists: false },
      },
      update: {
        acceptedAt: new Date(),
      },
    });
    if (!friendRequest) {
      throw new AppError("fail to find friend request", 404);
    }

    await Promise.all([
      await this.userModel.updateOne({
        filter: {
          _id: friendRequest.createdBy,
        },
        update: {
          $addToSet: { friends: friendRequest.sendTo },
        },
      }),

      await this.userModel.updateOne({
        filter: {
          _id: friendRequest.sendTo,
        },
        update: {
          $addToSet: { friends: friendRequest.createdBy },
        },
      }),
    ]);

    return successResponse({ res });
  };

  deleteFriendRequest = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { requestId } = authReq.params as unknown as {
      requestId: Types.ObjectId;
    };
    const friendRequest = await this.friendRequestModel.findOne({
      filter: {
        _id: requestId,
        acceptedAt: { $exists: false },
      },
    });

    if (!friendRequest) {
      throw new AppError("fail to find friend request", 404);
    }

    await this.friendRequestModel.deleteOne({
      filter: {
        _id: requestId,
        $or: [{ sendTo: authReq.user?._id }, { createdBy: authReq.user?._id }],
        acceptedAt: { $exists: false },
      },
    });

    return successResponse({ res });
  };

  blockUser = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { userId } = authReq.params;

    if (!userId) {
      throw new AppError("User ID is required", 400);
    }

    if (userId === authReq.user?._id.toString()) {
      throw new AppError("You cannot block yourself", 400);
    }

    const userToBlock = await this.userModel.findOne({
      filter: { _id: userId },
    });

    if (!userToBlock) {
      throw new AppError("User not found", 404);
    }

    const currentBlockedUser = await this.userModel.findOne({
      filter: { _id: authReq.user?._id },
    });

    const user = new Types.ObjectId(userId);

    if (currentBlockedUser?.blockedUsers?.includes(user)) {
      throw new AppError("User is already blocked", 400);
    }

    await this.userModel.updateOne({
      filter: { _id: authReq.user?._id },
      update: {
        $push: { blockedUsers: userId },
        $pull: { friends: userId },
      },
    });

    return successResponse({
      res,
      message: "User blocked successfully",
      data: { blockedUserId: userId },
    });
  };

  // graphQL

  sayHi = (data: any, authUser: HUserDocument): string => {
    console.log({ data, authUser });
    return "Hello node.js with express on graphql";
  };

  checkBoolean = (data: any, authUser: HUserDocument): boolean => {
    console.log({ data, authUser });
    return true;
  };

  getUsers = async (authUser: HUserDocument): Promise<HUserDocument[]> => {
    const users = await this.userModel.find({
      filter: {
        _id: { $ne: authUser._id },
      },
    });
    return users;
  };
}

export default new UserService();
