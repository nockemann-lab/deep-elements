"use strict";

// ═══════════════════════════════════════════════════════════════════
// atmosphere.js - what makes a tunnel feel like a place: growth and icicles
// along the edges, lanterns and pit props, drifting motes, and the light.
//
// Light is a small picture laid over the frame: a dim ambient colour with a
// pool of light added for the miner's lamp, every gem, lantern, lava cell and
// blast. Multiplying the frame by it colours the whole scene at once.
// Like the rest of the drawing code it only reads the game's state.
// ═══════════════════════════════════════════════════════════════════

(function() {
  const s = Game.state, gfx = Game.gfx, scenery = Game.scenery;
  const { Pixels, cached, grain, mix } = scenery;
  const TAU = Math.PI * 2;

  // Cells that were open cave when the level began. They carry growth and
  // lanterns; a tunnel the miner digs has only bare, ragged edges.
  let natural = new Set(), dressed = [];
  function startLevel() {
    natural = new Set();
    s.grid.forEach((row, y) => row.forEach((t, x) => { if (t === T.EMPTY || t === T.PLAYER) natural.add(y * s.cols + x); }));
    dressed = [];
  }

  // ─── Pictures ───
  const key = (name, pick) => name + pick + scenery.current + gfx.tile;

  function floorTrim(pick) {
    return cached(key("floor", pick), () => {
      const n = grain(gfx.tile), art = new Pixels(n, n), R = gfx.terrainRng(500 + pick * 31), b = scenery.biome(), c = b.trimRamp;
      let swell = 1 + R() * 2;
      for (let x = 0; x < n; x++) {
        swell = Math.max(1, Math.min(3.4, swell + (R() - .5) * 1.3));
        const low = Math.round(swell);
        if (b.trim === "moss") {
          const blade = R() < .3 ? low + 1 + Math.floor(R() * 3) : low;
          art.rect(x, n - blade, 1, blade, c[1]);
          art.set(x, n - blade, c[2]); art.set(x, n - 1, c[0]);
        } else if (b.trim === "snow") {
          art.rect(x, n - low - 1, 1, low + 1, c[1]);
          art.set(x, n - low - 1, c[2]); art.set(x, n - 1, c[0]);
        } else if (b.trim === "salt") {
          const cube = x % 4 === 0 && R() < .5 ? 2 : 0;
          art.rect(x, n - low, 1, low, c[1]); art.set(x, n - low, c[2]);
          if (cube) art.rect(x, n - low - 2, 2, 2, c[2]).set(x + 1, n - low - 1, c[0]);
        } else {
          art.rect(x, n - Math.min(2, low), 1, Math.min(2, low), c[0]);
          if (R() < .34) art.set(x, n - low, c[1]);
          if (R() < .1) art.set(x, n - 1, c[2]);
        }
      }
      return art.canvas(gfx.tile);
    });
  }

  function ceilingTrim(pick) {
    return cached(key("ceiling", pick), () => {
      const n = grain(gfx.tile), art = new Pixels(n, n), R = gfx.terrainRng(700 + pick * 53), b = scenery.biome();
      const icy = b.trim === "snow" || b.trim === "salt", stone = icy ? b.trimRamp : [b.earth[0], b.earth[1], b.earth[3]];
      for (let x = 0; x < n; x++) if (R() < .8) art.rect(x, 0, 1, 1 + Math.floor(R() * 2), stone[0]);
      const spikes = 2 + Math.floor(R() * 3);
      for (let i = 0; i < spikes; i++) {
        const w = 2 + Math.floor(R() * 3), h = 3 + Math.floor(R() * n * .28), x0 = Math.floor(R() * (n - w));
        for (let y = 0; y < h; y++) {
          const half = Math.max(1, Math.round(w * (1 - y / h)));
          art.rect(x0 + Math.floor((w - half) / 2), y, half, 1, stone[1]);
          art.set(x0 + Math.floor((w - half) / 2), y, stone[2]);
        }
      }
      if (b.trim === "moss") for (let i = 0; i < 2; i++) {
        // hanging vines
        let x = Math.floor(R() * n);
        const h = 4 + Math.floor(R() * n * .42);
        for (let y = 0; y < h; y++) {
          if (y % 4 === 3) x += R() < .5 ? -1 : 1;
          art.set(x, y, b.trimRamp[1]);
          if (y % 3 === 1) art.set(x + (y % 2 ? 1 : -1), y, b.trimRamp[2]);
        }
      }
      return art.canvas(gfx.tile);
    });
  }

  // Broken earth along the side of an opening; `turn` quarter turns clockwise from the top
  function raggedEdge(pick, turn, rocky) {
    return cached(key("edge" + turn + (rocky ? "r" : "e"), pick), () => {
      const n = grain(gfx.tile), art = new Pixels(n, n), R = gfx.terrainRng(300 + pick * 17), ramp = scenery.biome()[rocky ? "rock" : "earth"];
      let depth = R() * 2;
      for (let i = 0; i < n; i++) {
        depth = Math.max(0, Math.min(rocky ? 1.6 : 2.6, depth + (R() - .5) * 1.7));
        const d = Math.round(depth);
        for (let k = 0; k < d; k++) {
          const c = k === d - 1 ? ramp[0] : ramp[turn === 2 ? 3 : 2];
          if (turn === 0) art.set(i, k, c);
          else if (turn === 1) art.set(n - 1 - k, i, c);
          else if (turn === 2) art.set(i, n - 1 - k, c);
          else art.set(k, i, c);
        }
      }
      return art.canvas(gfx.tile);
    });
  }

  const PROPS = {
    crystals(art, n, b, R) {
      const x0 = Math.floor(n * (.2 + R() * .45));
      [[0, .36, 3], [3, .5, 3], [-2, .24, 2], [6, .27, 2]].forEach((p, i) => {
        const h = Math.round(n * p[1] * (.75 + R() * .4)), x = x0 + p[0], c = i % 2 ? b.glow2 : b.glow;
        art.rect(x, n - h, p[2], h, mix(c, "#0c1030", .32));
        art.rect(x, n - h, 1, h, c);
        art.set(x + 1, n - h - 1, "#ffffff");
        art.set(x, n - h, "#ffffff");
      });
    },
    mushrooms(art, n, b, R) {
      [[.24, .34, 7], [.52, .2, 5]].forEach((p, i) => {
        const x = Math.floor(n * (p[0] + R() * .16)), h = Math.round(n * p[1]), w = p[2], c = i ? b.glow : b.glow2;
        art.rect(x + (w >> 1), n - h, 1 + (w > 5 ? 1 : 0), h, "#e9dfcf");
        art.rect(x + 1, n - h - 2, w - 2, 1, c);
        art.rect(x, n - h - 1, w, 2, mix(c, "#2a1038", .28));
        art.set(x + 2, n - h - 1, "#ffffff");
      });
    },
    stones(art, n, b, R) {
      let x = Math.floor(n * (.1 + R() * .4));
      for (let i = 0; i < 3; i++) {
        const w = 3 + Math.floor(R() * 4), h = 2 + Math.floor(R() * 2);
        art.rect(x, n - h, w, h, b.rock[2]).rect(x + 1, n - h - 1, w - 2, 1, b.rock[3]).rect(x, n - 1, w, 1, b.rock[0]);
        x += w - 1;
      }
    },
    fern(art, n, b, R) {
      const x = Math.floor(n * (.3 + R() * .4)), c = b.trimRamp;
      for (let i = -2; i <= 2; i++) {
        const h = Math.round(n * (.38 - Math.abs(i) * .07));
        for (let y = 0; y < h; y++) art.set(Math.round(x + i * y * y / h * .3), n - 1 - y, y > h * .6 ? c[2] : c[1]);
      }
    },
    lantern(art, n) {
      const x = Math.floor(n / 2), top = Math.round(n * .26);
      art.rect(x, 0, 1, top, "#3b2b22");
      art.rect(x - 1, top, 3, 1, "#6d4c2c").rect(x - 3, top + 1, 7, 1, "#8a6236");
      art.rect(x - 2, top + 2, 5, 5, "#ffc04a").rect(x - 1, top + 3, 3, 3, "#fff3c0");
      art.rect(x - 3, top + 2, 1, 5, "#5b3f26").rect(x + 3, top + 2, 1, 5, "#5b3f26");
      art.rect(x - 3, top + 7, 7, 1, "#8a6236").rect(x - 1, top + 8, 3, 1, "#5b3f26");
    },
    timber(art, n) {
      // two pit props under a lintel, kept dark: they stand at the back
      const dark = "#2a1b16", mid = "#4b3224", lit = "#6a4a31";
      art.rect(0, 1, n, 3, mid).rect(0, 1, n, 1, lit).rect(0, 4, n, 1, dark);
      [1, n - 4].forEach(x => { art.rect(x, 4, 3, n - 4, mid).rect(x, 4, 1, n - 4, lit).rect(x + 2, 4, 1, n - 4, dark); });
      art.rect(4, 5, 2, 1, dark).rect(n - 6, 5, 2, 1, dark);
    }
  };
  function prop(name, pick) {
    return cached(key("prop" + name, pick), () => {
      const n = grain(gfx.tile), art = new Pixels(n, n);
      PROPS[name](art, n, scenery.biome(), gfx.terrainRng(40 + pick * 97));
      return art.canvas(gfx.tile);
    });
  }

  // ─── Dressing one open cell ───
  // What stands in a cell depends only on its place, so it never flickers.
  function fixture(x, y, up, down, left, right) {
    const r = gfx.cellRand(x, y, 90);
    if (up && down && !left && !right && (x + y * 3) % 6 === 2) return "timber";
    if (up && !down && r < .2) return "lantern";
    if (up && down && r > .93) return "lantern";
    if (!down) return "";
    if (r < .14) return "crystals";
    if (r < .27) return scenery.biome().trim === "moss" ? "mushrooms" : "stones";
    if (r < .38) return scenery.biome().trim === "moss" ? "fern" : "crystals";
    if (r < .46) return "stones";
    return "";
  }

  function dress(px, py, x, y) {
    const id = y + "," + x;
    if (s.waterLevel[id] || s.lavaLevel[id] || s.gasLevel[id]) return;
    const ctx = gfx.ctx, wild = natural.has(y * s.cols + x);
    const up = gfx.solidAt(x, y - 1), down = gfx.solidAt(x, y + 1), left = gfx.solidAt(x - 1, y), right = gfx.solidAt(x + 1, y);
    if (!up && !down && !left && !right) return;
    const pick = n => Math.floor(gfx.cellRand(x, y, n) * 6);
    const rocky = (cx, cy) => { const t = s.grid[cy] && s.grid[cy][cx]; return t === T.ROCK || t === T.WALL; };
    const what = wild ? fixture(x, y, up, down, left, right) : "";
    if (what === "timber") ctx.drawImage(prop(what, 0), px, py);
    if (left) ctx.drawImage(raggedEdge(pick(83), 3, rocky(x - 1, y)), px, py);
    if (right) ctx.drawImage(raggedEdge(pick(84), 1, rocky(x + 1, y)), px, py);
    if (up) ctx.drawImage(wild ? ceilingTrim(pick(85)) : raggedEdge(pick(85), 0, rocky(x, y - 1)), px, py);
    if (what && what !== "timber") {
      const swing = what === "lantern" && !s.reducedFx ? Math.sin(gfx.animFrame * .025 + x) * gfx.tile * .02 : 0;
      ctx.drawImage(prop(what, pick(86)), px + swing, py);
      if (what !== "stones" && what !== "fern") dressed.push({ x, y, what });
    }
    if (down) ctx.drawImage(wild ? floorTrim(pick(87)) : raggedEdge(pick(87), 2, rocky(x, y + 1)), px, py);
  }

  // Motes in the air: snow falls, embers race upwards, spores hang about
  function motes(px, py, x, y, distance) {
    if (s.reducedFx || s.previewMode || distance > 7) return;
    const b = scenery.biome(), ctx = gfx.ctx, tile = gfx.tile;
    for (let i = 0; i < 2; i++) {
      const seed = gfx.cellRand(x, y, 61 + i * 5);
      if (seed > .5) continue;
      const phase = (gfx.animFrame * (.004 + seed * .006) * Math.abs(b.drift) + gfx.cellRand(x, y, 62 + i)) % 1;
      const size = Math.max(1, Math.round(tile * (.03 + seed * .05)));
      ctx.globalAlpha = Math.sin(phase * Math.PI) * (.8 - distance * .08);
      ctx.fillStyle = b.mote[seed < .25 ? 0 : 1];
      ctx.fillRect(Math.round(px + tile * (.5 + .36 * Math.sin(phase * 4 + seed * 30))), Math.round(py + tile * (b.drift > 0 ? phase : 1 - phase)), size, size);
    }
    ctx.globalAlpha = 1;
  }

  // ─── Light ───
  const SCALE = 1 / 8;
  const glowMap = document.createElement("canvas"), lightMap = document.createElement("canvas");
  let beamAngle = 0;

  function soft(color) {
    return cached("soft" + color, () => {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32), k = scenery.rgb(color).join(",");
      [[0, 1], [.2, .78], [.45, .36], [.7, .12], [1, 0]].forEach(p => r.addColorStop(p[0], "rgba(" + k + "," + p[1] + ")"));
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      return c;
    });
  }
  function beam() {
    return cached("beam", () => {
      const c = document.createElement("canvas"); c.width = c.height = 128;
      const g = c.getContext("2d");
      for (let i = 0; i < 9; i++) {
        const spread = .2 + i * .055, r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
        r.addColorStop(0, "rgba(255,232,178,.17)"); r.addColorStop(.6, "rgba(255,226,165,.1)"); r.addColorStop(1, "rgba(255,220,150,0)");
        g.fillStyle = r;
        g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 64, -spread, spread); g.fill();
      }
      return c;
    });
  }
  const hex = c => c.length === 4 ? "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c;

  // view: { x, y (camera, in tiles), cols, rows, minerX, minerY, sight, step }
  // The canvas is still shifted by the sub-tile scroll, as it is for the fog.
  function light(view) {
    const ctx = gfx.ctx, tile = gfx.tile, canvas = s.canvas;
    if (s.previewMode) { dressed = []; return; }
    const width = canvas.width + tile * 2, height = canvas.height + tile * 2;
    const w = Math.ceil(width * SCALE), h = Math.ceil(height * SCALE);
    [glowMap, lightMap].forEach(c => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } });
    const g = glowMap.getContext("2d"), unit = tile * SCALE;
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    const at = (x, y) => [(x - view.x + 1.5) * unit, (y - view.y + 1.5) * unit];
    const lamp = (x, y, radius, color, power) => {
      const p = at(x, y), r = radius * unit;
      g.globalAlpha = Math.max(0, Math.min(1, power));
      g.drawImage(soft(color), p[0] - r, p[1] - r, r * 2, r * 2);
    };
    const now = gfx.animFrame, still = s.reducedFx, b = scenery.biome();
    const flicker = seed => still ? 1 : .92 + .05 * Math.sin(now * .13 + seed) + .03 * Math.sin(now * .31 + seed * 2);

    const reach = view.sight + 1.5;
    for (let y = Math.max(0, view.y - 1); y < Math.min(s.rows, view.y + view.rows + 2); y++) {
      for (let x = Math.max(0, view.x - 1); x < Math.min(s.cols, view.x + view.cols + 2); x++) {
        if (Math.hypot(x - view.minerX, y - view.minerY) > reach + .5) continue;
        const id = y + "," + x;
        switch (s.grid[y][x]) {
          case T.ELEMENT: {
            const e = s.elements[s.elementMap[id]];
            if (e) lamp(x, y, 1.75, hex(e.color), still ? .6 : .56 + .12 * Math.sin(now * .07 + x * 7));
            break;
          }
          case T.POWERUP: { const p = PU_INFO[s.powerupMap[id]]; if (p) lamp(x, y, 1.4, p.color, .55); break; }
          case T.KEY: lamp(x, y, 1.4, "#ffd76a", .6); break;
          case T.LAVA: lamp(x, y, 2.1, "#ff6a1e", .42 * flicker(x)); break;
          case T.LAVA_SRC: lamp(x, y, 1.1, "#ff6a1e", .3); break;
          case T.WATER: lamp(x, y, 1.2, "#3f8cff", .14); break;
          case T.GAS: lamp(x, y, 1.3, "#4dff70", .16); break;
          case T.PAD: lamp(x, y, 1.3, "#4ae8d4", .4); break;
          case T.LOGIC_DOOR: lamp(x, y, 1.6, "#4ae8d4", .45); break;
          case T.REFUGE: lamp(x, y, 1.6, "#6dffa0", .3); break;
          case T.HAZARD: case T.ROLL_BARREL: lamp(x, y, 1.1, "#6bff6b", .3); break;
          case T.SPIDER_NEST: lamp(x, y, 1.3, "#c060ff", .34); break;
          case T.EXIT:
            if (s.collected.length >= s.totalElements) lamp(x, y, 3.4, "#ffd56a", still ? .9 : .8 + .15 * Math.sin(now * .09));
            else lamp(x, y, 1.3, "#ff5040", .42);
            break;
        }
        if (s.pockets[id] && Game.treasure) lamp(x, y, 1.3, Game.treasure.colorOf(s.pockets[id]), Game.treasure.glimmer(x, y) * .6);
      }
    }
    dressed.forEach(d => {
      if (d.what === "lantern") lamp(d.x, d.y, 2.7, "#ffae45", .62 * flicker(d.x * 3 + d.y));
      else lamp(d.x, d.y + .25, 1.3, d.what === "mushrooms" ? b.glow2 : b.glow, still ? .4 : .38 + .08 * Math.sin(now * .04 + d.x * 5));
    });
    dressed = [];
    s.enemies.forEach(e => {
      if (e.alive && e.aggroGlow > 0 && Math.hypot(e.x - view.minerX, e.y - view.minerY) <= reach) lamp(e.floatX, e.floatY, 1.5, "#ff3b30", e.aggroGlow * .5);
    });
    s.placedDynamite.forEach(d => lamp(d.x, d.y, 2.2, "#ff8a3a", still ? .6 : .5 + .3 * Math.sin(now * .5)));
    if (!still) s.explosionEffects.forEach(f => {
      const age = (Date.now() - f.startTime) / 420;
      if (age >= 0 && age < 1) lamp(f.x, f.y, 6, f.toxic ? "#7dff6a" : "#ffb45a", 1 - age);
    });

    // the miner: a pool around the feet and the beam of the helmet lamp
    const strong = s.activeEffects.lamp > 0;
    lamp(view.minerX, view.minerY, strong ? 7.5 : 4.6, "#ffe2ae", .74 * flicker(0));
    if (s.rush > 0) lamp(view.minerX, view.minerY, 5, "#ffb300", still ? .4 : .38 + .14 * Math.sin(now * .2));
    const aim = { east: 0, south: Math.PI / 2, west: Math.PI, north: -Math.PI / 2 }[s.playerFacing] || 0;
    let turn = (aim - beamAngle) % TAU;
    if (turn > Math.PI) turn -= TAU; else if (turn < -Math.PI) turn += TAU;
    beamAngle += turn * (1 - Math.pow(.8, view.step));
    const p = at(view.minerX, view.minerY - .3), len = (strong ? 9 : 6.2) * unit;
    g.save(); g.translate(p[0], p[1]); g.rotate(beamAngle); g.globalAlpha = 1;
    g.drawImage(beam(), -len, -len, len * 2, len * 2);
    g.restore();

    const m = lightMap.getContext("2d");
    m.globalCompositeOperation = "source-over";
    m.fillStyle = "rgb(" + b.ambient.join(",") + ")"; m.fillRect(0, 0, w, h);
    m.globalCompositeOperation = "lighter";
    m.drawImage(glowMap, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(lightMap, -tile, -tile, width, height);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = .13;
    ctx.drawImage(glowMap, -tile, -tile, width, height);
    ctx.restore();
  }

  Game.atmosphere = { startLevel, dress, motes, light };
})();
