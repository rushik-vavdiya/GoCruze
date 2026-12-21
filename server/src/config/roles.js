// ============================================================
//  ALL ROLE NAMES LIVE HERE. Change a value once, it changes everywhere.
//  Example: a shop project -> DRIVER: "seller"
//           a clinic       -> DRIVER: "doctor"
//  Also change the same value in client/src/config/roles.js.
//  Already have users with the old name? Run:
//    npm run rename-role -- <old> <new>
// ============================================================
export const ROLES = {
  USER: "user",
  DRIVER: "driver",
  ADMIN: "admin",
};

export const ROLE_LIST = Object.values(ROLES);

// Roles a visitor can pick on the sign-up form. Drivers apply after sign-up and an admin approves them.
export const SIGNUP_ROLES = [ROLES.USER];
