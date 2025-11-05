import z from "zod";
import * as validators from "../auth.validation";


export type ILoginBodyInputsDto = z.infer<typeof validators.login.body>
export type IConfirmEmailBodyInputsDto = z.infer<typeof validators.confirmEmail.body>
export type IGmail = z.infer<typeof validators.signupWithGmail.body>
export type IForgotCode = z.infer<typeof validators.sendForgotPasswordCode.body>
export type IVerifyCode = z.infer<typeof validators.verifyForgotPassword.body>
export type IResetCode = z.infer<typeof validators.resetForgotPassword.body>