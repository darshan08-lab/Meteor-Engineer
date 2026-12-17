(function () {
  "use strict";

  window.ME = window.ME || {};

  const BARRIER_TYPES = {
    basic: {
      id: "basic",
      key: "1",
      name: "Basic Barrier",
      shortName: "Basic",
      cost: 20,
      length: 92,
      thickness: 12,
      durability: 65,
      color: "#38f2ff",
      glow: "rgba(56, 242, 255, 0.45)",
      description: "Standard orbital alloy plate."
    },
    reinforced: {
      id: "reinforced",
      key: "2",
      name: "Reinforced Barrier",
      shortName: "Reinforced",
      cost: 35,
      length: 102,
      thickness: 16,
      durability: 145,
      color: "#76b5ff",
      glow: "rgba(118, 181, 255, 0.48)",
      description: "Heavy plating with high durability."
    },
    energy: {
      id: "energy",
      key: "3",
      name: "Energy Barrier",
      shortName: "Energy",
      cost: 45,
      length: 110,
      thickness: 14,
      durability: 125,
      energyAbsorb: 0.38,
      color: "#4dffd2",
      glow: "rgba(77, 255, 210, 0.55)",
      description: "Absorbs impact energy to reduce hull wear."
    },
    reflective: {
      id: "reflective",
      key: "4",
      name: "Reflective Barrier",
      shortName: "Reflective",
      cost: 50,
      length: 98,
      thickness: 13,
      durability: 105,
      reflective: true,
      color: "#ffe169",
      glow: "rgba(255, 225, 105, 0.55)",
      description: "Deflects incoming meteors away from the station."
    },
    repairable: {
      id: "repairable",
      key: "5",
      name: "Repairable Barrier",
      shortName: "Repairable",
      cost: 30,
      length: 96,
      thickness: 14,
      durability: 95,
      repairDiscount: 0.55,
      color: "#a78bfa",
      glow: "rgba(167, 139, 250, 0.5)",
      description: "Modular frame with low repair cost."
    }
  };

  class Barrier {
    constructor(opts) {
      const preset = BARRIER_TYPES[opts.type] || BARRIER_TYPES.basic;
      this.id = opts.id || `b_${Math.random().toString(36).slice(2, 9)}`;
      this.type = preset.id;
      this.preset = preset;
      this.x = opts.x;
      this.y = opts.y;
      this.angle = opts.angle || 0;
      this.length = preset.length;
      this.thickness = preset.thickness;
      this.maxDurability = preset.durability;
      this.durability = preset.durability;
      this.cost = preset.cost;
      this.reflective = Boolean(preset.reflective);
      this.energyAbsorb = preset.energyAbsorb || 0;
      this.repairDiscount = preset.repairDiscount || 1;
      this.hitFlash = 0;
      this.unstableTimer = 0;
      this.placedInWave = opts.placedInWave || 0;
    }

    getEndpoints() {
      const half = this.length * 0.5;
      const dx = Math.cos(this.angle) * half;
      const dy = Math.sin(this.angle) * half;
      return {
        ax: this.x - dx,
        ay: this.y - dy,
        bx: this.x + dx,
        by: this.y + dy
      };
    }

    isDestroyed() {
      return this.durability <= 0;
    }

    needsRepair() {
      return this.durability > 0 && this.durability < this.maxDurability;
    }

    update(dt) {
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
      if (this.unstableTimer > 0) this.unstableTimer = Math.max(0, this.unstableTimer - dt);
    }

    render(ctx, isSelected = false) {
      const { ax, ay, bx, by } = this.getEndpoints();
      const ratio = Math.max(0, this.durability / this.maxDurability);

      ctx.save();
      ctx.lineCap = "round";

      // Outer energy glow
      ctx.strokeStyle = this.hitFlash > 0
        ? "rgba(255, 110, 80, 0.85)"
        : this.unstableTimer > 0
          ? "rgba(255, 180, 56, 0.7)"
          : this.preset.glow;
      ctx.lineWidth = this.thickness + (isSelected ? 10 : 7);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Core structural bar
      ctx.strokeStyle = this.hitFlash > 0 ? "#ffd2c7" : this.preset.color;
      ctx.lineWidth = this.thickness * (0.55 + 0.45 * ratio);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Center core line
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.6 * ratio + 0.15;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // End anchors
      for (const pt of [{ x: ax, y: ay }, { x: bx, y: by }]) {
        ctx.fillStyle = "#eaf7ff";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Durability indicator bar below center
      const barW = 44;
      const barH = 4;
      const bx0 = this.x - barW * 0.5;
      const by0 = this.y - 16;
      ctx.fillStyle = "rgba(4, 10, 22, 0.78)";
      ctx.fillRect(bx0, by0, barW, barH);
      ctx.fillStyle = ratio > 0.55 ? "#38ef7d" : ratio > 0.25 ? "#ffd15c" : "#ff3b4e";
      ctx.fillRect(bx0, by0, barW * ratio, barH);

      ctx.restore();
    }
  }

  class BarrierManager {
    constructor() {
      this.barriers = [];
      this.maxBuildRadius = 335;
      this.minBuildRadius = 112;
      this.restrictedSectors = []; // Array of { startAngle, endAngle }
    }

    clear() {
      this.barriers = [];
      this.restrictedSectors = [];
    }

    setZoneConfig(config = {}) {
      this.maxBuildRadius = config.maxBuildRadius || 335;
      this.minBuildRadius = config.minBuildRadius || 112;
      this.restrictedSectors = config.restrictedSectors || [];
    }

    isAngleRestricted(x, y, station) {
      if (!this.restrictedSectors || this.restrictedSectors.length === 0) return false;
      const ang = Math.atan2(y - station.y, x - station.x);
      const norm = ang < 0 ? ang + Math.PI * 2 : ang;
      for (const sec of this.restrictedSectors) {
        if (norm >= sec.startAngle && norm <= sec.endAngle) {
          return true;
        }
      }
      return false;
    }

    validatePlacement(x, y, angle, typeId, station, availableMaterials) {
      const preset = BARRIER_TYPES[typeId] || BARRIER_TYPES.basic;
      if (availableMaterials < preset.cost) {
        return { valid: false, reason: "Insufficient materials" };
      }

      if (!station) {
        return { valid: false, reason: "No station target" };
      }

      const dist = Math.hypot(x - station.x, y - station.y);
      if (dist > this.maxBuildRadius) {
        return { valid: false, reason: "Outside construction perimeter" };
      }
      if (dist < this.minBuildRadius || station.intersectsStructure(x, y, 22)) {
        return { valid: false, reason: "Too close to station structure" };
      }
      if (this.isAngleRestricted(x, y, station)) {
        return { valid: false, reason: "Solar hazard / restricted sector" };
      }

      // Check endpoints don't pierce station modules
      const half = preset.length * 0.5;
      const dx = Math.cos(angle) * half;
      const dy = Math.sin(angle) * half;
      if (
        station.intersectsStructure(x - dx, y - dy, 12) ||
        station.intersectsStructure(x + dx, y + dy, 12)
      ) {
        return { valid: false, reason: "Overlaps station module" };
      }

      // Check overlap with existing barriers
      for (const existing of this.barriers) {
        if (Math.hypot(x - existing.x, y - existing.y) < 34) {
          return { valid: false, reason: "Overlaps existing barrier" };
        }
      }

      return { valid: true, reason: "Ready to deploy" };
    }

    placeBarrier(x, y, angle, typeId, station, availableMaterials, waveNumber = 1) {
      const check = this.validatePlacement(x, y, angle, typeId, station, availableMaterials);
      if (!check.valid) return { placed: false, reason: check.reason, barrier: null };

      const barrier = new Barrier({
        type: typeId,
        x,
        y,
        angle,
        placedInWave: waveNumber
      });
      this.barriers.push(barrier);
      return { placed: true, reason: "Deployed", barrier, cost: barrier.cost };
    }

    findBarrierAt(x, y, tolerance = 24) {
      let closest = null;
      let bestDist = Infinity;
      for (const b of this.barriers) {
        const { ax, ay, bx, by } = b.getEndpoints();
        const vx = bx - ax;
        const vy = by - ay;
        const lenSq = vx * vx + vy * vy || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / lenSq));
        const px = ax + t * vx;
        const py = ay + t * vy;
        const d = Math.hypot(x - px, y - py);
        if (d <= tolerance && d < bestDist) {
          bestDist = d;
          closest = b;
        }
      }
      return closest;
    }

    removeBarrier(barrier) {
      const idx = this.barriers.indexOf(barrier);
      if (idx === -1) return false;
      this.barriers.splice(idx, 1);
      return true;
    }

    getRepairCost(barrier) {
      if (!barrier || !barrier.needsRepair()) return 0;
      const missingRatio = (barrier.maxDurability - barrier.durability) / barrier.maxDurability;
      const baseCost = Math.ceil(barrier.cost * 0.65 * missingRatio * (barrier.repairDiscount || 1));
      return Math.max(5, baseCost);
    }

    repairBarrier(barrier, availableMaterials, repairsRemaining) {
      if (!barrier) return { repaired: false, reason: "No barrier selected", cost: 0 };
      if (repairsRemaining <= 0) {
        return { repaired: false, reason: "Repair limit reached", cost: 0 };
      }
      if (!barrier.needsRepair()) {
        return { repaired: false, reason: "Barrier already at full durability", cost: 0 };
      }
      const cost = this.getRepairCost(barrier);
      if (availableMaterials < cost) {
        return { repaired: false, reason: "Insufficient materials to repair", cost: 0 };
      }
      barrier.durability = barrier.maxDurability;
      barrier.hitFlash = 0.2;
      return { repaired: true, reason: "Repaired", cost };
    }

    getAverageDurabilityPercent() {
      if (this.barriers.length === 0) return 100;
      const sum = this.barriers.reduce((acc, b) => acc + (b.durability / b.maxDurability) * 100, 0);
      return Math.round(sum / this.barriers.length);
    }

    update(dt) {
      for (const b of this.barriers) {
        b.update(dt);
      }
      this.barriers = this.barriers.filter((b) => !b.isDestroyed());
    }

    renderZones(ctx, station) {
      if (!station) return;
      ctx.save();
      ctx.strokeStyle = "rgba(56, 242, 255, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(station.x, station.y, this.maxBuildRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const sec of this.restrictedSectors) {
        ctx.fillStyle = "rgba(255, 59, 78, 0.1)";
        ctx.beginPath();
        ctx.moveTo(station.x, station.y);
        ctx.arc(station.x, station.y, this.maxBuildRadius, sec.startAngle, sec.endAngle);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    renderPreview(ctx, preview, validation) {
      if (!preview || !preview.active) return;
      const preset = BARRIER_TYPES[preview.type] || BARRIER_TYPES.basic;
      const half = preset.length * 0.5;
      const ax = preview.x - Math.cos(preview.angle) * half;
      const ay = preview.y - Math.sin(preview.angle) * half;
      const bx = preview.x + Math.cos(preview.angle) * half;
      const by = preview.y + Math.sin(preview.angle) * half;

      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = validation.valid ? "rgba(56, 242, 255, 0.8)" : "rgba(255, 59, 78, 0.85)";
      ctx.lineWidth = preset.thickness;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);

      if (preset.reflective && validation.valid) {
        const nx = -Math.sin(preview.angle);
        const ny = Math.cos(preview.angle);
        ctx.strokeStyle = "rgba(255, 225, 105, 0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(preview.x - nx * 18, preview.y - ny * 18);
        ctx.lineTo(preview.x + nx * 18, preview.y + ny * 18);
        ctx.stroke();
      }

      if (!validation.valid && validation.reason) {
        ctx.font = "600 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ff8fa0";
        ctx.fillText(validation.reason, preview.x, preview.y - 22);
      }
      ctx.restore();
    }

    render(ctx, repairMode = false) {
      for (const b of this.barriers) {
        b.render(ctx, repairMode && b.needsRepair());
        if (repairMode && b.needsRepair()) {
          const cost = this.getRepairCost(b);
          ctx.save();
          ctx.font = "700 11px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#38ef7d";
          ctx.fillText(`REPAIR -${cost}`, b.x, b.y + 22);
          ctx.restore();
        }
      }
    }
  }

  window.ME.BARRIER_TYPES = BARRIER_TYPES;
  window.ME.Barrier = Barrier;
  window.ME.BarrierManager = BarrierManager;
})();
