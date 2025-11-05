"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const success_response_1 = require("../../utils/response/success.response");
const error_response_1 = require("../../utils/response/error.response");
const post_repository_1 = require("../../DB/repository/post.repository");
const post_model_1 = require("../../DB/models/postsModel/post.model");
const mongoose_1 = require("mongoose");
const user_repository_1 = require("../../DB/repository/user.repository");
const User_model_1 = require("../../DB/models/userModel/User.model");
const uuid_1 = require("uuid");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
const post_interface_1 = require("../../interfaces/post.interface");
const comment_model_1 = require("./../../DB/models/commentsModel/comment.model");
const comment_repository_1 = require("../../DB/repository/comment.repository");
const gateWay_1 = require("../gateWay");
class PostService {
    PostModel = new post_repository_1.PostRepository(post_model_1.PostModel);
    UserModel = new user_repository_1.UserRepository(User_model_1.UserModel);
    CommentModel = new comment_repository_1.CommentRepository(comment_model_1.CommentModel);
    constructor() { }
    createPost = async (req, res) => {
        const authReq = req;
        if (authReq.body.tags?.length &&
            (await this.UserModel.find({
                filter: { _id: { $in: authReq.body.tags } },
            })).length !== authReq.body.tags.length) {
            throw new error_response_1.AppError("some of mentioned accounts dose not exist", 404);
        }
        let assetFolderId = (0, uuid_1.v4)();
        let attachments = [];
        if (authReq.files?.length) {
            attachments = await (0, cloud_multer_1.uploadFiles)({
                files: authReq.files,
                path: `users/${authReq.user?._id}/post/${assetFolderId}`,
            });
        }
        const [post] = (await this.PostModel.create({
            data: [
                {
                    ...authReq.body,
                    attachments,
                    assetFolderId,
                    createdBy: authReq.user?._id,
                },
            ],
        })) || [];
        if (!post) {
            if (attachments.length) {
                await (0, cloud_multer_1.deleteResources)({
                    public_id: attachments.map((file) => file.public_id),
                });
            }
            throw new error_response_1.AppError("failed to create this post", 400);
        }
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, statusCode: 201, data: post })
            : (0, success_response_1.successResponse)({ res, statusCode: 201 });
    };
    updatePost = async (req, res) => {
        const authReq = req;
        const post = await this.PostModel.findOne({
            filter: { _id: authReq.params.postId, createdBy: authReq.user?._id },
        });
        if (!post) {
            throw new error_response_1.AppError("no matched posts", 404);
        }
        if (authReq.body.tags?.length &&
            (await this.UserModel.find({
                filter: { _id: { $in: authReq.body.tags } },
            })).length !== authReq.body.tags.length) {
            throw new error_response_1.AppError("some of mentioned accounts dose not exist", 404);
        }
        let attachments = [];
        if (authReq.files?.length) {
            attachments = await (0, cloud_multer_1.uploadFiles)({
                files: authReq.files,
                path: `users/${authReq.user?._id}/post/${post.assetFolderId}`,
            });
        }
        const updatedPost = await this.PostModel.findOneAndUpdate({
            filter: { _id: post._id },
            update: [
                {
                    $set: {
                        content: authReq.body.content,
                        allowComments: authReq.body.allowComments || post.allowComments,
                        availability: authReq.body.availability || post.availability,
                        attachments: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        "$attachments",
                                        authReq.body.removedAttachments || [],
                                    ],
                                },
                                attachments,
                            ],
                        },
                        tags: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        "$tags",
                                        authReq.body.removedTags.map((tag) => {
                                            return mongoose_1.Types.ObjectId.createFromHexString(tag);
                                        }) || [],
                                    ],
                                },
                                authReq.body.tags.map((tag) => {
                                    return mongoose_1.Types.ObjectId.createFromHexString(tag);
                                }) || [],
                            ],
                        },
                    },
                },
            ],
        });
        if (!updatedPost) {
            if (attachments.length) {
                await (0, cloud_multer_1.deleteResources)({
                    public_id: attachments.map((file) => file.public_id),
                });
            }
            throw new error_response_1.AppError("failed to create this post", 400);
        }
        else {
            if (authReq.body.removedAttachments?.length) {
                await (0, cloud_multer_1.deleteResources)({
                    public_id: authReq.body.removedAttachments,
                });
            }
        }
        return (0, success_response_1.successResponse)({ res });
    };
    listPost = async (req, res) => {
        const authReq = req;
        const { page, size } = authReq.query;
        const posts = await this.PostModel.paginate({
            filter: {
                $or: [
                    {
                        availability: post_interface_1.postAvailabilityEnum.public,
                    },
                    {
                        availability: post_interface_1.postAvailabilityEnum.friends,
                        createdBy: {
                            $in: [...(authReq.user?.friends || []), authReq.user?._id],
                        },
                    },
                    {
                        availability: post_interface_1.postAvailabilityEnum.onlyMe,
                        createdBy: authReq.user?._id,
                    },
                    {
                        tags: { $in: authReq.user?._id },
                    },
                ],
            },
            page,
            size,
        });
        return (0, success_response_1.successResponse)({ res, data: posts });
    };
    toggleLike = async (req, res) => {
        const authReq = req;
        const { postId } = req.params;
        const userId = new mongoose_1.Types.ObjectId(authReq.user._id);
        const post = await this.PostModel.findOne({
            filter: { _id: postId },
        });
        if (!post) {
            throw new error_response_1.AppError("Post not found", 404);
        }
        let message;
        if (post.like.includes(userId)) {
            await this.PostModel.updateOne({
                filter: { _id: postId },
                update: { $pull: { like: userId } },
            });
            message = "Post unliked ❌";
        }
        else {
            await this.PostModel.updateOne({
                filter: { _id: postId },
                update: { $push: { like: userId } },
            });
            message = "Post liked ❤️";
        }
        if (post.like.length) {
            (0, gateWay_1.getIo)()
                .to(gateWay_1.connectedSockets.get(post.createdBy.toString()))
                .emit("likePost", { postId, userId: authReq.user?._id });
        }
        return (0, success_response_1.successResponse)({
            res,
            message,
            data: { postId, userId },
        });
    };
    freezePost = async (req, res) => {
        const authReq = req;
        const { postId } = authReq.params;
        const freezedPost = await this.PostModel.findOneAndUpdate({
            filter: {
                _id: postId,
                createdBy: authReq.user?._id,
                freezedAt: { $exists: false },
            },
            update: {
                $set: {
                    freezedAt: Date.now(),
                    freezedBy: authReq.user?._id,
                },
            },
        });
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({
                res,
                message: "post deleted successfully ✅",
                data: freezedPost,
            })
            : (0, success_response_1.successResponse)({ res });
    };
    deletePost = async (req, res) => {
        const authReq = req;
        const { postId } = authReq.params;
        await this.CommentModel.deleteMany({ filter: { postId } });
        const deletedPost = await this.PostModel.deleteOne({
            filter: {
                _id: postId,
                createdBy: authReq.user?._id,
                freezedAt: { $exists: true },
            },
        });
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({
                res,
                message: "post deleted successfully ✅",
                data: deletedPost,
            })
            : (0, success_response_1.successResponse)({ res });
    };
    getPost = async (req, res) => {
        const authReq = req;
        const { postId } = authReq.params;
        const post = await this.PostModel.findOne({
            filter: {
                _id: postId,
                freezedAt: { $exists: false },
                $or: [
                    { availability: post_interface_1.postAvailabilityEnum.public },
                    {
                        availability: post_interface_1.postAvailabilityEnum.friends,
                        createdBy: {
                            $in: [...(authReq.user?.friends || []), authReq.user?._id],
                        },
                    },
                    {
                        availability: post_interface_1.postAvailabilityEnum.onlyMe,
                        createdBy: authReq.user?._id,
                    },
                    { tags: { $in: [authReq.user?._id] } },
                    { createdBy: authReq.user?._id },
                ],
            },
        });
        if (!post) {
            throw new error_response_1.AppError("you do not have permission to see this post", 404);
        }
        const comments = await this.CommentModel.find({
            filter: {
                postId: postId,
                freezedAt: { $exists: false },
            },
        });
        return (0, success_response_1.successResponse)({ res, data: { post, comments } });
    };
}
exports.default = new PostService();
