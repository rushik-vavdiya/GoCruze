import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const name = (process.argv[2] || "").trim().toLowerCase();

if (!/^[a-z][a-z0-9-]*$/.test(name)) {
  console.error("Usage: npm run new-module -- <name>   (e.g. product, blog-post)");
  process.exit(1);
}

const camel = name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const Pascal = camel[0].toUpperCase() + camel.slice(1);
const Label = name.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
let plural = `${name}s`;
if (name.endsWith("s")) {
  plural = name;
} else if (name.endsWith("y")) {
  plural = `${name.slice(0, -1)}ies`;
}

const moduleDir = path.join(serverDir, "src", "modules", name);
if (fs.existsSync(moduleDir)) {
  console.error(`Module "${name}" already exists: ${moduleDir}`);
  process.exit(1);
}

const files = {
  [`${name}.model.js`]: `import mongoose from "mongoose";

// Your fields
const ${camel}Schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },

    // Creator
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

${camel}Schema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const ${Pascal} = mongoose.model("${Pascal}", ${camel}Schema);
`,

  [`${name}.validation.js`]: `import { z } from "zod";

// Match model
export const create${Pascal}Schema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().max(2000).optional(),
});

export const update${Pascal}Schema = create${Pascal}Schema
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });
`,

  [`${name}.service.js`]: `import { ApiError } from "../../utils/ApiError.js";
import { ${Pascal} } from "./${name}.model.js";

export async function list(ownerId, query) {
  const page = Math.max(1, Number.parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit) || 10));
  const filter = { owner: ownerId };

  const [items, total] = await Promise.all([
    ${Pascal}.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ${Pascal}.countDocuments(filter),
  ]);
  return { items, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
}

async function findOwn(ownerId, id) {
  const item = await ${Pascal}.findOne({ _id: id, owner: ownerId });
  if (!item) {
    throw new ApiError(404, "${Label} not found");
  }
  return item;
}

export function getOne(ownerId, id) {
  return findOwn(ownerId, id);
}

export function create(ownerId, data) {
  return ${Pascal}.create({ ...data, owner: ownerId });
}

export async function update(ownerId, id, data) {
  const item = await findOwn(ownerId, id);
  Object.assign(item, data);
  await item.save();
  return item;
}

export async function remove(ownerId, id) {
  const item = await findOwn(ownerId, id);
  await item.deleteOne();
}
`,

  [`${name}.controller.js`]: `import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as ${camel}Service from "./${name}.service.js";

export const list = asyncHandler(async (req, res) => {
  const data = await ${camel}Service.list(req.user._id, req.query);
  sendResponse(res, 200, "${Label} list", data);
});

export const getOne = asyncHandler(async (req, res) => {
  const item = await ${camel}Service.getOne(req.user._id, req.params.id);
  sendResponse(res, 200, "${Label}", { item });
});

export const create = asyncHandler(async (req, res) => {
  const item = await ${camel}Service.create(req.user._id, req.body);
  sendResponse(res, 201, "${Label} created", { item });
});

export const update = asyncHandler(async (req, res) => {
  const item = await ${camel}Service.update(req.user._id, req.params.id, req.body);
  sendResponse(res, 200, "${Label} updated", { item });
});

export const remove = asyncHandler(async (req, res) => {
  await ${camel}Service.remove(req.user._id, req.params.id);
  sendResponse(res, 200, "${Label} deleted");
});
`,

  [`${name}.routes.js`]: `import { Router } from "express";
import * as ${camel} from "./${name}.controller.js";
import { create${Pascal}Schema, update${Pascal}Schema } from "./${name}.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { protect } from "../../middlewares/auth.middleware.js";
// Roles: allowRoles

const router = Router();

router.use(protect); // Login needed

router.get("/", ${camel}.list);
router.get("/:id", ${camel}.getOne);
router.post("/", validate(create${Pascal}Schema), ${camel}.create);
router.patch("/:id", validate(update${Pascal}Schema), ${camel}.update);
router.delete("/:id", ${camel}.remove);

export default router;
`,
};

fs.mkdirSync(moduleDir, { recursive: true });
for (const [file, content] of Object.entries(files)) {
  fs.writeFileSync(path.join(moduleDir, file), content);
}

const routesFile = path.join(serverDir, "src", "routes", "v1.routes.js");
let routes = fs.readFileSync(routesFile, "utf8");
const importMarker = "// new-module: imports";
const routeMarker = "// new-module: routes";

if (routes.includes(importMarker) && routes.includes(routeMarker)) {
  routes = routes
    .replace(
      importMarker,
      `import ${camel}Routes from "../modules/${name}/${name}.routes.js";\n${importMarker}`
    )
    .replace(routeMarker, `router.use("/${plural}", ${camel}Routes);\n${routeMarker}`);
  fs.writeFileSync(routesFile, routes);
  console.log(`Registered /api/v1/${plural} in src/routes/v1.routes.js`);
} else {
  console.log("Markers not found in v1.routes.js — add these lines yourself:");
  console.log(`  import ${camel}Routes from "../modules/${name}/${name}.routes.js";`);
  console.log(`  router.use("/${plural}", ${camel}Routes);`);
}

console.log(`Created src/modules/${name}/ (model, validation, service, controller, routes)`);
console.log(`Next: change the fields in ${name}.model.js and ${name}.validation.js`);
console.log(`Client page: npm run new-page -- ${name}`);
