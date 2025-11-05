import z from "zod";
import { generalFields } from "../../middlewares/validation.middleware";
import { LogoutEnum } from "../../utils/security/token.security";
import { Types } from "mongoose";
import { RoleEnum } from "../../interfaces/user.interface";

export const profileImage = {
  body: z.strictObject({
    file: generalFields.file,
  }),
};

export const cloudinaryImage = {
  file: z.strictObject({
    secure_url: z.string(),
    public_id: z.string(),
  }),
};

export const logout = {
  body: z.strictObject({
    flag: z.enum(LogoutEnum).default(LogoutEnum.only),
  }),
};

export const freezeAccount = {
  params: z
    .object({
      userId: z.string().optional(),
    })
    .optional()
    .refine(
      (data) => {
        return data?.userId ? Types.ObjectId.isValid(data.userId) : true;
      },
      {
        error: "invalid-object Id format",
        path: ["userId"],
      }
    ),
};

export const restoreAccount = {
  params: z
    .object({
      userId: z.string(),
    })
    .refine(
      (data) => {
        return Types.ObjectId.isValid(data.userId);
      },
      {
        error: "invalid-object Id format",
        path: ["userId"],
      }
    ),
};

export const updateBasicProfile = {
  body: z.strictObject({
    firstName: generalFields.userName,
    lastName: generalFields.userName,
    phone: generalFields.phone,
    gender: generalFields.gender,
  }),
};

export const updatePassword = {
  body: z.strictObject({
    oldPassword: generalFields.password,
    newPassword: generalFields.password,
  }),
};

export const updateEmail = {
  body: z.strictObject({
    email: generalFields.email,
    newEmail: generalFields.email,
  }),
};

export const changeEmail = {
  body: z.strictObject({
    oldOtp: generalFields.otp,
    newOtp: generalFields.otp,
  }),
};

export const hardDeleteAccount = restoreAccount;

export const twoStepVerificationOtp = {
  body: z.strictObject({
    otp: generalFields.otp,
  }),
};

export const blockUser = {
  params: z.strictObject({
    userId: generalFields.id,
  }),
};

export const changeRole = {
  params: z.strictObject({
    userId: generalFields.id,
  }),
  body: z.strictObject({
    role: z.enum(RoleEnum),
  }),
};

export const sendFriendRequest = {
  params: z.strictObject({
    userId: generalFields.id,
  }),
};

export const acceptFriendRequest = {
  params: z.strictObject({
    requestId: generalFields.id,
  }),
};

export const deleteFriendRequest = acceptFriendRequest;

export const unfriend = sendFriendRequest;
