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
const express_1 = require("express");
const authentication_middleware_1 = require("../../middlewares/authentication.middleware");
const user_interface_1 = require("../../interfaces/user.interface");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
const comment_service_1 = __importDefault(require("./comment.service"));
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const validators = __importStar(require("./comment.validation"));
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/create-comment", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, cloud_multer_1.cloudFileUpload)({ validation: cloud_multer_1.fileValidators.image }).array("attachments", 2), (0, validation_middleware_1.validation)(validators.createComment), comment_service_1.default.createComment);
router.post("/:commentId/reply", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, cloud_multer_1.cloudFileUpload)({ validation: cloud_multer_1.fileValidators.image }).array("attachments", 2), (0, validation_middleware_1.validation)(validators.createReplyOnComment), comment_service_1.default.createReplyOnComment);
router.patch("/:commentId/update-comment", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, cloud_multer_1.cloudFileUpload)({ validation: cloud_multer_1.fileValidators.image }).array("attachments", 2), (0, validation_middleware_1.validation)(validators.updateComment), comment_service_1.default.updateComment);
router.patch("/freeze-comment", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.freezeComment), comment_service_1.default.freezeComment);
router.patch("/delete-comment", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.freezeComment), comment_service_1.default.deleteComment);
router.get("/:commentId/get-comment", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.getComment), comment_service_1.default.getComment);
router.get("/:commentId/replies", (0, authentication_middleware_1.authentication)([user_interface_1.RoleEnum.user, user_interface_1.RoleEnum.admin]), (0, validation_middleware_1.validation)(validators.getComment), comment_service_1.default.getReplyOnComment);
exports.default = router;
