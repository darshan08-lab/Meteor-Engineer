(function () {
  "use strict";

  window.ME = window.ME || {};

  const METEOR_TYPES = {
    small: {
      id: "small",
      name: "Small Meteor",
      radius: 11,
      speed: 175,
      hp: 18,
      damage: 9,
      score: 45,
      colorCore: "#ffd479",
      colorOuter: "#ff6b2b",
      trailColor: "rgba(255, 130, 50, 0.55)"
    },
    medium: {
      id: "medium",
      name: "Medium Meteor",
      radius: 17,
      speed: 132,
      hp: 40,
      damage: 16,
      score: 80,
      colorCore: "#ffbe6b",
      colorOuter: "#ff4f26",
      trailColor: "rgba(255, 95, 45, 0.6)"
    },
    heavy: {
      id: "heavy",
      name: "Heavy Meteor",
      radius: 26,
      speed: 88,
      hp: 95,
      damage: 30,
      score: 160,
      colorCore: "#ffa060",
      colorOuter: "#d9271c",
      trailColor: "rgba(235, 65, 35, 0.65)"
    },
    cluster: {
      id: "cluster",
      name: "Cluster Meteor",
      radius: 22,
      speed: 108,
      hp: 55,
      damage: 18,
      score: 130,
      splitCount: 3,
      colorCore: "#ffe680",
      colorOuter: "#ff7f11",
      trailColor: "rgba(255, 180, 45, 0.6)"
    },
    burning: {
      id: "burning",
      name: "Burning Meteor",
      radius: 18,
      speed: 148,
      hp: 48,
      damage: 22,
      burnDamage: 8,
      score: 140,
      colorCore: "#fff3a8",
      colorOuter: "#ff2a1f",
      trailColor: "rgba(255, 60, 20, 0.72)"
    },
    armored: {
      id: "armored",
      name: "Armored Meteor",
      radius: 24,
      speed: 96,
      hp: 135,
      damage: 28,
      armorFactor: 0.6,
      score: 210,
      colorCore: "#c7d8e8",
      colorOuter: "#58718c",
      trailColor: "rgba(130, 180, 230, 0.52)"
    },
    boss: {
      id: "boss",
      name: "Apocalypse Core",
      radius: 46,
      speed: 58,
      hp: 420,
      damage: 65,
      armorFactor: 0.7,
      score: 1200,
      colorCore: "#ffe08a",
      colorOuter: "#ff2244",
      trailColor: "rgba(255, 45, 85, 0.78)"
    }
  };

  class Meteor {
    constructor(opts) {
      const preset = METEOR_TYPES[opts.type] || METEOR_TYPES.small;
      this.id = opts.id || `m_${Math.random().toString(36).slice(2, 9)}`;
      this.type = preset.id;
      this.preset = preset;
      this.x = opts.x;
      this.y = opts.y;
      this.vx = opts.vx;
      this.vy = opts.vy;
      this.radius = opts.radius || preset.radius;
      this.maxHp = opts.hp || preset.hp;
      this.hp = this.maxHp;
      this.damage = opts.damage || preset.damage;
      this.burnDamage = preset.burnDamage || 0;
      this.armorFactor = preset.armorFactor || 1;
      this.splitCount = preset.splitCount || 0;
      this.hasSplit = Boolean(opts.isFragment);
      this.isFragment = Boolean(opts.isFragment);
      this.midAirSplitRadius = opts.midAirSplitRadius || 0;
      this.isBoss = this.type === "boss";
      this.scoreValue = preset.score;

      this.rotation = Math.random() * Math.PI * 2;
      this.spinSpeed = (Math.random() - 0.5) * 2.4;
      this.trail = [];
      this.dead = false;
      this.hitCooldown = 0;
      this.deflectedCount = 0;
      this.vertices = this.generateShape(this.isBoss ? 12 : 9);
    }

    generateShape(sides) {
      const pts = [];
      for (let i = 0; i < sides; i += 1) {
        const ang = (Math.PI * 2 * i) / sides;
        const rFactor = 0.78 + Math.random() * 0.34;
        pts.push({
          cos: Math.cos(ang) * rFactor,
          sin: Math.sin(ang) * rFactor
        });
      }
      return pts;
    }

    update(dt, gravityField = null) {
      if (this.dead) return;
      if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);

      if (gravityField && gravityField.active) {
        const dx = gravityField.x - this.x;
        const dy = gravityField.y - this.y;
        const distSq = Math.max(9000, dx * dx + dy * dy);
        const pull = gravityField.strength / distSq;
        this.vx += dx * pull * dt;
        this.vy += dy * pull * dt;
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.rotation += this.spinSpeed * dt;

      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > (this.isBoss ? 18 : 10)) {
        this.trail.shift();
      }
    }

    createFragments(originX, originY, normalX = 0, normalY = 0) {
      if (this.hasSplit || this.splitCount <= 0) return [];
      this.hasSplit = true;
      const baseAngle = Math.atan2(this.vy, this.vx);
      const speed = Math.max(130, Math.hypot(this.vx, this.vy) * 1.12);
      const offsets = this.splitCount === 3 ? [-0.36, 0, 0.36] : [-0.28, 0.28];
      const fragments = [];
      for (const off of offsets) {
        const ang = baseAngle + off;
        fragments.push(
          new Meteor({
            type: "small",
            x: originX + normalX * 10,
            y: originY + normalY * 10,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            hp: 14,
            damage: 8,
            isFragment: true
          })
        );
      }
      return fragments;
    }

    isOutOfBounds(width, height, margin = 220) {
      return (
        this.x < -margin ||
        this.x > width + margin ||
        this.y < -margin ||
        this.y > height + margin
      );
    }

    render(ctx) {
      if (this.dead) return;
      ctx.save();

      // Glowing trail
      if (this.trail.length > 1) {
        for (let i = 1; i < this.trail.length; i += 1) {
          const p0 = this.trail[i - 1];
          const p1 = this.trail[i];
          const t = i / this.trail.length;
          ctx.strokeStyle = this.preset.trailColor;
          ctx.globalAlpha = t * 0.55;
          ctx.lineWidth = this.radius * 1.15 * t;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation);

      // Outer heat aura
      const aura = ctx.createRadialGradient(0, 0, this.radius * 0.25, 0, 0, this.radius * 1.75);
      aura.addColorStop(0, this.preset.colorCore);
      aura.addColorStop(0.55, this.preset.colorOuter);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.75, 0, Math.PI * 2);
      ctx.fill();

      // Jagged asteroid body
      ctx.fillStyle = this.type === "armored" || this.isBoss ? "#3d4f63" : "#4f2518";
      ctx.strokeStyle = this.preset.colorOuter;
      ctx.lineWidth = this.isBoss ? 3.5 : 2;
      ctx.beginPath();
      this.vertices.forEach((v, idx) => {
        const px = v.cos * this.radius;
        const py = v.sin * this.radius;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing core / armor ring
      ctx.fillStyle = this.preset.colorCore;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Health bar for tough meteors if damaged or boss
      if ((this.hp < this.maxHp || this.isBoss) && this.hp > 0) {
        const barW = this.radius * 2.1;
        const barH = this.isBoss ? 6 : 4;
        const bx = this.x - barW * 0.5;
        const by = this.y - this.radius - 12;
        ctx.fillStyle = "rgba(8, 15, 30, 0.8)";
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = this.isBoss ? "#ff3b4e" : "#ff9d3b";
        ctx.fillRect(bx, by, barW * Math.max(0, this.hp / this.maxHp), barH);
      }
    }
  }

  class MeteorManager {
    constructor(worldWidth = 1280, worldHeight = 720) {
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;
      this.meteors = [];
      this.spawnQueue = [];
      this.warnings = [];
      this.waveTimer = 0;
      this.previewLanes = [];
    }

    clear() {
      this.meteors = [];
      this.spawnQueue = [];
      this.warnings = [];
      this.waveTimer = 0;
      this.previewLanes = [];
    }

    buildSpawnPointFromAngle(angleRad, margin = 45) {
      const cx = this.worldWidth * 0.5;
      const cy = this.worldHeight * 0.5;
      const dist = Math.hypot(cx, cy) + margin;
      return {
        x: cx + Math.cos(angleRad) * dist,
        y: cy + Math.sin(angleRad) * dist
      };
    }

    prepareWave(waveConfig, station) {
      this.clear();
      const entries = waveConfig.entries || [];
      const cx = station ? station.x : this.worldWidth * 0.5;
      const cy = station ? station.y : this.worldHeight * 0.5;
      const laneAngles = new Set();

      entries.forEach((entry, idx) => {
        const preset = METEOR_TYPES[entry.type] || METEOR_TYPES.small;
        const angle = typeof entry.angle === "number"
          ? entry.angle
          : ((Math.PI * 2) / Math.max(1, entries.length)) * idx;

        const spawn = this.buildSpawnPointFromAngle(angle, 40);

        let targetX = cx;
        let targetY = cy;
        if (entry.targetModule && station) {
          const mod = station.modules.find((m) => m.id === entry.targetModule);
          if (mod) {
            targetX = mod.x;
            targetY = mod.y;
          }
        } else if (typeof entry.aimOffset === "number") {
          const perp = angle + Math.PI * 0.5;
          targetX += Math.cos(perp) * entry.aimOffset;
          targetY += Math.sin(perp) * entry.aimOffset;
        }

        const dx = targetX - spawn.x;
        const dy = targetY - spawn.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const speed = (entry.speed || preset.speed) * (entry.speedScale || 1);

        this.spawnQueue.push({
          delay: entry.delay || 0,
          type: preset.id,
          x: spawn.x,
          y: spawn.y,
          vx: (dx / len) * speed,
          vy: (dy / len) * speed,
          angle,
          targetX,
          targetY,
          midAirSplitRadius: entry.midAirSplitRadius || (preset.id === "cluster" ? 295 : 0),
          isBoss: preset.id === "boss"
        });

        laneAngles.add(Math.round(angle * 10) / 10);
      });

      this.spawnQueue.sort((a, b) => a.delay - b.delay);

      // Build preview warning lanes for construction phase
      const seen = new Set();
      for (const item of this.spawnQueue) {
        const key = `${Math.round(item.angle * 5)}_${item.type}`;
        if (seen.has(key) && !item.isBoss) continue;
        seen.add(key);
        this.previewLanes.push({
          x: item.x,
          y: item.y,
          targetX: item.targetX,
          targetY: item.targetY,
          type: item.type,
          isBoss: item.isBoss
        });
      }
    }

    update(dt, gravityField = null) {
      this.waveTimer += dt;

      while (this.spawnQueue.length > 0 && this.spawnQueue[0].delay <= this.waveTimer) {
        const next = this.spawnQueue.shift();
        const meteor = new Meteor(next);
        this.meteors.push(meteor);
        this.warnings.push({
          x: Math.max(24, Math.min(this.worldWidth - 24, next.x)),
          y: Math.max(24, Math.min(this.worldHeight - 24, next.y)),
          type: next.type,
          timer: 1.2
        });
      }

      for (const w of this.warnings) {
        w.timer -= dt;
      }
      this.warnings = this.warnings.filter((w) => w.timer > 0);

      const spawnedFragments = [];
      for (const m of this.meteors) {
        m.update(dt, gravityField);
        if (m.type === "cluster" && !m.hasSplit && m.midAirSplitRadius > 0) {
          const distFromCenter = Math.hypot(m.x - this.worldWidth * 0.5, m.y - this.worldHeight * 0.5);
          if (distFromCenter <= m.midAirSplitRadius) {
            const frags = m.createFragments(m.x, m.y, 0, 0);
            if (frags.length > 0) {
              m.dead = true;
              spawnedFragments.push(...frags);
            }
          }
        }
        if (m.isOutOfBounds(this.worldWidth, this.worldHeight)) {
          m.dead = true;
        }
      }
      if (spawnedFragments.length > 0) {
        this.meteors.push(...spawnedFragments);
      }
      this.meteors = this.meteors.filter((m) => !m.dead);
    }

    isWaveComplete() {
      return this.spawnQueue.length === 0 && this.meteors.length === 0;
    }

    renderPreviewWarnings(ctx, elapsedTime) {
      const pulse = 0.4 + 0.4 * Math.sin(elapsedTime * 5);
      ctx.save();
      for (const lane of this.previewLanes) {
        const clampedX = Math.max(28, Math.min(this.worldWidth - 28, lane.x));
        const clampedY = Math.max(28, Math.min(this.worldHeight - 28, lane.y));
        const highDanger = lane.isBoss || lane.type === "heavy" || lane.type === "armored";

        ctx.strokeStyle = lane.isBoss
          ? `rgba(255, 59, 78, ${(pulse * 0.85).toFixed(2)})`
          : highDanger
            ? `rgba(255, 86, 48, ${(pulse * 0.65).toFixed(2)})`
            : `rgba(255, 140, 56, ${(pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = lane.isBoss ? 3.2 : highDanger ? 2.2 : 1.5;
        ctx.setLineDash([8, 10]);
        ctx.beginPath();
        ctx.moveTo(clampedX, clampedY);
        ctx.lineTo(lane.targetX, lane.targetY);
        ctx.stroke();
        ctx.setLineDash([]);

        if (highDanger) {
          ctx.strokeStyle = lane.isBoss ? "rgba(255, 59, 78, 0.75)" : "rgba(255, 100, 50, 0.6)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(clampedX, clampedY, 13 + pulse * 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Edge warning chevron
        const ang = Math.atan2(lane.targetY - clampedY, lane.targetX - clampedX);
        ctx.save();
        ctx.translate(clampedX, clampedY);
        ctx.rotate(ang);
        ctx.fillStyle = lane.isBoss ? "#ff3b4e" : "#ff9b42";
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-6, -6);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    render(ctx, elapsedTime) {
      for (const m of this.meteors) {
        m.render(ctx);
      }

      // Live spawn warning pings
      for (const w of this.warnings) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 140, 56, ${Math.min(1, w.timer).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(w.x, w.y, 14 + (1.2 - w.timer) * 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  window.ME.METEOR_TYPES = METEOR_TYPES;
  window.ME.Meteor = Meteor;
  window.ME.MeteorManager = MeteorManager;
})();
