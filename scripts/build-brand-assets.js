import fs from 'fs';
import path from 'path';
import { Resvg } from '@resvg/resvg-js';

// Clean vector representation of SS Super Market logo matching IMG-20260304-WA0000.jpg
export function getLogoSvg(isMaskable = false) {
  // If maskable, scale and center to fit within 80% safe zone
  const transform = isMaskable ? 'transform="translate(51.2, 51.2) scale(0.8)"' : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <!-- White Background -->
  <rect width="512" height="512" fill="#FFFFFF" rx="${isMaskable ? '0' : '0'}" />

  <g id="logo-root" ${transform}>
    <!-- Top Leaves -->
    <g id="leaves" transform="translate(256, 172)">
      <!-- Left Leaf -->
      <path d="M 0,-4 C -35,-12 -80,-42 -100,-88 C -55,-95 -12,-52 0,-4 Z" fill="#58B936" />
      <path d="M 0,-4 C -32,-30 -62,-54 -88,-74" stroke="#87E05E" stroke-width="4.5" stroke-linecap="round" fill="none" />

      <!-- Right Leaf -->
      <path d="M 0,-4 C 35,-12 80,-42 100,-88 C 55,-95 12,-52 0,-4 Z" fill="#4DA830" />
      <path d="M 0,-4 C 32,-30 62,-54 88,-74" stroke="#87E05E" stroke-width="4.5" stroke-linecap="round" fill="none" />
    </g>

    <!-- Supermarket Awning -->
    <g id="awning">
      <!-- Top Red Horizontal Bar -->
      <rect x="160" y="166" width="192" height="15" rx="7.5" fill="#E41C24" />

      <!-- Stripes with rounded scalloped bottoms -->
      <!-- Red 1 (Far Left) -->
      <path d="M 166 181 L 180 234 C 180 248 148 252 144 236 L 140 181 Z" fill="#E41C24" />
      <!-- White 2 -->
      <path d="M 180 181 L 198 234 C 198 248 178 248 178 234 L 166 181 Z" fill="#F0F3F5" />
      <!-- Red 3 -->
      <path d="M 198 181 L 217 235 C 217 250 197 250 197 235 L 180 181 Z" fill="#E41C24" />
      <!-- White 4 -->
      <path d="M 217 181 L 237 236 C 237 251 216 251 216 236 L 198 181 Z" fill="#F0F3F5" />
      <!-- Red 5 (Center) -->
      <path d="M 237 181 L 256 236 C 256 252 236 252 236 236 L 217 181 Z" fill="#E41C24" />
      <path d="M 256 181 L 275 236 C 275 252 255 252 255 236 L 237 181 Z" fill="#E41C24" />
      <!-- White 6 -->
      <path d="M 275 181 L 295 236 C 295 251 274 251 274 236 L 256 181 Z" fill="#F0F3F5" />
      <!-- Red 7 -->
      <path d="M 295 181 L 314 235 C 314 250 294 250 294 235 L 275 181 Z" fill="#E41C24" />
      <!-- White 8 -->
      <path d="M 314 181 L 332 234 C 332 248 313 248 313 234 L 295 181 Z" fill="#F0F3F5" />
      <!-- Red 9 (Far Right) -->
      <path d="M 332 181 L 346 234 C 346 248 368 248 372 234 L 352 181 Z" fill="#E41C24" />
    </g>

    <!-- Two Magenta Square Boxes with 'S' -->
    <g id="magenta-ss-boxes">
      <!-- Left Magenta Box -->
      <rect x="200" y="282" width="50" height="50" rx="4" fill="#E6007E" />
      <!-- Left 'S' -->
      <path d="M 234 294.5 C 232 291.5 228 290 223 290 C 216 290 211 293.5 211 298.5 C 211 303.5 215 305.5 220 307.5 C 227 310 235 312.5 235 319 C 235 325 229 329 221.5 329 C 214 329 209 325 207 320.5 L 213 318 C 214.5 321 217.5 323.5 221.5 323.5 C 225.5 323.5 228.5 321.5 228.5 318.5 C 228.5 314.5 224 312.5 218.5 310 C 212.5 307.5 205.5 304.5 205.5 298.5 C 205.5 292.5 211 285.5 223 285.5 C 229.5 285.5 234.5 288.5 237.5 293 L 234 294.5 Z" fill="#FFFFFF" />

      <!-- Right Magenta Box -->
      <rect x="262" y="282" width="50" height="50" rx="4" fill="#E6007E" />
      <!-- Right 'S' -->
      <path d="M 296 294.5 C 294 291.5 290 290 285 290 C 278 290 273 293.5 273 298.5 C 273 303.5 277 305.5 282 307.5 C 289 310 297 312.5 297 319 C 297 325 291 329 283.5 329 C 276 329 271 325 269 320.5 L 275 318 C 276.5 321 279.5 323.5 283.5 323.5 C 287.5 323.5 290.5 321.5 290.5 318.5 C 290.5 314.5 286 312.5 280.5 310 C 274.5 307.5 267.5 304.5 267.5 298.5 C 267.5 292.5 273 285.5 285 285.5 C 291.5 285.5 296.5 288.5 299.5 293 L 296 294.5 Z" fill="#FFFFFF" />
    </g>

    <!-- SUPER MARKET Bold Textured Typography -->
    <g id="super-market-text" transform="translate(256, 386)">
      <!-- Rendered with high-contrast sharp distressed aesthetic -->
      <text x="0" y="0" text-anchor="middle" font-family="'Impact', 'Arial Black', 'Trebuchet MS', sans-serif" font-weight="900" font-size="28" letter-spacing="4.5" fill="#111111">SUPER MARKET</text>
    </g>
  </g>
</svg>`;
}

async function generateAll() {
  const publicDir = path.resolve('public');
  const distDir = path.resolve('dist');

  console.log('Generating brand assets...');

  // Standard SVG
  const standardSvg = getLogoSvg(false);
  fs.writeFileSync(path.join(publicDir, 'ss-super-market-logo.svg'), standardSvg, 'utf8');

  // Maskable SVG (with safety padding)
  const maskableSvg = getLogoSvg(true);

  // Generate 512x512
  const resvg512 = new Resvg(standardSvg, { fitTo: { mode: 'width', value: 512 } });
  const png512 = resvg512.render().asPng();
  fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), png512);

  // Generate 192x192
  const resvg192 = new Resvg(standardSvg, { fitTo: { mode: 'width', value: 192 } });
  const png192 = resvg192.render().asPng();
  fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), png192);

  // Generate maskable 512x512
  const resvgMaskable = new Resvg(maskableSvg, { fitTo: { mode: 'width', value: 512 } });
  const pngMaskable = resvgMaskable.render().asPng();
  fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), pngMaskable);

  // Generate apple touch icon 180x180
  const resvgApple = new Resvg(standardSvg, { fitTo: { mode: 'width', value: 180 } });
  const pngApple = resvgApple.render().asPng();
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), pngApple);

  // If dist exists, copy over too
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'ss-super-market-logo.svg'), standardSvg, 'utf8');
    fs.writeFileSync(path.join(distDir, 'pwa-512x512.png'), png512);
    fs.writeFileSync(path.join(distDir, 'pwa-192x192.png'), png192);
    fs.writeFileSync(path.join(distDir, 'pwa-maskable-512x512.png'), pngMaskable);
    fs.writeFileSync(path.join(distDir, 'apple-touch-icon.png'), pngApple);
  }

  console.log('All brand icons generated successfully!');
}

generateAll().catch(err => {
  console.error('Error generating assets:', err);
  process.exit(1);
});
