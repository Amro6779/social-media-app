"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailTemplate = void 0;
const emailTemplate = ({ otp, title = "confirm-code" }) => {
    return `<!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>${title}</title>
      </head>
      <body style="margin:0; padding:0; background-color:#f0f4f8; font-family:Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f0f4f8">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; border-radius:8px; overflow:hidden;">
                
                <!-- Header -->
                <tr>
                  <td align="center" style="background-color:#3f51b5; padding: 20px;">
                    <img src="https://res.cloudinary.com/ddajommsw/image/upload/v1670702280/Group_35052_icaysu.png" width="80" alt="Logo" style="display:block;" />
                  </td>
                </tr>
    
                <!-- Main Content -->
                <tr>
                  <td align="center" style="padding: 30px 40px;">
                    <h1 style="font-size: 24px; color: #333333; margin: 0;">${title}</h1>
                      <h2>Activation code is :::: ${otp}</h2>
                    </a>
                  </td>
                </tr>
    
                <!-- Footer -->
                <tr>
                  <td align="center" bgcolor="#f7f7f7" style="padding: 20px;">
                    <h3 style="font-size: 18px; color:#333333; margin:0 0 10px;">Stay in Touch</h3>
                    <table cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="center" style="padding: 0 5px;">
                          <a href="${process.env.facebookLink}">
                            <img src="https://res.cloudinary.com/ddajommsw/image/upload/v1670703402/Group35062_erj5dx.png" width="32" alt="Facebook" style="display:block;">
                          </a>
                        </td>
                        <td align="center" style="padding: 0 5px;">
                          <a href="${process.env.instegram}">
                            <img src="https://res.cloudinary.com/ddajommsw/image/upload/v1670703402/Group35063_zottpo.png" width="32" alt="Instagram" style="display:block;">
                          </a>
                        </td>
                        <td align="center" style="padding: 0 5px;">
                          <a href="${process.env.twitterLink}">
                            <img src="https://res.cloudinary.com/ddajommsw/image/upload/v1670703402/Group_35064_i8qtfd.png" width="32" alt="Twitter" style="display:block;">
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="color:#888888; font-size:14px; margin-top:15px;">© 2025 All rights reserved.</p>
                  </td>
                </tr>
    
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
    `;
};
exports.emailTemplate = emailTemplate;
