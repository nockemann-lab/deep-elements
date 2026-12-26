"use strict";

(function () {
  const menu = document.getElementById("menu-overlay");
  const name = /** @type {HTMLInputElement} */ (document.getElementById("player-name"));
  const fullscreen = menu.querySelector(".fullscreen");
  const modes = Array.from(menu.querySelectorAll("#mode-buttons button"));
  name.addEventListener("focus", () => name.select());
  name.addEventListener("blur", () => { name.value = Game.state.playerName; });

  for (let i = 0; i < 40; i++) {
    const spark = document.createElement("i");
    spark.className = "ember";
    spark.style.left = (2 + Math.random() * 94) + "%";
    spark.style.top = (24 + Math.random() * 75) + "%";
    spark.style.animationDelay = -12 * Math.random() + "s";
    spark.style.animationDuration = (6 + Math.random() * 9) + "s";
    menu.append(spark);
  }

  if (!document.fullscreenEnabled) fullscreen.remove();
  fullscreen.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (err) {
      fullscreen.remove();
    }
  });
  document.addEventListener("fullscreenchange", () => {
    const full = !!document.fullscreenElement;
    const text = full ? "Exit fullscreen" : "Enter fullscreen";
    fullscreen.setAttribute("aria-label", text);
    fullscreen.setAttribute("title", text);
    fullscreen.querySelector("use").setAttribute("href", full ? "#shrink" : "#expand");
  });

  menu.querySelectorAll("[data-sheet]").forEach(button => {
    button.addEventListener("click", () => {
      const tab = button.getAttribute("data-sheet");
      const settings = tab === "settings";
      const sheet = /** @type {HTMLDialogElement} */ (document.getElementById(settings ? tab : "reference"));
      if (!settings) Game.ui.showMenuTab(tab);
      sheet.showModal();
      sheet.scrollTop = 0;
    });
  });
  menu.querySelectorAll("dialog").forEach(sheet => {
    sheet.addEventListener("click", ev => {
      const target = /** @type {Element} */ (ev.target);
      if (target.closest(".close-sheet,[data-action=openDoc]")) sheet.close();
      if (target !== sheet) return;
      const r = sheet.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) sheet.close();
    });
  });
  menu.addEventListener("click", ev => {
    const target = /** @type {Element} */ (ev.target);
    if (target.closest("button:not(.audio)") && SFX.ctx && !SFX.muted) {
      SFX.osc("sine", 520, SFX.ctx.currentTime, .09, .16, null);
      SFX.osc("sine", 780, SFX.ctx.currentTime + .045, .13, .10, null);
    }
  });

  // Only the topmost surface accepts keyboard focus. Native dialogs
  // handle their own focus and restore it to the opening button.
  const layers = ["doc-overlay", "notebook-overlay", "share-overlay", "run-overlay",
    "map-overlay", "menu-overlay", "pause-overlay", "game-overlay"].map(id => document.getElementById(id));
  const play = document.querySelectorAll(".title-bar,.game-layout");
  function syncLayers() {
    const visible = layers.filter(el => el.id === "game-overlay" ? el.classList.contains("visible") : !el.classList.contains("hidden"));
    const top = visible[0];
    for (const layer of layers) layer.inert = layer !== top && visible.includes(layer);
    play.forEach(el => el.toggleAttribute("inert", !!top));
  }
  const observer = new MutationObserver(syncLayers);
  layers.forEach(el => observer.observe(el, {attributeFilter:["class"]}));
  syncLayers();

  Game.titleKey = function(ev) {
    if (document.querySelector("dialog[open]")) return;
    if (document.querySelector(".share-overlay:not(.hidden)")) {
      if (ev.key === "Escape") {
        Game.ui.hideRunChooser();
        window.hideSharedLevelDialog();
      }
      return;
    }
    if (ev.target === name) {
      if (ev.key === "Escape" || ev.key === "Enter") name.blur();
      return;
    }
    const step = ev.key === "ArrowDown" ? 1 : ev.key === "ArrowUp" ? -1 : 0;
    if (step) {
      ev.preventDefault();
      const enabled = modes.filter(el => !el.matches(":disabled"));
      const pos = enabled.indexOf(document.activeElement);
      const i = pos < 0 && step < 0 ? 0 : pos;
      /** @type {HTMLElement} */ (enabled[(i + step + enabled.length) % enabled.length]).focus();
    }
    if (ev.key === "Enter" && ev.target === document.body && !ev.repeat) {
      /** @type {HTMLButtonElement} */ (modes[0]).click();
    }
  };
})();
