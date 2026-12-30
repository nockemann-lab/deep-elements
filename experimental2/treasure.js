"use strict";

// ═══════════════════════════════════════════════════════════════════
// treasure.js - crystal pockets and the mineral cabinet.
//
// Every mission hides three pockets in its earth, every endless mine one. A
// pocket is a note beside the grid (Game.state.pockets), never a tile: the
// ground, the creatures and the physics of a level do not know it is there,
// and no level needs it to be finished. A mineral found stays in the cabinet
// for good. The mineral texts are content under CC BY-NC-SA 4.0, not the MIT
// License - see LICENSE-CONTENT.md. Their references are in SOURCES.md.
// ═══════════════════════════════════════════════════════════════════

(function() {
  const s = Game.state, gfx = Game.gfx, scenery = Game.scenery;
  const CABINET_KEY = "deepElementsExperimental2_minerals", POCKET_KEY = "deepElementsExperimental2_pockets";
  const POCKET_SCORE = 100;

  // id, name, formula, colours (dark, main, light), habit (how it is drawn),
  // the elements it is worth knowing for, and one thing to remember
  const MINERALS = [
    { id: "quartz", name: "Quartz", formula: "SiO₂", c: ["#6f87b8", "#cfe4ff", "#ffffff"], habit: "prism", el: ["Si", "O"], fact: "One of the commonest minerals in Earth’s crust. The silicon in chips and solar cells starts out as quartz, then has to be purified." },
    { id: "amethyst", name: "Amethyst", formula: "SiO₂", c: ["#4b2191", "#9b5cf0", "#e3c4ff"], habit: "prism", el: ["Si"], fact: "Quartz turned purple by traces of iron and natural radiation. Strong heating makes the colour fade." },
    { id: "pyrite", name: "Pyrite", formula: "FeS₂", c: ["#7a5a17", "#e0b843", "#fff2a8"], habit: "cube", el: ["Fe", "S"], fact: "Fool’s gold. It often grows in sharp cubes, and it is harder and more brittle than real gold." },
    { id: "hematite", name: "Hematite", formula: "Fe₂O₃", c: ["#3a1518", "#8f3436", "#dd8c80"], habit: "botryoidal", el: ["Fe"], fact: "A main ore of iron. However dark the lump, it always leaves a red-brown streak." },
    { id: "magnetite", name: "Magnetite", formula: "Fe₃O₄", c: ["#15171f", "#454b5c", "#aab4c8"], habit: "octahedron", el: ["Fe"], fact: "The most magnetic of the common minerals, and an important iron ore." },
    { id: "chalcopyrite", name: "Chalcopyrite", formula: "CuFeS₂", c: ["#6d4711", "#d99a2b", "#8fe0c8"], habit: "octahedron", el: ["Cu", "Fe"], fact: "The world’s most important copper ore. It often tarnishes to a rainbow of colours." },
    { id: "malachite", name: "Malachite", formula: "Cu₂CO₃(OH)₂", c: ["#07503f", "#1fa876", "#9af0c0"], habit: "botryoidal", el: ["Cu"], fact: "Green copper carbonate, formed where copper ore weathers near the surface." },
    { id: "azurite", name: "Azurite", formula: "Cu₃(CO₃)₂(OH)₂", c: ["#0c1f78", "#2f62e6", "#a5c6ff"], habit: "plates", el: ["Cu"], fact: "Ground up, it was a prized blue for painters. Over time it can turn into green malachite." },
    { id: "galena", name: "Galena", formula: "PbS", c: ["#2f3442", "#838ca0", "#e6edf8"], habit: "cube", el: ["Pb", "Ag"], fact: "The chief ore of lead. It is very heavy, splits into cubes, and often carries silver." },
    { id: "sphalerite", name: "Sphalerite", formula: "(Zn,Fe)S", c: ["#4c1d0c", "#b25a24", "#ffc37a"], habit: "octahedron", el: ["Zn", "In", "Ge", "Ga", "Cd"], fact: "The chief ore of zinc - and the place where much indium and germanium hides, in traces." },
    { id: "cassiterite", name: "Cassiterite", formula: "SnO₂", c: ["#24140f", "#6d4030", "#d6a07a"], habit: "octahedron", el: ["Sn"], fact: "The main ore of tin, used since the Bronze Age. Today about half of all tin goes into solder." },
    { id: "silver", name: "Native silver", formula: "Ag", c: ["#4d566b", "#c3cede", "#ffffff"], habit: "wire", el: ["Ag"], fact: "Silver is one of the few metals found as metal in nature, sometimes in curling wires." },
    { id: "gold", name: "Native gold", formula: "Au", c: ["#8a5406", "#ffc52e", "#fff4ae"], habit: "nugget", el: ["Au"], fact: "Gold hardly reacts with anything, so it survives in rock and rivers as bright metal." },
    { id: "diamond", name: "Diamond", formula: "C", c: ["#5e8fb0", "#d2f3ff", "#ffffff"], habit: "octahedron", el: ["C"], fact: "Pure carbon. Most diamonds formed deep in Earth’s mantle. No common mineral is harder." },
    { id: "spodumene", name: "Spodumene", formula: "LiAlSi₂O₆", c: ["#75507f", "#d7a6d6", "#ffe6fb"], habit: "blade", el: ["Li", "Al"], fact: "The main hard-rock ore of lithium. The pink gem variety is called kunzite." },
    { id: "lepidolite", name: "Lepidolite", formula: "K(Li,Al)₃(Al,Si)₄O₁₀(F,OH)₂", c: ["#553573", "#a97fd0", "#e8d2ff"], habit: "plates", el: ["Li", "Rb", "Cs"], fact: "A lilac mica that holds lithium - and rubidium, which has almost no minerals of its own." },
    { id: "beryl", name: "Beryl", formula: "Be₃Al₂Si₆O₁₈", c: ["#0c6b54", "#36cf9d", "#c8ffe6"], habit: "prism", el: ["Be", "Al"], fact: "Six-sided crystals. With a trace of chromium or vanadium, green beryl is emerald." },
    { id: "fluorite", name: "Fluorite", formula: "CaF₂", c: ["#31308f", "#6f7dec", "#b8f3e8"], habit: "cube", el: ["F", "Ca"], fact: "It gave fluorescence its name: many fluorites glow under ultraviolet light." },
    { id: "halite", name: "Halite", formula: "NaCl", c: ["#a3687b", "#ffd0da", "#ffffff"], habit: "cube", el: ["Na", "Cl"], fact: "Rock salt. Its cube shape shows how sodium and chloride ions are stacked." },
    { id: "wolframite", name: "Wolframite", formula: "(Fe,Mn)WO₄", c: ["#14131a", "#3f3a48", "#9c8fa8"], habit: "blade", el: ["W", "Mn"], fact: "A main ore of tungsten. Tungsten’s symbol, W, comes from the word wolfram." },
    { id: "scheelite", name: "Scheelite", formula: "CaWO₄", c: ["#9c5a16", "#ffb653", "#fff0b8"], habit: "octahedron", el: ["W", "Ca"], fact: "A tungsten ore that glows under short-wave ultraviolet lamps, which helps miners find it. The glow is blue-white, or yellow with much molybdenum." },
    { id: "molybdenite", name: "Molybdenite", formula: "MoS₂", c: ["#2c3447", "#77859f", "#d2def0"], habit: "plates", el: ["Mo", "Re"], fact: "So soft and slippery that it is used as a dry lubricant. It is also the chief source of rhenium." },
    { id: "monazite", name: "Monazite", formula: "(Ce,La,Nd,Th)PO₄", c: ["#6e2c10", "#cf6e2c", "#ffce8a"], habit: "blade", el: ["Ce", "La", "Nd", "Pr", "Sm", "Th", "P"], fact: "A phosphate ore of the rare earths. It usually contains thorium, so it is slightly radioactive." },
    { id: "bastnasite", name: "Bastnäsite", formula: "(Ce,La)CO₃F", c: ["#6c4310", "#d79a45", "#ffe9ad"], habit: "plates", el: ["Ce", "La", "Nd", "Pr", "Eu"], fact: "One of the world’s most important rare-earth ores, named after Bastnäs in Sweden." },
    { id: "ilmenite", name: "Ilmenite", formula: "FeTiO₃", c: ["#101219", "#3a4051", "#8b97ae"], habit: "plates", el: ["Ti"], fact: "The main ore of titanium. Most mined titanium ends up as white pigment, in paint, plastics and paper." },
    { id: "pentlandite", name: "Pentlandite", formula: "(Fe,Ni)₉S₈", c: ["#6a4a26", "#c9a06a", "#ffeac0"], habit: "nugget", el: ["Ni", "Co"], fact: "The most important sulfide ore of nickel. Cobalt often comes along with it." },
    { id: "sperrylite", name: "Sperrylite", formula: "PtAs₂", c: ["#3c4657", "#b9c8dc", "#ffffff"], habit: "cube", el: ["Pt", "As"], fact: "Platinum arsenide - a rare mineral of platinum, first found near Sudbury in Canada." },
    { id: "pyrochlore", name: "Pyrochlore", formula: "(Na,Ca)₂Nb₂O₆(OH,F)", c: ["#4f200e", "#a9572a", "#f0ae78"], habit: "octahedron", el: ["Nb"], fact: "The chief ore of niobium, the metal that makes thin steel strong." },
    { id: "tantalite", name: "Tantalite", formula: "(Fe,Mn)Ta₂O₆", c: ["#130e14", "#46303a", "#a98088"], habit: "blade", el: ["Ta", "Nb"], fact: "An ore of tantalum, the metal in tiny capacitors. Mixed with columbite it is known as coltan." },
    { id: "uraninite", name: "Uraninite", formula: "UO₂", c: ["#0c0f0d", "#2c3a30", "#8cff9c"], habit: "botryoidal", el: ["U", "Ra", "Po"], fact: "Also called pitchblende. In it Marie and Pierre Curie discovered polonium and radium." }
  ];
  const byId = {};
  MINERALS.forEach(m => { byId[m.id] = m; });

  // ─── What has been found (kept in the browser) ───
  function load(key) { try { const v = JSON.parse(localStorage.getItem(key)); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  let found = load(CABINET_KEY), best = load(POCKET_KEY);
  const count = () => MINERALS.filter(m => found[m.id]).length;

  // ─── Hiding the pockets ───
  const BLOCKS = {};
  [T.WALL, T.ROCK, T.ICE, T.SPIDER_NEST, T.BASALT, T.REFUGE_POST, T.GAS_SRC, T.LAVA, T.LAVA_SRC].forEach(t => { BLOCKS[t] = true; });

  // steps from the start, going round everything a pick cannot open
  function distances() {
    const d = new Map([[s.playerY * s.cols + s.playerX, 0]]), queue = [[s.playerX, s.playerY]];
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i], here = d.get(y * s.cols + x);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy, id = ny * s.cols + nx;
        if (nx < 1 || ny < 1 || nx > s.cols - 2 || ny > s.rows - 2 || d.has(id) || BLOCKS[s.grid[ny][nx]]) return;
        d.set(id, here + 1); queue.push([nx, ny]);
      });
    }
    return d;
  }

  // The minerals of a mission are fixed, so the cabinet can be hunted down:
  // first one that belongs to the elements of the level, then the next two of
  // the whole list in turn. Every mineral has a mission this way.
  function mineralsFor(level, n) {
    if (s.mode === "random") {
      const missing = MINERALS.filter(m => !found[m.id]), pool = missing.length ? missing : MINERALS;
      const out = [];
      for (let i = 0; i < n; i++) out.push(pool[Math.floor(Math.random() * pool.length)].id);
      return out;
    }
    return missionMinerals(level, n);
  }
  function missionMinerals(level, n) {
    const mine = Game.map && Game.map.mines[level], out = [];
    const fits = MINERALS.filter(m => mine && m.el.includes(mine.elem));
    if (fits.length) out.push(fits[level % fits.length].id);
    for (let i = level * 2; out.length < n; i++) { const id = MINERALS[i % MINERALS.length].id; if (!out.includes(id)) out.push(id); }
    return out;
  }

  function hide() {
    s.pockets = {}; s.pocketsFound = 0; s.pocketsTotal = 0;
    if (s.mode !== "custom" && s.mode !== "random") return;
    const wanted = s.mode === "custom" ? 3 : 1;
    // the same level always hides them in the same places
    const R = s.mode === "custom" ? gfx.terrainRng(7000 + s.level * 101) : Math.random;
    const steps = distances(), spots = [];
    const prizes = Object.keys(s.elementMap).map(k => k.split(",").map(Number));
    for (let y = 1; y < s.rows - 1; y++) for (let x = 1; x < s.cols - 1; x++) {
      const t = s.grid[y][x], far = steps.get(y * s.cols + x);
      if ((t !== T.EARTH && t !== T.EARTH_RICH) || far === undefined || far < 5) continue;
      // off the beaten path: a pocket is worth a detour
      const near = prizes.reduce((d, p) => Math.min(d, Math.abs(p[0] - y) + Math.abs(p[1] - x)), 9);
      spots.push({ x, y, rank: R() * 5 + near });
    }
    spots.sort((a, b) => b.rank - a.rank);
    const chosen = [];
    for (let apart = 9; apart >= 1 && chosen.length < wanted; apart -= 2)
      for (const p of spots) {
        if (chosen.length === wanted) break;
        if (chosen.every(q => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) >= apart)) chosen.push(p);
      }
    const ids = mineralsFor(s.level, chosen.length);
    chosen.forEach((p, i) => { s.pockets[p.y + "," + p.x] = ids[i]; });
    s.pocketsTotal = chosen.length;
  }

  // The miner stands on (x, y): is there a pocket?
  function check(x, y) {
    const cell = y + "," + x, m = byId[s.pockets[cell]];
    if (!m) return;
    delete s.pockets[cell];
    s.pocketsFound++;
    const first = !found[m.id];
    found[m.id] = 1;
    save(CABINET_KEY, found);
    if (s.mode === "custom" && (best[s.level] || 0) < s.pocketsFound) { best[s.level] = s.pocketsFound; save(POCKET_KEY, best); }
    const points = Game.rewards.award("pocket", POCKET_SCORE);
    s.score += points;
    if (first) s.readFreeze = Math.max(s.readFreeze, READ_FREEZE_SECONDS);     // the clock waits for the reader
    SFX.pocket();
    s.screenShake = 3; s.screenShakeTime = Date.now();
    Game.action.showLabel(x, y, "+" + points, m.c[1], true);
    reveal = { x, y, m, first, start: performance.now() };
    Game.ui.showHint({ icon: '<img class="mineral-icon" alt="" src="' + picture(m, 96).toDataURL() + '">', silent: true,
      title: (first ? "NEW MINERAL: " : "") + m.name.toUpperCase() + " · " + m.formula,
      text: m.fact + (s.mode === "custom" ? " <em>Crystal pocket " + s.pocketsFound + " of " + s.pocketsTotal + ".</em>" : "") });
    updateButton();
  }

  // ─── Pictures ───
  const PICTURE = 30;                                  // the sheet they are drawn on, in units
  function picture(m, size) {
    return scenery.cached("mineral" + m.id + size, () => {
      const art = new scenery.Art(size, PICTURE), g = art.g, [dark, mid, light] = m.c, mix = scenery.mix;
      const deep = mix(dark, "#0a0820", .35), bright = mix(light, "#ffffff", .5);
      const R = gfx.terrainRng(m.id.length * 71 + m.id.charCodeAt(0));
      // a face that is lighter at one end than at the other
      const face = (points, from, to) => {
        const a = points[0], b = points[Math.floor(points.length / 2)], fill = g.createLinearGradient(a[0], a[1], b[0], b[1]);
        fill.addColorStop(0, from); fill.addColorStop(1, to);
        art.shape(points, /** @type {any} */ (fill));
      };
      // crystal standing on a point of the matrix: left face lit, right face dark
      const prism = (x, y, w, h, lean) => {
        const p = (u, v) => [x + lean * (1 - v) + u * w, y - h + v * h];
        face([p(0, .22), p(.42, 0), p(.42, 1), p(0, 1)], light, mix(mid, light, .55));
        face([p(.3, .1), p(.42, 0), p(.72, .16), p(.72, 1), p(.3, 1)], mix(mid, light, .3), mid);
        face([p(.72, .12), p(1, .28), p(1, 1), p(.72, 1)], mix(dark, mid, .3), dark);
        art.shape([p(.42, 0), p(1, .28), p(.72, .3)], mix(mid, light, .5));
        art.line([p(.3, .98), p(.3, .14), p(.42, 0)], .3, bright);
        art.line([p(.12, .5), p(.12, .85)], .3, bright);
      };
      const cube = (x, y, a) => {
        const h = a * .42;
        face([[x, y], [x + a, y + h], [x, y + 2 * h], [x - a, y + h]], bright, light);
        face([[x - a, y + h], [x, y + 2 * h], [x, y + 2 * h + a], [x - a, y + h + a]], mix(mid, light, .3), mid);
        face([[x + a, y + h], [x, y + 2 * h], [x, y + 2 * h + a], [x + a, y + h + a]], mix(dark, mid, .35), dark);
        art.line([[x - a, y + h], [x, y + 2 * h], [x + a, y + h]], .3, bright);
        art.line([[x, y + 2 * h], [x, y + 2 * h + a]], .25, light);
      };
      const octahedron = (x, y, a) => {
        const t = [x, y - a * 1.15], b = [x, y + a * 1.15], l = [x - a, y], r = [x + a, y], f = [x - a * .15, y + a * .22];
        face([t, l, f], bright, light); face([t, f, r], mix(mid, light, .35), mid);
        face([b, l, f], mix(mid, dark, .45), mix(mid, dark, .2)); face([b, f, r], dark, mix(dark, mid, .3));
        art.line([l, f, r], .3, bright); art.line([t, f], .3, bright);
      };
      const ball = (x, y, r) => {
        const shade = g.createRadialGradient(x - r * .4, y - r * .45, r * .05, x - r * .1, y - r * .1, r * 1.15);
        shade.addColorStop(0, light); shade.addColorStop(.35, mix(mid, light, .25)); shade.addColorStop(.7, mid); shade.addColorStop(1, dark);
        g.fillStyle = shade; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        art.dot(x - r * .42, y - r * .48, r * .2, bright, r * .12, -.7);
      };
      switch (m.habit) {
        case "prism": prism(2, 27, 7, 13, -1); prism(20, 27, 7, 14, 2); prism(9, 28, 11, 26, 0); break;
        case "cube": cube(20, 10, 7); cube(10, 9, 8.5); cube(17, 16, 6); break;
        case "octahedron": octahedron(21, 19, 7); octahedron(12, 14, 10.5); break;
        case "botryoidal": ball(9, 17, 6); ball(21, 18, 6); ball(15, 11, 7); ball(15, 21, 6); break;
        case "plates":
          for (let i = 0; i < 6; i++) { const y = 25 - i * 3.6, x = 4 + (i % 2) * 3 + i * .5, w = 21 - i * 1.6;
            face([[x, y], [x + w * .3, y - 4], [x + w, y - 3], [x + w * .74, y + 1.5]], i % 2 ? mix(mid, light, .3) : light, mid);
            face([[x, y], [x + w * .74, y + 1.5], [x + w * .74, y + 3.2], [x, y + 1.6]], mix(dark, mid, .3), dark);
            art.shape([[x + w * .74, y + 1.5], [x + w, y - 3], [x + w, y - 1.5], [x + w * .74, y + 3.2]], deep);
            art.line([[x, y], [x + w * .74, y + 1.5], [x + w, y - 3]], .28, bright); }
          break;
        case "blade": prism(3, 28, 5, 18, -1); prism(20, 28, 6, 19, 4); prism(10, 28, 8, 26, 1); break;
        case "wire":
          for (let i = 0; i < 5; i++) {
            const curl = d => { const p = []; for (let v = 0; v < 22; v += 1.5) p.push([8 + i * 4 + Math.sin(v * .34 + i * 1.7) * 3.4 + d, 27 - v + d * .3]); return p; };
            art.line(curl(.5), 2.3, dark).line(curl(0), 1.9, mid).line(curl(-.4), .6, light);
          }
          break;
        default:                                     // nugget
          ball(12, 17, 8); ball(20, 14, 6); ball(17, 21, 6); ball(8, 12, 4);
          for (let i = 0; i < 9; i++) art.dot(7 + R() * 15, 9 + R() * 14, .4 + R() * .5, i % 2 ? light : dark, .35 + R() * .3, R() * 3);
      }
      return art.outline(deep, .85).canvas();
    });
  }

  // How strongly a pocket gives itself away from here (0 to 1). It shows close
  // by; with the helmet lamp turned up it gleams from across the cave.
  function glimmer(x, y) {
    const d = Math.hypot(x - s.playerX, y - s.playerY);
    const reach = s.activeEffects.lamp > 0 ? 12 : 4.6;
    return Math.max(0, Math.min(1, (reach - d) / 2.2));
  }
  const colorOf = id => (byId[id] || MINERALS[0]).c[1];

  function paint(px, py, x, y, tile) {
    const m = byId[s.pockets[y + "," + x]];
    if (!m) return;
    const ctx = gfx.ctx, size = gfx.tile, now = gfx.animFrame;
    if (tile !== T.EARTH && tile !== T.EARTH_RICH) {
      // laid bare by a blast or a creature
      if (tile === T.EMPTY) ctx.drawImage(picture(m, size), px, py);
      return;
    }
    const seen = glimmer(x, y);
    if (seen <= 0) return;
    ctx.globalAlpha = seen;
    ctx.drawImage(scenery.cached("crack" + m.id + size, () => {
      const n = scenery.UNITS, art = new scenery.Art(size), arms = [];
      for (let arm = 0; arm < 4; arm++) {
        const points = [[n / 2, n / 2]];
        let a = .5 + arm * 1.62, cx = n / 2, cy = n / 2;
        for (let i = 0; i < n * .34; i++) { cx += Math.cos(a); cy += Math.sin(a); a += Math.sin(i * 2.3 + arm) * .5; points.push([cx, cy]); }
        arms.push(points);
      }
      arms.forEach(p => art.line(p, 1.1, m.c[0]));
      arms.forEach(p => art.line(p, .65, m.c[1]).line(p.slice(0, 4), .8, m.c[2]));
      art.shape([[n / 2, n / 2 - 2], [n / 2 + 1.5, n / 2], [n / 2, n / 2 + 2], [n / 2 - 1.5, n / 2]], m.c[2]);
      return art.canvas();
    }), px, py);
    ctx.globalAlpha = 1;
    if (s.reducedFx) return;
    for (let i = 0; i < 2; i++) {
      const p = (now * .012 + gfx.cellRand(x, y, 44) + i * .5) % 1;
      gfx.drawSparkle(px + size * (.28 + .44 * gfx.cellRand(x, y, 45 + i)), py + size * (.3 + .4 * gfx.cellRand(x, y, 47 + i)),
        size * .2 * Math.sin(p * Math.PI) * seen, i ? m.c[2] : "#ffffff");
    }
  }

  // The moment of finding: the crystal rises out of the ground among rays
  let reveal = null;
  function drawReveal(camX, camY, now) {
    if (!reveal) return;
    const t = (now - reveal.start) / 1500;
    if (t >= 1) { reveal = null; return; }
    const ctx = gfx.ctx, tile = gfx.tile, still = s.reducedFx, u = Math.max(0, t);
    const rise = still ? 1 : 1 - Math.pow(1 - Math.min(1, u * 2.4), 3), fade = Math.min(1, (1 - u) * 4);
    const x = (reveal.x - camX + .5) * tile;
    const y = Math.max(tile * 1.1, (reveal.y - camY + .5 - rise * 1.35) * tile);
    ctx.save();
    ctx.translate(x, y); ctx.globalAlpha = fade;
    if (!still) {
      ctx.save(); ctx.rotate(u * 1.2); ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = reveal.m.c[1];
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4); ctx.globalAlpha = fade * .22;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(tile * 1.7 * rise, -tile * .2); ctx.lineTo(tile * 1.7 * rise, tile * .2); ctx.fill();
      }
      ctx.restore();
    }
    const size = Math.round(tile * 1.35);
    ctx.scale(.35 + rise * .65, .35 + rise * .65);
    ctx.drawImage(picture(reveal.m, size), -size / 2, -size / 2);
    ctx.restore();
  }

  // ─── The cabinet ───
  const dialog = /** @type {HTMLDialogElement} */ (document.getElementById("cabinet"));
  let chosen = "";
  function render() {
    if (!dialog) return;
    const n = count(), grid = document.getElementById("cabinet-grid"), detail = document.getElementById("cabinet-detail");
    document.getElementById("cabinet-count").textContent = n + " of " + MINERALS.length + " found";
    grid.textContent = "";
    MINERALS.forEach(m => {
      const b = document.createElement("button");
      b.className = "shelf" + (found[m.id] ? " found" : "") + (chosen === m.id ? " chosen" : "");
      b.setAttribute("aria-label", found[m.id] ? m.name : "Not found yet");
      const pic = document.createElement("canvas");
      pic.width = pic.height = 120;
      pic.getContext("2d").drawImage(picture(m, 120), 0, 0);
      const label = document.createElement("span");
      label.textContent = found[m.id] ? m.name : "?";
      b.append(pic, label);
      b.addEventListener("click", () => { chosen = m.id; render(); });
      grid.append(b);
    });
    const m = byId[chosen];
    detail.textContent = "";
    const title = document.createElement("strong"), text = document.createElement("span");
    if (m && found[m.id]) { title.textContent = m.name + " · " + m.formula; text.textContent = m.fact; }
    else if (m) {
      const at = Game.map.mines.findIndex((mine, i) => missionMinerals(i, 3).includes(m.id));
      title.textContent = "Still in the rock";
      text.textContent = "One lies in a crystal pocket in mission " + (at + 1) + ", " + Game.map.mines[at].mine + ". Any mine in Endless Depths may hold it too.";
    } else {
      title.textContent = n ? "Choose a mineral" : "An empty cabinet";
      text.textContent = "Crystal pockets glimmer in the earth when you pass close by. Every mission hides three, every endless mine one. A helmet lamp makes them gleam from afar.";
    }
    detail.append(title, text);
  }
  function open() { if (!dialog) return; render(); dialog.showModal(); dialog.scrollTop = 0; }
  if (dialog) dialog.addEventListener("click", ev => {
    const r = dialog.getBoundingClientRect(), hit = /** @type {Element} */ (ev.target);
    if (hit.closest(".close-sheet") || (hit === dialog && (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom))) dialog.close();
  });
  function updateButton() {
    const el = document.getElementById("cabinet-progress");
    if (el) el.textContent = count() + "/" + MINERALS.length;
  }
  updateButton();

  // three small crystals, filled for each pocket opened
  function pips(n, total) {
    let html = '<span class="pocket-pips" role="img" aria-label="' + n + " of " + total + ' crystal pockets">';
    for (let i = 0; i < total; i++) html += "<i" + (i < n ? ' class="on"' : "") + "></i>";
    return html + "</span>";
  }

  Game.treasure = { MINERALS, hide, check, paint, glimmer, colorOf, picture, drawReveal, open, pips, count, missionMinerals,
    reset() { reveal = null; }, isFound: id => !!found[id], best: level => best[level] || 0 };
})();
