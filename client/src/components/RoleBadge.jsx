import { ROLE_INFO, roleLabel } from "../config/roles.js";

export default function RoleBadge({ role }) {
  return (
    <span
      className={`inline-flex h-5 items-center rounded-full border px-2 text-[11px] font-medium tracking-wide uppercase ${
        ROLE_INFO[role]?.badge || "border-stone-300 text-stone-600"
      }`}
    >
      {roleLabel(role)}
    </span>
  );
}
