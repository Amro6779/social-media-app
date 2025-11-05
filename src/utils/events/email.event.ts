import EventEmitter from "node:events";
import { emailTemplate } from "../email/email.template";
import { sendEmail } from "../email/sendEmail";

export const emailEvent = new EventEmitter();

emailEvent.on(
  "sendConfirmEmail",
  async ({
    email,
    subject = "confirm-Email",
    otp = "",
  }: {
    email: string;
    subject?: string;
    otp: string;
  }) => {
    const html = emailTemplate({ otp });
    await sendEmail({
      from: `social-media-app <mr487680@gmail.com>`,
      to: [email],
      subject,
      text: "code for confirming email",
      html,
    }).catch((err) => {
        console.log("failed to send email") , err;
    });
  }
);


emailEvent.on(
  "resetPassword",
  async ({
    email,
    subject = " reset password",
    otp = "",
  }: {
    email: string;
    subject?: string;
    otp: string;
  }) => {
    const html = emailTemplate({ otp });
    await sendEmail({
      from: `social-media-app <mr487680@gmail.com>`,
      to: [email],
      subject,
      text: "code for resetting password",
      html,
    }).catch((err) => {
        console.log("failed to send email") , err;
    });
  }
);

emailEvent.on(
  "sendTwoStepVerificationOtp",
  async ({
    email,
    subject = "sendTwoStepVerificationOtp",
    otp = "",
  }: {
    email: string;
    subject?: string;
    otp: string;
  }) => {
    const html = emailTemplate({ otp });
    await sendEmail({
      from: `social-media-app <mr487680@gmail.com>`,
      to: [email],
      subject,
      text: "code for enabling Two-Step-Verification email",
      html,
    }).catch((err) => {
        console.log("failed to send email") , err;
    });
  }
);


