/**
 * Icon Generation Script
 *
 * This script generates all required PWA icons from the base SVG favicon.
 * Requires: sharp (npm install sharp)
 *
 * Run: npx tsx scripts/generate-icons.ts
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = path.join(__dirname, "../public/icons");
const FAVICON_SVG = path.join(__dirname, "../public/favicon.svg");

const SIZES = [72, 96, 128, 144, 152, 192, 384, 512];

async function generateIcons() {
  // Check if sharp is installed
  let sharp;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    console.log("Sharp not installed. To generate icons, run:");
    console.log("  npm install sharp");
    console.log("  npm run generate-icons");
    console.log("");
    console.log("Alternatively, use an online tool like:");
    console.log("  https://realfavicongenerator.net/");
    return;
  }

  // Ensure icons directory exists
  if (!fs.existsSync(ICONS_DIR)) {
    fs.mkdirSync(ICONS_DIR, { recursive: true });
  }

  // Check if SVG exists
  if (!fs.existsSync(FAVICON_SVG)) {
    console.error("favicon.svg not found at:", FAVICON_SVG);
    return;
  }

  console.log("Generating icons...");

  for (const size of SIZES) {
    const outputPath = path.join(ICONS_DIR, `icon-${size}.png`);

    await sharp(FAVICON_SVG).resize(size, size).png().toFile(outputPath);

    console.log(`  Created: icon-${size}.png`);
  }

  // Generate Apple Touch Icon (180x180)
  await sharp(FAVICON_SVG)
    .resize(180, 180)
    .png()
    .toFile(path.join(ICONS_DIR, "apple-touch-icon.png"));
  console.log("  Created: apple-touch-icon.png");

  // Generate notification badge (72x72, simplified)
  await sharp(FAVICON_SVG).resize(72, 72).png().toFile(path.join(ICONS_DIR, "badge-72.png"));
  console.log("  Created: badge-72.png");

  console.log("\nIcon generation complete!");
}

generateIcons().catch(console.error);
