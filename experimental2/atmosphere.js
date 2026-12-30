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
  const { Art, UNITS, cached, mix } = scenery;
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

  // All drawn on a sheet of UNITS by UNITS. What runs along an edge starts and
  // ends at the same height, so it carries on into the next tile.
  const N = UNITS;

  // an uneven line across the sheet: [x, height] from one side to the other
  function contour(R, ends, low, high, points) {
    const out = [[-1, ends]];
    for (let i = 0; i < points; i++) out.push([(i + .3 + R() * .4) * N / points, low + R() * (high - low)]);
    return out.concat([[N + 1, ends]]);
  }
  // everything between that line and the floor
  function mound(art, line, c, sink) {
    const g = art.g, p = line.map(q => [q[0], N - q[1] + (sink || 0)]);
    g.beginPath(); g.moveTo(-1, N + 1); g.lineTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    g.lineTo(N + 1, p[p.length - 1][1]); g.lineTo(N + 1, N + 1); g.closePath();
    g.fillStyle = c; g.fill();
  }

  function floorTrim(pick) {
    return cached(key("floor", pick), () => {
      const art = new Art(gfx.tile), R = gfx.terrainRng(500 + pick * 31), b = scenery.biome(), c = b.trimRamp;
      if (b.trim === "moss") {
        const blades = [];
        for (let i = 0; i < 19; i++) blades.push({ x: (i + R()) * N / 19, h: R() < .3 ? 3.6 + R() * 2.6 : 1.8 + R() * 1.7, lean: (R() - .5) * 2.2 });
        const blade = (p, w, c1) => art.shape([[p.x - w, N], [p.x - w * .5 + p.lean * .35, N - p.h * .6], [p.x + p.lean, N - p.h], [p.x + w * .6 + p.lean * .3, N - p.h * .55], [p.x + w, N]], c1);
        blades.forEach((p, i) => { if (i % 2) blade(p, .55, c[0]); });
        mound(art, contour(R, 1.5, 1, 2.2, 5), c[1]);
        blades.forEach((p, i) => { if (i % 2 === 0) blade(p, .5, i % 4 ? c[1] : mix(c[1], c[2], .7)); });
        for (let i = 0; i < 9; i++) art.dot(R() * N, N - .5 - R() * 1.1, .3 + R() * .25, c[2]);
        art.rect(0, N - .45, N, .45, c[0]);
      } else if (b.trim === "snow") {
        const line = contour(R, 2.4, 1.8, 4, 4);
        mound(art, line, c[2]); mound(art, line, mix(c[1], c[2], .35), .7); mound(art, line, c[0], 2.1);
        for (let i = 0; i < 4; i++) art.dot(R() * N, N - 1 - R(), .22, "#ffffff");
      } else if (b.trim === "salt") {
        const line = contour(R, 1.4, 1, 2.2, 5);
        for (let i = 0; i < 4; i++) {
          // halite grows as cubes
          const x = 1 + (i + R() * .7) * N / 4.4, a = .9 + R() * 1.1, y = N - 1 - a * 1.6;
          art.shape([[x, y - a * .5], [x + a, y], [x, y + a * .5], [x - a, y]], c[2]);
          art.shape([[x - a, y], [x, y + a * .5], [x, y + a * 2], [x - a, y + a * 1.5]], c[1]);
          art.shape([[x + a, y], [x, y + a * .5], [x, y + a * 2], [x + a, y + a * 1.5]], c[0]);
        }
        mound(art, line, c[2]); mound(art, line, c[1], .5);
      } else {
        for (let i = 0; i < 15; i++) {
          const x = R() * N, r = .4 + R() * R() * 1.3, y = N - r * .55;
          art.dot(x, y, r, c[0], r * .75).dot(x - r * .15, y - r * .2, r * .72, i % 5 === 0 ? c[2] : c[1], r * .42);
        }
        mound(art, contour(R, .7, .4, 1.1, 5), c[0]);
      }
      return art.canvas();
    });
  }

  function ceilingTrim(pick) {
    return cached(key("ceiling", pick), () => {
      const art = new Art(gfx.tile), R = gfx.terrainRng(700 + pick * 53), b = scenery.biome();
      const icy = b.trim === "snow" || b.trim === "salt", stone = icy ? b.trimRamp : [b.earth[0], b.earth[1], b.earth[3]];
      const spike = (x, w, h, lean) => {
        const tip = [x + lean, h];
        art.shape([[x - w, -.5], [x - w * .55 + lean * .3, h * .4], tip, [x + w * .6 + lean * .3, h * .36], [x + w, -.5]], stone[1]);
        art.shape([[x + w * .15, -.5], [x + w * .2 + lean * .3, h * .4], tip, [x + w * .6 + lean * .3, h * .36], [x + w, -.5]], mix(stone[0], stone[1], icy ? .35 : .15));
        art.line([[x - w * .75, .2], [x - w * .4 + lean * .3, h * .42], [x + lean * .8, h * .86]], .35, stone[2]);
      };
      const spikes = 2 + Math.floor(R() * 3);
      for (let i = 0; i < spikes; i++) spike(1.8 + (i + R() * .8) * (N - 4) / spikes, .9 + R() * 1.1, 3.2 + R() * N * .28, (R() - .5) * .8);
      // the broken edge they hang from
      const g = art.g, edge = contour(R, .9, .5, 2, 8);
      g.beginPath(); g.moveTo(-1, -1); edge.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(N + 1, -1); g.closePath();
      g.fillStyle = stone[0]; g.fill();
      if (b.trim === "moss") for (let i = 0; i < 2; i++) {
        // hanging vines
        const x = 2 + R() * (N - 4), h = 5 + R() * N * .4, bend = (R() - .5) * 3, at = v => [x + Math.sin(v * 3 + i) * .9 + bend * v * v, h * v];
        art.line([at(0), at(.25), at(.5), at(.75), at(1)], .42, b.trimRamp[1]);
        for (let k = 1; k < h / 1.5; k++) {
          const p = at(k * 1.5 / h), side = k % 2 ? 1 : -1;
          art.dot(p[0] + side * .7, p[1] + .2, .75, k % 3 ? b.trimRamp[1] : b.trimRamp[2], .4, side * .6);
        }
      }
      return art.canvas();
    });
  }

  // Broken earth along the side of an opening; `turn` quarter turns clockwise from the top
  function raggedEdge(pick, turn, rocky) {
    return cached(key("edge" + turn + (rocky ? "r" : "e"), pick), () => {
      const art = new Art(gfx.tile), R = gfx.terrainRng(300 + pick * 17), ramp = scenery.biome()[rocky ? "rock" : "earth"], g = art.g;
      g.translate(N / 2, N / 2); g.rotate(turn * Math.PI / 2); g.translate(-N / 2, -N / 2);
      const edge = contour(R, .6, .15, rocky ? 1.5 : 2.3, rocky ? 6 : 10);
      const fill = (c, back) => {
        g.beginPath(); g.moveTo(-1, -1); edge.forEach(p => g.lineTo(p[0], p[1] - back)); g.lineTo(N + 1, -1); g.closePath();
        g.fillStyle = c; g.fill();
      };
      fill(ramp[0], 0); fill(ramp[turn === 2 ? 3 : 2], .75);
      return art.canvas();
    });
  }

  const PROPS = {
    crystals(art, n, b, R) {
      const x0 = n * (.24 + R() * .42);
      [[-1.6, .26, 1, -.24], [6, .28, 1, .3], [.4, .37, 1.35, -.08], [3.4, .52, 1.6, .1]].forEach((p, i) => {
        const h = n * p[1] * (.78 + R() * .35), c = i % 2 ? b.glow2 : b.glow, w = p[2], x = x0 + p[0], g = art.g;
        // a six-sided point: lit face, broad face, dark face
        g.save(); g.translate(x, n + .4); g.rotate(p[3]);
        art.shape([[-w, 0], [-w, -h * .74], [-w * .1, -h], [-w * .35, -h * .7], [-w * .35, 0]], mix(c, "#ffffff", .5));
        art.shape([[-w * .35, 0], [-w * .35, -h * .7], [-w * .1, -h], [w * .5, -h * .7], [w * .5, 0]], mix(c, "#0c1030", .12));
        art.shape([[w * .5, 0], [w * .5, -h * .7], [-w * .1, -h], [w, -h * .72], [w, 0]], mix(c, "#0c1030", .46));
        art.line([[-w * .35, -h * .08], [-w * .35, -h * .7], [-w * .1, -h]], .22, "#ffffff");
        g.restore();
      });
    },
    mushrooms(art, n, b, R) {
      [[.3, .36, 3.7], [.62, .22, 2.6]].forEach((p, i) => {
        const x = n * (p[0] + R() * .14), h = n * p[1], w = p[2], c = i ? b.glow : b.glow2, g = art.g, top = n - h;
        art.shape([[x - w * .2, top], [x - w * .27, n], [x + w * .3, n], [x + w * .2, top]], "#d9cdbb");
        art.shape([[x - w * .2, top], [x - w * .27, n], [x - w * .02, n], [x, top]], "#f6eee0");
        art.dot(x, top + .1, w * .86, mix(c, "#1c0a2c", .62), w * .26);                    // the gills in shadow
        g.beginPath(); g.moveTo(x - w, top + .15); g.bezierCurveTo(x - w * .95, top - w * 1.15, x + w * .95, top - w * 1.15, x + w, top + .15);
        g.quadraticCurveTo(x, top - w * .22, x - w, top + .15); g.closePath();
        const shade = g.createLinearGradient(x - w, top - w, x + w, top);
        shade.addColorStop(0, mix(c, "#ffffff", .35)); shade.addColorStop(.45, c); shade.addColorStop(1, mix(c, "#2a1038", .45));
        g.fillStyle = shade; g.fill();
        art.dot(x - w * .38, top - w * .42, w * .15, "#ffffff", w * .1, -.4).dot(x + w * .14, top - w * .58, w * .12, "#ffffff", w * .08).dot(x + w * .5, top - w * .27, w * .1, "#ffffff", w * .07, .4);
      });
    },
    stones(art, n, b, R) {
      let x = n * (.12 + R() * .38);
      for (let i = 0; i < 3; i++) {
        const w = 1.7 + R() * 1.9, h = 1.5 + R() * 1.4;
        x += w * .8;
        const p = [[-1, 0], [-.92, -.55], [-.4, -1], [.35, -.92], [.9, -.5], [1, 0]].map(q => [x + q[0] * w, n + q[1] * h * (.9 + R() * .2)]);
        art.shape(p, b.rock[2]);
        art.shape([p[1], p[2], p[3], [x + w * .1, n - h * .5]], b.rock[4]);
        art.shape([p[3], p[4], p[5], [x + w * .3, n], [x + w * .1, n - h * .5]], b.rock[1]);
        x += w * .7;
      }
    },
    fern(art, n, b, R) {
      const x = n * (.34 + R() * .32), c = b.trimRamp;
      for (let i = -3; i <= 3; i++) {
        const h = n * (.42 - Math.abs(i) * .055), at = v => [x + i * v * v * 2.3, n - h * v * (1 - Math.abs(i) * .07 * v)];
        art.line([at(0), at(.35), at(.7), at(1)], .35, c[1]);
        for (let k = 2; k < 9; k++) {
          const v = k / 9, p = at(v), w = (1 - v) * 1.4 + .35, turn = i * .25 * v;
          art.dot(p[0] - w * .7, p[1] - .1, w * .7, v > .6 ? c[2] : c[1], .3, .5 + turn).dot(p[0] + w * .7, p[1] - .1, w * .7, v > .45 ? c[2] : c[1], .3, -.5 + turn);
        }
      }
    },
    lantern(art, n) {
      const x = n / 2, top = n * .26, g = art.g;
      art.line([[x, -.5], [x, top - 1]], .4, "#4b382c");
      g.strokeStyle = "#8a6236"; g.lineWidth = .5; g.beginPath(); g.arc(x, top + .3, 1.5, Math.PI, 0); g.stroke();
      art.shape([[x - 1.4, top + .2], [x + 1.4, top + .2], [x + 3.1, top + 2], [x - 3.1, top + 2]], "#8a6236");
      art.shape([[x - 1.4, top + .2], [x, top + .2], [x - .6, top + 2], [x - 3.1, top + 2]], "#b98a50");
      const glass = g.createRadialGradient(x, top + 4.7, .2, x, top + 4.5, 3.4);
      glass.addColorStop(0, "#fffbe4"); glass.addColorStop(.4, "#ffdf86"); glass.addColorStop(1, "#ee9426");
      g.fillStyle = glass; g.fillRect(x - 2.5, top + 2, 5, 5);
      art.shape([[x, top + 3], [x + .7, top + 4.8], [x, top + 5.8], [x - .7, top + 4.8]], "#ffffff");
      [-2.6, -.12, 2.3].forEach((d, i) => art.rect(x + d, top + 2, i === 1 ? .24 : .4, 5, "#5b3f26"));
      art.rect(x - 3.1, top + 6.9, 6.2, .9, "#8a6236").rect(x - 3.1, top + 6.9, 6.2, .3, "#b98a50").rect(x - 1.4, top + 7.8, 2.8, .7, "#5b3f26");
    },
    timber(art, n) {
      // two pit props under a lintel, kept dark: they stand at the back
      const dark = "#2a1b16", mid = "#4b3224", lit = "#6a4a31", R = gfx.terrainRng(61);
      [1, n - 4].forEach(x => {
        art.rect(x, 4, 3, n - 4, mid).rect(x, 4, .7, n - 4, lit).rect(x + 2.3, 4, .7, n - 4, dark);
        for (let i = 0; i < 4; i++) { const gx = x + .9 + R() * 1.2, y = 5 + R() * 9; art.line([[gx, y], [gx + .25, y + 2], [gx, y + 4]], .18, i % 2 ? dark : lit); }
      });
      art.rect(-1, 1, n + 2, 3.2, mid).rect(-1, 1, n + 2, .6, lit).rect(-1, 3.8, n + 2, .7, dark);
      for (let i = 0; i < 5; i++) { const x = R() * n, y = 2 + R() * 1.4; art.line([[x, y], [x + 2, y + .15], [x + 4.5, y]], .18, dark); }
      art.shape([[4, 4.4], [6.2, 4.4], [4, 6.6]], dark).shape([[n - 4, 4.4], [n - 6.2, 4.4], [n - 4, 6.6]], dark);
      [2.5, n - 2.5].forEach(x => art.dot(x, 2.6, .42, "#8b8590").dot(x - .1, 2.5, .2, "#c9c4cc"));
    }
  };
  function prop(name, pick) {
    return cached(key("prop" + name, pick), () => {
      const art = new Art(gfx.tile);
      PROPS[name](art, N, scenery.biome(), gfx.terrainRng(40 + pick * 97));
      return art.canvas();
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
      const size = Math.max(.7, tile * (.017 + seed * .027));
      ctx.globalAlpha = Math.sin(phase * Math.PI) * (.8 - distance * .08);
      ctx.fillStyle = b.mote[seed < .25 ? 0 : 1];
      ctx.beginPath();
      ctx.arc(px + tile * (.5 + .36 * Math.sin(phase * 4 + seed * 30)), py + tile * (b.drift > 0 ? phase : 1 - phase), size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ─── Light ───
  const LIGHT_TILE = 5.5;      // pixels of the light picture to a tile, whatever the screen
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
    const scale = Math.min(1 / 4, LIGHT_TILE / tile), w = Math.ceil(width * scale), h = Math.ceil(height * scale);
    [glowMap, lightMap].forEach(c => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } });
    const g = glowMap.getContext("2d"), unit = tile * scale;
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
