import { Link } from "react-router-dom";
import Spinner from "../Spinner.jsx";

// Button styles. `variant`: primary, accent, secondary, danger, ghost. `size`: sm, md, lg.
const variants = {
  primary: "border-stone-900 bg-stone-900 text-white hover:border-amber-400 hover:bg-amber-400 hover:text-stone-900",
  accent: "border-amber-400 bg-amber-400 text-stone-900 hover:border-stone-900 hover:bg-stone-900 hover:text-white",
  secondary: "border-stone-900 bg-white text-stone-900 hover:bg-stone-900 hover:text-white",
  danger: "border-red-700 bg-white text-red-700 hover:bg-red-700 hover:text-white",
  ghost: "border-transparent text-stone-700 hover:bg-stone-200/70 hover:text-stone-900",
};

const sizes = {
  sm: "min-h-11 px-3.5 text-[15px]",
  md: "min-h-12 px-5 text-sm",
  lg: "min-h-13 px-6 text-base",
};

// Button with loading state. Pass `loading` to show a spinner and disable it. Pass `to` to make it a link that looks the same.
export default function Button({ children, variant = "primary", size = "md", loading = false, className = "", type = "button", to, ...props }) {
  const look = `inline-flex items-center justify-center gap-2 rounded-[10px] border-2 pt-0.5 font-bold whitespace-nowrap transition-colors
    disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`;
  if (to) return <Link to={to} className={look} {...props}>{children}</Link>;
  return (
    <button type={type} aria-busy={loading || undefined} className={look} {...props} disabled={loading || props.disabled}>
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}
