import { readFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "assets/app-icon/icon-source.svg");
const svg = await readFile(source);

const outputs = [
  ["assets/app-icon/icon-source.png", 1024],
  ["public/icons/icon-192.png", 192],
  ["public/icons/icon-512.png", 512],
  ["public/icons/apple-touch-icon.png", 180],
  ["public/icons/favicon-32.png", 32],
];

for (const [relative, size] of outputs) {
  const target = join(root, relative);
  await mkdir(dirname(target), { recursive: true });
  await sharp(svg).resize(size, size).png().toFile(target);
  console.log(`generated ${relative} (${size}x${size})`);
}
