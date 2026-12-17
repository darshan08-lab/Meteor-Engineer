(function () {
  "use strict";

  window.ME = window.ME || {};

  function createStarfield(count, width, height) {
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.6 + Math.random() * 1.9,
        speed: 4 + Math.random() * 18,
        alpha: 0.35 + Math.random() * 0.65,
        twinkleOffset: Math.random() * Math.PI * 2
      });
    }
    return stars;
  }

  function startMenuBackdrop() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 1280;
    const height = 720;
    canvas.width = width;
    canvas.height = height;

    const stars = createStarfield(140, width, height);
    let lastTime = performance.now();

    function render(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const bg = ctx.createRadialGradient(width * 0.5, height * 0.5, 40, width * 0.5, height * 0.5, width * 0.72);
      bg.addColorStop(0, "#0c1b38");
      bg.addColorStop(0.55, "#060e20");
      bg.addColorStop(1, "#02050d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Distant planet
      const planetGrad = ctx.createRadialGradient(width * 0.82, height * 0.24, 15, width * 0.82, height * 0.24, 95);
      planetGrad.addColorStop(0, "rgba(64, 175, 255, 0.48)");
      planetGrad.addColorStop(0.7, "rgba(18, 56, 118, 0.34)");
      planetGrad.addColorStop(1, "rgba(8, 20, 48, 0)");
      ctx.fillStyle = planetGrad;
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.24, 95, 0, Math.PI * 2);
      ctx.fill();

      // Secondary warm planet
      const moonGrad = ctx.createRadialGradient(width * 0.16, height * 0.78, 8, width * 0.16, height * 0.78, 58);
      moonGrad.addColorStop(0, "rgba(255, 138, 72, 0.32)");
      moonGrad.addColorStop(1, "rgba(255, 90, 35, 0)");
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(width * 0.16, height * 0.78, 58, 0, Math.PI * 2);
      ctx.fill();

      // Animated stars
      for (const star of stars) {
        star.x -= star.speed * dt;
        if (star.x < -4) {
          star.x = width + 4;
          star.y = Math.random() * height;
        }
        const twinkle = 0.7 + 0.3 * Math.sin(now * 0.002 + star.twinkleOffset);
        ctx.fillStyle = `rgba(225, 244, 255, ${(star.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.ME.ui = new window.ME.UIManager();
    startMenuBackdrop();
  });
})();
