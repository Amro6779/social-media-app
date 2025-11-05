import { z } from "zod";
import { generalFields } from "../../middlewares/validation.middleware";
import { fileValidators } from "../../cloudinary/cloud.multer";

export const getChat = {
  params: z.strictObject({
    userId: generalFields.id,
  }),
};
export const getChattingGroup = {
  params: z.strictObject({
    groupId: generalFields.id,
  }),
};

export const createChattingGroup = {
  body: z
    .strictObject({
      participants: z.array(generalFields.id).min(1).max(50),
      group: z.string().min(2).max(500),
      attachment: generalFields.file(fileValidators.image).optional(),
    })
    .superRefine((data, ctx) => {
      if (
        data.participants?.length &&
        data.participants.length !== [...new Set(data.participants)].length
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["participants"],
          message: "some of tagged users are duplicated",
        });
      }
    }),
};

export const createMessage = z.strictObject({
  content: z.string().min(1).max(500),
  createdBy: generalFields.id,
});

