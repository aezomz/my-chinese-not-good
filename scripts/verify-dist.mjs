import { access, readFile } from "node:fs/promises"
import { resolve, sep } from "node:path"

const distDirectory = resolve("dist")
const expectedBase = normalizeBase(process.env.EXPECTED_BASE)

function normalizeBase(value) {
  if (!value) throw new Error("EXPECTED_BASE is required (for example, /my-chinese-not-good/).")
  return `/${value.replace(/^\/+|\/+$/g, "")}${value === "/" ? "" : "/"}`
}

function assertInsideDist(path) {
  if (path !== distDirectory && !path.startsWith(`${distDirectory}${sep}`)) {
    throw new Error(`Referenced path escapes dist: ${path}`)
  }
}

async function assertFile(path, label) {
  assertInsideDist(path)
  try {
    await access(path)
  } catch {
    throw new Error(`${label} does not exist: ${path}`)
  }
}

const html = await readFile(resolve(distDirectory, "index.html"), "utf8")
const references = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
  .map((match) => match[1])
  .filter((reference) => reference.startsWith("/"))

if (references.length === 0) throw new Error("dist/index.html contains no local asset references.")

for (const reference of references) {
  if (!reference.startsWith(expectedBase)) {
    throw new Error(`Asset ${reference} is not beneath expected base ${expectedBase}.`)
  }
  const relativePath = reference.slice(expectedBase.length)
  await assertFile(resolve(distDirectory, relativePath), `Referenced asset ${reference}`)
}

const deckIndexPath = resolve(distDirectory, "decks/index.json")
await assertFile(deckIndexPath, "Bundled deck index")
const deckIndex = JSON.parse(await readFile(deckIndexPath, "utf8"))
if (!Array.isArray(deckIndex) || deckIndex.length !== 3 || !deckIndex.every((item) => typeof item === "string")) {
  throw new Error("Bundled deck index must list exactly three JSON files.")
}

for (const filename of deckIndex) {
  if (filename.includes("/") || filename.includes("\\") || !filename.endsWith(".json")) {
    throw new Error(`Invalid bundled deck filename: ${filename}`)
  }
  await assertFile(resolve(distDirectory, "decks", filename), `Bundled deck ${filename}`)
}

console.log(`Verified ${references.length} assets and ${deckIndex.length} decks beneath ${expectedBase}`)
