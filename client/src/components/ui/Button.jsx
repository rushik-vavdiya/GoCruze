import Spinner from "../Spinner.jsx";

// Button styles. `variant`: primary, accent, secondary, danger, ghost. `size`: sm, md, lg.
const variants = {
  primary: "bg-stone-900 text-stone-50 hover:bg-stone-700",
  accent: "bg-amber-400 text-stone-900 hover:bg-amber-300",
  secondary: "border border-stone-300 bg-white text-stone-900 hover:border-stone-400 hover:bg-stone-50",
  danger: "bg-red-700 text-white hover:bg-red-800",
  ghost: "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
};

const sizes = {
  sm: "h-11 px-3 text-[13px] lg:h-9",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-6 text-sm",
};

// Button with loading state. Pass `loading` to show a spinner and disable it.
export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={loading || props.disabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap
        transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500
        disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}
