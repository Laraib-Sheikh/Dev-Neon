// Google AdSense for games (Ad Placement API). Full-screen ads may appear only
// between runs or levels, never during play. If ads are blocked, not approved yet
// or unavailable, the game simply carries on.
// Docs: https://developers.google.com/ad-placement
(() => {
  "use strict";

  const CLIENT = "ca-pub-6409571054352762";
  const MIN_GAP = 60_000; // no ad in the first minute, then at most one a minute
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);

  let ready = false, waiting = false, last = performance.now();
  window.adsbygoogle = window.adsbygoogle || [];
  const send = (options) => window.adsbygoogle.push(options);

  window.GameAds = {
    get waiting() { return waiting; },
    sound(on) { send({ sound: on ? "on" : "off" }); },

    // Calls resume() once, after an ad or straight away when none is due.
    between(name, resume) {
      if (waiting) return;
      if (!ready || performance.now() - last < MIN_GAP) return resume();
      waiting = true;
      const finish = () => {
        if (!waiting) return;
        waiting = false;
        window.focus();
        resume();
      };
      // Never leave the player stuck if the ad service does not answer.
      const giveUp = setTimeout(finish, 3000);
      send({
        type: "next",
        name,
        beforeAd: () => clearTimeout(giveUp),
        afterAd: () => { last = performance.now(); },
        adBreakDone: () => { clearTimeout(giveUp); finish(); },
      });
    },
  };

  send({ preloadAdBreaks: "on", sound: "on", onReady: () => { ready = true; } });
  window.addEventListener("load", () => {
    const tag = document.createElement("script");
    tag.async = true;
    tag.crossOrigin = "anonymous";
    if (local) tag.dataset.adbreakTest = "on"; // Google's fake test ads while developing
    tag.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
    document.head.append(tag);
  });
})();
