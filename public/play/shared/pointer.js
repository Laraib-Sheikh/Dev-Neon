// Shows a new player the next thing to tap. find() gives null, or { text, el } for a button, or { text, at, id, go } for a place in the 3D world. go() moves the camera there when it is out of sight.
export function makePointer(find) {
  const hud = document.getElementById("hud"), panel = document.getElementById("panel"), ring = document.createElement("div"), tip = document.createElement("div"); ring.id = "ring"; tip.id = "tip"; tip.setAttribute("role", "status"); hud.append(ring, tip);
  let last = 0, now = null, el = null, shown = null;
  return () => {
    const t = performance.now(); if (t - last > 150) { last = t; now = find(); if (now && tip.textContent !== now.text) tip.textContent = now.text; if (now?.el && now.el !== el) now.el.scrollIntoView({ block: "nearest", inline: "center" }); el = now?.el ?? null; }
    let x, y, w = 58, h = 58, ok = !!now && !document.body.classList.contains("riding");
    if (ok && now.el) { const r = now.el.getBoundingClientRect(); ok = r.width > 0; w = r.width + 8; h = r.height + 8; x = r.left + r.width / 2; y = r.top + r.height / 2; }
    else if (ok) { const p = now.at(); ok = panel.hidden; if (ok && now.go && now.id !== shown) { shown = now.id; if (!p || p.x < 70 || p.x > innerWidth - 70 || p.y < 150 || p.y > innerHeight - 130) now.go(); } ok &&= !!p; if (ok) { x = Math.min(innerWidth - 40, Math.max(40, p.x)); y = Math.min(innerHeight - 140, Math.max(170, p.y)); } }
    ring.hidden = tip.hidden = !ok; if (!ok) return;
    ring.style.cssText = `width:${w}px;height:${h}px;left:${x - w / 2}px;top:${y - h / 2}px;border-radius:${now.el ? 12 : 40}px`;
    const wide = tip.offsetWidth, tall = tip.offsetHeight, above = y - h / 2 - tall - 14 > 8; tip.className = above ? "above" : "below";
    const left = Math.min(innerWidth - wide - 8, Math.max(8, x - wide / 2)); tip.style.left = `${left}px`; tip.style.top = `${above ? y - h / 2 - tall - 14 : y + h / 2 + 14}px`; tip.style.setProperty("--at", `${Math.min(wide - 16, Math.max(16, x - left))}px`);
  };
}
