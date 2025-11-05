"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPosts = exports.freezePost = exports.updatePost = exports.createPost = void 0;
const zod_1 = __importDefault(require("zod"));
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const post_interface_1 = require("../../interfaces/post.interface");
const mongoose_1 = require("mongoose");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
exports.createPost = {
    body: zod_1.default
        .strictObject({
        content: zod_1.default.string().min(2).max(5000000).optional(),
        attachments: zod_1.default
            .array(validation_middleware_1.generalFields.file(cloud_multer_1.fileValidators.image))
            .max(2)
            .optional(),
        allowComments: zod_1.default.enum(post_interface_1.AllowCommentsEnum).default(post_interface_1.AllowCommentsEnum.allow),
        availability: zod_1.default
            .enum(post_interface_1.postAvailabilityEnum)
            .default(post_interface_1.postAvailabilityEnum.public),
        tags: zod_1.default.array(validation_middleware_1.generalFields.id).max(10).optional(),
    })
        .superRefine((data, ctx) => {
        if (!data.attachments?.length && !data.content) {
            ctx.addIssue({
                code: "custom",
                path: ["content"],
                message: "either add a content or attachment",
            });
        }
        if (data.tags?.length &&
            data.tags.length !== [...new Set(data.tags)].length) {
            ctx.addIssue({
                code: "custom",
                path: ["tags"],
                message: "some of tagged users are duplicated",
            });
        }
    }),
};
exports.updatePost = {
    params: zod_1.default.strictObject({
        postId: validation_middleware_1.generalFields.id,
    }),
    body: zod_1.default
        .strictObject({
        content: zod_1.default.string().min(2).max(5000000).optional(),
        allowComments: zod_1.default.enum(post_interface_1.AllowCommentsEnum).optional(),
        availability: zod_1.default.enum(post_interface_1.postAvailabilityEnum).optional(),
        attachments: zod_1.default
            .array(validation_middleware_1.generalFields.file(cloud_multer_1.fileValidators.image))
            .max(2)
            .optional(),
        removedAttachments: zod_1.default.array(zod_1.default.string()).max(3).optional(),
        tags: zod_1.default.array(validation_middleware_1.generalFields.id).max(10).optional(),
        removedTags: zod_1.default
            .array(zod_1.default.string().refine((val) => {
            return mongoose_1.Types.ObjectId.isValid(val);
        }, { error: "invalid objectId format" }))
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
        if (data.tags?.length &&
            data.tags.length !== [...new Set(data.tags)].length) {
            ctx.addIssue({
                code: "custom",
                path: ["tags"],
                message: "some of tagged users are duplicated",
            });
        }
        if (data.removedTags?.length &&
            data.removedTags.length !== [...new Set(data.removedTags)].length) {
            ctx.addIssue({
                code: "custom",
                path: ["removedTags"],
                message: "some of tagged users are duplicated",
            });
        }
    }),
};
exports.freezePost = {
    params: zod_1.default.strictObject({
        postId: validation_middleware_1.generalFields.id,
    }),
};
exports.getPosts = {
    params: zod_1.default.strictObject({
        postId: validation_middleware_1.generalFields.id,
    })
};
