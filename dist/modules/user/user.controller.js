"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_service_1 = __importDefault(require("./user.service"));
const express_1 = require("express");
const authentication_middleware_1 = require("../../middlewares/authentication.middleware");
const user_interface_1 = require("../../interfaces/user.interface");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const validators = __importStar(require("../user/user.validation"));
const token_security_1 = require("../../utils/security/token.security");
const chat_1 = require("../chat");
const router = (0, express_1.Router)();
router.use("/:userId/chat", chat_1.chatRouter);
router.get("/profile", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user]), user_service_1.default.profile);
router.get("/dashBoard", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.admin, user_interface_1.RoleEnum.superAdmin]), user_service_1.default.dashBoard);
router.post("/:userId/send-friend-request", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin, user_interface_1.RoleEnum.superAdmin]), (0, validation_middleware_1.validation)(validators.sendFriendRequest), user_service_1.default.sendFriendRequest);
router.post("/:userId/unfriend", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin, user_interface_1.RoleEnum.superAdmin]), (0, validation_middleware_1.validation)(validators.unfriend), user_service_1.default.unfriend);
router.patch("/accept-friend-request/:requestId", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin, user_interface_1.RoleEnum.superAdmin]), (0, validation_middleware_1.validation)(validators.acceptFriendRequest), user_service_1.default.acceptFriendRequest);
router.delete("/delete-friend-request/:requestId", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin, user_interface_1.RoleEnum.superAdmin]), (0, validation_middleware_1.validation)(validators.deleteFriendRequest), user_service_1.default.deleteFriendRequest);
router.patch("/:userId/change-role", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.admin, user_interface_1.RoleEnum.superAdmin]), (0, validation_middleware_1.validation)(validators.changeRole), user_service_1.default.changeRole);
router.post("/logout", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.logout), user_service_1.default.logout);
router.post("/refresh-token", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin], token_security_1.TokenTypeEnum.refresh), user_service_1.default.refreshToken);
router.patch("/profile-image", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user]), (0, cloud_multer_1.cloudFileUpload)({
    validation: cloud_multer_1.fileValidators.image,
    storageApproach: cloud_multer_1.storageEnum.memory,
}).single("image"), user_service_1.default.profileImage);
router.patch("/upload-images", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, cloud_multer_1.cloudFileUpload)({
    validation: cloud_multer_1.fileValidators.image,
    storageApproach: cloud_multer_1.storageEnum.memory,
}).array("images"), user_service_1.default.cloudUploadImages);
router.delete("{/:userId}/freeze-account", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.freezeAccount), user_service_1.default.freezeAccount);
router.patch("/:userId/restore-account", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.restoreAccount), user_service_1.default.restoreAccount);
router.delete("/:userId/hard-delete-account", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.hardDeleteAccount), user_service_1.default.hardDeleteAccount);
router.patch("/update-basic-info", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, cloud_multer_1.cloudFileUpload)({ validation: cloud_multer_1.fileValidators.image }).single("image"), (0, validation_middleware_1.validation)(validators.updateBasicProfile), user_service_1.default.updateBasicInfo);
router.patch("/update-password", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.updatePassword), user_service_1.default.updatePassword);
router.patch("/update-email", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.updateEmail), user_service_1.default.updateEmail);
router.patch("/change-email", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.changeEmail), user_service_1.default.changeEmail);
router.patch("./send-2-step-verification-otp", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), user_service_1.default.sendTwoStepVerificationOtp);
router.patch("./verify-2-step-verification-otp", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.twoStepVerificationOtp), user_service_1.default.verifyTwoStepVerificationOtp);
router.patch("/:userId/block-user", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.blockUser), user_service_1.default.blockUser);
exports.default = router;
