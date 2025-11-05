import type { Request, Response } from "express";
import { successResponse } from "../../utils/response/success.response";
import { Types } from "mongoose";
import { PostRepository } from "../../DB/repository/post.repository";
import { PostModel } from "../../DB/models/postsModel/post.model";
import { CommentRepository } from "../../DB/repository/comment.repository";
import { CommentModel } from "../../DB/models/commentsModel/comment.model";
import { UserRepository } from "../../DB/repository/user.repository";
import { UserModel } from "../../DB/models/userModel/User.model";
import {
  AllowCommentsEnum,
  IPost,
  postAvailabilityEnum,
} from "../../interfaces/post.interface";
import { IAuthUser } from "../../middlewares/authentication.middleware";
import { AppError } from "../../utils/response/error.response";
import { deleteResources, uploadFiles } from "../../cloudinary/cloud.multer";
import { UploadApiResponse } from "cloudinary";
import { IComment } from "../../interfaces/comment.interface";

class CommentService {
  private PostModel = new PostRepository(PostModel);
  private CommentModel = new CommentRepository(CommentModel);
  private UserModel = new UserRepository(UserModel);

  constructor() {}

  createComment = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { postId } = req.params as unknown as { postId: Types.ObjectId };
    const post = await this.PostModel.findOne({
      filter: {
        _id: postId,
        allowComments: AllowCommentsEnum.allow,
        $or: [
          {
            availability: postAvailabilityEnum.public,
          },
          {
            availability: postAvailabilityEnum.friends,
            createdBy: {
              $in: [...(authReq.user?.friends || []), authReq.user?._id],
            },
          },
          {
            availability: postAvailabilityEnum.onlyMe,
            createdBy: authReq.user?._id,
          },
          {
            tags: { $in: authReq.user?._id },
          },
        ],
      },
    });

    if (!post) {
      throw new AppError("no matching Post", 404);
    }

    if (
      authReq.body.tags?.length &&
      (
        await this.UserModel.find({
          filter: { _id: { $in: authReq.body.tags } },
        })
      ).length !== authReq.body.tags.length
    ) {
      throw new AppError("some of mentioned accounts dose not exist", 404);
    }

    let attachments: UploadApiResponse[] = [];
    if (authReq.files?.length) {
      attachments = await uploadFiles({
        files: authReq.files as Express.Multer.File[],
        path: `users/${authReq.user?._id}/post/${post.assetFolderId}/comment`,
      });
    }

    const [comment] =
      (await this.CommentModel.create({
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
        await deleteResources({
          public_id: attachments.map((file) => file.public_id),
        });
      }
      throw new AppError("failed to create this comment", 400);
    }

    return successResponse({ res, statusCode: 201 });
  };

