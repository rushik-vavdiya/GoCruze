// App name and text shown across the site. Set VITE_APP_NAME in client/.env
export const APP_NAME = import.meta.env.VITE_APP_NAME || "My App";

// Where the live updates (Socket.IO) connect. Vercel cannot pass such a connection on, so the live website goes straight to the server.
// On your own computer it is the same address, because Vite passes it on. VITE_LIVE_SERVER in client/.env changes it.
export const LIVE_SERVER = import.meta.env.VITE_LIVE_SERVER ?? (import.meta.env.PROD ? "https://gocruze.onrender.com" : "");

// Home page copy. Replace with your product's words.
export const APP_HEADLINE = "A calm, secure home for your account.";
export const APP_INTRO =
  "Sign up in a minute, verify your email, and manage your profile, password and devices in one place.";

// Contact details shown in the footer and on the Contact page. Replace with real ones.
export const CONTACT = {
  email: "support@example.com",
  phone: "+91 80000 00000",
  address: "12 MG Road, Bengaluru, Karnataka 560001",
  hours: "Mon–Sun, 7 am – 10 pm",
};
