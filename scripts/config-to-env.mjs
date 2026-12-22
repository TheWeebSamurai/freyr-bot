// Turns the old config.js into .env. Run it yourself: npm run config-to-env
// Prints setting names only, never values, and refuses to overwrite an existing .env.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, ".env");
if (fs.existsSync(target)) {
    console.error(".env already exists; move it away first.");
    process.exit(1);
}

const mod = await import(pathToFileURL(path.resolve(root, "config.js")).href);
const config = { ...mod, ...(mod.default ?? {}) };
delete config.default;

const lines = [];
const skipped = [];
for (const [key, value] of Object.entries(config)) {
    const text = Array.isArray(value) ? value.join(",") : String(value ?? "");
    const quote = ['"', "'", "`"].find((q) => !text.includes(q));
    if (!quote || (value && typeof value === "object" && !Array.isArray(value))) skipped.push(key);
    else lines.push(`${key.toUpperCase()}=${quote}${text}${quote}`);
}
fs.writeFileSync(target, lines.join("\n") + "\n", { mode: 0o600 });
console.log(`Wrote ${lines.length} settings to .env: ${lines.map((l) => l.split("=")[0]).join(", ")}`);
if (skipped.length) console.log(`Add these by hand: ${skipped.join(", ")}`);
console.log("Now add the ticket settings listed at the end of .env.example. config.js is no longer used.");
