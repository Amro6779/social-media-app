"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailEvent = void 0;
const node_events_1 = __importDefault(require("node:events"));
const email_template_1 = require("../email/email.template");
const sendEmail_1 = require("../email/sendEmail");
exports.emailEvent = new node_events_1.default();
exports.emailEvent.on("sendConfirmEmail", async ({ email, subject = "confirm-Email", otp = "", }) => {
    const html = (0, email_template_1.emailTemplate)({ otp });
    await (0, sendEmail_1.sendEmail)({
        from: `social-media-app <mr487680@gmail.com>`,
        to: [email],
        subject,
        text: "code for confirming email",
        html,
    }).catch((err) => {
        console.log("failed to send email"), err;
    });
});
exports.emailEvent.on("resetPassword", async ({ email, subject = " reset password", otp = "", }) => {
    const html = (0, email_template_1.emailTemplate)({ otp });
    await (0, sendEmail_1.sendEmail)({
        from: `social-media-app <mr487680@gmail.com>`,
        to: [email],
        subject,
        text: "code for resetting password",
        html,
    }).catch((err) => {
        console.log("failed to send email"), err;
    });
});
exports.emailEvent.on("sendTwoStepVerificationOtp", async ({ email, subject = "sendTwoStepVerificationOtp", otp = "", }) => {
    const html = (0, email_template_1.emailTemplate)({ otp });
    await (0, sendEmail_1.sendEmail)({
        from: `social-media-app <mr487680@gmail.com>`,
        to: [email],
        subject,
        text: "code for enabling Two-Step-Verification email",
        html,
    }).catch((err) => {
        console.log("failed to send email"), err;
    });
});
