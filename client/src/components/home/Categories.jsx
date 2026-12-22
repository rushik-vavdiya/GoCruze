import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import * as carApi from "../../api/car.api.js";
import { categories as sampleCategories } from "../../data/cars.js";
import { carImage, categoryImages } from "../../data/images.js";
import Skeleton from "../ui/Skeleton.jsx";
import { imageUrl } from "../../utils/image.js";
import SectionHeading from "./SectionHeading.jsx";

const fallbackImages = [
  carImage("1519641471654-76ce0107ad1b", 700),
  carImage("1503376780353-7e6692767b70", 700),
  carImage("1552519507-da3b142c6e3d", 700),
  carImage("1560958089-b8a1929cea89", 700),
];

// Category tiles from the server. Each tile opens the car list filtered by that category.
export default function Categories() {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([carApi.getCategories(), carApi.getCars()])
      .then(([categoryResult, carResult]) => {
        const cars = carResult.items;
        const categories = categoryResult.items
          .filter((category) => category.active !== false && !category.parentId)
          .map((category, index) => {
            const childIds = categoryResult.items
              .filter((item) => {
                const parent = item.parentId && typeof item.parentId === "object" ? item.parentId._id : item.parentId;
                return parent === category._id;
              })
              .map((item) => item._id);
            const inCategory = cars.filter((car) => {
              const id = car.categoryId && typeof car.categoryId === "object" ? car.categoryId._id : car.categoryId;
              return id === category._id || childIds.includes(id);
            });
            const photo = inCategory.find((car) => car.images?.[0]?.url)?.images[0].url;
            const styleImage = category.image?.url || categoryImages[category.slug] || categoryImages[category.name.toLowerCase()];
            const sample = sampleCategories.find((item) => item.label.toLowerCase() === category.name.toLowerCase());
            return {
              id: category._id,
              name: category.name,
              count: inCategory.length,
              image: styleImage || photo || sample?.image || fallbackImages[index % fallbackImages.length],
              to: `/cars?category=${category._id}`,
            };
          })
          .sort((a, b) => b.count - a.count)
          .slice(0, 6);
        setItems(categories);
      })
      .catch(() => setFailed(true));
  }, []);

  const tiles = failed
    ? sampleCategories.map((item) => ({ id: item.label, name: item.label, count: item.count, image: categoryImages[item.label.toLowerCase()] || item.image, to: `/cars?search=${encodeURIComponent(item.label)}` }))
    : items;

  if (tiles && tiles.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1700px] px-5 py-14 sm:px-8 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading eyebrow="Categories" title="A car for every kind of trip" />
        <Link
          to="/cars"
          className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-stone-200 bg-white px-5 text-sm font-medium text-stone-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-900 hover:bg-stone-900 hover:text-white hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        >
          See all cars <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {!tiles
          ? [1, 2, 3, 4, 5, 6].map((n) => <Skeleton key={n} className="aspect-[4/5] rounded-3xl lg:aspect-[4/3]" />)
          : tiles.map((tile) => (
              <Link
                key={tile.id}
                to={tile.to}
                className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-3xl bg-stone-800 p-4 text-white shadow-[0_12px_32px_-20px_rgba(28,25,23,0.5)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_50px_-24px_rgba(28,25,23,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:p-6 lg:aspect-[4/3]"
              >
                <img
                  src={imageUrl(tile.image, 1000)}
                  alt={`${tile.name} cars`}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950/85 via-stone-950/10 to-stone-950/10" />
                <span className="absolute top-3 left-3 inline-flex items-center rounded-full border border-white/30 bg-white/85 px-2.5 py-1 text-xs font-medium text-stone-800 shadow-sm backdrop-blur-md sm:top-5 sm:left-5">
                  {tile.count} {tile.count === 1 ? "car" : "cars"}
                </span>
                <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/20 backdrop-blur transition duration-300 group-hover:rotate-45 group-hover:bg-amber-400 group-hover:text-stone-900 sm:top-5 sm:right-5 sm:size-11">
                  <ArrowUpRight className="size-4 sm:size-5" aria-hidden="true" />
                </span>
                <p className="font-display text-3xl leading-tight break-words sm:text-4xl">{tile.name}</p>
                <span className="mt-2 block h-0.5 w-8 rounded-full bg-amber-400 transition-all duration-300 group-hover:w-16" aria-hidden="true" />
              </Link>
            ))}
      </div>
    </section>
  );
}
