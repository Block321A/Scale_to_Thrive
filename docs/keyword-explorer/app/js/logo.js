/* logo.js: competitor logos.
   The page cannot load remote images and Claude cannot browse, so a logo starts as a drawn monogram.
   The viewer can upload the real logo; it is shrunk to a small PNG and kept inside the report as a data URI. */
(function () {
  "use strict";
  const KE = (window.KE = window.KE || {});

  const COLORS = ["#0f6cbd", "#107c41", "#a85a00", "#0e7c86", "#8a3a6e", "#b3261e", "#4f5b66"];
  const cache = new Map();

  function initials(name) {
    const words = String(name || "").replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    if (!words.length) return "?";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  function monogram(name) {
    const key = String(name || "");
    if (cache.has(key)) return cache.get(key);
    let hash = 0;
    for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const size = 160;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    g.fillStyle = COLORS[hash % COLORS.length];
    const r = 28;
    g.beginPath();
    g.moveTo(r, 0); g.arcTo(size, 0, size, size, r); g.arcTo(size, size, 0, size, r); g.arcTo(0, size, 0, 0, r); g.arcTo(0, 0, size, 0, r);
    g.closePath(); g.fill();
    g.fillStyle = "#ffffff";
    g.font = "700 68px 'Segoe UI', 'Open Sans', Arial, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(initials(key), size / 2, size / 2 + 4);
    const url = c.toDataURL("image/png");
    cache.set(key, url);
    return url;
  }

  const readDataUrl = (file) => new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("That image could not be read."));
    fr.readAsDataURL(file);
  });
  const loadImage = (url) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That image could not be opened. Try a PNG or JPG."));
    img.src = url;
  });

  /** Read an uploaded image and return a PNG data URI no larger than 200 px on its long side. */
  async function fromFile(file) {
    if (!file || !/^image\//.test(file.type)) throw new Error("Choose an image file (PNG, JPG, SVG or WebP).");
    if (file.size > 5 * 1024 * 1024) throw new Error("That image is over 5 MB. Use a smaller file.");
    const img = await loadImage(await readDataUrl(file));
    const w = img.naturalWidth || img.width || 200;
    const h = img.naturalHeight || img.height || 200;
    const scale = Math.min(1, 200 / Math.max(w, h)) || 1;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const g = c.getContext("2d");
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  }

  KE.logo = { monogram, fromFile };
  /** The image to show for a competitor: its uploaded logo, else the monogram. */
  KE.logoSrc = (c) => (c && typeof c.logo === "string" && c.logo.startsWith("data:image/") ? c.logo : monogram(c && c.name));
})();
