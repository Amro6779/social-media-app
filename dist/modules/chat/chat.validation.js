"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMessage = exports.createChattingGroup = exports.getChattingGroup = exports.getChat = void 0;
const zod_1 = require("zod");
const validation_middleware_1 = require("../../middlewares/validation.middleware");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
exports.getChat = {
    params: zod_1.z.strictObject({
        userId: validation_middleware_1.generalFields.id,
    }),
};
exports.getChattingGroup = {
    params: zod_1.z.strictObject({
        groupId: validation_middleware_1.generalFields.id,
    }),
};
exports.createChattingGroup = {
    body: zod_1.z
        .strictObject({
        participants: zod_1.z.array(validation_middleware_1.generalFields.id).min(1).max(50),
        group: zod_1.z.string().min(2).max(500),
        attachment: validation_middleware_1.generalFields.file(cloud_multer_1.fileValidators.image).optional(),
    })
        .superRefine((data, ctx) => {
        if (data.participants?.length &&
            data.participants.length !== [...new Set(data.participants)].length) {
            ctx.addIssue({
                code: "custom",
                path: ["participants"],
                message: "some of tagged users are duplicated",
            });
        }
    }),
};
exports.createMessage = zod_1.z.strictObject({
    content: zod_1.z.string().min(1).max(500),
    createdBy: validation_middleware_1.generalFields.id,
});
