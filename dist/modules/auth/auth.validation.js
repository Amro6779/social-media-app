"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.twoStepVerificationOtp = exports.resetForgotPassword = exports.verifyForgotPassword = exports.sendForgotPasswordCode = exports.signupWithGmail = exports.confirmEmail = exports.login = exports.signup = void 0;
const zod_1 = require("zod");
const validation_middleware_1 = require("../../middlewares/validation.middleware");
exports.signup = {
    body: zod_1.z
        .strictObject({
        fullName: validation_middleware_1.generalFields.userName,
        email: validation_middleware_1.generalFields.email,
        phone: validation_middleware_1.generalFields.phone,
        gender: validation_middleware_1.generalFields.gender,
        password: validation_middleware_1.generalFields.password,
        confirmPassword: validation_middleware_1.generalFields.confirmPassword,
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
};
exports.login = {
    body: zod_1.z.strictObject({
        email: validation_middleware_1.generalFields.email,
        password: validation_middleware_1.generalFields.password,
    }),
};
exports.confirmEmail = {
    body: zod_1.z.strictObject({
        email: validation_middleware_1.generalFields.email,
        otp: validation_middleware_1.generalFields.otp,
    }),
};
exports.signupWithGmail = {
    body: zod_1.z.strictObject({
        idToken: zod_1.z.string(),
    }),
};
exports.sendForgotPasswordCode = {
    body: zod_1.z.strictObject({
        email: validation_middleware_1.generalFields.email,
    }),
};
exports.verifyForgotPassword = {
    body: exports.sendForgotPasswordCode.body.extend({
        otp: validation_middleware_1.generalFields.otp,
    }),
};
exports.resetForgotPassword = {
    body: exports.sendForgotPasswordCode.body
        .extend({
        otp: validation_middleware_1.generalFields.otp,
        password: validation_middleware_1.generalFields.password,
        confirmPassword: validation_middleware_1.generalFields.password,
    })
        .refine((data) => {
        return data.password === data.confirmPassword;
    }, {
        message: "password mismatch confirmPassword",
        path: ["confirmPassword"],
    }),
};
exports.twoStepVerificationOtp = {
    body: zod_1.z.strictObject({
        otp: validation_middleware_1.generalFields.otp,
    }),
};
