// Turns the pictures from paint.js into three.js textures, and draws a few small ones.
import * as THREE from "three";

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const span = (a, b) => a + rnd() * (b - a);

function texture(source, srgb) {
  const t = new THREE.CanvasTexture(source);
  t.flipY = !(typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap); // the worker has already flipped these
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function surfaceMaps({ colour, normal, finish, light }) {
  const shine = texture(finish);
  return { map: texture(colour, true), normalMap: texture(normal), roughnessMap: shine, metalnessMap: shine, metalness: 1, roughness: 1, ...(light && { emissiveMap: texture(light, true) }) };
}

// A spray of leaves on a clear background, used many times to build each tree
export function leafTexture(needles) {
  const S = 256, el = document.createElement("canvas"); el.width = el.height = S;
  const c = el.getContext("2d");
  for (let n = 0; n < (needles ? 900 : 230); n++) {
    const r = Math.sqrt(rnd()) * S * 0.44, a = rnd() * 6.283, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * (needles ? 0.6 : 1), k = span(0.55, 1.1);
    c.save(); c.translate(x, y); c.rotate(needles ? span(0.9, 2.2) : span(0, 6.3));
    c.fillStyle = needles ? `rgb(${72 * k},${92 * k},${62 * k})` : `rgb(${104 * k},${124 * k},${56 * k})`;
    c.beginPath(); needles ? c.ellipse(0, 0, 15, 2, 0, 0, 7) : c.ellipse(0, 0, 11, 5.5, 0, 0, 7); c.fill(); c.restore();
  }
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function softDot() {
  const el = document.createElement("canvas"); el.width = el.height = 64;
  const c = el.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(el);
}
