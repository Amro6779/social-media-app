import z from "zod";
import { generalFields } from "../../middlewares/validation.middleware";
import {
  AllowCommentsEnum,
  LikeActionEnum,
  postAvailabilityEnum,
} from "../../interfaces/post.interface";
import { Types } from "mongoose";
import { fileValidators } from "../../cloudinary/cloud.multer";

export const createPost = {
  body: z
    .strictObject({
      content: z.string().min(2).max(5000000).optional(),
      attachments: z
        .array(generalFields.file(fileValidators.image))
        .max(2)
        .optional(),
      allowComments: z.enum(AllowCommentsEnum).default(AllowCommentsEnum.allow),
      availability: z
        .enum(postAvailabilityEnum)
        .default(postAvailabilityEnum.public),

      tags: z.array(generalFields.id).max(10).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.attachments?.length && !data.content) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "either add a content or attachment",
        });
      }

      if (
        data.tags?.length &&
        data.tags.length !== [...new Set(data.tags)].length
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["tags"],
          message: "some of tagged users are duplicated",
        });
      }
    }),
};

export const updatePost = {
  params: z.strictObject({
    postId: generalFields.id,
  }),
  body: z
    .strictObject({
      content: z.string().min(2).max(5000000).optional(),
      allowComments: z.enum(AllowCommentsEnum).optional(),
      availability: z.enum(postAvailabilityEnum).optional(),

      attachments: z
        .array(generalFields.file(fileValidators.image))
        .max(2)
        .optional(),

      removedAttachments: z.array(z.string()).max(3).optional(),

      tags: z.array(generalFields.id).max(10).optional(),

      removedTags: z
        .array(
          z.string().refine(
            (val) => {
              return Types.ObjectId.isValid(val);
            },
            { error: "invalid objectId format" }
          )
        )
        .max(10)
        .optional(),
    })
    .superRefine((data, ctx) => {
      if (!Object.values(data).length) {
        ctx.addIssue({
          code: "custom",
          message: "must fill one field at least",
        });
      }

      if (!data.attachments?.length && !data.content) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "either add a content or attachment",
        });
      }

      if (
        data.tags?.length &&
        data.tags.length !== [...new Set(data.tags)].length
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["tags"],
          message: "some of tagged users are duplicated",
        });
      }

      if (
        data.removedTags?.length &&
        data.removedTags.length !== [...new Set(data.removedTags)].length
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["removedTags"],
          message: "some of tagged users are duplicated",
        });
      }
    }),
};

export const freezePost = {
  params: z.strictObject({
    postId: generalFields.id,
  }),
};

export const getPosts = {
  params: z.strictObject({
    postId: generalFields.id,
  }),
};

export const likeGqlPost = z.strictObject({
  postId: generalFields.id,
  action: z.enum(LikeActionEnum).default(LikeActionEnum.like),
});
