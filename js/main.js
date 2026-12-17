(function () {
  "use strict";

  window.ME = window.ME || {};

  document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return;

    const ui = new window.ME.UIManager();
    const engine = new window.ME.GameEngine(canvas, ui);
    ui.attachEngine(engine);

    window.ME.ui = ui;
    window.ME.engine = engine;

    engine.start();
  });
})();
