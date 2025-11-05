import userService from "./user.service";
import { Router } from "express";
import { authentication } from "../../middlewares/authentication.middleware";
import {
  cloudFileUpload,
  fileValidators,
  storageEnum,
} from "../../cloudinary/cloud.multer";
import { validation } from "../../middlewares/validation.middleware";
import * as validators from "../user/user.validation";
import { TokenTypeEnum } from "../../utils/security/token.security";
import { chatRouter } from "../chat";

const router = Router();
router.use("/:userId/chat", chatRouter);

router.get("/profile", authentication(), userService.profile);
router.get(
  "/dashBoard",
  authentication(),
  userService.dashBoard
);

router.post(
  "/:userId/send-friend-request",
  authentication(),
  validation(validators.sendFriendRequest),
  userService.sendFriendRequest
);

router.post(
  "/:userId/unfriend",
  authentication(),
  validation(validators.unfriend),
  userService.unfriend
);

router.patch(
  "/accept-friend-request/:requestId",
  authentication(),
  validation(validators.acceptFriendRequest),
  userService.acceptFriendRequest
);

router.delete(
  "/delete-friend-request/:requestId",
  authentication(),
  validation(validators.deleteFriendRequest),
  userService.deleteFriendRequest
);

router.patch(
  "/:userId/change-role",
  authentication(),
  validation(validators.changeRole),
  userService.changeRole
);

router.post(
  "/logout",
  authentication(),
  validation(validators.logout),
  userService.logout
);
router.post(
  "/refresh-token",
  authentication(TokenTypeEnum.refresh),
  userService.refreshToken
);

router.patch(
  "/profile-image",
  authentication(),
  cloudFileUpload({
    validation: fileValidators.image,
    storageApproach: storageEnum.memory,
  }).single("image"),
  userService.profileImage
);

router.patch(
  "/upload-images",
  authentication(),
  cloudFileUpload({
    validation: fileValidators.image,
    storageApproach: storageEnum.memory,
  }).array("images"),
  userService.cloudUploadImages
);

router.delete(
  "{/:userId}/freeze-account",
  authentication(),
  validation(validators.freezeAccount),
  userService.freezeAccount
);

router.patch(
  "/:userId/restore-account",
  authentication(),
  validation(validators.restoreAccount),
  userService.restoreAccount
);

router.delete(
  "/:userId/hard-delete-account",
  authentication(),
  validation(validators.hardDeleteAccount),
  userService.hardDeleteAccount
);

router.patch(
  "/update-basic-info",
  authentication(),
  cloudFileUpload({ validation: fileValidators.image }).single("image"),
  validation(validators.updateBasicProfile),
  userService.updateBasicInfo
);

router.patch(
  "/update-password",
  authentication(),
  validation(validators.updatePassword),
  userService.updatePassword
);

router.patch(
  "/update-email",
  authentication(),
  validation(validators.updateEmail),
  userService.updateEmail
);

router.patch(
  "/change-email",
  authentication(),
  validation(validators.changeEmail),
  userService.changeEmail
);

router.patch(
  "./send-2-step-verification-otp",
  authentication(),
  userService.sendTwoStepVerificationOtp
);

router.patch(
  "./verify-2-step-verification-otp",
  authentication(),
  validation(validators.twoStepVerificationOtp),
  userService.verifyTwoStepVerificationOtp
);

router.patch(
  "/:userId/block-user",
  authentication(),
  validation(validators.blockUser),
  userService.blockUser
);

export default router;
