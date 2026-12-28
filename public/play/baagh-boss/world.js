// Everything that stands on the island: city, mansion, airport, trees, sea, sky and weather.
import * as THREE from "../shared/three-hd/three.module.min.js";
import { TAU, clamp, mix, smooth, rand, between, choose, noise, HILL, LOOKOUT, ISLET, PLACES, roads, heightAt, roadDistance, landGeometry, ribbon, solid, solids } from "./land.js";
import { bake, box, tube, cone, ball, pill, ring, loft, mesh, painted, shiny, gold, glass, sign, canvasTexture, carPaint, headLamp, tailLamp } from "./models.js";

const std = (more) => new THREE.MeshStandardMaterial(more);

export function buildWorld(scene, renderer, TOUCH) {
  const world = { gate: null, spots: {} };
  const put = (geometry, material, shadow = true) => { const m = mesh(geometry, material, shadow); scene.add(m); return m; };

  /* ---------- ground ---------- */
  const speckle = (w, h, base, spread, dots) => canvasTexture(w, h, (x) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < dots; i++) { const v = Math.random() < 0.5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},${Math.random() * spread})`; const s = 1 + Math.random() * 3; x.fillRect(Math.random() * w, Math.random() * h, s, s); }
  });
  const land = put(landGeometry(), std({ vertexColors: true, roughness: 0.95, map: speckle(512, 512, "#e9e9e9", 0.14, 26000) }), false);
  land.name = "land";

  const asphalt = (lines) => canvasTexture(256, 512, (x) => {
    x.fillStyle = "#46484c"; x.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 9000; i++) { const v = Math.random() < 0.5 ? 20 : 150; x.fillStyle = `rgba(${v},${v},${v},.13)`; x.fillRect(Math.random() * 256, Math.random() * 512, 2, 2); }
    lines(x);
  });
  const roadMaterial = (map, level, more) => std({ map, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -level, polygonOffsetUnits: -level * 2, ...more });
  const marked = roadMaterial(asphalt((x) => { x.fillStyle = "#f2efe6"; x.fillRect(125, 60, 6, 230); x.fillRect(9, 0, 5, 512); x.fillRect(242, 0, 5, 512); }), 3);
  const bare = roadMaterial(asphalt(() => {}), 5), walk = roadMaterial(canvasTexture(128, 256, (x) => {
    x.fillStyle = "#c9c3b6"; x.fillRect(0, 0, 128, 256); x.strokeStyle = "#a59e90"; x.lineWidth = 3;
    for (let i = 0; i < 4; i++) x.strokeRect(-2, i * 64, 132, 64);
  }), 1);
  const strip = roadMaterial(asphalt((x) => { x.fillStyle = "#f5f3ea"; x.fillRect(125, 60, 6, 260); x.fillRect(12, 0, 4, 512); x.fillRect(240, 0, 4, 512); }), 3);
  const track = roadMaterial(speckle(128, 256, "#a98a5f", 0.2, 5000), 2);
  let lift = 0.05;
  for (const r of Object.values(roads)) {
    if (r.id === "square" || r.id === "avenue" || r.id === "cross") for (const s of [-1, 1]) put(ribbon(r, 3, s * (r.w / 2 + 1.4), 0.03, 6), walk, false);
    put(ribbon(r, r.w, 0, (lift += 0.007), r.runway ? 40 : 14), r.dirt ? track : r.runway ? strip : marked, false);
  }
  // Plain tarmac where roads meet, so the painted lines do not cross.
  for (const [x, z, s] of [[0, -110, 9], [0, -40, 8], [0, 38, 8], [0, 120, 8], [0, 199, 9], [-80, 38, 8], [80, 38, 8], [-186, 30, 9], [186, 20, 9], [-170, -100, 8], [160, -98, 8]]) {
    const g = new THREE.CircleGeometry(s, 28).rotateX(-Math.PI / 2).translate(x, 0, z), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)) + 0.13);
    put(g, bare, false);
  }
  const slab = (x, z, w, d, material = bare, up = 0.09) => { const m = put(new THREE.PlaneGeometry(w, d, 4, 4).rotateX(-Math.PI / 2), material, false); m.position.set(x, heightAt(x, z) + up, z); return m; };

  /* ---------- buildings ---------- */
  // Walls with windows. One tile of the picture is 14 metres of wall.
  const windows = [], panes = (x, lit) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      windows[j * 4 + i] ??= Math.random() < 0.55;
      const X = i * 128 + 22, Y = j * 128 + 26;
      if (lit) { x.fillStyle = windows[j * 4 + i] ? choose(["#ffdf9a", "#ffd07a", "#fff0cf"]) : "#0a0c10"; x.fillRect(X, Y, 84, 76); x.fillStyle = "#000"; x.fillRect(X + 39, Y, 6, 76); }
      else { const g = x.createLinearGradient(0, Y, 0, Y + 76); g.addColorStop(0, "#6f93a8"); g.addColorStop(1, "#263c49"); x.fillStyle = "#d8d4ca"; x.fillRect(X - 6, Y - 6, 96, 90); x.fillStyle = g; x.fillRect(X, Y, 84, 76); x.fillStyle = "#e9e5da"; x.fillRect(X + 39, Y, 6, 76); }
    }
  };
  const facade = std({
    vertexColors: true, roughness: 1, metalness: 0,
    map: canvasTexture(512, 512, (x) => { x.fillStyle = "#fff"; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 4; j++) { x.fillStyle = "#d9d5cc"; x.fillRect(0, j * 128 + 118, 512, 7); } panes(x, false); }),
    emissive: "#ffffff", emissiveMap: canvasTexture(512, 512, (x) => { x.fillStyle = "#000"; x.fillRect(0, 0, 512, 512); panes(x, true); }), emissiveIntensity: 0,
    roughnessMap: canvasTexture(512, 512, (x) => { x.fillStyle = "#fff"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#302020"; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) x.fillRect(i * 128 + 22, j * 128 + 26, 84, 76); }),
  });
  facade.roughnessMap.colorSpace = THREE.NoColorSpace;
  const walls = { pos: [], nor: [], col: [], uv: [] }, extra = [], tint = new THREE.Color();
  const TILE = 14;
  function wallsOf(x, y, z, w, h, d, turn, color) {
    const c = Math.cos(turn), s = Math.sin(turn);
    tint.set(color);
    for (const [nx, nz, wide, out] of [[0, 1, w, d / 2], [0, -1, w, d / 2], [1, 0, d, w / 2], [-1, 0, d, w / 2]]) {
      const tx = nz, tz = -nx, cols = Math.max(1, Math.round(wide / 3.5)) / 4, rows = Math.max(1, Math.round(h / 3.5)) / 4, off = Math.floor(rand() * 4) / 4;
      const at = (u, v) => { const lx = nx * out + tx * u * wide, lz = nz * out + tz * u * wide; return [x + lx * c + lz * s, y + v * h, z - lx * s + lz * c]; };
      const quad = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 0], [0.5, 1], [-0.5, 1]];
      for (const [u, v] of quad) { walls.pos.push(...at(u, v)); walls.nor.push(nx * c + nz * s, 0, -nx * s + nz * c); walls.col.push(tint.r, tint.g, tint.b); walls.uv.push(off + (u + 0.5) * cols, off + v * rows); }
    }
  }
  const part = (g, color, x, y, z, turn = [0, 0, 0], size) => extra.push([g, color, [x, y, z], turn, size]);
  // A plain block with a roof you can land on.
  function block(x, z, w, h, d, turn, color, { base = heightAt(x, z), roof = "#8c877d", bump = true } = {}) {
    wallsOf(x, base, z, w, h, d, turn, color);
    part(box(w + 0.5, 0.7, d + 0.5), roof, x, base + h + 0.1, z, [0, turn, 0]);
    if (bump) solid(x, z, w, d, base - 1, base + h + 0.45, turn);
    return base + h + 0.45;
  }

  const shades = ["#f3dfc1", "#e9b48c", "#cfe0dc", "#f6efe2", "#d98f6e", "#b9cfe0", "#f2cf7d", "#c9b7d8", "#e6a5a0", "#a9c6a4"], shops = ["#c0392b", "#1f7a5a", "#d98b16", "#27508f", "#8d2f6d"], reserved = Object.entries(PLACES).filter(([k]) => k !== "mansion");
  for (let gx = -148; gx <= 148; gx += 23) for (let gz = -84; gz <= 176; gz += 23) {
    const x = gx + between(-1.5, 1.5), z = gz + between(-1.5, 1.5), w = between(13, 17), d = between(13, 17);
    if (roadDistance(x, z) < Math.max(w, d) / 2 + 3.6 || reserved.some(([, p]) => Math.hypot(x - p.x, z - p.z) < p.r + 13)) continue;
    if (rand() < 0.1) { world.parks = [...(world.parks ?? []), { x, z }]; continue; }
    const middle = 1 - smooth(20, 130, Math.hypot(x, z - 40)), h = Math.round((between(9, 17) + middle * between(6, 42)) / 3.5) * 3.5, color = choose(shades), top = block(x, z, w, h, d, 0, color);
    const y = heightAt(x, z), shop = choose(shops);
    for (const [sx, sz, wide, turn] of [[0, 1, w, 0], [0, -1, w, 0], [1, 0, d, 1.571], [-1, 0, d, 1.571]]) {
      part(box(wide * 0.9, 3, 0.12), "#4a6470", x + sx * w / 2, y + 1.55, z + sz * d / 2, [0, turn, 0]);
      if (turn) part(box(1.5, 0.12, wide * 0.94), shop, x + sx * (w / 2 + 0.7), y + 3.25, z, [0, 0, sx * -0.2]);
      else part(box(wide * 0.94, 0.12, 1.5), shop, x, y + 3.25, z + sz * (d / 2 + 0.7), [sz * 0.2, 0, 0]);
    }
    if (h > 20) { part(box(w * 0.7, 3.4, d * 0.7), color, x, top + 1.6, z); part(tube(0.08, 0.12, 6, 6), "#777", x + 2, top + 6, z); }
    else { part(tube(1.2, 1.2, 2, 14), "#2d2f33", x + between(-3, 3), top + 1, z + between(-3, 3)); part(box(2, 1.2, 1.4), "#c9ccce", x + between(-4, 4), top + 0.6, z - 4); }
  }

  /* showroom */
  {
    const p = PLACES.showroom, y = heightAt(p.x, p.z);
    slab(p.x, p.z, 34, 26, walk, 0.05);
    part(box(26, 0.5, 14), "#f5f5f2", p.x, y + 6.2, p.z - 5); solid(p.x, p.z - 5, 26, 14, y + 5.9, y + 6.5);
    part(box(26, 6, 0.4), "#e9e7e1", p.x, y + 3, p.z - 12); solid(p.x, p.z - 12, 26, 0.6, y, y + 6);
    for (const s of [-1, 1]) { part(box(0.4, 6, 14), "#e9e7e1", p.x + s * 13, y + 3, p.z - 5); solid(p.x + s * 13, p.z - 5, 0.6, 14, y, y + 6); part(tube(0.25, 0.25, 6), "#d9a43a", p.x + s * 5, y + 3, p.z + 1.6); }
    part(tube(3.4, 3.6, 0.5, 40), "#23262b", p.x, y + 0.25, p.z - 5); solid(p.x, p.z - 5, 4.6, 4.6, y, y + 0.5);
    const s = sign("LUXE MOTORS", 14, 1.8, "#101418", "#ffd982", 0.8); s.position.set(p.x, y + 7.4, p.z + 1.9); scene.add(s);
    world.stand = { x: p.x, y: y + 0.5, z: p.z - 5 };
    world.spots.showroom = { x: p.x, z: p.z + 5, y, r: 4, text: "Browse vehicles" };
  }
  /* police station */
  {
    const p = PLACES.police, y = heightAt(p.x, p.z);
    block(p.x, p.z, 22, 7, 14, 0, "#dfe7f2", { roof: "#27508f" });
    part(box(22.3, 1, 14.3), "#27508f", p.x, y + 3.6, p.z); part(box(6, 0.4, 3), "#f4f4f4", p.x, y + 3.4, p.z + 8.2);
    for (const s of [-1, 1]) part(tube(0.18, 0.18, 3.4), "#f4f4f4", p.x + s * 2.6, y + 1.7, p.z + 9.4);
    const s = sign("POLICE", 7, 1.5, "#17408f", "#ffffff", 0.6); s.position.set(p.x, y + 5.7, p.z + 7.25); scene.add(s);
    world.jail = { x: p.x, z: p.z + 12 };
  }
  /* cinema */
  {
    const p = PLACES.cinema, y = heightAt(p.x, p.z);
    block(p.x, p.z, 24, 14, 18, 0, "#c5452f", { roof: "#f2cf7d" });
    part(box(26, 0.8, 4), "#f2cf7d", p.x, y + 5, p.z + 10.4); part(box(24.2, 8, 0.4), "#7a1430", p.x, y + 9.6, p.z + 9.1);
    for (let i = 0; i < 6; i++) part(tube(0.25, 0.25, 5), "#f7f1df", p.x - 11 + i * 4.4, y + 2.5, p.z + 11.8);
    const s = sign("STRIPE TALKIES", 19, 3.4, "#3a0716", "#ffcf5c", 1); s.position.set(p.x, y + 10.4, p.z + 9.4); scene.add(s);
    world.spots.cinema = { x: p.x, z: p.z + 15, y, r: 4, text: "Stripe Talkies" };
  }
  /* chai stall */
  {
    const p = PLACES.chai, y = heightAt(p.x, p.z);
    part(box(3.4, 1.05, 1.1), "#8a4b22", p.x - 0.4, y + 0.52, p.z, [0, 1.57, 0]); solid(p.x - 0.4, p.z, 1.1, 3.4, y, y + 1.1);
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) part(tube(0.06, 0.06, 2.9, 8), "#5b3216", p.x + a * 1.6, y + 1.45, p.z + b * 1.8);
    for (let i = 0; i < 6; i++) part(box(4, 0.08, 0.72), i % 2 ? "#fff3dc" : "#e4572e", p.x, y + 2.95, p.z - 1.8 + i * 0.72, [0, 0, 0.08]);
    part(tube(0.24, 0.3, 0.42, 16), "#c9ccce", p.x - 0.4, y + 1.27, p.z + 0.8); for (let i = 0; i < 6; i++) part(tube(0.055, 0.04, 0.12, 10), "#c06a35", p.x - 0.5 + (i % 2) * 0.2, y + 1.12, p.z - 0.2 - i * 0.18);
    const s = sign("CHAI", 2.4, 0.8, "#8a1d2c", "#ffe2a0", 0.4); s.position.set(p.x - 1.9, y + 2.6, p.z); s.rotation.y = -Math.PI / 2; scene.add(s);
    world.spots.chai = { x: p.x - 2.6, z: p.z, y, r: 2.8, text: "Drink a chai" };
  }
  /* village */
  {
    const p = PLACES.village;
    for (let i = 0, made = 0; i < 90 && made < 13; i++) {
      const a = rand() * TAU, r = between(8, 40), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (roadDistance(x, z) < 6 || solids.some((s) => Math.hypot(s.x - x, s.z - z) < 11)) continue;
      const w = between(6, 8), d = between(6, 8), t = Math.round(rand() * 4) * 0.39, y = heightAt(x, z), color = choose(["#f1dcb8", "#e2a97e", "#f7ead2", "#b9d6cf"]);
      part(box(w, 3.6, d), color, x, y + 1.6, z, [0, t, 0]); part(cone(Math.max(w, d) * 0.83, 2.6, 4), "#b5532f", x, y + 4.7, z, [0, t + 0.785, 0]);
      part(box(1.3, 2.2, d + 0.1), "#6b3b1c", x, y + 1.1, z, [0, t, 0]); part(box(w + 0.1, 1, 1), "#44606c", x, y + 1.9, z, [0, t, 0]);
      solid(x, z, w, d, y - 1, y + 3.7, t); made++;
    }
    part(tube(1.3, 1.4, 1.1, 18), "#a79c8b", p.x - 9, heightAt(p.x - 9, p.z) + 0.5, p.z); solid(p.x - 9, p.z, 2.4, 2.4, 2, 4.2);
  }
  /* stadium */
  {
    const p = PLACES.stadium, y = heightAt(p.x, p.z);
    const pitch = canvasTexture(512, 384, (x) => {
      for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? "#4c9a3c" : "#5bab48"; x.fillRect(i * 51.2, 0, 52, 384); }
      x.strokeStyle = "#fff"; x.lineWidth = 4; x.strokeRect(20, 20, 472, 344); x.beginPath(); x.moveTo(256, 20); x.lineTo(256, 364); x.stroke(); x.beginPath(); x.arc(256, 192, 44, 0, TAU); x.stroke(); x.strokeRect(20, 112, 66, 160); x.strokeRect(426, 112, 66, 160);
    });
    slab(p.x, p.z, 44, 32, std({ map: pitch, roughness: 0.95 }), 0.1);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU; // the opening faces the road
      if (Math.abs(Math.atan2(Math.sin(a - 1.25), Math.cos(a - 1.25))) < 0.24) continue;
      for (let row = 0; row < 5; row++) { const rx = 28 + row * 2.4, rz = 22 + row * 2.4; part(box(8.4 + row * 0.5, 1.4 + row * 1.4, 2.5), ["#e8731c", "#f7ead2"][(i + row) % 2], p.x + Math.cos(a) * rx, y + 0.7 + row * 0.7, p.z + Math.sin(a) * rz, [0, Math.PI / 2 - a, 0]); }
      solid(p.x + Math.cos(a) * 32.8, p.z + Math.sin(a) * 26.8, 9, 12, y - 1, y + 5, Math.PI / 2 - a);
      if (i % 7 === 3) { part(tube(0.25, 0.4, 18, 8), "#9aa0a4", p.x + Math.cos(a) * 41, y + 9, p.z + Math.sin(a) * 35); part(box(4, 2, 0.4), "#fffbe8", p.x + Math.cos(a) * 41, y + 18, p.z + Math.sin(a) * 35, [0, Math.PI / 2 - a, 0]); }
    }
    world.spots.stadium = { x: p.x + 11, z: p.z + 31, y, r: 5, text: "Stripes Stadium" };
  }
  /* airport */
  {
    const p = PLACES.airport, y = heightAt(p.x, p.z);
    slab(238, 40, 36, 150, bare, 0.045);
    block(p.x - 8, p.z, 16, 9, 56, 0, "#e8eef2", { roof: "#f7f7f4" });
    part(box(20, 0.6, 60), "#f7f7f4", p.x - 7, y + 9.8, p.z);
    part(tube(2, 2.8, 20, 14), "#e8eef2", p.x - 6, y + 10, p.z + 42); solid(p.x - 6, p.z + 42, 5, 5, y, y + 24); part(tube(4, 3, 3.4, 14), "#22323a", p.x - 6, y + 21.5, p.z + 42); part(tube(4.4, 4.4, 0.6, 14), "#e8731c", p.x - 6, y + 23.5, p.z + 42);
    const s = sign("BAAGH INTERNATIONAL", 34, 2.6, "#0d3b2e", "#ffd982", 0.7); s.position.set(p.x + 0.2, y + 7, p.z); s.rotation.y = Math.PI / 2; scene.add(s);
    for (let i = 0; i < 24; i++) for (const e of [-1, 1]) part(ball(0.14, 8, 6), "#fff6d0", 268 + e * 12.6, y + 0.15, -128 + i * 12);
    world.spots.airport = { x: 236, z: 20, y, r: 5, text: "Baagh International" };
  }
  /* the golden tiger on the lookout */
  {
    const { x, z } = LOOKOUT, y = heightAt(x, z), t = [];
    part(tube(4.4, 5, 2.2, 32), "#ece5d6", x, y + 1.1, z); part(tube(5.4, 5.8, 0.6, 32), "#cfc6b3", x, y + 0.3, z); solid(x, z, 8.4, 8.4, y - 1, y + 2.2);
    t.push([loft([[-2.4, 0.5, 1.5, 3.1, 2.4], [-1.4, 1, 1.0, 3.5, 2.6], [0.4, 0.95, 1.4, 3.6, 2.6], [1.6, 0.9, 1.6, 3.9, 2.4], [2.3, 0.6, 2.5, 4.2, 2.2]])], [ball(0.95), "#fff", [0, 4.3, 2.7], [0, 0, 0], [1, 0.95, 1]], [ball(0.5), "#fff", [0, 3.95, 3.45], [0, 0, 0], [1, 0.75, 1]]);
    for (const s of [-1, 1]) t.push([pill(0.36, 1.5), "#fff", [s * 0.62, 1.05, 1.8]], [pill(0.4, 1.3), "#fff", [s * 0.72, 1.0, -1.7]], [ball(0.35), "#fff", [s * 0.62, 5.05, 2.5], [0, 0, 0], [1, 1, 0.5]], [ball(0.42), "#fff", [s * 0.62, 0.3, 2.05], [0, 0, 0], [1, 0.6, 1.3]]);
    for (let i = 0; i < 8; i++) t.push([ball(0.2 - i * 0.008, 12, 8), "#fff", [0, 2.9 + i * 0.32, -2.5 - Math.sin(i * 0.5) * 0.9]]);
    const tiger = put(bake(t), gold); tiger.position.set(x, y + 2.2, z); tiger.rotation.y = -0.75;
  }
  /* pier */
  {
    const z0 = 262, z1 = 372;
    for (let z = z0; z < z1; z += 2) part(box(5, 0.18, 1.85), z % 4 ? "#a97b4d" : "#9a6d42", 0, 3.45, z);
    solid(0, (z0 + z1) / 2, 5, z1 - z0, 3, 3.55); part(box(5, 0.2, 7), "#a97b4d", 0, 3.3, z0 - 3, [0.06, 0, 0]);
    solid(0, z0 - 1.6, 5, 3.2, 1, 3.3);
    for (let z = z0; z <= z1; z += 10) for (const s of [-1, 1]) part(tube(0.2, 0.2, 11, 8), "#6e4a2a", s * 2.4, -1.2, z);
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 15 + between(-3, 3), z = 282 + between(-8, 8); if (Math.abs(x) < 5) continue; const y = heightAt(x, z), c = choose(["#e4572e", "#1f8a8a", "#f2b21c", "#d14c74"]); part(cone(1.7, 0.7, 10), c, x, y + 2.5, z); part(tube(0.04, 0.04, 2.5, 6), "#eee", x, y + 1.2, z); part(box(0.8, 0.14, 2), "#fff3dc", x + 1.7, y + 0.4, z, [-0.1, 0, 0]); }
  }

  /* ---------- the mansion ---------- */
  {
    const M = { x: HILL.x, z: HILL.z - 8, y: heightAt(HILL.x, HILL.z) }, marble = "#f4efe4", warm = "#ead9ba", y = M.y, F = y + 0.5;
    const wall = (x, z, w, d, h = 6, color = marble, y0 = 0.5) => { part(box(w, h, d), color, M.x + x, y + y0 + h / 2, M.z + z); solid(M.x + x, M.z + z, w, d, y + y0, y + y0 + h); };
    const floor = canvasTexture(512, 512, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#f3ece0" : "#26362f"; x.fillRect(i * 128, j * 128, 128, 128); } x.globalAlpha = 0.16; x.strokeStyle = "#a8a08f"; for (let i = 0; i < 26; i++) { x.beginPath(); let a = Math.random() * 512, b = Math.random() * 512; x.moveTo(a, b); for (let k = 0; k < 6; k++) x.lineTo(a += Math.random() * 60 - 20, b += Math.random() * 60 - 30); x.stroke(); } });
    floor.repeat.set(9, 5);
    const f = put(box(36, 0.5, 20), std({ map: floor, roughness: 0.16 })); f.position.set(M.x, y + 0.25, M.z); solid(M.x, M.z, 36, 20, y - 1, F);
    part(box(16, 0.25, 6), marble, M.x, y + 0.13, M.z + 12.5); part(box(14, 0.5, 4), marble, M.x, y + 0.25, M.z + 11.8); solid(M.x, M.z + 11.8, 14, 4, y - 1, F);
    // outside walls, then the two inside walls with doorways
    wall(0, -10, 36, 0.5); wall(-18, 0, 0.5, 20); wall(18, 0, 0.5, 20); wall(-10.4, 10, 15.2, 0.5); wall(10.4, 10, 15.2, 0.5); wall(0, 10, 6, 0.5, 1.8, marble, 4.7);
    for (const s of [-1, 1]) { wall(s * 7, -6, 0.4, 8, 6, warm); wall(s * 7, 6.4, 0.4, 7.2, 6, warm); wall(s * 7, 0.4, 0.4, 5, 2.4, warm, 4.1); }
    part(box(38, 0.6, 22), marble, M.x, y + 6.8, M.z); solid(M.x, M.z, 38, 22, y + 6.5, y + 7.1);
    block(M.x, M.z - 1.5, 24, 5, 15, 0, "#fbf4e6", { base: y + 7.1, roof: "#e8dcc0" });
    part(box(15, 0.7, 5.4), marble, M.x, y + 7, M.z + 12.4); part(cone(1, 1, 4), marble, M.x, y + 8.6, M.z + 13, [0, 0.785, 0], [11, 2.6, 2.6]);
    part(tube(3.4, 3.4, 1.2, 28), marble, M.x, y + 13.2, M.z - 1.5);
    const dome = put(new THREE.SphereGeometry(3.6, 32, 16, 0, TAU, 0, Math.PI / 2), gold); dome.position.set(M.x, y + 13.7, M.z - 1.5);
    const shine = [[tube(0.1, 0.16, 1.6, 8), "#fff", [M.x, y + 18, M.z - 1.5]], [ball(0.35), "#fff", [M.x, y + 17.4, M.z - 1.5]]];
    for (const x of [-6.6, -3.9, 3.9, 6.6]) { part(tube(0.42, 0.5, 6.1, 20), "#fffaf0", M.x + x, y + 3.6, M.z + 13); solid(M.x + x, M.z + 13, 0.9, 0.9, y, y + 7); shine.push([tube(0.62, 0.46, 0.45, 20), "#fff", [M.x + x, y + 6.4, M.z + 13]], [tube(0.52, 0.62, 0.35, 20), "#fff", [M.x + x, y + 0.65, M.z + 13]]); }
    // tall windows on the front
    for (const x of [-15.4, -12.3, -9.2, 9.2, 12.3, 15.4]) { part(box(1.7, 3.6, 0.56), "#24414d", M.x + x, y + 3.4, M.z + 10); shine.push([box(1.95, 0.14, 0.7), "#fff", [M.x + x, y + 5.3, M.z + 10]]); }

    // hall: throne, carpet and chandelier
    part(box(3, 0.03, 17), "#8f1531", M.x, F + 0.02, M.z + 1.4); part(box(6, 0.4, 3.6), "#23372f", M.x, F + 0.2, M.z - 7.6); solid(M.x, M.z - 7.6, 6, 3.6, F, F + 0.4);
    shine.push([box(1.7, 2.9, 0.25), "#fff", [M.x, F + 1.9, M.z - 8.9]], [cone(0.7, 0.8, 4), "#fff", [M.x, F + 3.7, M.z - 8.9], [0, 0.785, 0], [1.2, 1, 0.3]], [box(1.5, 0.25, 1.2), "#fff", [M.x, F + 0.95, M.z - 8.3]], [ring(1.3, 0.05, 30), "#fff", [M.x, F + 4.4, M.z + 1], [1.57, 0, 0]], [tube(0.03, 0.03, 1.6, 6), "#fff", [M.x, F + 5.2, M.z + 1]]);
    part(box(1.35, 0.24, 1), "#a3173a", M.x, F + 1.18, M.z - 8.25); part(box(1.35, 1.7, 0.12), "#a3173a", M.x, F + 2.1, M.z - 8.74);
    for (const s of [-1, 1]) shine.push([box(0.2, 0.75, 1.2), "#fff", [M.x + s * 0.8, F + 1.3, M.z - 8.3]], [ball(0.17), "#fff", [M.x + s * 0.8, F + 1.75, M.z - 7.75]]);
    const bulbs = put(bake(Array.from({ length: 12 }, (_, i) => [ball(0.13, 10, 8), "#fff", [M.x + Math.cos((i / 12) * TAU) * 1.3, F + 4.55, M.z + 1 + Math.sin((i / 12) * TAU) * 1.3]])), std({ color: "#fff4d6", emissive: "#ffdc93", emissiveIntensity: 2.4 }), false);
    bulbs.receiveShadow = false;
    // left room: the gold
    const pile = [];
    for (let i = 0; i < 230; i++) { const r = Math.sqrt(rand()) * 2.9, a = rand() * TAU, h = (1 - r / 2.9) * 1.9; pile.push([tube(0.2, 0.2, 0.05, 10), "#fff", [M.x - 13 + Math.cos(a) * r, F + h + 0.05, M.z - 4 + Math.sin(a) * r], [between(-0.7, 0.7), 0, between(-0.7, 0.7)]]); }
    pile.push([cone(2.9, 1.9, 24), "#fff", [M.x - 13, F + 0.92, M.z - 4]]);
    for (let i = 0; i < 24; i++) pile.push([box(0.8, 0.22, 0.4), "#fff", [M.x - 16.8 + (i % 2) * 0.9, F + 0.12 + Math.floor(i / 8) * 0.24, M.z + 3 + Math.floor((i % 8) / 2) * 0.5]]);
    put(bake(pile), gold); solid(M.x - 13, M.z - 4, 4, 4, F, F + 1.6); solid(M.x - 16.4, M.z + 3.8, 1.8, 2.2, F, F + 0.9);
    // right room: the wardrobe
    part(box(7, 3.6, 0.8), "#4b2a17", M.x + 13, F + 1.8, M.z - 9.2); solid(M.x + 13, M.z - 9.2, 7, 0.9, F, F + 3.6);
    ["#0b6b4c", "#7a1430", "#15171f", "#dd8a10", "#f7ead2", "#27508f"].forEach((c, i) => part(box(0.55, 1.6, 0.4), c, M.x + 10.5 + i, F + 1.9, M.z - 8.72));
    shine.push([box(7.2, 0.14, 1), "#fff", [M.x + 13, F + 3.65, M.z - 9.2]], [box(2.2, 3.4, 0.1), "#fff", [M.x + 17.7, F + 2, M.z - 2], [0, 1.57, 0]]);
    const mirror = put(box(0.04, 3.1, 1.9), std({ color: "#dfe9ee", roughness: 0.03, metalness: 1 }), false); mirror.position.set(M.x + 17.6, F + 2, M.z - 2);
    part(box(5, 0.03, 6), "#1c4f3e", M.x + 12.6, F + 0.02, M.z + 2); part(box(3, 0.6, 1.2), "#7a1430", M.x + 12.6, F + 0.35, M.z + 6.8); part(box(3, 0.8, 0.3), "#7a1430", M.x + 12.6, F + 0.9, M.z + 7.4); solid(M.x + 12.6, M.z + 6.9, 3, 1.4, F, F + 0.8);
    // garden: fountain, pool, walls and gate
    part(tube(4.2, 4.4, 0.7, 36), marble, M.x, y + 0.35, M.z + 26); part(tube(0.4, 0.7, 2.2, 16), marble, M.x, y + 1.4, M.z + 26); part(tube(1.7, 0.5, 0.4, 24), marble, M.x, y + 2.5, M.z + 26); solid(M.x, M.z + 26, 7.6, 7.6, y - 1, y + 1.4);
    shine.push([cone(0.35, 0.9, 12), "#fff", [M.x, y + 3.1, M.z + 26]]);
    world.fountain = { x: M.x, y: y + 3.4, z: M.z + 26 };
    slab(M.x, M.z + 23, 20, 20, walk, 0.05); slab(M.x, M.z + 42, 9, 20, walk, 0.055);
    part(box(16, 0.3, 11), marble, M.x + 31, y + 0.12, M.z + 4); part(box(12, 0.32, 7), "#1fa5b8", M.x + 31, y + 0.14, M.z + 4);
    const W = 47, zf = 52, zb = -34, fence = "#efe6d3";
    const run = (x, z, w, d) => { part(box(w, 2.6, d), fence, M.x + x, y + 1.3, M.z + z); part(box(w + 0.3, 0.25, d + 0.3), "#d9c8a4", M.x + x, y + 2.7, M.z + z); solid(M.x + x, M.z + z, w, d, y - 2, y + 2.8); };
    run(-(W + 5) / 2, zf, W - 5, 0.6); run((W + 5) / 2, zf, W - 5, 0.6); run(0, zb, W * 2, 0.6); run(-W, 9, 0.6, zf - zb); run(W, 9, 0.6, zf - zb);
    for (const s of [-1, 1]) { part(box(1.5, 4.4, 1.5), marble, M.x + s * 5.6, y + 2.2, M.z + zf); solid(M.x + s * 5.6, M.z + zf, 1.5, 1.5, y - 1, y + 4.4); shine.push([ball(0.6), "#fff", [M.x + s * 5.6, y + 4.9, M.z + zf]]); }
    put(bake(shine), gold);
    const leaf = [];
    for (let i = 0; i < 11; i++) leaf.push([tube(0.05, 0.05, 3, 8), "#1d2420", [0.3 + i * 0.44, 1.6, 0]], [cone(0.09, 0.25, 6), "#d9a43a", [0.3 + i * 0.44, 3.2, 0]]);
    for (const h of [0.35, 1.7, 2.8]) leaf.push([box(4.8, 0.1, 0.08), "#1d2420", [2.45, h, 0]]);
    const leaves = [-1, 1].map((s) => { const m = put(bake(leaf), shiny); m.position.set(M.x - s * 4.9, y, M.z + zf); m.scale.x = s; return m; });
    const bar = solid(M.x, M.z + zf, 9.8, 0.4, y - 1, y + 3.2);
    let open = 0;
    world.gate = (p, dt) => { const want = Math.hypot(p.x - M.x, p.z - (M.z + zf)) < 17 ? 1 : 0; open = mix(open, want, 1 - Math.exp(-4 * dt)); bar.y1 = open > 0.55 ? y - 5 : y + 3.2; leaves.forEach((m, i) => { m.rotation.y = (i ? -1 : 1) * open * 1.75; }); };
    world.home = { x: M.x, z: M.z + 17, turn: 0 };
    world.lampAt = new THREE.Vector3(M.x, F + 4, M.z + 1);
    world.spots.gold = { x: M.x - 11, z: M.z + 0.6, y: F, r: 2.8, text: "Collect gold" };
    world.spots.wardrobe = { x: M.x + 12.6, z: M.z - 6.6, y: F, r: 3.2, text: "Open the wardrobe" };
  }

  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [["position", walls.pos, 3], ["normal", walls.nor, 3], ["color", walls.col, 3], ["uv", walls.uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  put(g, facade);
  put(bake(extra), painted);

  /* ---------- plants and lamps ---------- */
  const pose = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  function plant(shapes, spots) {
    for (const [geometry, material] of shapes) {
      const m = new THREE.InstancedMesh(geometry, material, spots.length);
      spots.forEach(([x, z, size = 1, turn = 0, y = heightAt(x, z)], i) => m.setMatrixAt(i, pose.compose(new THREE.Vector3(x, y - 0.05, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(size, size, size))));
      m.castShadow = !TOUCH || spots.length < 120; m.receiveShadow = true; m.frustumCulled = false;
      scene.add(m);
    }
  }
  const trunk = [];
  for (let i = 0; i < 8; i++) trunk.push([tube(0.15 - i * 0.006, 0.19 - i * 0.007, 1, 9), i % 2 ? "#8d7351" : "#7d6446", [Math.sin(i * 0.16) * i * 0.13, 0.45 + i * 0.93, 0], [0, 0, -0.05 - i * 0.035]]);
  const crown = { x: 1.0, y: 7.5 }, frond = [], shade = new THREE.Color();
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU + (i % 2) * 0.2, long = 3 + (i % 3) * 0.35, rise = i % 2 ? 0.75 : 0.25, p = (t, s) => { const r = t * long, w = Math.sin(Math.min(t * 1.15 + 0.08, 1) * Math.PI) * 0.42 * s; return [crown.x + Math.cos(a) * r - Math.sin(a) * w, crown.y + rise * r * 0.55 - r * r * 0.19 - Math.abs(s) * 0.17, Math.sin(a) * r + Math.cos(a) * w]; };
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const t0 = k / 6, t1 = (k + 1) / 6; frond.push(...p(t0, 0), ...p(t1, 0), ...p(t1, s), ...p(t0, 0), ...p(t1, s), ...p(t0, s)); }
  }
  const fronds = new THREE.BufferGeometry();
  fronds.setAttribute("position", new THREE.Float32BufferAttribute(frond, 3));
  fronds.computeVertexNormals();
  const palm = [[bake(trunk), painted], [fronds, std({ color: "#4d8a35", roughness: 0.7, side: THREE.DoubleSide })]];
  const puff = (r, color, x, y, z) => { const b = new THREE.IcosahedronGeometry(r, 2), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const n = 0.86 + noise(p.getX(i) * 2.4 + x * 5, p.getY(i) * 2.4 + p.getZ(i) * 1.7) * 0.3; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * 0.85, p.getZ(i) * n); } b.computeVertexNormals(); return [b, color, [x, y, z]]; };
  const tree = [[bake([[tube(0.16, 0.28, 3, 8), "#6e5238", [0, 1.5, 0]], puff(1.7, "#4f8636", 0, 4.1, 0), puff(1.25, "#5e9740", 1.1, 3.5, 0.4), puff(1.2, "#447a31", -1, 3.6, -0.5), puff(1.1, "#6aa348", 0.1, 5.1, 0.3)]), painted]];
  const bush = [[bake([puff(0.75, "#4f8636", 0, 0.45, 0), puff(0.55, "#6aa348", 0.55, 0.35, 0.2), ...[0, 1, 2, 3, 4].map((i) => [ball(0.08, 6, 5), i % 2 ? "#f0508a" : "#ffd24a", [Math.cos(i * 1.4) * 0.6, 0.85 - i * 0.05, Math.sin(i * 1.4) * 0.55]])]), painted]];
  const free = (x, z, gap) => roadDistance(x, z) > gap && !solids.some((s) => Math.hypot(s.x - x, s.z - z) < Math.max(s.hx, s.hz) + 2.4);
  const palms = [], trees = [], bushes = [], H = { x: HILL.x, z: HILL.z - 8 };
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) palms.push([H.x + s * 8.2, H.z + 17 + i * 7.6, 0.85, i * 2 + s]); for (let i = 0; i < 9; i++) bushes.push([H.x + s * (9 + i * 4), H.z + 49, 1.1, i]); palms.push([H.x + s * 24, H.z + 14, 1, s]); }
  for (let i = 0; i < roads.ring.pts.length; i += 13) { const p = roads.ring.pts[i]; for (const s of [-1, 1]) { const o = s * 9, x = p.x + Math.cos(p.turn) * o, z = p.z - Math.sin(p.turn) * o; if (free(x, z, 3) && Math.abs(x - 238) > 24) palms.push([x, z, between(0.8, 1.1), rand() * TAU]); } }
  for (let i = 0; i < 75; i++) { const x = between(-150, 170), z = between(238, 318); if (Math.abs(x) > 5 && heightAt(x, z) > 1 && free(x, z, 4)) palms.push([x, z, between(0.75, 1.15), rand() * TAU]); }
  for (let i = 0; i < 9; i++) { const a = i * 0.8, r = between(4, 15); palms.push([ISLET.x + Math.cos(a) * r, ISLET.z + Math.sin(a) * r, between(0.8, 1.1), a]); }
  for (let i = 0; i < (TOUCH ? 700 : 1300); i++) {
    const a = rand() * TAU, r = Math.sqrt(rand()) * 335, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (heightAt(x, z) < 2.7 || !free(x, z, 5) || (x > 196 && z > -165 && z < 190) || (Math.abs(x) < 152 && z > -100 && z < 182) || Object.values(PLACES).some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 3)) continue;
    if (rand() < 0.62) trees.push([x, z, between(0.8, 1.5), rand() * TAU]); else bushes.push([x, z, between(0.8, 1.5), rand() * TAU]);
  }
  for (const p of world.parks ?? []) for (let i = 0; i < 4; i++) { trees.push([p.x + (i % 2 ? 4 : -4), p.z + (i > 1 ? 4 : -4), 1, i]); bushes.push([p.x + (i - 1.5) * 1.6, p.z, 1, i]); }
  plant(palm, palms); plant(tree, trees); plant(bush, bushes);
  for (const [x, z, size] of [...palms, ...trees]) { const y = heightAt(x, z); solid(x, z, 0.5 * size, 0.5 * size, y - 1, y + 4 * size); }

  const lamps = [];
  for (const id of ["square", "avenue", "cross", "ring"]) { const r = roads[id]; for (let i = 8; i < r.pts.length; i += 21) { const p = r.pts[i], s = (i / 21) & 1 ? 1 : -1, o = s * (r.w / 2 + 0.7), x = p.x + Math.cos(p.turn) * o, z = p.z - Math.sin(p.turn) * o; if (roadDistance(x, z) > 0.4) lamps.push([x, z, 1, p.turn + (s > 0 ? Math.PI : 0)]); } }
  const bulb = std({ color: "#fff6df", emissive: "#ffd592", emissiveIntensity: 0 });
  plant([[bake([[tube(0.06, 0.1, 6, 8), "#39423f", [0, 3, 0]], [box(1.7, 0.08, 0.1), "#39423f", [0.8, 6, 0]], [box(0.7, 0.1, 0.26), "#39423f", [1.5, 6, 0]]]), painted], [bake([[box(0.6, 0.06, 0.2), "#fff", [1.5, 5.93, 0]]]), bulb]], lamps);
  // Soft pools of light under the lamps at night.
  const pool = new THREE.MeshBasicMaterial({ map: canvasTexture(64, 64, (x) => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#ffd592"); r.addColorStop(1, "#000"); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16, fog: false });
  plant([[new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2).translate(1.5, 0.25, 0), pool]], lamps);

  /* ---------- sea ---------- */
  const N = 128, bumps = new Uint8Array(N * N * 4), wave = (i, j) => { let v = 0; for (const [a, b, p, s] of [[3, 2, 0, 1], [-4, 5, 1, 0.7], [7, -3, 2, 0.5], [2, 9, 4, 0.4], [-11, 6, 3, 0.25], [13, 10, 5, 0.2]]) v += Math.sin(((i * a + j * b) / N) * TAU + p) * s; return v; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = (wave(i + 1, j) - wave(i - 1, j)) * 0.9, dy = (wave(i, j + 1) - wave(i, j - 1)) * 0.9, l = Math.hypot(dx, dy, 1), k = (j * N + i) * 4; bumps[k] = 128 - (dx / l) * 127; bumps[k + 1] = 128 - (dy / l) * 127; bumps[k + 2] = 128 + 127 / l; bumps[k + 3] = 255; }
  const ripples = new THREE.DataTexture(bumps, N, N);
  ripples.wrapS = ripples.wrapT = THREE.RepeatWrapping; ripples.repeat.set(150, 150); ripples.magFilter = THREE.LinearFilter; ripples.minFilter = THREE.LinearMipmapLinearFilter; ripples.generateMipmaps = true; ripples.anisotropy = 8; ripples.needsUpdate = true;
  const sea = put(new THREE.PlaneGeometry(3400, 3400).rotateX(-Math.PI / 2), std({ color: "#0f7f95", roughness: 0.14, metalness: 0.1, normalMap: ripples, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.86 }), false);
  sea.position.y = 0;

  /* ---------- sky, light and weather ---------- */
  const uniforms = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, cover: { value: 0.4 }, night: { value: 0 }, t: { value: 0 } };
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: "varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 top, low, glow, cloud, sunDir; uniform float cover, night, t; varying vec3 dir;
      float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float f(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(dir); float s = max(dot(d, sunDir), 0.0);
        vec3 c = mix(low, top, pow(smoothstep(-0.02, 0.75, d.y), 0.62));
        c += glow * (pow(s, 6.0) * 0.28 + pow(s, 60.0) * 0.5) + glow * smoothstep(0.9993, 0.9997, s) * 12.0;
        if (d.y > 0.01) {
          vec2 p = d.xz / (d.y + 0.16);
          c += night * step(0.9975, h(floor(p * 90.0))) * smoothstep(0.05, 0.3, d.y) * 0.9;
          float k = f(p * 1.15 + t * 0.006), m = smoothstep(1.0 - cover, 1.28 - cover * 0.85, k + 0.16) * smoothstep(0.01, 0.16, d.y);
          c = mix(c, cloud * (0.72 + 0.5 * f(p * 2.6 + 3.0)) + glow * pow(s, 8.0) * 0.25, m * 0.92);
        } else c = mix(low, low * vec3(0.42, 0.47, 0.36), smoothstep(0.0, -0.18, d.y));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), skyMaterial);
  dome.renderOrder = -1; dome.frustumCulled = false;
  scene.add(dome);
  scene.fog = new THREE.Fog("#fff", 120, 900);
  const sun = new THREE.DirectionalLight("#fff", 3), hemi = new THREE.HemisphereLight("#fff", "#6d6a4c", 0.5), hall = new THREE.PointLight("#ffd9a0", 90, 26, 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
  hall.position.copy(world.lampAt);
  scene.add(sun, sun.target, hemi, hall);
  world.sun = sun;
  let reach = 0;
  world.shadowReach = (r) => { if (r === reach) return; reach = r; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); sun.shadow.camera.updateProjectionMatrix(); };
  world.shadowReach(38);

  const probe = new THREE.PMREMGenerator(renderer), probeScene = new THREE.Scene(), probeSky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMaterial);
  probeScene.add(probeSky);
  let env = null, envHour = -9, envRain = -9;

  const RAIN = TOUCH ? 700 : 1400, drops = new Float32Array(RAIN * 6), dropAt = Array.from({ length: RAIN }, () => [Math.random() * 50 - 25, Math.random() * 24, Math.random() * 50 - 25]);
  const rainShape = new THREE.BufferGeometry(); rainShape.setAttribute("position", new THREE.BufferAttribute(drops, 3));
  const rainLines = new THREE.LineSegments(rainShape, new THREE.LineBasicMaterial({ color: "#cfe0ee", transparent: true, opacity: 0.4 }));
  rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines);

  const C = (s) => new THREE.Color(s), looks = {
    day: { top: C("#1c62bd"), low: C("#a9d3ee"), glow: C("#fff0cf"), cloud: C("#ffffff"), sun: C("#fff1d8") },
    dusk: { top: C("#34508f"), low: C("#f7a566"), glow: C("#ff8a3c"), cloud: C("#ffc49a"), sun: C("#ffb06a") },
    night: { top: C("#040814"), low: C("#16233f"), glow: C("#7d8db0"), cloud: C("#1f2a40"), sun: C("#8fa6e0") },
  }, grey = C("#8b98a3"), dir = new THREE.Vector3(), a1 = new THREE.Color();
  world.night = 0;
  // hour is 0 to 24, rain 0 to 1. Everything follows the point p.
  world.sky = (dt, hour, rain, cameraAt, p) => {
    const a = ((hour - 6) / 12) * Math.PI, high = Math.sin(a), day = smooth(-0.02, 0.32, high), dark = 1 - smooth(-0.2, 0.02, high);
    world.night = 1 - smooth(-0.08, 0.14, high);
    for (const k of ["top", "low", "glow", "cloud"]) { uniforms[k].value.copy(looks.dusk[k]).lerp(looks.day[k], day).lerp(looks.night[k], dark); if (rain) uniforms[k].value.lerp(a1.copy(grey).multiplyScalar(mix(1, 0.12, dark) * (k === "top" ? 0.7 : 1) * (k === "glow" ? 0.15 : 1)), rain * 0.85); }
    dir.set(Math.cos(a) * 0.85, high, 0.42).normalize();
    if (high < -0.04) dir.set(-0.4, 0.75, 0.5).normalize();
    uniforms.sunDir.value.copy(dir); uniforms.cover.value = mix(0.42, 0.95, rain); uniforms.night.value = dark * (1 - rain); uniforms.t.value += dt;
    sun.color.copy(looks.dusk.sun).lerp(looks.day.sun, day).lerp(looks.night.sun, dark);
    sun.intensity = (dark > 0.5 ? 0.9 : mix(1.1, 3.5, smooth(-0.02, 0.3, high))) * (1 - rain * 0.75);
    hemi.intensity = mix(mix(1.15, 0.6, day), 1.5, dark); hemi.color.copy(looks.day.sun).lerp(looks.night.sun, dark);
    scene.fog.color.copy(uniforms.low.value); scene.fog.near = mix(160, 60, rain); scene.fog.far = mix(1150, 420, rain);
    facade.emissiveIntensity = world.night * 1.3; bulb.emissiveIntensity = world.night * 4; pool.opacity = world.night * 0.5;
    headLamp.emissiveIntensity = mix(0.25, 4, world.night); tailLamp.emissiveIntensity = mix(0.4, 2.2, world.night);
    dome.position.copy(cameraAt);
    // Shadows move in whole steps, so their edges stay still.
    const s = reach / 32; sun.target.position.set(Math.round(p.x / s) * s, Math.round(p.y), Math.round(p.z / s) * s); sun.position.copy(sun.target.position).addScaledVector(dir, 190);
    sea.position.set(Math.round(cameraAt.x / 100) * 100, 0, Math.round(cameraAt.z / 100) * 100);
    ripples.offset.x = (ripples.offset.x + dt * 0.022) % 1; ripples.offset.y = (ripples.offset.y + dt * 0.014) % 1;
    painted.roughness = mix(0.78, 0.5, rain); marked.roughness = bare.roughness = mix(0.86, 0.22, rain);
    if (Math.abs(hour - envHour) > 0.35 || Math.abs(rain - envRain) > 0.2) {
      envHour = hour; envRain = rain; probeSky.position.set(0, 0, 0);
      const next = probe.fromScene(probeScene, 0, 0.1, 100);
      env?.dispose(); env = next; scene.environment = env.texture; scene.environmentIntensity = 0.62;
    }
    rainLines.visible = rain > 0.05;
    if (rainLines.visible) {
      rainLines.material.opacity = rain * 0.4;
      dropAt.forEach((d, i) => { d[1] -= dt * 26; if (d[1] < -8) { d[0] = Math.random() * 50 - 25; d[1] = 16; d[2] = Math.random() * 50 - 25; } drops.set([cameraAt.x + d[0], cameraAt.y + d[1], cameraAt.z + d[2], cameraAt.x + d[0] + 0.04, cameraAt.y + d[1] + 0.6, cameraAt.z + d[2]], i * 6); });
      rainShape.attributes.position.needsUpdate = true;
    }
  };
  return world;
}
