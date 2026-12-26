// Paints the surfaces and shapes the land. Runs in a background worker so the page never freezes;
// old browsers without that ability do the same work in small steps on the page.
import { noise, paintJobs } from "./paint.js";
import { shapeDepth, shapeLand, wildTrees } from "./land.js";

async function work({ big, seg, trees }, progress, turn) {
  const jobs = paintJobs(big), names = Object.keys(jobs), surfaces = {};
  for (let n = 0; n < names.length; n++) {
    const s = jobs[names[n]]();
    if (turn) await new Promise((r) => setTimeout(r));
    else for (const k in s) if (s[k]) s[k] = await createImageBitmap(s[k], { imageOrientation: "flipY" });
    surfaces[names[n]] = s; progress((n + 1) / names.length);
  }
  return { surfaces, clouds: noise(256, 4, 6), land: shapeLand(seg), depth: shapeDepth(), wild: wildTrees(trees) };
}
const inWorker = typeof document === "undefined";
if (inWorker) self.onmessage = async (e) => {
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
  } catch (e) { console.info("Afterworld: preparing on the page,", e.message); return work(options, progress, true); }
}
