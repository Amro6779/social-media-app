import {z} from "zod";
import * as validators from "../user/user.validation";
import { profileImage } from './user.validation';






export type ILogoutDto = z.infer<typeof validators.logout.body>
export type IProfilePictureDto = z.infer<typeof profileImage.body>
export type ICloudProfilePictureDto = z.infer<typeof validators.cloudinaryImage.file>
export type IFreezeAccountDto = z.infer<typeof validators.freezeAccount.params>
export type IRestoreAccountDto = z.infer<typeof validators.restoreAccount.params>
export type IHardDeleteAccountDto = z.infer<typeof validators.hardDeleteAccount.params>
export type IVerifyCode = z.infer<typeof validators.twoStepVerificationOtp.body>