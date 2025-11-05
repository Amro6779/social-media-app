import type { Request, Response } from "express";
import { successResponse } from "../../utils/response/success.response";
import { IAuthUser } from "../../middlewares/authentication.middleware";
import { AppError } from "../../utils/response/error.response";
import { PostRepository } from "../../DB/repository/post.repository";
import {
  HPostDocument,
  PostModel,
} from "../../DB/models/postsModel/post.model";
import { Types, UpdateQuery } from "mongoose";
import { UserRepository } from "../../DB/repository/user.repository";
import { HUserDocument, UserModel } from "../../DB/models/userModel/User.model";
import { v4 as uuid } from "uuid";
import { deleteResources, uploadFiles } from "../../cloudinary/cloud.multer";
import { UploadApiResponse } from "cloudinary";
import {
  LikeActionEnum,
  postAvailabilityEnum,
} from "../../interfaces/post.interface";
import { CommentModel } from "./../../DB/models/commentsModel/comment.model";
import { CommentRepository } from "../../DB/repository/comment.repository";
import { connectedSockets, getIo } from "../gateWay";
import { GraphQLError } from "graphql";
export const postAvailability = (user: HUserDocument) => {
  return [
    {
      availability: postAvailabilityEnum.public,
    },
    {
      availability: postAvailabilityEnum.friends,
      createdBy: {
        $in: [...(user?.friends || []), user?._id],
      },
    },
    {
      availability: postAvailabilityEnum.onlyMe,
      createdBy: user?._id,
    },
    {
      tags: { $in: user?._id },
    },
  ];
};

export class PostService {
  private PostModel = new PostRepository(PostModel);
  private UserModel = new UserRepository(UserModel);
  private CommentModel = new CommentRepository(CommentModel);
  constructor() {}

  createPost = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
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

    let assetFolderId: string = uuid();
    let attachments: UploadApiResponse[] = [];
    if (authReq.files?.length) {
      attachments = await uploadFiles({
        files: authReq.files as Express.Multer.File[],
        path: `users/${authReq.user?._id}/post/${assetFolderId}`,
      });
    }

    const [post] =
      (await this.PostModel.create({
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
        await deleteResources({
          public_id: attachments.map((file) => file.public_id),
        });
      }
      throw new AppError("failed to create this post", 400);
    }

    return process.env.MOOD === "development"
      ? successResponse({ res, statusCode: 201, data: post })
      : successResponse({ res, statusCode: 201 });
  };

  updatePost = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const post = await this.PostModel.findOne({
      filter: { _id: authReq.params.postId, createdBy: authReq.user?._id },
    });

    if (!post) {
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

    const updatedPost = await this.PostModel.findOneAndUpdate({
      filter: { _id: post._id },
      update: [
        {
          $set: {
            // __v:post.__v+1,
            content: authReq.body.content,
            allowComments: authReq.body.allowComments || post.allowComments,
            availability: authReq.body.availability || post.availability,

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

    if (!updatedPost) {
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
    return successResponse({ res });
  };

  listPost = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { page, size } = authReq.query as unknown as {
      page: number;
      size: number;
    };
    const posts = await this.PostModel.paginate({
      filter: {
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
      page,
      size,
    });

    return successResponse({ res, data: posts });
  };

  toggleLike = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { postId } = req.params;
    const userId = new Types.ObjectId(authReq.user._id);

    const post = await this.PostModel.findOne({
      filter: { _id: postId },
    });

    if (!post) {
      throw new AppError("Post not found", 404);
    }

    let message: string;

    if (post.like.includes(userId)) {
      await this.PostModel.updateOne({
        filter: { _id: postId },
        update: { $pull: { like: userId } },
      });
      message = "Post unliked ❌";
    } else {
      await this.PostModel.updateOne({
        filter: { _id: postId },
        update: { $push: { like: userId } },
      });
      message = "Post liked ❤️";
    }

    if (post.like.length) {
      getIo()
        .to(connectedSockets.get(post.createdBy.toString()) as string)
        .emit("likePost", { postId, userId: authReq.user?._id });
    }

    return process.env.MOOD === "development"
      ? successResponse({
          res,
          message,
          data: { postId, userId },
        })
      : successResponse({ res });
  };

  LikePost = async (req: Request, res: Response) => {
    const authReq = req as IAuthUser;
    const { postId } = authReq.params as { postId: string };
    const { action } = authReq.query;

    let update: UpdateQuery<HPostDocument> = {
      $addToSet: { likes: authReq.user?._id },
    };

    if (action === LikeActionEnum.unlike) {
      update = { $pull: { likes: authReq.user?._id } };
    }

    const post = await this.PostModel.findOneAndUpdate({
      filter: {
        _id: postId,
        $or: postAvailability(authReq.user as HUserDocument),
      },
      update,
    });

    if (!post) {
      throw new AppError("could not find this post", 404);
    }

    if (action !== LikeActionEnum.unlike) {
      getIo()
        .to(
          connectedSockets.get(post.createdBy.toString()) as unknown as string[]
        )
        .emit("LikePost", { postId, userId: authReq.user?._id });
    }

    return successResponse({ res });
  };

  freezePost = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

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
      ? successResponse({
          res,
          message: "post deleted successfully ✅",
          data: freezedPost,
        })
      : successResponse({ res });
  };

  deletePost = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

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
      ? successResponse({
          res,
          message: "post deleted successfully ✅",
          data: deletedPost,
        })
      : successResponse({ res });
  };

  getPost = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;

    const { postId } = authReq.params;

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
          { createdBy: authReq.user?._id },
        ],
      },
    });

    if (!post) {
      throw new AppError("you do not have permission to see this post", 404);
    }

    const comments = await this.CommentModel.find({
      filter: {
        postId: postId,
        freezedAt: { $exists: false },
      },
    });

    return successResponse({ res, data: { post, comments } });
  };

  //GQL

  getGraphQLPost = async (
    data: { postId: string },
    authUser: HUserDocument
  ): Promise<HPostDocument> => {
    console.log({ data, authUser });
    const post = await this.PostModel.findOne({
      filter: {
        _id: Types.ObjectId.createFromHexString(data.postId),
        $or: postAvailability(authUser),
      },
      options: {
        populate: [{ path: "createdBy" }],
      },
    });

    if (!post) {
      throw new GraphQLError("fail to find matching post result", {
        extensions: { statusCode: 404 },
      });
    }
    return post;
  };

  likeGraphPost = async (
    data: { postId: string; action: LikeActionEnum },
    authUser: HUserDocument
  ): Promise<HPostDocument> => {
    let update: UpdateQuery<HPostDocument> = {
      $addToSet: { likes: authUser._id },
    };

    if (data.action === LikeActionEnum.unlike) {
      update = { $pull: { likes: authUser._id } };
    }

    const post = await this.PostModel.findOneAndUpdate({
      filter: {
        _id: Types.ObjectId.createFromHexString(data.postId),
        $or: postAvailability(authUser as HUserDocument),
      },
      update,
    });

    if (!post) {
      throw new AppError("could not find this post", 404);
    }

    if (data.action !== LikeActionEnum.unlike) {
      getIo()
        .to(
          connectedSockets.get(post.createdBy.toString()) as unknown as string[]
        )
        .emit("LikePost", { postId: data.postId, userId: authUser._id });
    }

    return post;
  };
}

export default new PostService();
