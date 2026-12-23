// The GoCruze icon, the same drawing as public/favicon.svg.
// `className` sets the size, e.g. "size-9".
export default function LogoMark({ className = "size-9" }) {
  return <img src="/favicon.svg?v=3" alt="" className={className} width="64" height="64" />;
}
