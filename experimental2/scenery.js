"use strict";

// ═══════════════════════════════════════════════════════════════════
// scenery.js - what the ground looks like: the eight kinds of cavern, their
// pixel-art earth, rock and masonry, the cave seen through the tunnels, the
// boulder and the element gems. All of it is painted once per level and tile
// size into offscreen canvases and then only copied.
// ═══════════════════════════════════════════════════════════════════

(function() {
  const s = Game.state, gfx = Game.gfx;

  // Every ramp runs from the darkest shade to the lightest. Earth is always the
  // warm (or, in the abyss, the green) material and rock the cool one, so what
  // can be dug never has to be learned again.
  // tint/shade colour the cave picture; ambient is the light where no lamp reaches.
  const BIOMES = {
    crystal: { name: "Crystal Caverns",
      earth: ["#2c1a2c", "#42273a", "#5a3747", "#744a55", "#8f6165", "#b08078"],
      rock: ["#1d2949", "#2e3e66", "#435685", "#5c72a2", "#7b93bf", "#abc0de"],
      wall: ["#0b1024", "#131a36", "#1c274a", "#283660", "#374878", "#4c6192"],
      tint: "#2f7bff", tintA: 0.12, shade: "#7d86a8", glow: "#58e6ff", glow2: "#b88aff",
      trim: "moss", trimRamp: ["#1c4a3c", "#2f7a4c", "#62b558"], ambient: [138, 146, 196], mote: ["#8fe9ff", "#ffe293"], drift: -1 },
    copper: { name: "Copper Canyon",
      earth: ["#32160f", "#4d2413", "#6b351b", "#8a4a27", "#a96338", "#cb8653"],
      rock: ["#262736", "#393c4e", "#51556a", "#6d7288", "#8e93a7", "#b8bcca"],
      wall: ["#140d14", "#221620", "#33212c", "#472f3a", "#5e414a", "#7a5960"],
      tint: "#12b3a2", tintA: 0.62, shade: "#7c8c86", glow: "#3fe0bd", glow2: "#ff9a56",
      trim: "gravel", trimRamp: ["#2c6b5b", "#43a184", "#83d8b2"], ambient: [170, 146, 136], mote: ["#ffcf8a", "#7af0d4"], drift: -1 },
    moss: { name: "Fungal Grotto",
      earth: ["#261a10", "#3b2a19", "#544027", "#6e5737", "#89714b", "#a99068"],
      rock: ["#1b2b30", "#2b4146", "#3f5b5f", "#577779", "#769796", "#a3bfb9"],
      wall: ["#0a1512", "#12211d", "#1c322b", "#28463b", "#375d4d", "#4d7863"],
      tint: "#22b56a", tintA: 0.6, shade: "#74907c", glow: "#7dffa8", glow2: "#ff9ee0",
      trim: "moss", trimRamp: ["#2c5a26", "#4d8f34", "#94cf4c"], ambient: [136, 162, 142], mote: ["#b9ff9a", "#fff2a0"], drift: -0.5 },
    frost: { name: "Frost Hollow",
      earth: ["#2b2029", "#45343d", "#604b54", "#7c656c", "#9a8287", "#bda7a8"],
      rock: ["#232f4b", "#384867", "#526484", "#7082a1", "#94a4be", "#c3cfdf"],
      wall: ["#0d1628", "#16243d", "#223656", "#314b70", "#46648b", "#6484a8"],
      tint: "#7cc9ff", tintA: 0.55, shade: "#8893aa", glow: "#bff2ff", glow2: "#8fb4ff",
      trim: "snow", trimRamp: ["#9fc3e2", "#d5ebfa", "#ffffff"], ambient: [148, 164, 204], mote: ["#ffffff", "#cfeaff"], drift: 1 },
    ember: { name: "Ember Deeps",
      earth: ["#230f14", "#3a171c", "#552328", "#723331", "#90493d", "#b1694f"],
      rock: ["#1e1c2b", "#2f2c3e", "#444055", "#5d576d", "#7b7488", "#a39cab"],
      wall: ["#12090e", "#201018", "#321a22", "#47272c", "#5f3838", "#7c4f49"],
      tint: "#ff5426", tintA: 0.72, shade: "#80706e", glow: "#ff9a3c", glow2: "#ff5470",
      trim: "ash", trimRamp: ["#3a2a30", "#5e464a", "#ff8a3a"], ambient: [172, 132, 132], mote: ["#ffb14a", "#ff6a3a"], drift: -2 },
    salt: { name: "Salt Halls",
      earth: ["#3a2733", "#583c47", "#79555a", "#99726d", "#b69284", "#d5b6a0"],
      rock: ["#292c48", "#404564", "#5c6383", "#7d84a3", "#a3a9c1", "#d0d4e1"],
      wall: ["#171225", "#261d38", "#392c4e", "#4f3f66", "#685680", "#86739c"],
      tint: "#e8639f", tintA: 0.6, shade: "#7f7888", glow: "#ffd9ec", glow2: "#ffb27a",
      trim: "salt", trimRamp: ["#c9a4b4", "#f0d6dc", "#ffffff"], ambient: [168, 146, 172], mote: ["#ffe6f2", "#ffd0a8"], drift: -0.6 },
    abyss: { name: "Sunken Abyss",
      earth: ["#14232b", "#1f3840", "#2d5056", "#3f6b6c", "#588885", "#7eaaa1"],
      rock: ["#1c1c3d", "#2d2e5a", "#43457a", "#5d619a", "#7e83ba", "#adb1da"],
      wall: ["#070d20", "#0d1730", "#152445", "#20355d", "#2f4a78", "#446496"],
      tint: "#0f6fe8", tintA: 0.55, shade: "#6f86a8", glow: "#46ffe0", glow2: "#ff7ad0",
      trim: "moss", trimRamp: ["#154b58", "#1f7f80", "#4fd0b0"], ambient: [124, 152, 190], mote: ["#8dfff0", "#c5e8ff"], drift: -1.4 },
    gold: { name: "Golden Vaults",
      earth: ["#28180b", "#402710", "#5c3a17", "#7a5022", "#996b31", "#bf8f4a"],
      rock: ["#262238", "#3a344e", "#524a67", "#6d6482", "#8d849f", "#b6aec2"],
      wall: ["#110d1c", "#1d162c", "#2c2240", "#3f3156", "#55436e", "#705c8a"],
      tint: "#8d55ff", tintA: 0.55, shade: "#7e7890", glow: "#ffd45c", glow2: "#c79aff",
      trim: "gravel", trimRamp: ["#6f5320", "#ab8230", "#ffd970"], ambient: [160, 146, 172], mote: ["#ffe08a", "#d6b8ff"], drift: -1 }
  };
  const ORDER = ["crystal", "moss", "copper", "frost", "abyss", "salt", "ember", "gold"];

  // Which cavern each mine is dressed as, in the order of the MINES list in
  // mission-map.js. It sets a mood; it is not a claim about the mine's geology.
  const MISSION_BIOMES = [
    "copper", "crystal", "salt", "moss", "ember", "copper", "gold", "moss", "gold", "frost",      //  1-10
    "frost", "crystal", "abyss", "abyss", "salt", "crystal", "moss", "frost", "ember", "gold",    // 11-20
    "frost", "copper", "frost", "moss", "salt", "copper", "ember", "crystal", "gold", "abyss",    // 21-30
    "gold"];

  let current = "crystal";
  function chooseBiome(mode, level) {
    if (mode === "random") current = ORDER[level % ORDER.length];
    else if (mode === "custom") current = MISSION_BIOMES[level] || "crystal";
    else if (mode === "elementrun") current = ["crystal", "gold", "abyss"][level % 3];
    else if (mode === "tutorial") current = ["crystal", "copper", "moss", "frost", "gold", "ember"][level % 6];
    else current = "crystal";
  }
  function biome() { return BIOMES[current]; }

  // ─── Colours ───
  function rgb(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
  function mix(a, b, t) {
    const p = rgb(a), q = rgb(b);
    return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join("");
  }

  // ─── A tiny pixel canvas: polygons without soft edges ───
  class Pixels {
    constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(null); }
    set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c; return this; }
    get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.p[y * this.w + x] : null; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
    // points as fractions of the canvas, so one drawing serves every size
    poly(points, c) {
      const pts = points.map(p => [p[0] * this.w, p[1] * this.h]);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const cx = x + .5, cy = y + .5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const a = pts[i], b = pts[j];
          if ((a[1] > cy) !== (b[1] > cy) && cx < (b[0] - a[0]) * (cy - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
        }
        if (inside) this.set(x, y, c);
      }
      return this;
    }
    outline(c) {
      const edge = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
        if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) edge.push([x, y]);
      edge.forEach(p => this.set(p[0], p[1], c));
      return this;
    }
    canvas(width, height) {
      const small = document.createElement("canvas");
      small.width = this.w; small.height = this.h;
      const g = small.getContext("2d");
      this.p.forEach((c, i) => { if (c) { g.fillStyle = c; g.fillRect(i % this.w, Math.floor(i / this.w), 1, 1); } });
      if (!width) return small;
      const big = document.createElement("canvas");
      big.width = width; big.height = height || width;
      const b = big.getContext("2d");
      b.imageSmoothingEnabled = false;
      b.drawImage(small, 0, 0, big.width, big.height);
      return big;
    }
  }

  // Pixels per tile for everything painted here: about two screen pixels each
  function grain(tile) { return Math.max(12, Math.round(tile / Math.max(1, Math.round(tile / 21)))); }

  // ─── Finished pictures, kept by name ───
  const cache = new Map();
  function cached(key, make) {
    let hit = cache.get(key);
    if (!hit) {
      if (cache.size > 420) cache.clear();
      hit = make();
      cache.set(key, hit);
    }
    return hit;
  }

  // ─── Ground: one seamless picture eight tiles across ───
  const SPAN = 8;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // smooth noise that repeats every `period` lattice cells
  function noiseField(seed, period) {
    const R = gfx.terrainRng(seed), v = [];
    for (let i = 0; i < period * period; i++) v.push(R());
    return (x, y) => {                                  // x, y in 0..1 across the picture
      const fx = x * period, fy = y * period, x0 = Math.floor(fx), y0 = Math.floor(fy);
      let tx = fx - x0, ty = fy - y0;
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const at = (a, b) => v[((b % period + period) % period) * period + (a % period + period) % period];
      const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx;
      const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
      return top + (low - top) * ty;
    };
  }

  function groundValues(kind, n, seed) {
    const out = new Float32Array(n * n);
    const R = gfx.terrainRng(seed);
    if (kind === "earth") {
      const broad = noiseField(seed + 1, 7), mid = noiseField(seed + 2, 22), fine = noiseField(seed + 3, 64);
      const h = (x, y) => {
        const u = x / n, v = y / n, bend = broad(u, v);
        // layers of sediment, gently folded
        const layer = Math.sin((v * SPAN * 1.5 + bend * 1.6) * Math.PI * 2);
        return mid(u, v) * .9 + fine(u, v) * .42 + layer * .16;
      };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
        out[y * n + x] = .43 + (h(x, y) - h(x - 1, y - 1)) * .85 + (broad(x / n, y / n) - .5) * .34;
      // stones, lit from the upper left
      for (let i = 0; i < 74; i++) {
        const cx = R() * n, cy = R() * n, r = 1.1 + R() * R() * 3.2;
        for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
          const d = Math.hypot(x, y * 1.35) / r;
          const at = ((Math.floor(cy) + y + n) % n) * n + (Math.floor(cx) + x + n) % n;
          if (d <= 1) out[at] = .62 - (x + y) / r * .16;
          else if (d < 1.55 && x + y > 0) out[at] = .1;
        }
      }
    } else if (kind === "rock") {
      // broad chipped faces, each tilted its own way, with dark joints between
      const cells = 12, seeds = [];
      for (let i = 0; i < cells * cells; i++) seeds.push([R(), R(), R() * Math.PI * 2, R()]);
      const rough = noiseField(seed + 4, 40);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const gx = x / n * cells, gy = y / n * cells, cx = Math.floor(gx), cy = Math.floor(gy);
        let d1 = 9, d2 = 9, best = seeds[0], bx = 0, by = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const q = seeds[((cy + j + cells) % cells) * cells + (cx + i + cells) % cells];
          const dx = cx + i + .12 + q[0] * .76 - gx, dy = cy + j + .12 + q[1] * .76 - gy;
          const d = Math.hypot(dx, dy);
          if (d < d1) { d2 = d1; d1 = d; best = q; bx = -dx; by = -dy; } else if (d < d2) d2 = d;
        }
        let v = .56 + (best[3] - .5) * .26 - (bx * Math.cos(best[2] * .3) + by) * .34 + (rough(x / n, y / n) - .5) * .22;
        const edge = d2 - d1;
        if (edge < .075) v = .07;
        else if (edge < .16) v += by < 0 ? .22 : -.14;
        out[y * n + x] = v;
      }
    } else {
      // masonry: two staggered courses to a tile
      const rough = noiseField(seed + 5, 48), courses = SPAN * 2;
      const tone = [];
      for (let i = 0; i < courses * SPAN; i++) tone.push(R());
      const cw = n / SPAN, ch = n / courses;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const row = Math.floor(y / ch), off = row % 2 ? cw / 2 : 0;
        const col = Math.floor(((x + off) % n) / cw), ix = (x + off) % cw, iy = y - row * ch;
        let v = .42 + (tone[row * SPAN + col] - .5) * .24 + (rough(x / n, y / n) - .5) * .34;
        if (ix < 1 || iy < 1) v = .02;
        else if (iy < 2) v += .24;
        else if (iy > ch - 1.2 || ix > cw - 1.2) v -= .18;
        out[y * n + x] = v;
      }
    }
    return out;
  }

  // The picture for one kind of ground, one pixel wider than the span so that
  // neighbouring copies overlap and no seam shows between tiles.
  function groundCanvas(kind, tile) {
    return cached(kind + current + tile, () => {
      const n = SPAN * grain(tile), six = biome()[kind], ramp = [];
      for (let i = 0; i < 11; i++) ramp.push(rgb(i % 2 ? mix(six[(i - 1) / 2], six[(i + 1) / 2], .5) : six[i / 2]));
      const values = cached("values" + kind + n, () => groundValues(kind, n, kind === "earth" ? 101 : kind === "rock" ? 404 : 303));
      const small = document.createElement("canvas");
      small.width = small.height = n;
      const g = small.getContext("2d"), image = g.createImageData(n, n);
      for (let i = 0; i < n * n; i++) {
        const x = i % n, y = Math.floor(i / n);
        const dither = (BAYER[(y % 4) * 4 + x % 4] / 16 - .47) * .4;
        const c = ramp[Math.max(0, Math.min(10, Math.round(values[i] * 12 - 1 + dither)))];
        image.data[i * 4] = c[0]; image.data[i * 4 + 1] = c[1]; image.data[i * 4 + 2] = c[2]; image.data[i * 4 + 3] = 255;
      }
      g.putImageData(image, 0, 0);
      const big = document.createElement("canvas"), size = SPAN * tile;
      big.width = big.height = size + 1;
      const b = big.getContext("2d");
      b.imageSmoothingEnabled = false;
      b.drawImage(small, 0, 0, size, size);
      b.drawImage(big, 0, 0, 1, size, size, 0, 1, size);
      b.drawImage(big, 0, 0, size + 1, 1, 0, size, size + 1, 1);
      return big;
    });
  }

  function ground(kind, px, py) {
    const tile = gfx.tile;
    const x = ((gfx.cellX % SPAN) + SPAN) % SPAN, y = ((gfx.cellY % SPAN) + SPAN) % SPAN;
    gfx.ctx.drawImage(groundCanvas(kind, tile), x * tile, y * tile, tile + 1, tile + 1, px, py, tile + 1, tile + 1);
  }

  // Ore: chunky nuggets bedded in the same earth as everything around them
  function ore(px, py) {
    const tile = gfx.tile, pick = Math.floor(gfx.cellRand(gfx.cellX, gfx.cellY, 71) * 6);
    gfx.ctx.drawImage(cached("ore" + pick + tile, () => {
      const n = grain(tile), art = new Pixels(n, n), R = gfx.terrainRng(900 + pick * 37);
      for (let i = 0; i < 7; i++) {
        // along a slanting vein, so neighbouring tiles read as one seam
        const t = (i + .3 + R() * .5) / 7;
        const x = Math.round(t * (n - 4)) + 1, y = Math.round(n * (.72 - t * .42) + (R() - .5) * n * .5);
        const w = 2 + Math.floor(R() * 2.4), h = 2 + Math.floor(R() * 1.6);
        art.rect(x, y, w, h, "#e9a62c");
        art.rect(x, y, w, 1, "#ffdf70");
        art.set(x, y, "#fff6c4");
        art.rect(x + w - 1, y + h - 1, 1, 1, "#9c5a14");
      }
      return art.outline("#2b150a").canvas(tile);
    }), px, py);
  }

  // ─── The cave behind the tunnels: the title painting, in the biome's colours ───
  const painting = new Image();
  painting.onload = () => { cache.forEach((v, k) => { if (k.startsWith("cave")) cache.delete(k); }); };
  painting.src = "cavern.png";

  function backdrop() {
    if (!painting.complete || !painting.naturalWidth) return null;
    return cached("cave" + current, () => {
      // the middle of the picture: waterfalls, bridges and huts, without the miner
      const b = biome(), sx = Math.round(painting.naturalWidth * .255), w = Math.round(painting.naturalWidth * .335), h = painting.naturalHeight;
      const c = document.createElement("canvas");
      c.width = w * 2; c.height = h;
      const g = c.getContext("2d");
      g.drawImage(painting, sx, 0, w, h, 0, 0, w, h);
      g.save(); g.translate(w * 2, 0); g.scale(-1, 1); g.drawImage(painting, sx, 0, w, h, 0, 0, w, h); g.restore();
      g.globalCompositeOperation = "color";
      g.globalAlpha = b.tintA; g.fillStyle = b.tint; g.fillRect(0, 0, c.width, h);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "multiply";
      g.fillStyle = b.shade; g.fillRect(0, 0, c.width, h);
      return c;
    });
  }

  // one cell of the cave. The picture spans 24 tiles from top to bottom.
  function cave(px, py) {
    const pic = backdrop();
    if (!pic) return false;
    const tile = gfx.tile, scale = pic.height / (24 * tile), side = Math.ceil(tile * scale);
    let sx = Math.floor((px + gfx.bgX) * scale) % pic.width, sy = Math.floor((py + gfx.bgY) * scale) % pic.height;
    if (sx < 0) sx += pic.width;
    if (sy < 0) sy += pic.height;
    const w = Math.min(side, pic.width - sx), h = Math.min(side, pic.height - sy);
    const ctx = gfx.ctx, dw = tile * w / side, dh = tile * h / side, was = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pic, sx, sy, w, h, px, py, dw, dh);
    if (w < side) ctx.drawImage(pic, 0, sy, side - w, h, px + dw, py, tile - dw, dh);
    if (h < side) ctx.drawImage(pic, sx, 0, w, side - h, px, py + dh, dw, tile - dh);
    if (w < side && h < side) ctx.drawImage(pic, 0, 0, side - w, side - h, px + dw, py + dh, tile - dw, tile - dh);
    ctx.imageSmoothingEnabled = was;
    return true;
  }

  // ─── Boulder: a rough stone ball, the same in every cavern ───
  const STONE = ["#24222e", "#3f3c4a", "#5f5b69", "#85808d", "#aea9b2", "#ded9dc"];
  function boulder(tile) {
    return cached("boulder" + tile, () => {
      const n = grain(tile), art = new Pixels(n, n), bumps = noiseField(77, 6), half = n / 2;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dx = (x + .5 - half) / half, dy = (y + .5 - half) / half, a = Math.atan2(dy, dx);
        const edge = .86 + .035 * Math.sin(a * 5 + .8) + .03 * Math.sin(a * 3 - 1), d = Math.hypot(dx, dy) / edge;
        if (d > 1) continue;
        const v = .56 - (dx * .34 + dy * .5) - d * d * .2 + (bumps(x / n, y / n) - .5) * .5;
        const dither = (BAYER[(y % 4) * 4 + x % 4] / 16 - .47) * .5;
        art.set(x, y, STONE[Math.max(1, Math.min(5, Math.floor(v * 6 + dither)))]);
      }
      [[.36, .3], [.42, .38], [.44, .46], [.52, .52], [.54, .6], [.66, .34], [.7, .42]].forEach(p => {
        const x = Math.floor(p[0] * n), y = Math.floor(p[1] * n);
        art.set(x, y, STONE[0]); art.set(x + 1, y + 1, STONE[4]);
      });
      return art.outline("#14121b").canvas(tile);
    });
  }

  // ─── Element gems ───
  // The shape is a fact, not decoration: how the pure element comes at room
  // temperature. Gases float in a glass bubble, the two liquids hang as drops,
  // metals are cut six-sided, and the other solids are pointed crystals.
  const GASES = "H He N O F Ne Cl Ar Kr Xe Rn".split(" "), LIQUIDS = ["Br", "Hg"];
  const NOT_METAL = { nonmetal: 1, metalloid: 1, halogen: 1, noble: 1 };
  function gemShape(symbol) {
    if (GASES.includes(symbol)) return "gas";
    if (LIQUIDS.includes(symbol)) return "liquid";
    return NOT_METAL[Game.ui && Game.ui._ptGroupMap[symbol]] ? "solid" : "metal";
  }

  function gem(symbol, color, tile) {
    return cached("gem" + symbol + color + tile, () => {
      const n = grain(tile), art = new Pixels(n, n), kind = gemShape(symbol);
      const full = color.length === 4 ? "#" + color[1] + color[1] + color[2] + color[2] + color[3] + color[3] : color;
      const c = rgb(full), grey = Math.max(...c) - Math.min(...c) < 34;
      const base = grey ? mix(full, "#7fa4d8", .22) : full;      // silvery metals pick up the cave's blue
      const lit = t => t > 0 ? mix(base, "#ffffff", t) : mix(base, "#120a30", -t);
      if (kind === "gas" || kind === "liquid") {
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1;
          let d;
          if (kind === "gas") d = Math.hypot(u, v) / .84;
          else {
            const w = v < .12 ? Math.max(0, (v + .95) / 1.07) ** 1.35 * .68 : Math.sqrt(Math.max(0, 1 - ((v - .2) / .7) ** 2)) * .7;
            d = v < -.94 || w <= 0 ? 2 : Math.abs(u) / w;
            if (d <= 1) d = Math.max(d, Math.hypot(u, v - .2) / .98 * .9);
          }
          if (d > 1) continue;
          let t = -.12 - (u * .3 + v * .42);
          if (kind === "gas") {
            const swirl = Math.sin(Math.atan2(v, u) * 2 + d * 6);
            t = d > .8 ? .42 - (u + v) * .2 : -.28 + swirl * .2;
          } else if (d > .82) t -= .2;
          art.set(x, y, lit(Math.max(-.62, Math.min(.72, Math.round(t * 6) / 6))));
        }
        art.rect(Math.round(n * .3), Math.round(n * .26), 2, 2, "#ffffff").set(Math.round(n * .3) + 2, Math.round(n * .26), "#ffffff");
      } else {
        const outer = kind === "metal"
          ? [[.5, .06], [.88, .28], [.88, .72], [.5, .95], [.12, .72], [.12, .28]]
          : [[.5, .03], [.76, .3], [.87, .5], [.5, .97], [.13, .5], [.24, .3]];
        const inner = outer.map(p => [.5 + (p[0] - .5) * .56, .48 + (p[1] - .48) * .56]);
        outer.forEach((p, i) => {
          const j = (i + 1) % outer.length, q = outer[j];
          const mx = (p[0] + q[0]) / 2 - .5, my = (p[1] + q[1]) / 2 - .5, len = Math.hypot(mx, my) || 1;
          const t = -(mx * .6 + my * .8) / len;                     // towards the light, upper left
          art.poly([p, q, inner[j], inner[i]], lit(t > 0 ? t * .62 : t * .55));
        });
        art.poly(inner, lit(.1));
        art.poly([inner[0], inner[1], inner[5]], lit(.34));
      }
      return art.outline("#0d0a1e").canvas(tile);
    });
  }

  gfx.ground = ground; gfx.ore = ore; gfx.cave = cave; gfx.boulderPicture = boulder; gfx.gem = gem;

  Game.scenery = { BIOMES, ORDER, MISSION_BIOMES, Pixels, choose: chooseBiome, biome, cached, grain, mix, rgb, noiseField, gemShape, backdrop,
    get current() { return current; }, set current(name) { if (BIOMES[name]) current = name; } };
})();
