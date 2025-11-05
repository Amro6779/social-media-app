import { Router } from "express";
import { authentication } from "../../middlewares/authentication.middleware";
import { cloudFileUpload, fileValidators } from "../../cloudinary/cloud.multer";
import commentService from "./comment.service";
import { validation } from "../../middlewares/validation.middleware";
import * as validators from "./comment.validation";

const router = Router({ mergeParams: true });

router.post(
  "/create-comment",
  authentication(),
  cloudFileUpload({ validation: fileValidators.image }).array("attachments", 2),
  validation(validators.createComment),
  commentService.createComment
);

router.post(
  "/:commentId/reply",
  authentication(),
  cloudFileUpload({ validation: fileValidators.image }).array("attachments", 2),
  validation(validators.createReplyOnComment),
  commentService.createReplyOnComment
);

router.patch(
  "/:commentId/update-comment",
  authentication(),
  cloudFileUpload({ validation: fileValidators.image }).array("attachments", 2),
  validation(validators.updateComment),
  commentService.updateComment
);

router.patch(
  "/freeze-comment",
  authentication(),
  validation(validators.freezeComment),
  commentService.freezeComment
);

router.patch(
  "/delete-comment",
  authentication(),
  validation(validators.freezeComment),
  commentService.deleteComment
);

router.get(
  "/:commentId/get-comment",
  authentication(),
  validation(validators.getComment),
  commentService.getComment
);

router.get(
  "/:commentId/replies",
  authentication(),
  validation(validators.getComment),
  commentService.getReplyOnComment
);

export default router;