  createReplyOnComment = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { postId, commentId } = req.params as unknown as {
      postId: Types.ObjectId;
      commentId: Types.ObjectId;
    };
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
                  availability: postAvailabilityEnum.public,
                },
                {
                  availability: postAvailabilityEnum.friends,
                  createdBy: {
                    $in: [...(authReq.user?.friends || []), authReq.user?._id],
                  },
                },
                {
                  availability: postAvailabilityEnum.onlyMe,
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
      throw new AppError("no matching Post", 404);
    }

    const post = comment.postId as IPost;

    if (
      authReq.body.tags?.length &&
      (
        await this.UserModel.find({
          filter: { _id: { $in: authReq.body.tags } },
        })
      ).length !== authReq.body.tags.length
    ) {
      throw new AppError("some of mentioned accounts dose not exist", 404);
    }

    let attachments: UploadApiResponse[] = [];
    if (authReq.files?.length) {
      attachments = await uploadFiles({
        files: authReq.files as Express.Multer.File[],
        path: `users/${authReq.user?._id}/post/${post.assetFolderId}/comment`,
      });
    }

    const [reply] =
      (await this.CommentModel.create({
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
        await deleteResources({
          public_id: attachments.map((file) => file.public_id),
        });
      }
      throw new AppError("failed to create this comment", 400);
    }

    return successResponse({ res, statusCode: 201 });
  };

  updateComment = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { postId, commentId } = authReq.params;
    const post = await this.PostModel.findOne({
      filter: { _id: postId, createdBy: authReq.user?._id },
    });

    const comment = (await this.CommentModel.findOne({
      filter: { _id: commentId, createdBy: authReq.user?._id },
    })) as unknown as IComment;

    if (!comment || !post) {
      throw new AppError("no matched posts", 404);
    }

    if (
      authReq.body.tags?.length &&
      (
        await this.UserModel.find({
          filter: { _id: { $in: authReq.body.tags } },
        })
      ).length !== authReq.body.tags.length
    ) {
      throw new AppError("some of mentioned accounts dose not exist", 404);
    }

    let attachments: UploadApiResponse[] = [];
    if (authReq.files?.length) {
      attachments = await uploadFiles({
        files: authReq.files as Express.Multer.File[],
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
                    "$attachments", // <<<==  field for comparison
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
                    "$tags", // <<<==  field for comparison
                    authReq.body.removedTags.map((tag: string) => {
                      return Types.ObjectId.createFromHexString(tag);
                    }) || [],
                  ],
                },
                authReq.body.tags.map((tag: string) => {
                  return Types.ObjectId.createFromHexString(tag);
                }) || [],
              ],
            },
          },
        },
      ],
    });

    if (!updatedComment) {
      if (attachments.length) {
        await deleteResources({
          public_id: attachments.map((file) => file.public_id),
        });
      }
      throw new AppError("failed to create this post", 400);
    } else {
      if (authReq.body.removedAttachments?.length) {
        await deleteResources({
          public_id: authReq.body.removedAttachments as string[],
        });
      }
    }
    return process.env.MOOD === "development"
      ? successResponse({ res, data: updatedComment })
      : successResponse({ res });
  };

  freezeComment = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

    const { postId, CommentId } = authReq.params;

    if (!CommentId || !postId) {
      throw new AppError("could not find the post", 404);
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
      ? successResponse({
          res,
          message: "post deleted successfully ✅",
          data: freezedComment,
        })
      : successResponse({ res });
  };

  deleteComment = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

    const { postId, CommentId } = authReq.params;

    if (!CommentId || !postId) {
      throw new AppError("could not find the post", 404);
    }

    const deletedComment = await this.CommentModel.deleteOne({
      filter: {
        _id: CommentId,
        createdBy: authReq.user?._id,
        freezedAt: { $exists: true },
      },
    });

    return process.env.MOOD === "development"
      ? successResponse({
          res,
          message: "post deleted successfully ✅",
          data: deletedComment,
        })
      : successResponse({ res });
  };

  getComment = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

    const { postId, commentId } = authReq.params;

    if (!postId || commentId) {
      throw new AppError("please choose a post and a comment", 400);
    }

    const post = await this.PostModel.findOne({
      filter: {
        _id: postId,
        freezedAt: { $exists: false },
        $or: [
          { availability: postAvailabilityEnum.public },
          {
            availability: postAvailabilityEnum.friends,
            createdBy: {
              $in: [...(authReq.user?.friends || []), authReq.user?._id],
            },
          },
          {
            availability: postAvailabilityEnum.onlyMe,
            createdBy: authReq.user?._id,
          },
          { tags: { $in: [authReq.user?._id] } },
        ],
      },
    });

    if (!post) {
      throw new AppError("you don't have permission to view it", 404);
    }

    const comment = await this.CommentModel.findOne({
      filter: {
        _id: commentId,
        postId: postId,
        freezedAt: { $exists: false },
      },
    });

    if (!comment) {
      throw new AppError("could not find this comment", 404);
    }

    return successResponse({ res, data: comment });
  };

  getReplyOnComment = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;

    const { postId, commentId } = req.params;

    if (!postId || !commentId) {
      throw new AppError("please choose a post and a comment", 400);
    }

    const post = await this.PostModel.findOne({
      filter: {
        _id: postId,
        freezedAt: { $exists: false },
        $or: [
          { availability: postAvailabilityEnum.public },
          {
            availability: postAvailabilityEnum.friends,
            createdBy: {
              $in: [...(authReq.user?.friends || []), authReq.user?._id],
            },
          },
          {
            availability: postAvailabilityEnum.onlyMe,
            createdBy: authReq.user?._id,
          },
          { tags: { $in: [authReq.user?._id] } },
        ],
      },
    });

    if (!post) {
      throw new AppError("you don't have permission to view this post", 403);
    }

    const comment = await this.CommentModel.findOne({
      filter: {
        _id: commentId,
        postId: postId,
        freezedAt: { $exists: false },
      },
    });

    if (!comment) {
      throw new AppError("could not find this comment", 404);
    }

    const replies = await this.CommentModel.find({
      filter: {
        commentId,
        postId: postId,
        freezedAt: { $exists: false },
      },
    });

    return successResponse({
      res,
      data: { comment, replies, repliesCount: replies.length },
    });
  };
}

export default new CommentService();
