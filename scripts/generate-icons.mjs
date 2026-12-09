#!/usr/bin/env node
import sharp from 'sharp';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PROJECT_ROOT = resolve(process.cwd());
const ICONS_DIR = join(PROJECT_ROOT, 'src-tauri', 'icons');
const SOURCE_SVG = join(PROJECT_ROOT, 'public', 'images', 'logo.svg');

mkdirSync(ICONS_DIR, { recursive: true });

const sizes = [16, 32, 48, 64, 128, 256, 512];

console.log('🎨 Generating icons from SVG using sharp...');

const svgBuffer = await sharp(SOURCE_SVG).png().toBuffer();

for (const size of sizes) {
    const pngPath = join(ICONS_DIR, `${size}x${size}.png`);
    await sharp(svgBuffer)
        .resize(size, size, { fit: 'fill' })
        .png()
        .toFile(pngPath);
    console.log(`  ✓ ${size}x${size}.png`);
}

const icnsPath = join(ICONS_DIR, 'icon.icns');
await sharp(svgBuffer)
    .resize(512, 512, { fit: 'fill' })
    .png()
    .toFile(icnsPath);
console.log('  ✓ icon.icns (PNG format, rename if needed)');

const icoPath = join(ICONS_DIR, 'icon.ico');
await sharp(svgBuffer)
    .resize(256, 256, { fit: 'fill' })
    .toFile(icoPath);
console.log('  ✓ icon.ico');

const nsisDir = join(PROJECT_ROOT, 'src-tauri', 'nsis');
mkdirSync(nsisDir, { recursive: true });

const headerBmp = join(nsisDir, 'nsis-header.bmp');
await sharp(svgBuffer)
    .resize(150, 57, { fit: 'fill' })
    .toFile(headerBmp);
console.log('  ✓ nsis-header.bmp');

const welcomeBmp = join(nsisDir, 'nsis-welcome.bmp');
await sharp(svgBuffer)
    .resize(164, 314, { fit: 'fill' })
    .toFile(welcomeBmp);
console.log('  ✓ nsis-welcome.bmp');

console.log('✅ Icon generation complete!');