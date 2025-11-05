"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tagNotificationTemplate = void 0;
const tagNotificationTemplate = ({ taggerName, taggerProfilePicture, postContent, postUrl, taggedUserName, isCommentTag = false, commentContent, }) => {
    const profilePicture = taggerProfilePicture || 'https://res.cloudinary.com/ddajommsw/image/upload/v1670702280/Group_35052_icaysu.png';
    return `<!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>You've been tagged!</title>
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
                  <td style="padding: 30px 40px;">
                    <!-- Greeting -->
                    <h1 style="font-size: 24px; color: #333333; margin: 0 0 20px 0; text-align: center;">You've been tagged!</h1>
                    
                    <!-- Notification Content -->
                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8f9fa; border-radius:8px; padding:20px; margin-bottom:25px;">
                      <tr>
                        <td width="60" style="vertical-align:top;">
                          <img src="${profilePicture}" width="50" height="50" alt="${taggerName}" style="border-radius:50%; display:block;" />
                        </td>
                        <td style="vertical-align:top; padding-left:15px;">
                          <p style="margin:0 0 10px 0; font-size:16px; color:#333333;">
                            Hi <strong>${taggedUserName}</strong>,
                          </p>
                          <p style="margin:0 0 15px 0; font-size:16px; color:#333333;">
                            <strong style="color:#3f51b5;">${taggerName}</strong> tagged you in ${isCommentTag ? 'a comment on' : ''} a post.
                          </p>
                          
                          <!-- Post Preview -->
                          <div style="background-color:#f0f2f5; padding:15px; border-radius:8px; border-left:3px solid #3f51b5; margin:15px 0;">
                            <p style="margin:0; font-style:italic; color:#606770; font-size:14px;">
                              "${postContent.length > 150 ? postContent.substring(0, 150) + '...' : postContent}"
                            </p>
                            
                            ${isCommentTag && commentContent ? `
                            <div style="background-color:#e4e6ea; padding:12px; border-radius:6px; margin-top:10px;">
                              <p style="margin:0; font-size:13px; color:#333;">
                                <strong>Comment:</strong> "${commentContent.length > 100 ? commentContent.substring(0, 100) + '...' : commentContent}"
                              </p>
                            </div>
                            ` : ''}
                          </div>
                          
                          <!-- CTA Button -->
                          <div style="text-align:center; margin:25px 0;">
                            <a href="${postUrl}" style="display:inline-block; background-color:#3f51b5; color:white; padding:12px 30px; text-decoration:none; border-radius:6px; font-weight:bold; font-size:16px;">
                              View ${isCommentTag ? 'Comment' : 'Post'}
                            </a>
                          </div>
                        </td>
                      </tr>
                    </table>
                    
                    <p style="text-align:center; color:#606770; font-size:14px; margin:20px 0;">
                      Don't miss out on the conversation! Click the button above to see what's happening.
                    </p>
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
                    <p style="color:#888888; font-size:12px; margin-top:10px;">
                      <a href="${process.env.FRONTEND_URL}/settings/notifications" style="color:#888888; text-decoration:none;">Manage notification settings</a>
                    </p>
                  </td>
                </tr>
    
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>`;
};
exports.tagNotificationTemplate = tagNotificationTemplate;
