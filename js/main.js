(function () {
  "use strict";

  window.ME = window.ME || {};

  function initCanvasPreview() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const gradient = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, width * 0.7);
    gradient.addColorStop(0, "#0b1a36");
    gradient.addColorStop(1, "#03060f");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(53, 242, 255, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 160, 0, Math.PI * 2);
    ctx.stroke();
  }

  document.addEventListener("DOMContentLoaded", initCanvasPreview);
})();
