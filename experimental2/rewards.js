"use strict";

// ═══════════════════════════════════════════════════════════════════
// rewards.js - reasons to take the interesting way round.
//
//  Ore       glittering earth pays points and fills the ore cart; a full cart
//            starts a Gold Rush, in which everything found counts double.
//  Chain     finds that follow each other quickly are worth more and more.
//  Close call  getting away from a bite, a boulder or a blast is worth points.
//  Compass   once the exit is open, an arrow at the miner points to it.
//
// All of it only adds to the score. Clocks, stars, creatures and the ground
// are untouched, so every level plays and is solved exactly as before.
// ═══════════════════════════════════════════════════════════════════

(function() {
  const s = Game.state, gfx = Game.gfx;
  const ORE_POINTS = 5, ORE_FULL = 12, RUSH_SECONDS = 8;
  const CHAIN_SECONDS = 4, CHAIN_STEP = 5, CHAIN_MAX = 10;
  const CLOSE_POINTS = 25, CLOSE_GAP_MS = 2500, CLOSE_PER_LEVEL = 10;
  const ORE_FROM = { ore: 1, element: 2, pocket: 4, crush: 3, close: 1 };

  let banner = null, closeAt = 0, closeCount = 0, flying = [], shownOre = 0;
  let left = { x: -1, y: -1, at: 0 };           // the cell last stepped out of

  function reset() {
    s.ore = 0; s.rush = 0; s.chain = 0; s.chainLeft = 0;
    banner = null; closeAt = 0; closeCount = 0; flying = []; shownOre = 0; left = { x: -1, y: -1, at: 0 };
    tempo();
  }
  // Respawning: the score state comes back with the checkpoint, the pictures do not
  function clearEffects() { banner = null; flying = []; shownOre = s.ore; tempo(); }

  // the music leans forward while the rush lasts
  function tempo() { if (SFX.levelAudio) SFX.levelAudio.playbackRate = s.rush > 0 && s.running ? 1.14 : 1; }

  function announce(text, color, small) { banner = { text, color, small: small || "", start: performance.now() }; }

  // Something worth points has happened. Returns what it is worth now.
  function award(kind, points) {
    s.chain = s.chainLeft > 0 ? Math.min(s.chain + 1, 99) : 1;
    s.chainLeft = CHAIN_SECONDS;
    let total = points + (Math.min(s.chain, CHAIN_MAX) - 1) * CHAIN_STEP;
    if (s.rush > 0) total *= 2;
    else {
      s.ore += ORE_FROM[kind] || 0;
      if (s.ore >= ORE_FULL) startRush();
    }
    if (s.chain > 1) SFX.chain(s.chain);
    return total;
  }

  function startRush() {
    s.ore = 0; s.rush = RUSH_SECONDS;
    announce("GOLD RUSH!", "#ffcf3f", "everything counts double");
    SFX.rush();
    tempo();
    Game.ui.addLog("🪙", "<strong>GOLD RUSH!</strong> Everything you find counts double for " + RUSH_SECONDS + " seconds.", "combo-log");
  }

  function digOre(x, y) {
    const points = award("ore", ORE_POINTS);
    s.score += points;
    Game.action.showLabel(x, y, "+" + points, "#ffd45c", true);
    if (!s.reducedFx) for (let i = 0; i < 4; i++) flying.push({ x: x + (gfx.cellRand(x, y, i) - .5) * .7, y: y + (gfx.cellRand(x, y, i + 9) - .5) * .7, start: performance.now() + i * 45 });
  }

  // kind: "bite", "boulder" or "blast"
  function closeCall(kind) {
    const now = Date.now();
    if (!s.running || now - closeAt < CLOSE_GAP_MS || closeCount >= CLOSE_PER_LEVEL) return;
    closeAt = now; closeCount++;
    const points = award("close", CLOSE_POINTS);
    s.score += points;
    SFX.closeCall();
    Game.action.showLabel(s.playerX, s.playerY, (kind === "blast" ? "Too close! +" : "Close call! +") + points, "#7df0ff");
  }
  function leftCell(x, y) { left = { x, y, at: performance.now() }; }
  // a boulder has dropped into (x, y): was the miner there a moment ago?
  function boulderFellTo(x, y) { if (left.x === x && left.y === y && performance.now() - left.at < 420) closeCall("boulder"); }
  function blastAt(x, y) { if (Math.max(Math.abs(x - s.playerX), Math.abs(y - s.playerY)) <= 3) closeCall("blast"); }

  // runs ten times a second with the other rules, so a pause holds it as well
  const TICK_MS = 100;
  function tick() {
    if (s.chainLeft > 0) { s.chainLeft = Math.max(0, s.chainLeft - TICK_MS / 1000); if (!s.chainLeft) s.chain = 0; }
    if (s.rush > 0) { s.rush = Math.max(0, s.rush - TICK_MS / 1000); if (!s.rush) tempo(); }
  }

  function exitOpened() {
    const early = s.levelTime / s.maxLevelTime >= STAR_TIME_FRACTIONS[0];
    announce("EXIT OPEN", "#7dffb0", early && s.mode !== "tutorial" ? "three stars are still in reach" : "follow the arrow");
  }

  // ─── Drawing, all of it over the finished frame ───
  const PIXEL = '"Press Start 2P",monospace';

  function draw(now) {
    if (s.previewMode) return;
    const ctx = gfx.ctx, canvas = s.canvas, tile = gfx.tile;
    const dens = canvas.clientWidth ? Math.max(1, Math.round(canvas.width / canvas.clientWidth)) : 1;
    const me = Game.loop.getPlayerVisualPosition(now), mx = (me.x - s.camSmoothX + .5) * tile, my = (me.y - s.camSmoothY + .5) * tile;
    ctx.save();

    if (s.rush > 0) {
      // a frame of gold, brighter as the last seconds run out
      const beat = s.reducedFx ? .5 : .5 + .5 * Math.sin(now / (s.rush < 2 ? 70 : 150));
      const w = canvas.width, h = canvas.height, edge = ctx.createRadialGradient(w / 2, h / 2, h * .42, w / 2, h / 2, Math.hypot(w, h) * .56);
      edge.addColorStop(0, "rgba(255,190,40,0)"); edge.addColorStop(1, "rgba(255,176,24," + (.26 + beat * .12) + ")");
      ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
      if (!s.reducedFx) for (let i = 0; i < 7; i++) {
        const t = (now * .0011 + i / 7) % 1, a = i * 2.4;
        gfx.drawSparkle(mx + Math.cos(a) * tile * (.35 + t * .5), my + tile * .3 - t * tile * 1.1, tile * .14 * Math.sin(t * Math.PI), i % 2 ? "#ffd84d" : "#fff6cf");
      }
    }

    // the ore cart, in the lower left corner
    const u = dens, bw = 118 * u, bh = 30 * u, bx = 9 * u, by = canvas.height - bh - 9 * u;
    const near = mx < bx + bw + tile && my > by - tile;
    ctx.globalAlpha = near ? .3 : .94;
    ctx.fillStyle = "rgba(7,14,32,.86)"; ctx.strokeStyle = s.rush > 0 ? "#ffd04a" : "#47618c"; ctx.lineWidth = 1.5 * u;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 7 * u); else ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.stroke();
    ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = 7.5 * u + "px " + PIXEL;
    ctx.fillStyle = s.rush > 0 ? "#ffe27a" : "#c9d8f0"; ctx.fillText(s.rush > 0 ? "GOLD RUSH" : "ORE", bx + 9 * u, by + 9.5 * u);
    const fill = s.rush > 0 ? s.rush / RUSH_SECONDS : shownOre / ORE_FULL, tw = bw - 18 * u;
    shownOre += (Math.min(s.ore, ORE_FULL) - shownOre) * .16;
    ctx.fillStyle = "#1a2947"; ctx.fillRect(bx + 9 * u, by + 17 * u, tw, 7 * u);
    ctx.fillStyle = "#ffb62e"; ctx.fillRect(bx + 9 * u, by + 17 * u, tw * fill, 7 * u);
    ctx.fillStyle = "#ffe48a"; ctx.fillRect(bx + 9 * u, by + 17 * u, tw * fill, 2 * u);
    if (s.chain > 1 && s.chainLeft > 0) {
      const cx = bx + bw + 8 * u, cw = 58 * u, hot = s.chain >= 5;
      ctx.fillStyle = "rgba(7,14,32,.86)"; ctx.strokeStyle = hot ? "#ff8a4a" : "#6fe6ff";
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx, by, cw, bh, 7 * u); else ctx.rect(cx, by, cw, bh); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hot ? "#ffb27a" : "#a8f1ff"; ctx.textAlign = "center"; ctx.font = 12 * u + "px " + PIXEL;
      ctx.fillText("×" + s.chain, cx + cw / 2, by + 12.5 * u);
      ctx.fillStyle = hot ? "#ff8a4a" : "#6fe6ff"; ctx.fillRect(cx + 7 * u, by + 22.5 * u, (cw - 14 * u) * s.chainLeft / CHAIN_SECONDS, 3 * u);
    }
    ctx.globalAlpha = 1;

    // nuggets on their way to the cart
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i], t = (now - f.start) / 520;
      if (t >= 1) { flying.splice(i, 1); continue; }
      if (t < 0) continue;
      const k = t * t, x0 = (f.x - s.camSmoothX + .5) * tile, y0 = (f.y - s.camSmoothY + .5) * tile;
      const x = x0 + (bx + bw * .5 - x0) * k, y = y0 + (by + bh * .6 - y0) * k - Math.sin(t * Math.PI) * tile * .9, r = Math.max(2, tile * .085);
      ctx.fillStyle = "#6b3d0c"; ctx.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);
      ctx.fillStyle = "#ffc23a"; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.fillStyle = "#fff2b0"; ctx.fillRect(x - r, y - r, r, r);
    }

    // the way out
    if (s.running && s.totalElements > 0 && s.collected.length >= s.totalElements) {
      const dx = s.exitX - me.x, dy = s.exitY - me.y, d = Math.hypot(dx, dy);
      if (d > 2.2) {
        const push = s.reducedFx ? 0 : Math.sin(now / 160) * tile * .09;
        ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.atan2(dy, dx)); ctx.translate(tile * 1.25 + push, 0);
        ctx.fillStyle = "#7dffb0"; ctx.strokeStyle = "#06261a"; ctx.lineWidth = Math.max(2, tile * .07); ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(tile * .36, 0); ctx.lineTo(-tile * .16, -tile * .27); ctx.lineTo(-tile * .04, 0); ctx.lineTo(-tile * .16, tile * .27); ctx.closePath();
        ctx.stroke(); ctx.fill(); ctx.restore();
      }
    }

    if (banner) {
      const t = (now - banner.start) / 1700;
      if (t >= 1) banner = null;
      else {
        const enter = s.reducedFx ? 1 : 1 - Math.pow(1 - Math.min(1, Math.max(0, t) * 5), 3), out = Math.min(1, (1 - t) * 5);
        const size = Math.min(tile * .62, canvas.width / 16);
        ctx.globalAlpha = out * enter;
        // on the far side of the view from the miner, and see-through: the mine goes on
        ctx.translate(canvas.width / 2, canvas.height * (my > canvas.height * .5 ? .17 : .74));
        const back = ctx.createLinearGradient(-canvas.width / 2, 0, canvas.width / 2, 0);
        back.addColorStop(0, "rgba(5,10,26,0)"); back.addColorStop(.35, "rgba(5,10,26,.5)"); back.addColorStop(.65, "rgba(5,10,26,.5)"); back.addColorStop(1, "rgba(5,10,26,0)");
        ctx.fillStyle = back; ctx.fillRect(-canvas.width / 2, -size * 1.25, canvas.width, size * 2.9);
        const zoom = 1 + (1 - enter) * .7; ctx.scale(zoom, zoom);
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
        ctx.font = size + "px " + PIXEL; ctx.lineWidth = size * .28; ctx.strokeStyle = "#0a0d22";
        ctx.strokeText(banner.text, 0, 0); ctx.fillStyle = banner.color; ctx.fillText(banner.text, 0, 0);
        ctx.font = "600 " + size * .52 + 'px "DM Sans",sans-serif'; ctx.lineWidth = size * .16; ctx.strokeText(banner.small, 0, size * 1.1); ctx.fillStyle = "#e9f2ff"; ctx.fillText(banner.small, 0, size * 1.1);
      }
    }
    ctx.restore();
  }

  Game.rewards = { reset, clearEffects, award, digOre, closeCall, leftCell, boulderFellTo, blastAt, tick, TICK_MS, exitOpened, announce, draw, tempo, ORE_FULL, RUSH_SECONDS, CHAIN_SECONDS };
})();
