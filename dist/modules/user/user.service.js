"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const token_security_1 = require("../../utils/security/token.security");
const user_interface_1 = require("../../interfaces/user.interface");
const user_repository_1 = require("../../DB/repository/user.repository");
const User_model_1 = require("../../DB/models/userModel/User.model");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
const error_response_1 = require("../../utils/response/error.response");
const success_response_1 = require("../../utils/response/success.response");
const hash_security_1 = require("../../utils/security/hash.security");
const email_event_1 = require("../../utils/events/email.event");
const otp_1 = require("../../utils/otp");
const mongoose_1 = require("mongoose");
const chat_repository_1 = require("../../DB/repository/chat.repository");
const chat_model_1 = require("../../DB/models/chatModel/chat.model");
const post_repository_1 = require("../../DB/repository/post.repository");
const post_model_1 = require("../../DB/models/postsModel/post.model");
const friendRequest_repository_1 = require("../../DB/repository/friendRequest.repository");
const friendRequest_model_1 = require("../../DB/models/friendRequest/friendRequest.model");
class UserService {
    userModel = new user_repository_1.UserRepository(User_model_1.UserModel);
    chatModel = new chat_repository_1.ChatRepository(chat_model_1.ChatModel);
    postModel = new post_repository_1.PostRepository(post_model_1.PostModel);
    friendRequestModel = new friendRequest_repository_1.FriendRequestRepository(friendRequest_model_1.FriendRequestModel);
    constructor() { }
    profile = async (req, res) => {
        const authReq = req;
        const profile = await this.userModel.findOne({
            filter: {
                email: authReq.user?.email,
            },
            options: {
                populate: [
                    {
                        path: "friends",
                        select: "firstName lastName email gender profilePicture",
                    },
                ],
            },
        });
        const groups = await this.chatModel.find({
            filter: {
                participants: { $in: authReq.user?._id },
                group: { $exists: true },
            },
        });
        if (!profile) {
            throw new error_response_1.AppError("fail to find user profile", 404);
        }
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, data: { user: profile, groups } })
            : (0, success_response_1.successResponse)({ res });
    };
    dashBoard = async (req, res) => {
        const result = await Promise.allSettled([
            this.userModel.find({ filter: {} }),
            this.postModel.find({ filter: {} }),
        ]);
        return (0, success_response_1.successResponse)({
            res,
            data: { result },
        });
    };
    changeRole = async (req, res) => {
        const authReq = req;
        const { userId } = authReq.params;
        const { role } = authReq.body;
        const denyRoles = [role, user_interface_1.RoleEnum.superAdmin];
        if (authReq.user?.role === user_interface_1.RoleEnum.admin) {
            denyRoles.push(user_interface_1.RoleEnum.admin);
        }
        const user = await this.userModel.findOneAndUpdate({
            filter: {
                _id: userId,
                role: { $nin: denyRoles },
            },
            update: {
                role,
            },
        });
        if (!user) {
            throw new error_response_1.AppError("fail to find matching result", 404);
        }
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, data: { user } })
            : (0, success_response_1.successResponse)({ res });
    };
    logout = async (req, res) => {
        const authReq = req;
        const { flag } = req.body;
        let statusCode = 200;
        const update = {};
        switch (flag) {
            case token_security_1.LogoutEnum.all:
                update.changeCredentialsTime = new Date();
                break;
            default:
                await (0, token_security_1.createRevokeToken)(authReq.decoded);
                statusCode = 201;
                break;
        }
        await this.userModel.updateOne({
            filter: { _id: authReq.decoded?._id },
            update,
        });
        return (0, success_response_1.successResponse)({ res, statusCode });
    };
    refreshToken = async (req, res) => {
        const authReq = req;
        const credentials = await (0, token_security_1.generateLoginCredentials)(authReq.user);
        await (0, token_security_1.createRevokeToken)(authReq.decoded);
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, data: credentials })
            : (0, success_response_1.successResponse)({ res });
    };
    profileImage = async (req, res) => {
        const authReq = req;
        if (!req.file) {
            throw new error_response_1.AppError("No image uploaded", 400);
        }
        const { secure_url, public_id } = await (0, cloud_multer_1.uploadFile)({
            file: req.file,
            path: `user/${authReq.user._id}`,
        });
        const user = await this.userModel.findOneAndUpdate({
            filter: { _id: authReq.user._id },
            update: {
                profileImage: { secure_url, public_id },
            },
            options: {
                new: true,
            },
        });
        if (user?.profileImage?.public_id) {
            await (0, cloud_multer_1.destroyFile)({ public_id: user.profileImage.public_id });
        }
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, data: user })
            : (0, success_response_1.successResponse)({ res });
    };
    cloudUploadImages = async (req, res) => {
        const authReq = req;
        if (!req.files) {
            throw new error_response_1.AppError("no Images found", 404);
        }
        const attachments = await (0, cloud_multer_1.uploadFiles)({
            files: req.files,
            path: `user/${authReq.user._id}/cover`,
        });
        const coverImages = attachments.map((file) => ({
            secure_url: file.secure_url,
            public_id: file.public_id,
        }));
        const user = await this.userModel.findOneAndUpdate({
            filter: { _id: authReq.user._id },
            update: {
                coverImages,
            },
            options: {
                new: true,
            },
        });
        if (user?.coverImages?.length) {
            await (0, cloud_multer_1.deleteResources)({
                public_id: user.coverImages.map((ele) => ele.public_id),
            });
        }
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, data: user })
            : (0, success_response_1.successResponse)({ res });
    };
    freezeAccount = async (req, res) => {
        const authReq = req;
        const { userId } = req.params || {};
        if (userId && authReq.user.role !== user_interface_1.RoleEnum.admin) {
            throw new error_response_1.AppError("not authorized user", 403);
        }
        const user = await this.userModel.updateOne({
            filter: {
                _id: userId || authReq.user?._id,
                freezedAt: { $exists: false },
            },
            update: {
                freezedAt: new Date(),
                freezedBy: authReq.user._id,
                changeCredentialsTime: new Date(),
                $unset: {
                    restoredAt: 1,
                    restoredBy: 1,
                },
            },
        });
        if (!user.matchedCount) {
            throw new error_response_1.AppError("user Not found", 404);
        }
        return res.status(200).json({ message: "Account Freezed ✅" });
    };
    restoreAccount = async (req, res) => {
        const authReq = req;
        const { userId } = req.params;
        const user = await this.userModel.updateOne({
            filter: {
                _id: userId,
                freezedBy: { $ne: userId },
            },
            update: {
                restoredAt: new Date(),
                restoredBy: authReq.user._id,
                $unset: {
                    freezedAt: 1,
                    freezedBy: 1,
                },
            },
        });
        if (!user.matchedCount) {
            throw new error_response_1.AppError("user Not found", 404);
        }
        return res.status(200).json({ message: "Account Restored ✅" });
    };
    hardDeleteAccount = async (req, res) => {
        const { userId } = req.params;
        const user = await this.userModel.deleteOne({
            filter: {
                _id: userId,
                freezedAt: { $exists: true },
            },
        });
        if (!user.deletedCount) {
            throw new error_response_1.AppError("user Not found", 404);
        }
        await (0, cloud_multer_1.deleteFolderByPrefix)({ prefix: `user/${userId}` });
        return res.status(200).json({ message: "Account deleted successfully ✅" });
    };
    updateBasicInfo = async (req, res) => {
        const authReq = req;
        const updatedUser = await this.userModel.findOneAndUpdate({
            filter: { _id: authReq.user._id },
            update: {
                $set: authReq.body,
                $inc: { __v: 1 },
            },
        });
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, data: updatedUser })
            : (0, success_response_1.successResponse)({ res });
    };
    updatePassword = async (req, res) => {
        const authReq = req;
        const { oldPassword, newPassword } = req.body;
        if (!oldPassword) {
            throw new error_response_1.AppError("must enter old password", 400);
        }
        if (!newPassword) {
            throw new error_response_1.AppError("must enter new password", 400);
        }
        if (!(await (0, hash_security_1.compareHash)({
            plainText: oldPassword,
            hashValue: authReq.user.password,
        }))) {
            throw new error_response_1.AppError("in-valid old password", 400);
        }
        const hashNewPassword = await (0, hash_security_1.generateHash)({ plainText: newPassword });
        const updatedPassword = await this.userModel.updateOne({
            filter: { _id: authReq.user._id },
            update: {
                $set: { password: hashNewPassword, changeCredentialsTime: Date.now() },
                $inc: { __v: 1 },
            },
        });
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, data: updatedPassword })
            : (0, success_response_1.successResponse)({ res });
    };
    updateEmail = async (req, res) => {
        const authReq = req;
        const { email, newEmail } = authReq.body;
        if (!newEmail) {
            throw new error_response_1.AppError("please enter the new email", 404);
        }
        const checkEmailExists = await this.userModel.findOne({
            filter: { email: newEmail },
        });
        if (newEmail === authReq.user.email || checkEmailExists) {
            throw new error_response_1.AppError("this email already exist", 409);
        }
        const oldOtp = (0, otp_1.generateOtpNumber)();
        const newOtp = (0, otp_1.generateOtpNumber)();
        await this.userModel.updateOne({
            filter: { _id: authReq.user?._id, email: authReq.user.email },
            update: {
                $set: {
                    tempEmail: newEmail,
                    oldEmailOTP: await (0, hash_security_1.generateHash)({ plainText: String(oldOtp) }),
                    newEmailOTP: await (0, hash_security_1.generateHash)({ plainText: String(newOtp) }),
                    emailOTPExpiration: Date.now() + 10 * 60 * 1000,
                },
                $unset: { confirmEmail: 1 },
            },
        });
        email_event_1.emailEvent.emit("sendConfirmEmail", { email, otp: oldOtp });
        email_event_1.emailEvent.emit("sendConfirmEmail", { email: newEmail, otp: newOtp });
        return (0, success_response_1.successResponse)({ res });
    };
    changeEmail = async (req, res) => {
        const authReq = req;
        const { oldOtp, newOtp } = authReq.body;
        if (!oldOtp || !newOtp) {
            throw new error_response_1.AppError("old and new otps are required", 400);
        }
        const user = await this.userModel.findOne({
            filter: {
                _id: authReq.user._id,
                tempEmail: { $exists: true },
                emailOTPExpiration: { $gt: Date.now() },
            },
        });
        if (!user) {
            throw new error_response_1.AppError("No pending email change request or OTP expired", 400);
        }
        const validOldOtp = await (0, hash_security_1.compareHash)({
            plainText: oldOtp,
            hashValue: String(user?.oldEmailOTP),
        });
        const validNewOtp = await (0, hash_security_1.compareHash)({
            plainText: newOtp,
            hashValue: String(user?.newEmailOTP),
        });
        if (!validOldOtp || !validNewOtp) {
            throw new error_response_1.AppError("Invalid OTP(s)", 400);
        }
        const result = await this.userModel.updateOne({
            filter: { _id: authReq.user._id },
            update: {
                $set: {
                    email: user.tempEmail,
                    confirmEmail: new Date(),
                    changeCredentialsTime: Date.now(),
                },
                $unset: {
                    tempEmail: 1,
                    oldEmailOTP: 1,
                    newEmailOTP: 1,
                    emailOTPExpiration: 1,
                },
            },
        });
        if (!result.modifiedCount) {
            throw new error_response_1.AppError("Email update failed", 500);
        }
        return (0, success_response_1.successResponse)({
            res,
            message: "Email updated successfully. Please log in again.",
        });
    };
    sendTwoStepVerificationOtp = async (req, res) => {
        const authReq = req;
        const user = await this.userModel.findOne({
            filter: { email: authReq.user.email, confirmEmail: { $exists: true } },
        });
        if (!user) {
            throw new error_response_1.AppError("not Registered Account", 400);
        }
        const otp = (0, otp_1.generateOtpNumber)();
        await this.userModel.updateOne({
            filter: { email: authReq.user.email },
            update: {
                twoStepVerificationOtp: await (0, hash_security_1.generateHash)({ plainText: String(otp) }),
                twoStepVerificationOTPExpiration: Date.now() + 10 * 60 * 1000,
            },
        });
        email_event_1.emailEvent.emit("sendTwoStepVerificationOtp", {
            to: authReq.user.email,
            otp,
        });
        return (0, success_response_1.successResponse)({ res, message: "email sent ✅" });
    };
    verifyTwoStepVerificationOtp = async (req, res) => {
        const authReq = req;
        const { otp } = req.body;
        const user = await this.userModel.findOne({
            filter: {
                email: authReq.user.email,
                confirmEmail: { $exists: true },
            },
        });
        if (!user) {
            throw new error_response_1.AppError("not Registered account", 400);
        }
        if (!(0, hash_security_1.compareHash)({
            plainText: otp,
            hashValue: user.twoStepVerificationOtp,
        })) {
            throw new error_response_1.AppError("wrong otp number", 400);
        }
        await this.userModel.updateOne({
            filter: { email: authReq.user.email },
            update: {
                $set: { twoStepVerification: user_interface_1.TwoStepVerificationEnum.enabled },
                $unset: {
                    twoStepVerificationOtp: 1,
                    twoStepVerificationOTPExpiration: 1,
                },
            },
        });
        return (0, success_response_1.successResponse)({ res, message: "2-step-verification enabled ✅" });
    };
    sendFriendRequest = async (req, res) => {
        const authReq = req;
        const { userId } = authReq.params;
        const checkFriendRequestExist = await this.friendRequestModel.findOne({
            filter: {
                createdBy: { $in: [authReq.user?._id, userId] },
                sendTo: { $in: [authReq.user?._id, userId] },
            },
        });
        if (checkFriendRequestExist) {
            throw new error_response_1.AppError("friend Request Already exists", 409);
        }
        const user = await this.userModel.findOne({
            filter: { _id: userId },
        });
        if (!user) {
            throw new error_response_1.AppError("invalid user", 404);
        }
        const [friendRequest] = (await this.friendRequestModel.create({
            data: [
                {
                    createdBy: authReq.user?._id,
                    sendTo: userId,
                },
            ],
        })) || [];
        if (!friendRequest) {
            throw new error_response_1.AppError("failed to send friendRequest", 404);
        }
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, statusCode: 201, data: { friendRequest } })
            : (0, success_response_1.successResponse)({ res });
    };
    unfriend = async (req, res) => {
        const authReq = req;
        const { userId } = authReq.params;
        const checkFriendExist = await this.userModel.findOne({
            filter: {
                _id: userId,
                friends: { $in: [userId] },
            },
        });
        if (!checkFriendExist) {
            throw new error_response_1.AppError("this person is not in your friends list", 404);
        }
        await Promise.all([
            this.userModel.updateOne({
                filter: {
                    _id: authReq.user?._id,
                },
                update: {
                    $pull: { friends: userId },
                },
            }),
            this.userModel.updateOne({
                filter: {
                    _id: userId,
                },
                update: {
                    $pull: { friends: authReq.user?._id },
                },
            }),
        ]);
        return (0, success_response_1.successResponse)({ res });
    };
    acceptFriendRequest = async (req, res) => {
        const authReq = req;
        const { requestId } = authReq.params;
        const friendRequest = await this.friendRequestModel.findOneAndUpdate({
            filter: {
                _id: requestId,
                sendTo: authReq.user?._id,
                acceptedAt: { $exists: false },
            },
            update: {
                acceptedAt: new Date(),
            },
        });
        if (!friendRequest) {
            throw new error_response_1.AppError("fail to find friend request", 404);
        }
        await Promise.all([
            await this.userModel.updateOne({
                filter: {
                    _id: friendRequest.createdBy,
                },
                update: {
                    $addToSet: { friends: friendRequest.sendTo },
                },
            }),
            await this.userModel.updateOne({
                filter: {
                    _id: friendRequest.sendTo,
                },
                update: {
                    $addToSet: { friends: friendRequest.createdBy },
                },
            }),
        ]);
        return (0, success_response_1.successResponse)({ res });
    };
    deleteFriendRequest = async (req, res) => {
        const authReq = req;
        const { requestId } = authReq.params;
        const friendRequest = await this.friendRequestModel.findOne({
            filter: {
                _id: requestId,
                acceptedAt: { $exists: false },
            },
        });
        if (!friendRequest) {
            throw new error_response_1.AppError("fail to find friend request", 404);
        }
        await this.friendRequestModel.deleteOne({
            filter: {
                _id: requestId,
                $or: [{ sendTo: authReq.user?._id }, { createdBy: authReq.user?._id }],
                acceptedAt: { $exists: false },
            },
        });
        return (0, success_response_1.successResponse)({ res });
    };
    blockUser = async (req, res) => {
        const authReq = req;
        const { userId } = authReq.params;
        if (!userId) {
            throw new error_response_1.AppError("User ID is required", 400);
        }
        if (userId === authReq.user?._id.toString()) {
            throw new error_response_1.AppError("You cannot block yourself", 400);
        }
        const userToBlock = await this.userModel.findOne({
            filter: { _id: userId },
        });
        if (!userToBlock) {
            throw new error_response_1.AppError("User not found", 404);
        }
        const currentBlockedUser = await this.userModel.findOne({
            filter: { _id: authReq.user?._id },
        });
        const user = new mongoose_1.Types.ObjectId(userId);
        if (currentBlockedUser?.blockedUsers?.includes(user)) {
            throw new error_response_1.AppError("User is already blocked", 400);
        }
        await this.userModel.updateOne({
            filter: { _id: authReq.user?._id },
            update: {
                $push: { blockedUsers: userId },
                $pull: { friends: userId },
            },
        });
        return (0, success_response_1.successResponse)({
            res,
            message: "User blocked successfully",
            data: { blockedUserId: userId },
        });
    };
}
exports.default = new UserService();
