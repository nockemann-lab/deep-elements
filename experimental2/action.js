"use strict";

// Short-lived responses to game events. Positions are in tiles, centred on
// integer cells, so the effects follow scrolling, zooming and device scale.
// No simulation randomness or input timers are used to animate them.
(function () {
  const s = Game.state;
  const gfx = Game.gfx;
  const tau = Math.PI * 2;
  const effects = [];
  const labels = [];
  const palette = {
    dig: "#ffcb69", rich: "#ffe165", water: "#77e5ff", web: "#e4efff",
    lava: "#ff782d", bump: "#b5dcff", push: "#cdcedb", step: "#dac2a0",
    land: "#ded7c8", unlock: "#83ffce", key: "#ffdb54"
  };
  let lastBump = -Infinity;

  function reset() {
    effects.length = 0;
    labels.length = 0;
    lastBump = -Infinity;
  }

  function burst(kind, x, y, dx = 0, dy = 0, color = palette[kind], label = "") {
    if (label) showLabel(x, y, label, color);
    if (s.reducedFx || s.previewMode) return;
    if (effects.length >= 32) effects.shift();
    const duration = kind === "step" ? 160 : kind === "bump" ? 210 :
      kind === "dig" || kind === "rich" ? 245 : 400;
    effects.push({kind, x, y, dx, dy, color, label, start: performance.now(), duration});
  }

  function step(dx, dy, tile) {
    if (s.reducedFx) return;
    const push = tile === T.BOULDER || tile === T.HAZARD || tile === T.CART || tile === T.ROLL_BARREL;
    const dig = tile === T.EARTH || tile === T.EARTH_RICH || tile === T.HIDDEN_ELEM;
    const x = s.playerX, y = s.playerY;
    if (s.playerOnWater) {
      burst("water", x - dx * .22, y - dy * .22, dx, dy);
    } else if (dig) {
      burst(tile === T.EARTH ? "dig" : "rich", x + dx * .08, y + dy * .08, dx, dy);
    } else if (push) {
      burst("push", x + dx * .48, y + .35, dx, dy);
    } else if (tile === T.EMPTY) {
      burst("step", x - dx * .87, y - dy * .87 + .4, dx, dy);
    }
  }

  function bump(dx, dy, kind = "bump", now = performance.now()) {
    if (s.reducedFx) return;
    if (kind === "bump" && now - lastBump < 200) return;
    lastBump = now;
    burst(kind, s.playerX + dx * .56, s.playerY + dy * .56, dx, dy);
  }

  function ring(ctx, radius, aspect, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * aspect, 0, 0, tau);
    ctx.stroke();
  }

  // Draw in a local frame one tile wide. Each particle follows a fixed
  // trajectory so the arc and lifetime are identical at 60 and 120 Hz.
  function drawBurst(ctx, e, t) {
    const {kind, dx, dy, color, label} = e;
    const spray = kind === "water" || kind === "lava";
    const dust = kind === "step" || kind === "land" || kind === "push";
    const reward = !!label || kind === "tool";
    const u = t;
    const ease = 1 - (1 - u) ** 3;
    ctx.lineCap = "round";
    if (reward || spray || kind === "land") {
      ctx.globalAlpha = .84 * (1 - u);
      ring(ctx, .15 + ease * (reward ? 1.08 : .78), reward ? 1 : .24, .058 * (1 - u) + .012, color);
    } else if (!dust && kind !== "bump") {
      // A tapering pick trail, with its bright tip at the break.
      ctx.save();
      ctx.rotate(Math.atan2(dy, dx));
      ctx.translate(-.56, 0);
      ctx.rotate(ease * .94);
      ctx.globalAlpha = .64 * (1 - u) ** 2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(.23, -.70);
      ctx.quadraticCurveTo(1.04, -.19, .56, .50);
      ctx.quadraticCurveTo(.86, -.18, .23, -.70);
      ctx.fill();
      ctx.restore();
    }

    const count = kind === "step" ? 2 : reward ? 10 : kind === "bump" ? 4 : 8;
    for (let i = 0; i < count && u < 1; i++) {
      const side = i % 2 ? 1 : -1;
      const k = gfx.cellRand(Math.round(e.x * 10), Math.round(e.y * 10), i);
      ctx.globalAlpha = 1 - u;
      ctx.fillStyle = i % 3 === 0 ? "#fff9dc" : color;
      if (dust) {
        const spread = kind === "step" ? .24 : .8;
        const x = side * (.1 + k * spread * ease) - dx * .20 * ease;
        const y = -(.08 + .32 * k) * u;
        ctx.globalAlpha *= kind === "step" ? .22 : .42;
        ctx.beginPath();
        ctx.arc(x, y, (.06 + .10 * k) * (.45 + ease), 0, tau);
        ctx.fill();
      } else if (spray) {
        const x = side * (.18 + .72 * k) * u - dx * .12;
        const y = -(.74 + k * 1.6) * u + 2.12 * u * u;
        ctx.beginPath();
        ctx.ellipse(x, y, .047, .086, side * (.8 - u * 2), 0, tau);
        ctx.fill();
      } else {
        const a = i * tau / count + k * .42;
        const r = ease * (.42 + k * .61) * (kind === "bump" ? .55 : 1);
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (reward) {
          ctx.save();
          ctx.scale(1 / gfx.tile, 1 / gfx.tile);
          gfx.drawSparkle(x * gfx.tile, (y - u * .32) * gfx.tile, .16 * gfx.tile * (1 - u), ctx.fillStyle);
          ctx.restore();
        } else {
          ctx.lineWidth = .025 + .028 * (1 - u);
          ctx.strokeStyle = ctx.fillStyle;
          ctx.beginPath();
          ctx.moveTo(x * (.55 + u * .45), y * (.55 + u * .45));
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }
    }
  }

  function draw(camX, camY, now) {
    if (s.reducedFx || s.previewMode) return;
    const ctx = gfx.ctx, tile = gfx.tile;
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      const t = Math.max(0, (now - e.start) / e.duration);
      if (t >= 1) { effects.splice(i, 1); continue; }
      const x = (e.x - camX + .5) * tile, y = (e.y - camY + .5) * tile;
      if (x < -tile || y < -tile || x > s.canvas.width + tile || y > s.canvas.height + 2 * tile) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(tile, tile);
      drawBurst(ctx, e, t);
      ctx.restore();
    }
  }

  // Elements and tools share a small stack. Give the newest pickup first
  // choice of space and lift earlier ones out of its way.
  function showLabel(x, y, text, color, points = false) {
    if (labels.length >= 3) labels.shift();
    labels.push({x, y, text, color, points, start: performance.now()});
  }

  function drawLabels(camX, camY, now) {
    if (!labels.length) return;
    const ctx = gfx.ctx, tile = gfx.tile;
    const placed = [];
    for (let i = labels.length - 1; i >= 0; i--) {
      const e = labels[i], t = Math.max(0, (now - e.start) / 950);
      if (t >= 1) { labels.splice(i, 1); continue; }
      if (e.x < camX - 1 || e.y < camY - 1 || e.x > camX + s.canvas.width / tile || e.y > camY + s.canvas.height / tile + 1) continue;
      const rise = s.reducedFx ? 1 : 1 - (1 - t) ** 3.4;
      const pop = s.reducedFx ? 1 : 1 - .58 * Math.cos(t * 24) * Math.exp(-6.5 * t);
      ctx.save();
      ctx.font = e.points ? 'bold ' + tile * .28 + 'px "Press Start 2P",monospace'
                          : 'bold ' + tile * .32 + 'px "DM Sans",sans-serif';
      const w = ctx.measureText(e.text).width + tile * .34, h = tile * .51;
      const left = tile * .06 + w * pop / 2;
      const x = Math.max(left, Math.min(s.canvas.width - left, (e.x - camX + .5) * tile));
      let y = Math.max(.34, e.y - camY - .12 - rise * .86);
      for (const other of placed) {
        if (Math.abs(x - other.x) < (w + other.w) * .6 && Math.abs(y - other.y) < .68) y = other.y - .68;
      }
      if (y < .3) { ctx.restore(); continue; }
      placed.push({x, y, w});
      placed.sort((a, b) => b.y - a.y);
      ctx.translate(x, y * tile);
      ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, (1 - t) * 3.5);
      ctx.fillStyle = "rgba(7,16,35,.92)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-w/2, -h/2, w, h, h * .32);
      else ctx.rect(-w/2, -h/2, w, h);
      ctx.fill();
      ctx.lineWidth = Math.max(1, tile * .032);
      ctx.strokeStyle = e.color;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      ctx.fillText(e.text, 0, 0);
      ctx.restore();
    }
  }

  Game.action = {reset, step, bump, burst, draw, showLabel, drawLabels};
})();
