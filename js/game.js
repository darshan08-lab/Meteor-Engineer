(function () {
  "use strict";

  window.ME = window.ME || {};

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const SCENE = {
    MENU: "MENU",
    BUILD: "BUILD",
    WAVE: "WAVE",
    REPAIR: "REPAIR",
    PAUSED: "PAUSED",
    VICTORY: "VICTORY",
    DEFEAT: "DEFEAT"
  };

  class GameEngine {
    constructor(canvas, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ui = ui;

      this.logicalWidth = LOGICAL_WIDTH;
      this.logicalHeight = LOGICAL_HEIGHT;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;
      this.dpr = 1;

      this.scene = SCENE.MENU;
      this.previousPlayScene = SCENE.BUILD;

      this.rafId = null;
      this.lastTimestamp = 0;
      this.elapsedTime = 0;
      this.stars = this.createStarfield(160);
      this.nebulaAngle = 0;
      this.station = new window.ME.SpaceStation(LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5);
      this.meteorManager = new window.ME.MeteorManager(LOGICAL_WIDTH, LOGICAL_HEIGHT);
      this.barrierManager = new window.ME.BarrierManager();
      this.physics = new window.ME.PhysicsSystem();
      this.player = new window.ME.PlayerController(this);
      this.currentWaveNumber = 1;
      this.repairsRemaining = 2;
      this.maxRepairsPerInterval = 2;

      this.handleResize = this.resize.bind(this);
      this.loop = this.tick.bind(this);

      window.addEventListener("resize", this.handleResize);
      window.addEventListener("orientationchange", this.handleResize);
      this.resize();
    }

    createStarfield(count) {
      const stars = [];
      for (let i = 0; i < count; i += 1) {
        stars.push({
          x: Math.random() * LOGICAL_WIDTH,
          y: Math.random() * LOGICAL_HEIGHT,
          radius: 0.6 + Math.random() * 1.8,
          speed: 5 + Math.random() * 20,
          alpha: 0.35 + Math.random() * 0.65,
          phase: Math.random() * Math.PI * 2
        });
      }
      return stars;
    }

    resize() {
      const rect = this.canvas.parentElement
        ? this.canvas.parentElement.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };

      const cssW = Math.max(320, rect.width);
      const cssH = Math.max(240, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(cssW * this.dpr);
      this.canvas.height = Math.round(cssH * this.dpr);

      const scaleX = cssW / LOGICAL_WIDTH;
      const scaleY = cssH / LOGICAL_HEIGHT;
      this.scale = Math.min(scaleX, scaleY);
      this.offsetX = (cssW - LOGICAL_WIDTH * this.scale) * 0.5;
      this.offsetY = (cssH - LOGICAL_HEIGHT * this.scale) * 0.5;
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = (clientX - rect.left - this.offsetX) / this.scale;
      const y = (clientY - rect.top - this.offsetY) / this.scale;
      return {
        x: Math.max(0, Math.min(LOGICAL_WIDTH, x)),
        y: Math.max(0, Math.min(LOGICAL_HEIGHT, y)),
        inside: x >= 0 && x <= LOGICAL_WIDTH && y >= 0 && y <= LOGICAL_HEIGHT
      };
    }

    setScene(nextScene) {
      if (this.scene === SCENE.BUILD || this.scene === SCENE.WAVE || this.scene === SCENE.REPAIR) {
        if (nextScene === SCENE.PAUSED) {
          this.previousPlayScene = this.scene;
        }
      }
      this.scene = nextScene;
      if (this.ui && typeof this.ui.onSceneChange === "function") {
        this.ui.onSceneChange(nextScene);
      }
    }

    togglePause() {
      if (this.scene === SCENE.PAUSED) {
        this.setScene(this.previousPlayScene);
      } else if (
        this.scene === SCENE.BUILD ||
        this.scene === SCENE.WAVE ||
        this.scene === SCENE.REPAIR
      ) {
        this.setScene(SCENE.PAUSED);
      }
    }

    isConstructionAllowed() {
      return this.scene === SCENE.BUILD || this.scene === SCENE.REPAIR;
    }

    tryPlaceBarrier(x, y, angle, typeId) {
      if (!this.barrierManager || !this.player) return false;
      const result = this.barrierManager.placeBarrier(
        x,
        y,
        angle,
        typeId,
        this.station,
        this.player.materials,
        this.currentWaveNumber
      );
      if (result.placed) {
        this.player.materials -= result.cost;
        if (this.ui && this.ui.refreshHud) this.ui.refreshHud();
        return true;
      }
      return false;
    }

    tryRemoveBarrierAt(x, y) {
      if (!this.barrierManager || !this.player || this.scene !== SCENE.BUILD) return false;
      const target = this.barrierManager.findBarrierAt(x, y);
      if (!target || target.placedInWave !== this.currentWaveNumber) return false;
      if (this.barrierManager.removeBarrier(target)) {
        this.player.materials += target.cost;
        if (this.ui && this.ui.refreshHud) this.ui.refreshHud();
        return true;
      }
      return false;
    }

    tryRepairAt(x, y) {
      if (!this.barrierManager || !this.player || !this.isConstructionAllowed()) return false;
      const target = this.barrierManager.findBarrierAt(x, y, 28);
      const res = this.barrierManager.repairBarrier(target, this.player.materials, this.repairsRemaining);
      if (res.repaired) {
        this.player.materials -= res.cost;
        this.repairsRemaining = Math.max(0, this.repairsRemaining - 1);
        if (this.repairsRemaining === 0) {
          this.player.repairMode = false;
        }
        if (this.ui && this.ui.refreshHud) this.ui.refreshHud();
        return true;
      }
      return false;
    }

    startNextWave() {
      if (this.scene === SCENE.BUILD || this.scene === SCENE.REPAIR) {
        this.setScene(SCENE.WAVE);
      }
    }

    handleMeteorDestroyed() {}
    handleMeteorDeflected() {}
    handleMeteorBlocked() {}
    handleBarrierDestroyed() {}
    handleStationHit() {}

    start() {
      if (this.rafId !== null) return;
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }

    stop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    tick(timestamp) {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.max(0, Math.min(0.05, rawDt));

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(this.loop);
    }

    update(dt) {
      if (this.scene === SCENE.PAUSED) return;

      this.elapsedTime += dt;
      this.nebulaAngle += dt * 0.04;
      if (this.station) this.station.update(dt);
      if (this.barrierManager) this.barrierManager.update(dt);
      if (this.scene === SCENE.WAVE && this.meteorManager) {
        this.meteorManager.update(dt, this.gravityField || null);
        if (this.physics) {
          const spawned = this.physics.resolveCollisions(
            this.meteorManager.meteors,
            this.barrierManager,
            this.station,
            {
              onMeteorDestroyed: (m) => this.handleMeteorDestroyed(m),
              onMeteorDeflected: (m) => this.handleMeteorDeflected(m),
              onMeteorBlocked: (m) => this.handleMeteorBlocked(m),
              onBarrierDestroyed: (b) => this.handleBarrierDestroyed(b),
              onStationHit: (m, mod, dmg) => this.handleStationHit(m, mod, dmg)
            }
          );
          if (spawned.length > 0) {
            this.meteorManager.meteors.push(...spawned);
          }
          this.meteorManager.meteors = this.meteorManager.meteors.filter((m) => !m.dead);
        }
      }

      for (const star of this.stars) {
        star.x -= star.speed * dt;
        if (star.x < -4) {
          star.x = LOGICAL_WIDTH + 4;
          star.y = Math.random() * LOGICAL_HEIGHT;
        }
      }
    }

    render() {
      const ctx = this.ctx;
      const cssW = this.canvas.width / this.dpr;
      const cssH = this.canvas.height / this.dpr;

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = "#02050d";
      ctx.fillRect(0, 0, cssW, cssH);

      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      // Clip to logical game frame
      ctx.beginPath();
      ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.clip();

      this.renderBackdrop(ctx);

      if (this.scene !== SCENE.MENU) {
        this.renderConstructionGrid(ctx);
        if (this.barrierManager) {
          this.barrierManager.renderZones(ctx, this.station);
        }
        if (this.scene === SCENE.BUILD && this.meteorManager) {
          this.meteorManager.renderPreviewWarnings(ctx, this.elapsedTime);
        }
        if (this.station) this.station.render(ctx);
        if (this.barrierManager) {
          this.barrierManager.render(ctx, Boolean(this.player && this.player.repairMode));
          if (this.isConstructionAllowed() && this.player && this.player.preview.active) {
            const validation = this.barrierManager.validatePlacement(
              this.player.preview.x,
              this.player.preview.y,
              this.player.preview.angle,
              this.player.selectedType,
              this.station,
              this.player.materials
            );
            this.barrierManager.renderPreview(ctx, {
              ...this.player.preview,
              type: this.player.selectedType
            }, validation);
          }
        }
        if (this.meteorManager) this.meteorManager.render(ctx, this.elapsedTime);
      }

      ctx.restore();
    }

    renderBackdrop(ctx) {
      const bg = ctx.createRadialGradient(
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5,
        30,
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5,
        LOGICAL_WIDTH * 0.72
      );
      bg.addColorStop(0, "#0b1a36");
      bg.addColorStop(0.6, "#060e20");
      bg.addColorStop(1, "#02050d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Distant planets
      const p1 = ctx.createRadialGradient(1060, 165, 16, 1060, 165, 92);
      p1.addColorStop(0, "rgba(68, 178, 255, 0.45)");
      p1.addColorStop(0.7, "rgba(18, 56, 118, 0.30)");
      p1.addColorStop(1, "rgba(8, 20, 48, 0)");
      ctx.fillStyle = p1;
      ctx.beginPath();
      ctx.arc(1060, 165, 92, 0, Math.PI * 2);
      ctx.fill();

      const p2 = ctx.createRadialGradient(195, 560, 8, 195, 560, 56);
      p2.addColorStop(0, "rgba(255, 138, 72, 0.34)");
      p2.addColorStop(1, "rgba(255, 90, 35, 0)");
      ctx.fillStyle = p2;
      ctx.beginPath();
      ctx.arc(195, 560, 56, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling stars
      for (const star of this.stars) {
        const twinkle = 0.72 + 0.28 * Math.sin(this.elapsedTime * 2.2 + star.phase);
        ctx.fillStyle = `rgba(225, 244, 255, ${(star.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    renderConstructionGrid(ctx) {
      const cx = LOGICAL_WIDTH * 0.5;
      const cy = LOGICAL_HEIGHT * 0.5;
      ctx.save();
      ctx.strokeStyle = "rgba(56, 242, 255, 0.08)";
      ctx.lineWidth = 1;
      for (const r of [110, 185, 260, 330]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  window.ME.SCENE = SCENE;
  window.ME.LOGICAL_WIDTH = LOGICAL_WIDTH;
  window.ME.LOGICAL_HEIGHT = LOGICAL_HEIGHT;
  window.ME.GameEngine = GameEngine;
})();
