// Title at the top of every admin list page. `children` are the buttons on the right.
export default function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[1.85rem] leading-tight text-stone-900 sm:text-[2.6rem]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-base text-stone-600">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5 *:grow sm:shrink-0 sm:*:grow-0">{children}</div>}
    </div>
  );
}
