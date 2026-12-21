// Creates a logged-in page + its API file, and adds the route and menu link.
// Usage (from the Auth folder):
//   npm run new-page -- product
// Makes src/api/product.api.js, src/pages/ProductsPage.jsx and the page /products.
// It talks to /api/v1/products, which `npm run new-module -- product` creates.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const name = (process.argv[2] || "").trim().toLowerCase();

if (!/^[a-z][a-z0-9-]*$/.test(name)) {
  console.error("Usage: npm run new-page -- <name>   (e.g. product, blog-post)");
  process.exit(1);
}

const camel = name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const Pascal = camel[0].toUpperCase() + camel.slice(1);
const plural = name.endsWith("s") ? name : name.endsWith("y") ? `${name.slice(0, -1)}ies` : `${name}s`;
const PluralPascal = plural
  .split("-")
  .map((w) => w[0].toUpperCase() + w.slice(1))
  .join("");
const title = plural.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

const apiFile = path.join(srcDir, "api", `${name}.api.js`);
const pageFile = path.join(srcDir, "pages", `${PluralPascal}Page.jsx`);
for (const file of [apiFile, pageFile]) {
  if (fs.existsSync(file)) {
    console.error(`Already exists: ${file}`);
    process.exit(1);
  }
}

fs.writeFileSync(
  apiFile,
  `import { api } from "./client.js";

// Server: /api/v1/${plural} (see server/src/modules/${name}/)
const data = (request) => request.then((res) => ({ ...res.data.data, message: res.data.message }));

export const get${PluralPascal} = (params) => data(api.get("/${plural}", { params }));
export const get${Pascal} = (id) => data(api.get(\`/${plural}/\${id}\`));
export const create${Pascal} = (body) => data(api.post("/${plural}", body));
export const update${Pascal} = (id, body) => data(api.patch(\`/${plural}/\${id}\`, body));
export const delete${Pascal} = (id) => data(api.delete(\`/${plural}/\${id}\`));
`
);

fs.writeFileSync(
  pageFile,
  `import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import Card from "../components/ui/Card.jsx";
import Input from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import Spinner from "../components/Spinner.jsx";
import { get${PluralPascal}, create${Pascal}, delete${Pascal} } from "../api/${name}.api.js";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";

const emptyForm = { title: "", description: "" };

export default function ${PluralPascal}Page() {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = () =>
    get${PluralPascal}()
      .then((result) => setItems(result.items))
      .catch((err) => toast.error(getErrorMessage(err)));

  useEffect(() => {
    load();
  }, []);

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setErrors({ title: "Title is required" });
    setSaving(true);
    try {
      const result = await create${Pascal}(form);
      toast.success(result.message);
      setForm(emptyForm);
      load();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this item?")) return;
    try {
      const result = await delete${Pascal}(id);
      toast.success(result.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-5 pt-12 pb-20 sm:px-8">
      <header>
        <h1 className="font-display text-5xl tracking-tight text-stone-900">${title}</h1>
        <p className="mt-3 text-sm text-stone-500">Add and manage your ${plural.replace(/-/g, " ")}.</p>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <Card title="Add new">
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Input label="Title" name="title" value={form.title} onChange={change} error={errors.title} />
            <Input
              label="Description"
              name="description"
              value={form.description}
              onChange={change}
              error={errors.description}
            />
            <Button type="submit" loading={saving} className="w-full">
              <Plus className="size-4" /> Add
            </Button>
          </form>
        </Card>

        <Card title="Your list" className="lg:col-span-2">
          {!items ? (
            <div className="flex justify-center py-8 text-stone-400">
              <Spinner />
            </div>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-500">Nothing here yet. Add your first one.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-900">{item.title}</p>
                    {item.description && <p className="text-sm text-stone-500">{item.description}</p>}
                  </div>
                  <button
                    onClick={() => remove(item.id)}
                    className="rounded-md p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-700"
                    aria-label="Delete"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
`
);

// Add the route (App.jsx) and the menu link (layouts/SiteLayout.jsx)
const addAtMarker = (file, marker, line) => {
  const full = path.join(srcDir, file);
  let text = fs.readFileSync(full, "utf8");
  const index = text.indexOf(marker);
  if (index === -1) {
    console.log(`Marker not found in ${file} — add this yourself:\n  ${line.trim()}`);
    return;
  }
  // Insert on the line above the marker, with the marker's indentation
  const lineStart = text.lastIndexOf("\n", index) + 1;
  const indent = text.slice(lineStart, index).match(/^\s*/)[0];
  text = text.slice(0, lineStart) + indent + line + "\n" + text.slice(lineStart);
  fs.writeFileSync(full, text);
};

addAtMarker("App.jsx", "// new-page: imports", `import ${PluralPascal}Page from "./pages/${PluralPascal}Page.jsx";`);
addAtMarker("App.jsx", "{/* new-page: routes", `<Route path="/${plural}" element={<${PluralPascal}Page />} />`);
addAtMarker("layouts/SiteLayout.jsx", "// new-page: links", `{ to: "/${plural}", label: "${title}" },`);

console.log(`Created src/api/${name}.api.js and src/pages/${PluralPascal}Page.jsx`);
console.log(`Added the page /${plural} to App.jsx and the menu`);
console.log(`Server API needed: npm run new-module -- ${name}`);
