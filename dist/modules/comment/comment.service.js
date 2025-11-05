"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const success_response_1 = require("../../utils/response/success.response");
const mongoose_1 = require("mongoose");
const post_repository_1 = require("../../DB/repository/post.repository");
const post_model_1 = require("../../DB/models/postsModel/post.model");
const comment_repository_1 = require("../../DB/repository/comment.repository");
const comment_model_1 = require("../../DB/models/commentsModel/comment.model");
const user_repository_1 = require("../../DB/repository/user.repository");
const User_model_1 = require("../../DB/models/userModel/User.model");
const post_interface_1 = require("../../interfaces/post.interface");
const error_response_1 = require("../../utils/response/error.response");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
class CommentService {
    PostModel = new post_repository_1.PostRepository(post_model_1.PostModel);
    CommentModel = new comment_repository_1.CommentRepository(comment_model_1.CommentModel);
    UserModel = new user_repository_1.UserRepository(User_model_1.UserModel);
    constructor() { }
    createComment = async (req, res) => {
        const authReq = req;
        const { postId } = req.params;
        const post = await this.PostModel.findOne({
            filter: {
                _id: postId,
                allowComments: post_interface_1.AllowCommentsEnum.allow,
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
        });
        if (!post) {
            throw new error_response_1.AppError("no matching Post", 404);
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
                path: `users/${authReq.user?._id}/post/${post.assetFolderId}/comment`,
            });
        }
        const [comment] = (await this.CommentModel.create({
            data: [
                {
                    ...authReq.body,
                    attachments,
                    createdBy: authReq.user?._id,
                    postId,
                },
            ],
        })) || [];
        if (!comment) {
            if (attachments.length) {
                await (0, cloud_multer_1.deleteResources)({
                    public_id: attachments.map((file) => file.public_id),
                });
            }
            throw new error_response_1.AppError("failed to create this comment", 400);
        }
        return (0, success_response_1.successResponse)({ res, statusCode: 201 });
    };
    createReplyOnComment = async (req, res) => {
        const authReq = req;
        const { postId, commentId } = req.params;
        const comment = await this.CommentModel.findOne({
            filter: {
                _id: commentId,
            },
            options: {
                populate: [
                    {
                        path: "postId",
                        match: {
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
                    },
                ],
            },
        });
        if (!comment || !postId) {
            throw new error_response_1.AppError("no matching Post", 404);
        }
        const post = comment.postId;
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
                path: `users/${authReq.user?._id}/post/${post.assetFolderId}/comment`,
            });
        }
        const [reply] = (await this.CommentModel.create({
            data: [
                {
                    ...authReq.body,
                    attachments,
                    createdBy: authReq.user?._id,
                    postId,
                    commentId,
                },
            ],
        })) || [];
        if (!reply) {
            if (attachments.length) {
                await (0, cloud_multer_1.deleteResources)({
                    public_id: attachments.map((file) => file.public_id),
                });
            }
            throw new error_response_1.AppError("failed to create this comment", 400);
        }
        return (0, success_response_1.successResponse)({ res, statusCode: 201 });
    };
    updateComment = async (req, res) => {
        const authReq = req;
        const { postId, commentId } = authReq.params;
        const post = await this.PostModel.findOne({
            filter: { _id: postId, createdBy: authReq.user?._id },
        });
        const comment = (await this.CommentModel.findOne({
            filter: { _id: commentId, createdBy: authReq.user?._id },
        }));
        if (!comment || !post) {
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
        const updatedComment = await this.CommentModel.findOneAndUpdate({
            filter: { _id: commentId },
            update: [
                {
                    $set: {
                        content: authReq.body.content,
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
        if (!updatedComment) {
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
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({ res, data: updatedComment })
            : (0, success_response_1.successResponse)({ res });
    };
    freezeComment = async (req, res) => {
        const authReq = req;
        const { postId, CommentId } = authReq.params;
        if (!CommentId || !postId) {
            throw new error_response_1.AppError("could not find the post", 404);
        }
        const freezedComment = await this.CommentModel.findOneAndUpdate({
            filter: {
                _id: CommentId,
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
                data: freezedComment,
            })
            : (0, success_response_1.successResponse)({ res });
    };
    deleteComment = async (req, res) => {
        const authReq = req;
        const { postId, CommentId } = authReq.params;
        if (!CommentId || !postId) {
            throw new error_response_1.AppError("could not find the post", 404);
        }
        const deletedComment = await this.CommentModel.deleteOne({
            filter: {
                _id: CommentId,
                createdBy: authReq.user?._id,
                freezedAt: { $exists: true },
            },
        });
        return process.env.MOOD === "development"
            ? (0, success_response_1.successResponse)({
                res,
                message: "post deleted successfully ✅",
                data: deletedComment,
            })
            : (0, success_response_1.successResponse)({ res });
    };
    getComment = async (req, res) => {
        const authReq = req;
        const { postId, commentId } = authReq.params;
        if (!postId || commentId) {
            throw new error_response_1.AppError("please choose a post and a comment", 400);
        }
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
                ],
            },
        });
        if (!post) {
            throw new error_response_1.AppError("you don't have permission to view it", 404);
        }
        const comment = await this.CommentModel.findOne({
            filter: {
                _id: commentId,
                postId: postId,
                freezedAt: { $exists: false },
            },
        });
        if (!comment) {
            throw new error_response_1.AppError("could not find this comment", 404);
        }
        return (0, success_response_1.successResponse)({ res, data: comment });
    };
    getReplyOnComment = async (req, res) => {
        const authReq = req;
        const { postId, commentId } = req.params;
        if (!postId || !commentId) {
            throw new error_response_1.AppError("please choose a post and a comment", 400);
        }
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
                ],
            },
        });
        if (!post) {
            throw new error_response_1.AppError("you don't have permission to view this post", 403);
        }
        const comment = await this.CommentModel.findOne({
            filter: {
                _id: commentId,
                postId: postId,
                freezedAt: { $exists: false },
            },
        });
        if (!comment) {
            throw new error_response_1.AppError("could not find this comment", 404);
        }
        const replies = await this.CommentModel.find({
            filter: {
                commentId,
                postId: postId,
                freezedAt: { $exists: false },
            },
        });
        return (0, success_response_1.successResponse)({
            res,
            data: { comment, replies, repliesCount: replies.length },
        });
    };
}
exports.default = new CommentService();
