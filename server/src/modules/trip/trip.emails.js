import { env } from "../../config/env.js";

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}
function date(d) {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function bookingRef(booking) {
  return String(booking._id).slice(-6).toUpperCase();
}

const lead = {
  pending: {
    subject: "We received your trip booking",
    line: "We have reserved your seats. Our team will contact you soon to confirm the booking.",
  },
  confirmed: {
    subject: "Your trip booking is confirmed",
    line: "Good news, your booking is confirmed. We will share the pickup details before the trip.",
  },
  cancelled: {
    subject: "Your trip booking was cancelled",
    line: "Your booking was cancelled and the seats were released. Please contact us if this is a mistake.",
  },
};

function textRow([label, value]) {
  return `${label}: ${value}`;
}

function htmlRow([label, value]) {
  return `<tr><td style="padding:8px 0;border-top:1px solid #e7e5e4;color:#78716c">${label}</td><td style="padding:8px 0;border-top:1px solid #e7e5e4;text-align:right;font-weight:bold">${esc(value)}</td></tr>`;
}

export function tripBookingMail(booking, trip) {
  const { subject, line } = lead[booking.status];

  let dayWord = "days";
  if (trip.days === 1) {
    dayWord = "day";
  }

  const rows = [
    ["Reference", bookingRef(booking)],
    ["Trip", trip.title],
    ["Date", `${date(trip.startDate)} · ${trip.days} ${dayWord}`],
    ["Members", booking.members],
    ["Total", `₹${booking.total.toLocaleString("en-IN")}`],
  ];
  const textRows = rows.map(textRow).join("\n");
  const htmlRows = rows.map(htmlRow).join("");

  return {
    subject: `${subject} (${bookingRef(booking)})`,
    text: `Hi ${booking.name},\n\n${line}\n\n${textRows}\n\n— ${env.MAIL_FROM_NAME}`,
    html: `
<div style="font-family:Arial,sans-serif;background:#f5f5f4;padding:32px 0">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:32px">
    <p style="margin:0 0 12px;color:#1c1917">Hi ${esc(booking.name)},</p>
    <p style="margin:0 0 20px;color:#292524;line-height:1.6;font-size:15px">${esc(line)}</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;color:#292524">
      ${htmlRows}
    </table>
    <p style="margin:24px 0 0;color:#78716c;font-size:13px">— ${esc(env.MAIL_FROM_NAME)}</p>
  </div>
</div>`,
  };
}
