import { Router } from "express";
import { authentication } from "../../middlewares/authentication.middleware";
import { cloudFileUpload, fileValidators } from "../../cloudinary/cloud.multer";
import postService from "./post.service";
import { validation } from "../../middlewares/validation.middleware";
import * as validators from "../post/post.validation";
import { commentRouter } from "../comment";

const router = Router();
router.use("/:postId/comment", commentRouter);

router.get(
  "/list-post",
  authentication(),
  postService.listPost
);

router.post(
  "/create-post",
  authentication(),
  cloudFileUpload({
    validation: fileValidators.image,
  }).array("attachments", 3),
  validation(validators.createPost),
  postService.createPost
);

router.patch(
  "/:postId/update-post",
  authentication(),
  cloudFileUpload({
    validation: fileValidators.image,
  }).array("attachments", 3),
  validation(validators.updatePost),
  postService.updatePost
);

router.patch(
  "/:postId/like",
  authentication(),
  postService.toggleLike
);

router.patch(
  "/:postId/freeze-post",
  authentication(),
  validation(validators.freezePost),
  postService.freezePost
);
router.patch(
  "/delete-post",
  authentication(),
  validation(validators.freezePost),
  postService.deletePost
);

router.get(
  "/:postId/get-post",
  authentication(),
  validation(validators.getPosts),
  postService.getPost,
);

export default router;
