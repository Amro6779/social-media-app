"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.unfriend = exports.deleteFriendRequest = exports.acceptFriendRequest = exports.sendFriendRequest = exports.changeRole = exports.blockUser = exports.twoStepVerificationOtp = exports.hardDeleteAccount = exports.changeEmail = exports.updateEmail = exports.updatePassword = exports.updateBasicProfile = exports.restoreAccount = exports.freezeAccount = exports.logout = exports.cloudinaryImage = exports.profileImage = void 0;
const zod_1 = __importDefault(require("zod"));
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const token_security_1 = require("../../utils/security/token.security");
const mongoose_1 = require("mongoose");
const user_interface_1 = require("../../interfaces/user.interface");
exports.profileImage = {
    body: zod_1.default.strictObject({
        file: validation_middleware_1.generalFields.file,
    }),
};
exports.cloudinaryImage = {
    file: zod_1.default.strictObject({
        secure_url: zod_1.default.string(),
        public_id: zod_1.default.string(),
    }),
};
exports.logout = {
    body: zod_1.default.strictObject({
        flag: zod_1.default.enum(token_security_1.LogoutEnum).default(token_security_1.LogoutEnum.only),
    }),
};
exports.freezeAccount = {
    params: zod_1.default
        .object({
        userId: zod_1.default.string().optional(),
    })
        .optional()
        .refine((data) => {
        return data?.userId ? mongoose_1.Types.ObjectId.isValid(data.userId) : true;
    }, {
        error: "invalid-object Id format",
        path: ["userId"],
    }),
};
exports.restoreAccount = {
    params: zod_1.default
        .object({
        userId: zod_1.default.string(),
    })
        .refine((data) => {
        return mongoose_1.Types.ObjectId.isValid(data.userId);
    }, {
        error: "invalid-object Id format",
        path: ["userId"],
    }),
};
exports.updateBasicProfile = {
    body: zod_1.default.strictObject({
        firstName: validation_middleware_1.generalFields.userName,
        lastName: validation_middleware_1.generalFields.userName,
        phone: validation_middleware_1.generalFields.phone,
        gender: validation_middleware_1.generalFields.gender,
    }),
};
exports.updatePassword = {
    body: zod_1.default.strictObject({
        oldPassword: validation_middleware_1.generalFields.password,
        newPassword: validation_middleware_1.generalFields.password,
    }),
};
exports.updateEmail = {
    body: zod_1.default.strictObject({
        email: validation_middleware_1.generalFields.email,
        newEmail: validation_middleware_1.generalFields.email,
    }),
};
exports.changeEmail = {
    body: zod_1.default.strictObject({
        oldOtp: validation_middleware_1.generalFields.otp,
        newOtp: validation_middleware_1.generalFields.otp,
    }),
};
exports.hardDeleteAccount = exports.restoreAccount;
exports.twoStepVerificationOtp = {
    body: zod_1.default.strictObject({
        otp: validation_middleware_1.generalFields.otp,
    }),
};
exports.blockUser = {
    params: zod_1.default.strictObject({
        userId: validation_middleware_1.generalFields.id,
    }),
};
exports.changeRole = {
    params: zod_1.default.strictObject({
        userId: validation_middleware_1.generalFields.id,
    }),
    body: zod_1.default.strictObject({
        role: zod_1.default.enum(user_interface_1.RoleEnum),
    }),
};
exports.sendFriendRequest = {
    params: zod_1.default.strictObject({
        userId: validation_middleware_1.generalFields.id,
    }),
};
exports.acceptFriendRequest = {
    params: zod_1.default.strictObject({
        requestId: validation_middleware_1.generalFields.id,
    }),
};
exports.deleteFriendRequest = exports.acceptFriendRequest;
exports.unfriend = exports.sendFriendRequest;
