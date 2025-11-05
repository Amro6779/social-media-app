import { z } from "zod";
import { generalFields } from "../../middlewares/validation.middleware";

export const signup = {
  body: z
    .strictObject({
      //  <<<< strict object is for not allowing any unvalidated fields
      fullName: generalFields.userName,
      email: generalFields.email,
      phone: generalFields.phone,
      gender: generalFields.gender,
      password: generalFields.password,
      confirmPassword: generalFields.confirmPassword,
    })
    .superRefine((data, ctx) => {
      if (data.password !== data.confirmPassword) {
        ctx.addIssue({
          code: "custom",
          message: "password mis match confirm password",
          path: ["confirmPassword"],
        });
      }

      if (data.fullName.split(" ").length < 2) {
        ctx.addIssue({
          code: "custom",
          message: "fullName must have at least 2 parts like jon due",
          path: ["fullName"],
        });
      }
    }),
  // .refine(data=>{
  //     return data.password === data.confirmPassword
  // },{
  //     error : "password mis match confirm password"
  // })
};
export const login = {
  body: z.strictObject({
    email: generalFields.email,
    password: generalFields.password,
  }),
};

export const confirmEmail = {
  body: z.strictObject({
    email: generalFields.email,
    otp: generalFields.otp,
  }),
};

export const signupWithGmail = {
  body: z.strictObject({
    idToken: z.string(),
  }),
};

export const sendForgotPasswordCode = {
  body: z.strictObject({
    email: generalFields.email,
  }),
};
export const verifyForgotPassword = {
  body: sendForgotPasswordCode.body.extend({
    otp: generalFields.otp,
  }),
};


export const resetForgotPassword = {
  body: sendForgotPasswordCode.body
    .extend({
      otp: generalFields.otp,
      password: generalFields.password,
      confirmPassword: generalFields.password,
    })
    .refine(
      (data) => {
        return data.password === data.confirmPassword;
      },
      {
        message: "password mismatch confirmPassword",
        path: ["confirmPassword"],
      }
    ),
};

export const twoStepVerificationOtp = {
  body: z.strictObject({
    otp: generalFields.otp,
  }),
};