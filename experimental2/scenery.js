"use strict";

// ═══════════════════════════════════════════════════════════════════
// scenery.js - what the ground looks like: the eight kinds of cavern, their
// earth, rock and masonry, the cave seen through the tunnels, the boulder and
// the element gems. All of it is painted once per level and tile size, at the
// full resolution of the screen, into offscreen canvases and then only copied.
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

  // a ramp of hex colours as a function of 0..1, blending between the steps
  function blend(colors) {
    const c = colors.map(rgb), last = c.length - 1;
    return t => {
      const f = Math.max(0, Math.min(last, t * last)), i = Math.min(last - 1, Math.floor(f)), k = f - i;
      return [c[i][0] + (c[i + 1][0] - c[i][0]) * k, c[i][1] + (c[i + 1][1] - c[i][1]) * k, c[i][2] + (c[i + 1][2] - c[i][2]) * k];
    };
  }
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

  // ─── A picture made of smooth shapes ───
  // Every drawing is laid out on a sheet UNITS wide and high, whatever its size
  // in pixels, so one drawing serves every screen and is sharp on all of them.
  const UNITS = 21;
  class Art {
    constructor(size, units = UNITS) {
      this.size = size; this.units = units;
      this.c = document.createElement("canvas");
      this.c.width = this.c.height = size;
      this.g = this.c.getContext("2d");
      this.g.scale(size / units, size / units);
      this.g.lineCap = this.g.lineJoin = "round";
    }
    rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); return this; }
    // a round spot, or an oval one with its own height ry, turned by `turn`
    dot(x, y, r, c, ry, turn) {
      this.g.fillStyle = c;
      this.g.beginPath(); this.g.ellipse(x, y, r, ry || r, turn || 0, 0, Math.PI * 2); this.g.fill();
      return this;
    }
    shape(points, c) {
      const g = this.g;
      g.beginPath(); points.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
      g.fillStyle = c; g.fill();
      g.strokeStyle = c; g.lineWidth = this.units * .012; g.stroke();       // no hairline between two facets
      return this;
    }
    // the same with points as fractions of the sheet
    poly(points, c) { return this.shape(points.map(p => [p[0] * this.units, p[1] * this.units]), c); }
    // a curve that bends smoothly past the points
    line(points, width, c) {
      const g = this.g, n = points.length;
      g.beginPath(); g.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(points[i][0], points[i][1], (points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2);
      g.lineTo(points[n - 1][0], points[n - 1][1]);
      g.strokeStyle = c; g.lineWidth = width; g.stroke();
      return this;
    }
    // pixel by pixel: paint(u, v) with u, v in 0..1 gives [r, g, b, opacity] or nothing
    shade(paint) {
      const n = this.size, layer = document.createElement("canvas");
      layer.width = layer.height = n;
      const g = layer.getContext("2d"), image = g.createImageData(n, n);
      for (let y = 0, at = 0; y < n; y++) for (let x = 0; x < n; x++, at += 4) {
        const c = paint((x + .5) / n, (y + .5) / n);
        if (c) { image.data[at] = c[0]; image.data[at + 1] = c[1]; image.data[at + 2] = c[2]; image.data[at + 3] = c[3] * 255; }
      }
      g.putImageData(image, 0, 0);
      this.g.drawImage(layer, 0, 0, this.units, this.units);
      return this;
    }
    outline(c, width = .75) {
      const n = this.size, shadow = document.createElement("canvas"), out = document.createElement("canvas");
      shadow.width = shadow.height = out.width = out.height = n;
      const s1 = shadow.getContext("2d"), o = out.getContext("2d"), r = Math.max(.8, width * n / this.units);
      s1.drawImage(this.c, 0, 0);
      s1.globalCompositeOperation = "source-in"; s1.fillStyle = c; s1.fillRect(0, 0, n, n);
      for (let i = 0; i < 16; i++) o.drawImage(shadow, Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r);
      o.drawImage(this.c, 0, 0);
      this.c = out;
      return this;
    }
    canvas() { return this.c; }
  }

  // Samples per tile for the ground: as fine as the screen, within reason
  function grain(tile) { return Math.max(12, Math.min(GROUND_MAX, tile)); }
  const GROUND_MAX = 64;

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
    const R = gfx.terrainRng(seed), k = n / (SPAN * UNITS);           // k: samples to a unit
    if (kind === "earth") {
      const broad = noiseField(seed + 1, 7), mid = noiseField(seed + 2, 22), fine = noiseField(seed + 3, 64), grit = noiseField(seed + 6, 190);
      const height = new Float32Array(n * n), swell = new Float32Array(n * n);
      for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
        const u = x / n, v = y / n, bend = swell[i] = broad(u, v);
        // layers of sediment, gently folded
        const layer = Math.sin((v * SPAN * 1.5 + bend * 1.6) * Math.PI * 2);
        height[i] = mid(u, v) * .9 + fine(u, v) * .42 + grit(u, v) * .12 + layer * .16;
      }
      // light from the upper left: how much higher is this spot than the one before it?
      const back = Math.max(1, Math.round(k));
      for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
        const before = height[((y - back + n) % n) * n + (x - back + n) % n];
        out[i] = .43 + (height[i] - before) * k / back * .85 + (swell[i] - .5) * .34 + (R() - .5) * .035;
      }
      const S1 = gfx.terrainRng(seed + 9);
      for (let i = 0; i < 74; i++) {
        const cx = S1() * n, cy = S1() * n, r = (1.1 + S1() * S1() * 3.2) * k, a0 = S1() * 6, far = Math.ceil(r * 1.8) + 1;
        for (let y = -far; y <= far; y++) for (let x = -far; x <= far; x++) {
          const a = Math.atan2(y, x), d = Math.hypot(x, y * 1.3) / r / (1 + .1 * Math.sin(a * 3 + a0) + .06 * Math.sin(a * 5 - a0));
          if (d > 1.7) continue;
          const at = ((Math.floor(cy) + y + n) % n) * n + (Math.floor(cx) + x + n) % n;
          const dark = (1 - step(1, 1.6, d)) * step(-.2, .7, (x + y) / r / 1.4);
          out[at] += (.1 - out[at]) * dark * .9;
          const body = clamp((1 - d) * r + .5);
          out[at] += (.61 - (x + y) / r * .17 - d * d * .06 + (out[at] - .43) * .2 - out[at]) * body;
        }
      }
    } else if (kind === "rock") {
      // broad chipped faces, each tilted its own way, with dark joints between
      const cells = 12, seeds = [];
      for (let i = 0; i < cells * cells; i++) seeds.push([R(), R(), R() * Math.PI * 2, R()]);
      const rough = noiseField(seed + 4, 40), fine = noiseField(seed + 7, 150), soft = .02;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const gx = x / n * cells, gy = y / n * cells, cx = Math.floor(gx), cy = Math.floor(gy);
        let d1 = 9, d2 = 9, best = seeds[0], bx = 0, by = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const q = seeds[((cy + j + cells) % cells) * cells + (cx + i + cells) % cells];
          const dx = cx + i + .12 + q[0] * .76 - gx, dy = cy + j + .12 + q[1] * .76 - gy;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) { d2 = d1; d1 = d; best = q; bx = -dx; by = -dy; } else if (d < d2) d2 = d;
        }
        const u = x / n, v0 = y / n, edge = d2 - d1;
        let v = .56 + (best[3] - .5) * .26 - (bx * Math.cos(best[2] * .3) + by) * .34 + (rough(u, v0) - .5) * .22 + (fine(u, v0) - .5) * .13 + (R() - .5) * .025;
        v += (.04 - .36 * step(-.12, .12, by) + .18) * (1 - step(.1, .19, edge));
        out[y * n + x] = v + (.07 - v) * (1 - step(.06 - soft, .06 + soft, edge));
      }
    } else {
      // masonry: two staggered courses to a tile
      const rough = noiseField(seed + 5, 48), fine = noiseField(seed + 8, 170), courses = SPAN * 2;
      const tone = [];
      for (let i = 0; i < courses * SPAN; i++) tone.push(R());
      const cw = UNITS, ch = UNITS / 2, wide = SPAN * UNITS;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const X = (x + .5) / k, Y = (y + .5) / k, u = x / n, w = y / n, wear = rough(u, w);
        const row = Math.floor(Y / ch), off = row % 2 ? cw / 2 : 0;
        const col = Math.floor(((X + off) % wide) / cw), ix = (X + off) % cw, iy = Y - row * ch;
        // how far inside the stone, its corners rounded and its edges worn
        const qx = Math.max(0, Math.abs(ix - cw / 2) - cw / 2 + 2), qy = Math.max(0, Math.abs(iy - ch / 2) - ch / 2 + 2);
        const inside = 1.5 - Math.hypot(qx, qy) + (wear - .5) * .7;
        let v = .42 + (tone[row * SPAN + col] - .5) * .24 + (wear - .5) * .3 + (fine(u, w) - .5) * .16 + (R() - .5) * .025;
        const rim = 1 - step(.5, 1.5, inside);
        v += rim * (iy < ch / 2 ? .22 * step(1.6, .4, ix > cw - 2 ? 2 : 0) : -.17);
        out[y * n + x] = v + (.02 - v) * (1 - step(-.1, .5, inside));
      }
    }
    return out;
  }

  // The picture for one kind of ground, one pixel wider than the span so that
  // neighbouring copies overlap and no seam shows between tiles.
  function groundCanvas(kind, tile) {
    return cached(kind + current + tile, () => {
      const n = SPAN * grain(tile), tone = blend(biome()[kind]);
      const values = cached("values" + kind + n, () => groundValues(kind, n, kind === "earth" ? 101 : kind === "rock" ? 404 : 303));
      // one sample more on every side, so that enlarging it blends across the join
      const m = n + 2, small = document.createElement("canvas");
      small.width = small.height = m;
      const g = small.getContext("2d"), image = g.createImageData(m, m);
      for (let y = 0, at = 0; y < m; y++) for (let x = 0; x < m; x++, at += 4) {
        const c = tone(values[((y - 1 + n) % n) * n + (x - 1 + n) % n] * 1.2 - .1);
        image.data[at] = c[0]; image.data[at + 1] = c[1]; image.data[at + 2] = c[2]; image.data[at + 3] = 255;
      }
      g.putImageData(image, 0, 0);
      const big = document.createElement("canvas"), size = SPAN * tile, e = tile / grain(tile);
      big.width = big.height = size + 1;
      const b = big.getContext("2d");
      b.imageSmoothingQuality = "high";
      b.drawImage(small, -e, -e, m * e, m * e);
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
      const n = UNITS, art = new Art(tile), R = gfx.terrainRng(900 + pick * 37);
      for (let i = 0; i < 7; i++) {
        // along a slanting vein, so neighbouring tiles read as one seam
        const t = (i + .3 + R() * .5) / 7, side = (i % 2 ? 1 : -1) * (.5 + R() * 3.2);
        const x = 2 + t * (n - 4) + side * .45, y = n * (.72 - t * .42) + side, r = [1.9, 1.05, 1.45, .8, 1.7, 1.1, 1.3][(i + pick) % 7] * (.85 + R() * .3);
        // an angular lump: lit top, broad front, dark foot
        const lean = (R() - .5) * .5, p = [[-1.1, .1], [-.55, -.8], [.45, -.95], [1.15, -.2], [.8, .75], [-.5, .85]]
          .map(q => [x + (q[0] + q[1] * lean) * r * (.9 + R() * .25), y + q[1] * r * (.8 + R() * .25)]);
        const mid = [x - r * .1, y - r * .15], right = [x + r * .55, y - r * .1];
        art.shape(p, "#e2992a");
        art.shape([p[0], p[1], mid], "#ffcf55").shape([p[1], p[2], right, mid], "#ffe48a");
        art.shape([p[2], p[3], right], "#eeb03a").shape([p[3], p[4], p[5], mid, right], "#c47a1c").shape([p[5], p[0], mid], "#dd9428");
        art.line([p[1], mid], .22, "#fff6c4").dot(p[1][0] + r * .35, p[1][1] + r * .22, r * .2, "#fffbe6", r * .13);
      }
      return art.outline("#2b150a", .55).canvas();
    }), px, py);
  }

  // ─── The cave behind the tunnels: the title painting, in the biome's colours ───
  const painting = new Image();
  painting.onload = () => { cache.forEach((v, k) => { if (k.startsWith("cave")) cache.delete(k); }); };
  painting.src = "cavern.png";

  function backdrop() {
    if (!painting.complete || !painting.naturalWidth) return null;
    const high = CAVE_TILES * gfx.tile, name = "cave" + current + high;
    return cache.get(name) || cached(name, () => {
      cache.forEach((v, k) => { if (k.startsWith("cave")) cache.delete(k); });      // it is large: keep only one
      // the middle of the picture: waterfalls, bridges and huts, without the miner
      const b = biome(), sx = Math.round(painting.naturalWidth * .255), w = Math.round(painting.naturalWidth * .335), h = painting.naturalHeight;
      const wide = Math.round(w * high / h), c = document.createElement("canvas");
      c.width = wide * 2; c.height = high;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(painting, sx, 0, w, h, 0, 0, wide, high);
      g.save(); g.translate(wide * 2, 0); g.scale(-1, 1); g.drawImage(painting, sx, 0, w, h, 0, 0, wide, high); g.restore();
      g.globalCompositeOperation = "color";
      g.globalAlpha = b.tintA; g.fillStyle = b.tint; g.fillRect(0, 0, c.width, high);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "multiply";
      g.fillStyle = b.shade; g.fillRect(0, 0, c.width, high);
      return c;
    });
  }

  // one cell of the cave, copied pixel for pixel
  const CAVE_TILES = 24;                                       // the height of the picture
  function cave(px, py) {
    const pic = backdrop();
    if (!pic) return false;
    const ctx = gfx.ctx, tile = gfx.tile;
    let sx = Math.floor(px + gfx.bgX) % pic.width, sy = Math.floor(py + gfx.bgY) % pic.height;
    if (sx < 0) sx += pic.width;
    if (sy < 0) sy += pic.height;
    const w = Math.min(tile, pic.width - sx), h = Math.min(tile, pic.height - sy);
    ctx.drawImage(pic, sx, sy, w, h, px, py, w, h);
    if (w < tile) ctx.drawImage(pic, 0, sy, tile - w, h, px + w, py, tile - w, h);
    if (h < tile) ctx.drawImage(pic, sx, 0, w, tile - h, px, py + h, w, tile - h);
    if (w < tile && h < tile) ctx.drawImage(pic, 0, 0, tile - w, tile - h, px + w, py + h, tile - w, tile - h);
    return true;
  }

  // ─── Boulder: a rough stone ball, the same in every cavern ───
  const STONE = ["#24222e", "#3f3c4a", "#5f5b69", "#85808d", "#aea9b2", "#ded9dc"];
  function boulder(tile) {
    return cached("boulder" + tile, () => {
      const art = new Art(tile), bumps = noiseField(77, 6), fine = noiseField(78, 17), tone = blend(STONE), n = UNITS;
      art.shade((u, v) => {
        const dx = u * 2 - 1, dy = v * 2 - 1, a = Math.atan2(dy, dx);
        const edge = .88 + .02 * Math.sin(a * 5 + .8) + .016 * Math.sin(a * 3 - 1) + .008 * Math.sin(a * 11), d = Math.hypot(dx, dy) / edge;
        const cover = clamp((1 - d) * edge * tile / 2 + .5);
        if (!cover) return null;
        const light = .64 - (dx * .36 + dy * .48) - d * d * .2 + (bumps(u, v) - .5) * .36 + (fine(u, v) - .5) * .2;
        return tone(Math.max(.12, light)).concat(cover);
      });
      // pits and a crack, each with a lit lower lip
      [[.36, .3, .5], [.42, .4, .42], [.66, .34, .62], [.7, .46, .4], [.56, .66, .55], [.32, .58, .4]].forEach(p => {
        art.dot(p[0] * n + .22, p[1] * n + .25, p[2], STONE[4], p[2] * .8).dot(p[0] * n, p[1] * n, p[2], STONE[0], p[2] * .8);
      });
      const crack = [[.44, .44], [.5, .5], [.52, .58], [.6, .63], [.63, .73]].map(p => [p[0] * n, p[1] * n]);
      art.line(crack.map(p => [p[0] + .3, p[1] + .3]), .4, STONE[4]).line(crack, .5, STONE[0]);
      return art.outline("#14121b").canvas();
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
      const art = new Art(tile), kind = gemShape(symbol), n = UNITS;
      const full = color.length === 4 ? "#" + color[1] + color[1] + color[2] + color[2] + color[3] + color[3] : color;
      const c = rgb(full), grey = Math.max(...c) - Math.min(...c) < 34;
      const base = grey ? mix(full, "#7fa4d8", .22) : full;      // silvery metals pick up the cave's blue
      const lit = t => t > 0 ? mix(base, "#ffffff", t) : mix(base, "#120a30", -t);
      if (kind === "gas" || kind === "liquid") {
        const tone = blend([lit(-.62), lit(-.4), lit(-.2), base, lit(.24), lit(.48), lit(.72)]);
        art.shade((x, y) => {
          const u = x * 2 - 1, v = y * 2 - 1;
          let d, reach = .84;
          if (kind === "gas") d = Math.hypot(u, v) / .84;
          else {
            const w = v < .12 ? Math.max(0, (v + .95) / 1.07) ** 1.35 * .68 : Math.sqrt(Math.max(0, 1 - ((v - .2) / .7) ** 2)) * .7;
            d = v < -.94 || w <= 0 ? 2 : Math.abs(u) / w; reach = Math.max(.1, w);
            if (d <= 1) d = Math.max(d, Math.hypot(u, v - .2) / .98 * .9);
          }
          const cover = clamp((1 - d) * reach * tile / 2 + .5);
          if (!cover) return null;
          let t = -.12 - (u * .3 + v * .42);
          if (kind === "gas") {
            const glass = .42 - (u + v) * .2, inside = -.28 + Math.sin(Math.atan2(v, u) * 2 + d * 6) * .2;
            t = inside + (glass - inside) * step(.74, .84, d);
          } else t -= .2 * step(.7, .95, d);
          return tone((Math.max(-.62, Math.min(.72, t)) + .62) / 1.34).concat(cover);
        });
        art.dot(n * .35, n * .3, 1.5, "#ffffff", 1, -.7).dot(n * .27, n * .41, .5, "#ffffff", .7, .3);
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
        // light caught along the cut edges
        const at = p => [p[0] * n, p[1] * n];
        inner.forEach((p, i) => art.line([at(p), at(inner[(i + 1) % 6])], .28, lit(i > 2 ? .62 : .3)));
        art.line([at(outer[5]), at(outer[0])], .4, lit(.8));
      }
      return art.outline("#0d0a1e").canvas();
    });
  }

  gfx.ground = ground; gfx.ore = ore; gfx.cave = cave; gfx.boulderPicture = boulder; gfx.gem = gem;

  Game.scenery = { BIOMES, ORDER, MISSION_BIOMES, Art, UNITS, choose: chooseBiome, biome, cached, mix, rgb, noiseField, gemShape, backdrop,
    get current() { return current; }, set current(name) { if (BIOMES[name]) current = name; } };
})();
