import { Types } from "mongoose";

export enum GenderEnum {
  male = "male",
  female = "female",
}
export enum RoleEnum {
  user = "user",
  admin = "admin",
  superAdmin = "super-admin",
}
export enum ProviderEnum {
  GOOGLE = "google",
  SYSTEM = "system",
}

export enum TwoStepVerificationEnum {
  enabled = "enabled",
  disabled = "disabled",
}

export interface IAttachment {
  secure_url: string;
  public_id: string;
}

interface IUser {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  fullName?: string;
  slug: string;
  email: string;
  confirmEmail: string;
  confirmEmailOTP?: string;
  emailOTPExpiration?: Date;
  confirmedAt?: Date;
  password: string;
  resetPasswordOtp?: string;
  gender: GenderEnum;
  role: RoleEnum;
  provider: ProviderEnum;
  tempEmail?: string;
  profileImage?: IAttachment;
  coverImages?: IAttachment[];
  phone?: string;
  oldEmailOTP?: number;
  newEmailOTP?: number;
  changeCredentialsTime?: Date;
  freezedAt?: Date;
  freezedBy?: Types.ObjectId;
  restoredAt?: Date;
  restoredBy?: Types.ObjectId;
  twoStepVerification?: TwoStepVerificationEnum;
  twoStepVerificationOtp?: string;
  twoStepVerificationOTPExpiration?: Date;
  friends?: Types.ObjectId[];
  blockedUsers?: Types.ObjectId[];
  createdAt: Date;
  updatedAt?: Date;
}

export default IUser;
