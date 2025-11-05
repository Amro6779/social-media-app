import nodemailer from "nodemailer";

export const sendEmail = async ({
  from = process.env.USER_EMAIL || "",
  to = [],
  cc = [],
  bcc = [],
  subject = "",
  text = "",
  html = ""
}: {
  from: string;
  to: Array<string>;
  cc?: Array<string>;
  bcc?: Array<string>;
  subject: string;
  text: string;
  html: string;
}) => {
    const transporter = nodemailer.createTransport({
        service : "gmail",
        auth : { user: process.env.USER_EMAIL, pass: process.env.USER_PASSWORD }
    })

    const mailOptions = {
        from : `social media app ${from}`,
        to,
        cc,
        bcc,
        subject,
        text,
        html,
    }

    return await transporter.sendMail(mailOptions)
};
