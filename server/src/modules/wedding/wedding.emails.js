import { env } from "../../config/env.js";

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}
function rupees(n) {
  return `₹${n.toLocaleString("en-IN")}`;
}
function date(d) {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function weddingRef(booking) {
  return String(booking._id).slice(-6).toUpperCase();
}

const lead = {
  pending: {
    subject: "We received your wedding booking request",
    line: "Thank you for your request. Our team will check the date and contact you with the final price. Nothing is charged until then.",
  },
  confirmed: {
    subject: "Your wedding booking is confirmed",
    line: "Good news, your booking is confirmed.",
  },
  cancelled: {
    subject: "Your wedding booking was cancelled",
    line: "Your booking was cancelled. Please contact us if this is a mistake.",
  },
};

function textRow([label, value]) {
  return `${label}: ${value}`;
}

function htmlRow([label, value]) {
  return `<tr><td style="padding:8px 0;border-top:1px solid #e7e5e4;color:#78716c">${label}</td><td style="padding:8px 0;border-top:1px solid #e7e5e4;text-align:right;font-weight:bold">${esc(value)}</td></tr>`;
}

function detailRows(booking) {
  let packageLabel = "Convoy package";
  let placeLabel = "Pickup point";
  let countLabel = "Days";
  if (booking.kind === "helicopter") {
    packageLabel = "Helicopter package";
    placeLabel = "Venue";
    countLabel = "Passengers";
  }

  const rows = [
    ["Reference", weddingRef(booking)],
    [packageLabel, booking.package],
    ["Date", date(booking.date)],
    ["City", booking.city],
    [placeLabel, booking.place],
    [countLabel, booking.count],
  ];
  if (booking.status === "confirmed" && booking.finalPrice !== null) {
    rows.push(
      ["Final price", rupees(booking.finalPrice)],
      ["Paid", rupees(booking.paid)],
      ["Left to pay", rupees(Math.max(0, booking.finalPrice - booking.paid))]
    );
  }
  return rows;
}

export function weddingMail(booking) {
  const { subject, line } = lead[booking.status];
  const rows = detailRows(booking);
  const textRows = rows.map(textRow).join("\n");
  const htmlRows = rows.map(htmlRow).join("");

  return {
    subject: `${subject} (${weddingRef(booking)})`,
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
