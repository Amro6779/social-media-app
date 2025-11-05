"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const user_interface_js_1 = require("../../interfaces/user.interface.js");
const hash_security_1 = require("../../utils/security/hash.security");
const error_response_1 = require("../../utils/response/error.response");
const email_event_1 = require("../../utils/events/email.event");
const User_model_1 = require("./../../DB/models/userModel/User.model");
const user_repository_1 = require("../../DB/repository/user.repository");
const token_security_js_1 = require("../../utils/security/token.security.js");
const google_auth_library_1 = require("google-auth-library");
const otp_js_1 = require("../../utils/otp.js");
const success_response_js_1 = require("../../utils/response/success.response.js");
class AuthenticationService {
    userModel = new user_repository_1.UserRepository(User_model_1.UserModel);
    constructor() {
    }
    async verifyGmailAccount(idToken) {
        const client = new google_auth_library_1.OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.WEB_CLIENT_IDS?.split(",") || [],
        });
        const payload = ticket.getPayload();
        if (!payload?.email_verified) {
            throw new error_response_1.AppError("fail to verify the account", 400);
        }
        return payload;
    }
    signupWithGmail = async (req, res) => {
        const { idToken } = req.body;
        const { email, family_name, given_name, picture } = await this.verifyGmailAccount(idToken);
        const user = await this.userModel.findOne({
            filter: { email },
        });
        if (user) {
            if (user.provider === user_interface_js_1.ProviderEnum.GOOGLE) {
                return await this.loginWithGmail(req, res);
            }
            throw new error_response_1.AppError(`email exist with another provider ::: ${user.provider}`, 409);
        }
        const [newUser] = (await this.userModel.create({
            data: [
                {
                    firstName: given_name,
                    lastName: family_name,
                    email: email,
                    profileImage: picture,
                    confirmedAt: new Date(),
                    provider: user_interface_js_1.ProviderEnum.GOOGLE,
                },
            ],
        })) || [];
        if (!newUser) {
            throw new error_response_1.AppError("failed to signup with gmail please try again later", 400);
        }
        const credentials = await (0, token_security_js_1.generateLoginCredentials)(newUser);
        return process.env.MOOD === "development"
            ? (0, success_response_js_1.successResponse)({ res, data: credentials })
            : (0, success_response_js_1.successResponse)({ res });
    };
    loginWithGmail = async (req, res) => {
        const { idToken } = req.body;
        const { email } = await this.verifyGmailAccount(idToken);
        const user = await this.userModel.findOne({
            filter: { email, provider: user_interface_js_1.ProviderEnum.GOOGLE },
        });
        if (!user) {
            throw new error_response_1.AppError(`email dose not exist or registered with another provider`, 404);
        }
        const credentials = await (0, token_security_js_1.generateLoginCredentials)(user);
        return process.env.MOOD === "development"
            ? (0, success_response_js_1.successResponse)({ res, data: credentials })
            : (0, success_response_js_1.successResponse)({ res });
    };
    signup = async (req, res) => {
        const { fullName, email, phone, gender, password } = req.body;
        const existingUser = await this.userModel.findOne({
            filter: { email },
        });
        if (existingUser) {
            throw new error_response_1.AppError("user already exist", 409, "email duplicated");
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 2 * 60 * 1000);
        const user = (await this.userModel.createUser({
            data: [
                {
                    fullName,
                    email,
                    phone,
                    gender,
                    password,
                    confirmEmailOTP: String(otp),
                    emailOTPExpiration: otpExpires,
                },
            ],
            options: { validateBeforeSave: true },
        })) || [];
        console.log(user);
        return process.env.MOOD === "development"
            ? (0, success_response_js_1.successResponse)({ res, data: user })
            : (0, success_response_js_1.successResponse)({ res });
    };
    confirmEmail = async (req, res) => {
        const { email, otp } = req.body;
        const user = await this.userModel.findOne({
            filter: {
                email,
                confirmEmail: { $exists: false },
                confirmEmailOTP: { $exists: true },
            },
        });
        if (!user) {
            throw new error_response_1.AppError("user not found", 404);
        }
        const match = await (0, hash_security_1.compareHash)({
            plainText: otp,
            hashValue: user.confirmEmailOTP,
        });
        if (!match) {
            throw new error_response_1.AppError("in-valid otp number", 400);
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
    login = async (req, res) => {
        const { email, password } = req.body;
        const user = await this.userModel.findOne({
            filter: { email, provider: user_interface_js_1.ProviderEnum.SYSTEM },
        });
        if (!user) {
            throw new error_response_1.AppError("user not found", 404);
        }
        if (!user?.confirmEmail) {
            throw new error_response_1.AppError("please verify your account first", 403);
        }
        if (user?.freezedAt || user?.freezedBy) {
            throw new error_response_1.AppError("this user is deleted", 400);
        }
        if (!(await (0, hash_security_1.compareHash)({ plainText: password, hashValue: user.password }))) {
            throw new error_response_1.AppError("wrong email or password", 400);
        }
        if (user.twoStepVerification === user_interface_js_1.TwoStepVerificationEnum.enabled) {
            const otp = (0, otp_js_1.generateOtpNumber)();
            await this.userModel.updateOne({
                filter: { email: user.email },
                update: {
                    twoStepVerificationOtp: await (0, hash_security_1.generateHash)({
                        plainText: String(otp),
                    }),
                    twoStepVerificationOTPExpiration: Date.now() + 10 * 60 * 1000,
                },
            });
            email_event_1.emailEvent.emit("sendTwoStepVerificationOtp", {
                to: user.email,
                otp,
            });
            return (0, success_response_js_1.successResponse)({ res, message: "OTP sent, please verify" });
        }
        const credentials = await (0, token_security_js_1.generateLoginCredentials)(user);
        return (0, success_response_js_1.successResponse)({ res, data: { credentials } });
    };
    loginWithTwoStepVerification = async (req, res) => {
        const { email, otp } = req.body;
        const user = await this.userModel.findOne({
            filter: { email },
        });
        if (!user) {
            throw new error_response_1.AppError("invalid Account", 400);
        }
        if (!user.twoStepVerificationOtp) {
            throw new error_response_1.AppError("please send the otp for confirming", 400);
        }
        if (!user.twoStepVerificationOTPExpiration) {
            throw new error_response_1.AppError("OTP expired", 400);
        }
        if (!(await (0, hash_security_1.compareHash)({
            plainText: otp,
            hashValue: user.twoStepVerificationOtp,
        }))) {
            throw new error_response_1.AppError("wrong otp number", 400);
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
        const credentials = await (0, token_security_js_1.generateLoginCredentials)(user);
        return (0, success_response_js_1.successResponse)({ res, data: { credentials } });
    };
    sendForgotCode = async (req, res) => {
        const { email } = req.body;
        const user = await this.userModel.findOne({
            filter: {
                email,
                provider: user_interface_js_1.ProviderEnum.SYSTEM,
                confirmEmail: { $exists: true },
            },
        });
        if (!user) {
            throw new error_response_1.AppError("invalid account Due to not registered or invalid provider or unconfirmed account", 404);
        }
        const otp = (0, otp_js_1.generateOtpNumber)();
        const result = await this.userModel.updateOne({
            filter: { email },
            update: {
                resetPasswordOtp: await (0, hash_security_1.generateHash)({ plainText: String(otp) }),
            },
        });
        if (!result.matchedCount) {
            throw new error_response_1.AppError("failed to send the otp number", 400);
        }
        email_event_1.emailEvent.emit("resetPassword", { email, otp });
        return res.status(200).json({
            message: "Done",
        });
    };
    verifyForgotPassword = async (req, res) => {
        const { email, otp } = req.body;
        const user = await this.userModel.findOne({
            filter: {
                email,
                provider: user_interface_js_1.ProviderEnum.SYSTEM,
                confirmEmail: { $exists: true },
            },
        });
        if (!user) {
            throw new error_response_1.AppError("invalid account Due to not registered or invalid provider or unconfirmed account", 404);
        }
        if (!(await (0, hash_security_1.compareHash)({
            plainText: otp,
            hashValue: user.resetPasswordOtp,
        }))) {
            throw new error_response_1.AppError("in-valid otp", 409);
        }
        return res.status(200).json({
            message: "Done",
        });
    };
    resetForgotPassword = async (req, res) => {
        const { email, otp, password } = req.body;
        const user = await this.userModel.findOne({
            filter: {
                email,
                provider: user_interface_js_1.ProviderEnum.SYSTEM,
                confirmEmail: { $exists: true },
            },
        });
        if (!user) {
            throw new error_response_1.AppError("invalid account Due to not registered or invalid provider or unconfirmed account", 404);
        }
        if (!(await (0, hash_security_1.compareHash)({
            plainText: otp,
            hashValue: user.resetPasswordOtp,
        }))) {
            throw new error_response_1.AppError("in-valid otp", 409);
        }
        const result = await this.userModel.updateOne({
            filter: { email },
            update: {
                password: await (0, hash_security_1.generateHash)({ plainText: password }),
                changeCredentialsTime: new Date(),
                $unset: { resetPasswordOtp: 1 },
            },
        });
        if (!result.matchedCount) {
            throw new error_response_1.AppError("failed to reset the password", 400);
        }
        return res.status(200).json({
            message: "Done",
        });
    };
}
exports.default = new AuthenticationService();
