import { Router } from "express";
import authService from "./auth.service";
import * as validators from "./auth.validation";
import { validation } from "../../middlewares/validation.middleware";
import { authentication } from "../../middlewares/authentication.middleware";

const router = Router();

router.post("/signup", validation(validators.signup), authService.signup);
router.patch(
  "/confirm-email",
  validation(validators.confirmEmail),
  authService.confirmEmail
);

router.post(
  "/signup-gmail",
  validation(validators.signupWithGmail),
  authService.signupWithGmail
);
router.post(
  "/login-gmail",
  validation(validators.signupWithGmail),
  authService.loginWithGmail
);

router.post("/login", validation(validators.login), authService.login);
router.post(
  "/login-with-2stepVerification",
  authentication(),
  validation(validators.twoStepVerificationOtp),
  authService.loginWithTwoStepVerification
);

router.patch(
  "/send-forgot-code",
  validation(validators.sendForgotPasswordCode),
  authService.sendForgotCode
);
router.patch(
  "/verify-forgot-code",
  validation(validators.verifyForgotPassword),
  authService.verifyForgotPassword
);
router.patch(
  "/reset-forgot-code",
  validation(validators.resetForgotPassword),
  authService.resetForgotPassword
);

export default router;
