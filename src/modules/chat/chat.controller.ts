import { Router } from "express";
import { authentication } from "../../middlewares/authentication.middleware";
import * as validators from "./chat.validation";
import { validation } from "../../middlewares/validation.middleware";
import { ChatService } from "./chat.service";
import { cloudFileUpload, fileValidators } from "../../cloudinary/cloud.multer";

const chatService = new ChatService();
const router = Router({ mergeParams: true });

router.get(
  "/get-chat",
  authentication(),
  validation(validators.getChat),
  chatService.getChat
);
router.post(
  "/group",
  authentication(),
  cloudFileUpload({ validation: fileValidators.image }).single("attachment"),
  validation(validators.createChattingGroup),
  chatService.createChattingGroup
);
router.get(
  "/:groupId/group",
  authentication(),
  validation(validators.getChattingGroup),
  chatService.getChattingGroup
);

export default router;
