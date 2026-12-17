(function () {
  "use strict";

  window.ME = window.ME || {};

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.rings = [];
      this.floatingTexts = [];
    }

    clear() {
      this.particles = [];
      this.rings = [];
      this.floatingTexts = [];
    }

    emitBurst(x, y, color = "#ff8c38", count = 14, speedScale = 1) {
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const speed = (40 + Math.random() * 140) * speedScale;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: 1.8 + Math.random() * 2.8,
          life: 0.35 + Math.random() * 0.4,
          maxLife: 0.75,
          color
        });
      }
    }

    emitRing(x, y, maxRadius = 46, color = "#38f2ff") {
      this.rings.push({
        x,
        y,
        radius: 6,
        maxRadius,
        life: 0.38,
        maxLife: 0.38,
        color
      });
    }

    emitText(x, y, text, color = "#ffd15c") {
      this.floatingTexts.push({
        x,
        y,
        text,
        color,
        life: 0.85,
        maxLife: 0.85
      });
    }

    update(dt) {
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
      }
      this.particles = this.particles.filter((p) => p.life > 0);

      for (const r of this.rings) {
        r.life -= dt;
        const t = 1 - Math.max(0, r.life / r.maxLife);
        r.radius = 6 + (r.maxRadius - 6) * t;
      }
      this.rings = this.rings.filter((r) => r.life > 0);

      for (const ft of this.floatingTexts) {
        ft.y -= 28 * dt;
        ft.life -= dt;
      }
      this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
    }

    render(ctx) {
      ctx.save();

      for (const r of this.rings) {
        ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      for (const ft of this.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }

      ctx.restore();
    }
  }

  window.ME.ParticleSystem = ParticleSystem;
})();
