import { NextFunction, Request, Response } from "express";
import { decodedToken, TokenTypeEnum } from "../utils/security/token.security";
import IUser, { RoleEnum } from "../interfaces/user.interface";
import { AppError } from "../utils/response/error.response";
import { JwtPayload } from "jsonwebtoken";

export interface IAuthUser extends Request {
  user: IUser;
  decoded: JwtPayload;
}

export const authentication = (
  tokenType: TokenTypeEnum = TokenTypeEnum.access
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as IAuthUser;
    const { authorization } = authReq.headers;

    if (!authorization?.includes(" ")) {
      throw new AppError("missing authorization", 404);
    }

    const { user, decoded } = await decodedToken({ authorization, tokenType });

    authReq.user = user;
    authReq.decoded = decoded;

    return next();
  };
};

export const authorization = (
  accessRole: RoleEnum[] = [],
  tokenType: TokenTypeEnum = TokenTypeEnum.access
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as IAuthUser;
    const { user } = await decodedToken({
      authorization: req.headers.authorization as string,
      tokenType: tokenType,
    });
    if (!accessRole.includes(user.role)) {
      throw new AppError("forbidden access", 403);
    }
    authReq.user = user;

    return next();
  };
};

export const GqlAuthorization = async (accessRoles:RoleEnum[]=[] , role: RoleEnum)=>{
      if (!accessRoles.includes(role)) {
      throw new AppError("forbidden access", 403);
    }
}



// export const authentication = (
//   tokenType: TokenTypeEnum = TokenTypeEnum.access
// ) => {
//   return async (req: Request, res: Response, next: NextFunction) => {
//     const authReq = req as IAuthUser;
//     const user  = await decodedToken(
//       req.headers.authorization as string,
//       tokenType
//     );
//     authReq.user=user

//     return next();
//   };
// };
