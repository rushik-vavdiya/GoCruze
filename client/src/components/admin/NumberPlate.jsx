import { formatPlate } from "../../utils/plate.js";

const sizes = {
  sm: "text-[11px] px-1.5 py-0.5",
  lg: "text-lg px-3 py-1.5",
};

export default function NumberPlate({ value, size = "sm" }) {
  return (
    <span className="inline-flex items-stretch overflow-hidden rounded border-[1.5px] border-stone-900 bg-white font-mono leading-none">
      <span className="flex items-center bg-blue-800 px-1 text-[8px] font-bold tracking-wider text-white">IND</span>
      <span className={`font-bold tracking-wider whitespace-nowrap text-stone-900 ${sizes[size]}`}>
        {value ? formatPlate(value) : "KA 01 AB 1234"}
      </span>
    </span>
  );
}
