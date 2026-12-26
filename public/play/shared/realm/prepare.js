// Paints the surfaces and shapes the land in a background worker, so the page never freezes.
// Browsers that cannot do that do the same work in small steps on the page.
import { noise, paintJobs } from "../../afterworld/paint.js";
import { shapeDepth, shapeLand } from "./shape.js";

async function work({ big, seg, trees, land, surfaces }, progress, turn) {
  const L = await import(land), jobs = paintJobs(big), out = {};
  for (let n = 0; n < surfaces.length; n++) {
    const s = jobs[surfaces[n]]();
    if (turn) await new Promise((r) => setTimeout(r));
    else for (const k in s) if (s[k]) s[k] = await createImageBitmap(s[k], { imageOrientation: "flipY" });
    out[surfaces[n]] = s; progress((n + 1) / surfaces.length);
  }
  return { surfaces: out, clouds: noise(256, 4, 6), land: shapeLand(seg, L), depth: shapeDepth(L), wild: L.wildTrees?.(trees) ?? [] };
}
if (typeof document === "undefined") self.onmessage = async (e) => {
  try {
    const out = await work(e.data, (p) => self.postMessage({ p }));
    self.postMessage({ out }, [...Object.values(out.surfaces).flatMap((s) => Object.values(s).filter(Boolean)), out.clouds.buffer, out.land.buffer, out.depth.buffer]);
  } catch (err) { self.postMessage({ failed: String(err) }); }
};
export async function prepare(options, progress) {
  try {
    if (typeof OffscreenCanvas === "undefined") throw new Error("no background drawing");
    return await new Promise((done, fail) => {
      const w = new Worker(new URL("./prepare.js", import.meta.url), { type: "module" });
      w.onerror = () => { w.terminate(); fail(new Error("worker did not start")); };
      w.onmessage = ({ data }) => { if (data.out) { w.terminate(); done(data.out); } else if (data.failed) { w.terminate(); fail(new Error(data.failed)); } else progress(data.p); };
      w.postMessage(options);
    });
  } catch (e) { console.info("Preparing on the page:", e.message); return work(options, progress, true); }
}
