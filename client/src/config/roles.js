// ============================================================
//  ALL ROLE NAMES LIVE HERE. Change them once, the whole site follows.
//  Keep the values the same as server/src/config/roles.js.
//  Example: a shop project -> DRIVER: "seller", label "Seller"
// ============================================================
export const ROLES = {
  USER: "user",
  DRIVER: "driver",
  ADMIN: "admin",
};

// What the site shows for each role (badge = Tailwind classes, home = page after login)
export const ROLE_INFO = {
  [ROLES.USER]: {
    label: "User",
    signupText: "For personal use",
    badge: "border-stone-300 text-stone-600",
    home: "/profile",
  },
  [ROLES.DRIVER]: {
    label: "Driver",
    signupText: "To drive for us",
    badge: "border-amber-300 bg-amber-50 text-amber-800",
    home: "/profile",
  },
  [ROLES.ADMIN]: {
    label: "Admin",
    badge: "border-stone-900 bg-stone-900 text-stone-50",
    home: "/admin",
  },
};

export const ROLE_LIST = Object.values(ROLES);

// Roles a visitor can pick on the sign-up form. Drivers apply after sign-up and an admin approves them.
export const SIGNUP_ROLES = [ROLES.USER];

export const roleLabel = (role) => ROLE_INFO[role]?.label || role;
