import { env } from "../../config/env.js";

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const nl2br = (text) => escapeHtml(text).replace(/\r?\n/g, "<br>");

// Email an admin sends back to a visitor, with their original message quoted below.
export const replyMail = ({ name, body, subject, original }) => ({
  subject,
  text: `Hi ${name},\n\n${body}\n\n— ${env.MAIL_FROM_NAME}\n\n----\nYour message:\n${original}`,
  html: `
<div style="font-family:Arial,sans-serif;background:#f5f5f4;padding:32px 0">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:32px">
    <p style="margin:0 0 16px;color:#1c1917">Hi ${escapeHtml(name)},</p>
    <div style="color:#292524;line-height:1.6;font-size:15px">${nl2br(body)}</div>
    <p style="margin:24px 0 0;color:#78716c;font-size:13px">— ${escapeHtml(env.MAIL_FROM_NAME)}</p>
    <div style="margin-top:28px;border-left:3px solid #fbbf24;padding-left:14px;color:#78716c;font-size:13px;line-height:1.5">
      <p style="margin:0 0 6px;font-weight:bold">Your message</p>
      ${nl2br(original)}
    </div>
  </div>
</div>`,
});
