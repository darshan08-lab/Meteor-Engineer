(function () {
  "use strict";

  window.ME = window.ME || {};

  const MODULE_PRESETS = {
    core: {
      id: "core",
      name: "Central Hub",
      dx: 0,
      dy: 0,
      radius: 40,
      maxHealth: 100,
      color: "#dff6ff",
      accent: "#38f2ff"
    },
    comms: {
      id: "comms",
      name: "Comms Array",
      dx: 0,
      dy: -82,
      radius: 22,
      maxHealth: 75,
      color: "#b7ecff",
      accent: "#40d9ff"
    },
    power: {
      id: "power",
      name: "Power Grid",
      dx: 84,
      dy: 0,
      radius: 24,
      maxHealth: 85,
      color: "#ffe9a8",
      accent: "#ffc83d"
    },
    reactor: {
      id: "reactor",
      name: "Fusion Reactor",
      dx: -84,
      dy: 0,
      radius: 26,
      maxHealth: 95,
      color: "#c8f8ff",
      accent: "#00e5ff"
    },
    navigation: {
      id: "navigation",
      name: "Navigation",
      dx: 0,
      dy: 84,
      radius: 22,
      maxHealth: 80,
      color: "#d4f7dc",
      accent: "#38ef7d"
    },
    lifesupport: {
      id: "lifesupport",
      name: "Life Support",
      dx: 64,
      dy: 64,
      radius: 22,
      maxHealth: 85,
      color: "#e2f5ff",
      accent: "#7ce8ff"
    }
  };

  class SpaceStation {
    constructor(cx = 640, cy = 360, moduleIds = ["core"], maxHealth = 100, requiredModules = ["core"]) {
      this.x = cx;
      this.y = cy;
      this.maxHealth = maxHealth;
      this.health = maxHealth;
      this.requiredModules = new Set(requiredModules);
      this.damageFlash = 0;
      this.pulseTime = 0;
      this.modules = [];
      this.configureModules(moduleIds, maxHealth, requiredModules);
    }

    configureModules(moduleIds, maxHealth = 100, requiredModules = ["core"]) {
      this.maxHealth = maxHealth;
      this.health = maxHealth;
      this.requiredModules = new Set(requiredModules);
      const uniqueIds = Array.from(new Set(["core", ...moduleIds]));
      this.modules = uniqueIds.map((id) => {
        const preset = MODULE_PRESETS[id] || MODULE_PRESETS.core;
        return {
          ...preset,
          x: this.x + preset.dx,
          y: this.y + preset.dy,
          health: preset.maxHealth,
          required: this.requiredModules.has(preset.id),
          hitFlash: 0,
          destroyed: false
        };
      });
    }

    getHealthPercent() {
      return Math.max(0, Math.round((this.health / this.maxHealth) * 100));
    }

    isOperational() {
      if (this.health <= 0) return false;
      for (const mod of this.modules) {
        if (mod.required && mod.health <= 0) {
          return false;
        }
      }
      return true;
    }

    getCriticalModulesStatus() {
      return this.modules
        .filter((m) => m.required)
        .map((m) => ({
          id: m.id,
          name: m.name,
          health: m.health,
          maxHealth: m.maxHealth,
          alive: m.health > 0
        }));
    }

    findHitModule(px, py, radius = 0) {
      for (const mod of this.modules) {
        const dx = px - mod.x;
        const dy = py - mod.y;
        if (Math.hypot(dx, dy) <= mod.radius + radius) {
          return mod;
        }
      }
      return null;
    }

    intersectsStructure(px, py, padding = 16) {
      for (const mod of this.modules) {
        const dist = Math.hypot(px - mod.x, py - mod.y);
        if (dist < mod.radius + padding) {
          return true;
        }
      }
      return Math.hypot(px - this.x, py - this.y) < 58 + padding;
    }

    applyDamage(amount, hitModule = null) {
      const dmg = Math.max(0, amount);
      this.health = Math.max(0, this.health - dmg);
      this.damageFlash = 0.45;

      const target = hitModule || this.modules[0];
      if (target) {
        target.health = Math.max(0, target.health - dmg * (target.id === "core" ? 0.9 : 1.15));
        target.hitFlash = 0.5;
        if (target.health <= 0) {
          target.destroyed = true;
        }
      }
      return this.isOperational();
    }

    update(dt) {
      this.pulseTime += dt;
      if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt);
      for (const mod of this.modules) {
        if (mod.hitFlash > 0) mod.hitFlash = Math.max(0, mod.hitFlash - dt);
      }
    }

    render(ctx) {
      ctx.save();

      // Structural docking struts connecting modules to central hub
      ctx.strokeStyle = "rgba(130, 195, 235, 0.55)";
      ctx.lineWidth = 6;
      for (const mod of this.modules) {
        if (mod.id === "core") continue;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(mod.x, mod.y);
        ctx.stroke();

        ctx.strokeStyle = "rgba(56, 242, 255, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(mod.x, mod.y);
        ctx.stroke();
        ctx.strokeStyle = "rgba(130, 195, 235, 0.55)";
        ctx.lineWidth = 6;
      }

      // Outer safe-zone telemetry ring
      const healthRatio = this.health / this.maxHealth;
      const ringColor = healthRatio > 0.5 ? "rgba(56, 239, 125, 0.22)" : "rgba(255, 59, 78, 0.32)";
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, 114, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Render each module
      for (const mod of this.modules) {
        this.renderModule(ctx, mod);
      }

      ctx.restore();
    }

    renderModule(ctx, mod) {
      const ratio = mod.maxHealth > 0 ? mod.health / mod.maxHealth : 0;
      const pulse = 0.65 + 0.35 * Math.sin(this.pulseTime * 3.5);

      ctx.save();
      ctx.translate(mod.x, mod.y);

      // Glow aura
      const glowColor = mod.destroyed
        ? "rgba(255, 59, 78, 0.35)"
        : mod.hitFlash > 0
          ? "rgba(255, 92, 64, 0.65)"
          : mod.required
            ? "rgba(56, 242, 255, 0.25)"
            : "rgba(200, 235, 255, 0.14)";
      const aura = ctx.createRadialGradient(0, 0, mod.radius * 0.3, 0, 0, mod.radius * 1.65);
      aura.addColorStop(0, glowColor);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, mod.radius * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Hull plate
      ctx.fillStyle = mod.destroyed ? "#2c131b" : mod.hitFlash > 0 ? "#5b1e28" : "#152b4f";
      ctx.strokeStyle = mod.destroyed ? "#ff3b4e" : mod.accent;
      ctx.lineWidth = mod.required ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, mod.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bright station inner core & beacon lights
      if (!mod.destroyed) {
        ctx.fillStyle = mod.color;
        ctx.beginPath();
        ctx.arc(0, 0, mod.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 4; i += 1) {
          const ang = (Math.PI * 0.5) * i + this.pulseTime * (mod.id === "core" ? 0.35 : -0.2);
          const lx = Math.cos(ang) * (mod.radius * 0.72);
          const ly = Math.sin(ang) * (mod.radius * 0.72);
          ctx.fillStyle = `rgba(255, 255, 255, ${pulse.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Module health arc
      ctx.strokeStyle = ratio > 0.5 ? "#38ef7d" : ratio > 0.25 ? "#ffd15c" : "#ff3b4e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, mod.radius + 5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
      ctx.stroke();

      // Label for secondary modules
      if (mod.id !== "core") {
        ctx.font = "600 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = mod.destroyed ? "#ff7b89" : "#d9f4ff";
        ctx.fillText(mod.name.toUpperCase(), 0, mod.radius + 17);
      }

      ctx.restore();
    }
  }

  window.ME.MODULE_PRESETS = MODULE_PRESETS;
  window.ME.SpaceStation = SpaceStation;
})();
