import { v4 as uuid } from "uuid";
import { sign, SignOptions, Secret, verify, JwtPayload } from "jsonwebtoken";
import { RoleEnum } from "../../interfaces/user.interface";
import { AppError } from "../response/error.response";
import { UserRepository } from "../../DB/repository/user.repository";
import { HUserDocument, UserModel } from "../../DB/models/userModel/User.model";
import { TokenRepository } from "../../DB/repository/token.repository";
import {
  HTokenDocument,
  TokenModel,
} from "../../DB/models/tokenModel/token.model";

export enum SignatureTokenEnum {
  Bearer = "Bearer",
  System = "System",
}
export enum TokenTypeEnum {
  access = "access",
  refresh = "refresh",
}

export enum LogoutEnum {
  only = "only",
  all = "all",
}

export const generateToken = async (
  payload: string | object,
  secret: Secret = process.env.ACCESS_USER_TOKEN_SIGNATURE as string,
  options: SignOptions = {
    expiresIn: Number(process.env.ACCESS_TOKEN_EXPIRES_IN),
  }
): Promise<string> => {
  return sign(payload, secret, options);
};

export const verifyToken = async (
  token: string,
  secret: Secret
): Promise<JwtPayload> => {
  return verify(token, secret) as JwtPayload;
};

export const detectSignatureLevel = async (role : RoleEnum): Promise<SignatureTokenEnum> =>{
  let signatureLevel : SignatureTokenEnum = SignatureTokenEnum.Bearer;
  
  switch (role) {
    case RoleEnum.admin:
    case RoleEnum.superAdmin:
      signatureLevel = SignatureTokenEnum.System;
      break;
  
    default:
      signatureLevel = SignatureTokenEnum.Bearer;
      break;
  }

  return signatureLevel;
}

export const getSignature = async (
  signatureLevel: SignatureTokenEnum
): Promise<{ access_signature: string; refresh_signature: string }> => {
  let signatures: { access_signature: string; refresh_signature: string } = {
    access_signature: "",
    refresh_signature: "",
  };

  switch (signatureLevel) {
    case SignatureTokenEnum.System:
      signatures.access_signature = process.env
        .ACCESS_TOKEN_SYSTEM_SIGNATURE as string;
      signatures.refresh_signature = process.env
        .REFRESH_TOKEN_SYSTEM_SIGNATURE as string;
      break;

    default:
      signatures.access_signature = process.env
        .ACCESS_TOKEN_USER_SIGNATURE as string;
      signatures.refresh_signature = process.env
        .REFRESH_TOKEN_USER_SIGNATURE as string;
      break;
  }

  return signatures;
};

export const generateLoginCredentials = async (
  user: HUserDocument
): Promise<{ access_token: string; refresh_token: string }> => {
  const { access_signature, refresh_signature } = await getSignature(
    user.role !== RoleEnum.user
      ? SignatureTokenEnum.System
      : SignatureTokenEnum.Bearer
  );

  const jwtid = uuid();

  const access_token = await generateToken(
    { _id: user._id },
    access_signature,
    { expiresIn: Number(process.env.ACCESS_TOKEN_EXPIRES_IN), jwtid }
  );
  const refresh_token = await generateToken(
    { _id: user._id },
    refresh_signature,
    { expiresIn: Number(process.env.REFRESH_TOKEN_EXPIRES_IN), jwtid }
  );

  return { access_token, refresh_token };
};

export const decodedToken = async ({
  authorization,
  tokenType = TokenTypeEnum.access,
}: {
  authorization: string;
  tokenType: TokenTypeEnum;
}) => {
  const userModel = new UserRepository(UserModel);
  const tokenModel = new TokenRepository(TokenModel);
  const [bearer, token] = authorization.split(" ") || [];
  if (!bearer || !token) {
    throw new AppError("missing token parts", 401);
  }

  const { access_signature, refresh_signature } = await getSignature(
    bearer === SignatureTokenEnum.Bearer
      ? SignatureTokenEnum.Bearer
      : SignatureTokenEnum.System
  );

  const decoded = await verifyToken(
    token,
    tokenType === TokenTypeEnum.access ? access_signature : refresh_signature
  );

  if (!decoded?._id || !decoded?.iat) {
    throw new AppError("invalid token payload", 400);
  }

  if (await tokenModel.findOne({ filter: { jti: decoded.jti } })) {
    throw new AppError("old login credential", 400);
  }

  const user = await userModel.findOne({
    filter: { _id: decoded._id },
  });

  if (!user) {
    throw new AppError("not registered account", 400);
  }

  if (user.changeCredentialsTime?.getTime() || 0 > decoded.iat * 1000) {
    throw new AppError("not registered account", 400);
  }

  return {user , decoded};
};

export const createRevokeToken = async (
  decoded: JwtPayload
): Promise<HTokenDocument> => {
  const tokenModel = new TokenRepository(TokenModel);

  const [result] =
    (await tokenModel.create({
      data: [
        {
          jti: decoded.jti as string,
          expiresIn:
            (decoded.iat as number) +
            Number(process.env.REFRESH_TOKEN_EXPIRES_IN),
          userId: decoded._id,
        },
      ],
    })) || [];

  if (!result) {
    throw new AppError("revoke this token", 403);
  }
  return result;
};
