"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const sendEmail = async ({ from = process.env.USER_EMAIL || "", to = [], cc = [], bcc = [], subject = "", text = "", html = "" }) => {
    const transporter = nodemailer_1.default.createTransport({
        service: "gmail",
        auth: { user: process.env.USER_EMAIL, pass: process.env.USER_PASSWORD }
    });
    const mailOptions = {
        from: `social media app ${from}`,
        to,
        cc,
        bcc,
        subject,
        text,
        html,
    };
    return await transporter.sendMail(mailOptions);
};
exports.sendEmail = sendEmail;
