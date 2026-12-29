// Keeps a player's best score and sound setting in the site's database (app/api/progress) instead of
// in the browser. Give it to Arcade as `store`. Load it before game.js.
(() => {
  "use strict";
  globalThis.Cloud = function Cloud(game) {
    const values = {}, changed = new Set();
    // Kit names its values "<game>:best" and "devneon-games:muted".
    const fieldOf = (key) => (key.endsWith(":best") ? "best" : key.endsWith(":muted") ? "muted" : null);
    const send = (body) => fetch("/api/progress", {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ game, ...body }),
    }).then((r) => { if (!r.ok) console.warn("Progress not saved:", r.status); }, () => console.warn("Progress not saved: no connection"));

    return {
      load: (key) => values[fieldOf(key)] ?? null,
      save(key, value) {
        const field = fieldOf(key), text = String(value);
        if (!field || (values[field] ?? "0") === text) return; // nothing new to save
        values[field] = text;
        changed.add(field);
        send({ [field]: field === "best" ? Number(value) : text === "1" });
      },
      // Done when the saved values are here, or when the database did not answer.
      ready: fetch(`/api/progress?game=${game}`).then((r) => (r.ok ? r.json() : null)).then((saved) => {
        if (!saved) return;
        if (saved.best > Number(values.best ?? 0)) values.best = String(saved.best);
        if (!changed.has("muted")) values.muted = saved.muted ? "1" : "0"; // a change made just now wins
      }).catch(() => { /* play on without saved values */ }),
    };
  };
})();
