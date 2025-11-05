"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getComment = exports.freezeComment = exports.updateComment = exports.createReplyOnComment = exports.createComment = void 0;
const zod_1 = __importDefault(require("zod"));
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
const mongoose_1 = require("mongoose");
exports.createComment = {
    params: zod_1.default.strictObject({
        postId: validation_middleware_1.generalFields.id,
    }),
    body: zod_1.default
        .strictObject({
        content: zod_1.default.string().min(2).max(5000000).optional(),
        attachments: zod_1.default
            .array(validation_middleware_1.generalFields.file(cloud_multer_1.fileValidators.image))
            .max(2)
            .optional(),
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
exports.createReplyOnComment = {
    params: exports.createComment.params.extend({
        commentId: validation_middleware_1.generalFields.id,
    }),
    body: exports.createComment.body,
};
exports.updateComment = {
    params: zod_1.default.strictObject({
        postId: validation_middleware_1.generalFields.id,
    }),
    body: zod_1.default
        .strictObject({
        content: zod_1.default.string().min(2).max(5000000).optional(),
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
exports.freezeComment = {
    params: zod_1.default.strictObject({
        postId: validation_middleware_1.generalFields.id,
        commentId: validation_middleware_1.generalFields.id,
    }),
};
exports.getComment = {
    params: zod_1.default.strictObject({
        postId: validation_middleware_1.generalFields.id,
        commentId: validation_middleware_1.generalFields.id,
    }),
};
