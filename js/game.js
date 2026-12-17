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
      this.storage = window.ME.StorageManager ? new window.ME.StorageManager() : null;
      this.audio = window.ME.AudioManager ? new window.ME.AudioManager(this.storage) : null;
      this.particles = window.ME.ParticleSystem ? new window.ME.ParticleSystem() : null;
      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.currentLevel = null;
      this.currentWaveIndex = 0;
      this.currentWaveNumber = 1;
      this.repairsRemaining = 2;
      this.maxRepairsPerInterval = 2;
      this.score = 0;
      this.missionTime = 0;
      this.damageTakenTotal = 0;
      this.gravityField = null;
      this.solarTimer = 0;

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

    startCampaignLevel(levelId) {
      const level = window.ME.getLevelById ? window.ME.getLevelById(levelId) : null;
      if (!level) return false;

      this.currentLevel = level;
      this.currentWaveIndex = 0;
      this.currentWaveNumber = 1;
      this.score = 0;
      this.missionTime = 0;
      this.damageTakenTotal = 0;
      this.maxRepairsPerInterval = typeof level.repairsPerWave === "number" ? level.repairsPerWave : 2;
      this.repairsRemaining = this.maxRepairsPerInterval;
      this.gravityField = level.gravityField ? { ...level.gravityField } : null;
      this.solarTimer = 0;

      if (this.station) {
        this.station.configureModules(
          level.modules || ["core"],
          level.stationMaxHealth || 100,
          level.requiredModules || ["core"]
        );
      }

      if (this.barrierManager) {
        this.barrierManager.clear();
        this.barrierManager.setZoneConfig(level.zoneConfig || {});
      }
      if (this.particles) {
        this.particles.clear();
      }
      this.shakeTime = 0;
      this.shakeIntensity = 0;

      if (this.player) {
        this.player.resetForLevel(level.startingMaterials, level.unlockedBarriers);
      }

      if (this.meteorManager && level.waves && level.waves[0]) {
        this.meteorManager.prepareWave(level.waves[0], this.station);
      }

      this.setScene(SCENE.BUILD);
      return true;
    }

    restartCurrentLevel() {
      if (this.currentLevel) {
        return this.startCampaignLevel(this.currentLevel.id);
      }
      return false;
    }

    isConstructionAllowed() {
      return this.scene === SCENE.BUILD || this.scene === SCENE.REPAIR;
    }

    triggerShake(intensity = 6, duration = 0.25) {
      const enabled = this.storage ? this.storage.data.settings.screenShake : true;
      if (!enabled) return;
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    tryPlaceBarrier(x, y, angle, typeId) {
      if (!this.barrierManager || !this.player || !this.isConstructionAllowed()) return false;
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
        if (this.audio) this.audio.playPlace();
        if (this.particles) this.particles.emitRing(x, y, 36, "#38f2ff");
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
        if (this.audio) this.audio.playClick();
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
        if (this.audio) this.audio.playRepair();
        if (this.particles && target) {
          this.particles.emitBurst(target.x, target.y, "#38ef7d", 12, 0.7);
          this.particles.emitText(target.x, target.y - 12, "REPAIRED", "#38ef7d");
        }
        if (this.ui && this.ui.refreshHud) this.ui.refreshHud();
        return true;
      }
      return false;
    }

    onWaveCompleted() {
      this.score += 200;
      if (this.audio) this.audio.playWaveClear();
      const waves = this.currentLevel ? this.currentLevel.waves : [];
      if (this.currentWaveIndex + 1 >= waves.length) {
        this.finishMission(true);
        return;
      }

      this.currentWaveIndex += 1;
      this.currentWaveNumber = this.currentWaveIndex + 1;
      const nextWave = waves[this.currentWaveIndex];
      if (this.player && nextWave && nextWave.materialBonus) {
        this.player.materials += nextWave.materialBonus;
      }
      this.repairsRemaining = this.currentLevel && typeof this.currentLevel.repairsPerWave === "number"
        ? this.currentLevel.repairsPerWave
        : 2;
      if (this.meteorManager && nextWave) {
        this.meteorManager.prepareWave(nextWave, this.station);
      }
      this.setScene(SCENE.BUILD);
    }

    startNextWave() {
      if (this.scene === SCENE.BUILD || this.scene === SCENE.REPAIR) {
        if (this.audio) this.audio.playWaveStart();
        this.setScene(SCENE.WAVE);
      }
    }

    evaluateStars(levelConfig, station, remainingMaterials, maxMaterials) {
      if (!levelConfig || !station) return 1;
      const healthPct = station.getHealthPercent();
      const thresholds = levelConfig.starThresholds || {
        minHealth: 30,
        twoStarHealth: 65,
        threeStarHealth: 85,
        threeStarMaterialRatio: 0.15
      };

      if (!station.isOperational() || healthPct < (thresholds.minHealth || 0)) {
        return 0;
      }

      const matRatio = maxMaterials > 0 ? remainingMaterials / maxMaterials : 0;
      if (healthPct >= thresholds.threeStarHealth && matRatio >= (thresholds.threeStarMaterialRatio || 0)) {
        return 3;
      }
      if (healthPct >= thresholds.twoStarHealth) {
        return 2;
      }
      return 1;
    }

    computeFinalBonus() {
      if (!this.station || !this.player) return 0;
      const healthBonus = this.station.getHealthPercent() * 8;
      const materialBonus = this.player.materials * 3;
      const perfectBonus = this.damageTakenTotal === 0 ? 400 : 0;
      return healthBonus + materialBonus + perfectBonus;
    }

    handleMeteorDestroyed(meteor) {
      const pts = meteor ? meteor.scoreValue : 50;
      this.score += pts;
      if (this.audio) this.audio.playImpact();
      if (this.particles && meteor) {
        this.particles.emitBurst(meteor.x, meteor.y, meteor.preset.colorOuter, meteor.isBoss ? 36 : 16, meteor.isBoss ? 1.5 : 1);
        this.particles.emitRing(meteor.x, meteor.y, meteor.radius * 2.4, meteor.preset.colorCore);
        this.particles.emitText(meteor.x, meteor.y - 10, `+${pts}`, "#ffd15c");
      }
      if (meteor && (meteor.type === "heavy" || meteor.isBoss)) {
        this.triggerShake(meteor.isBoss ? 12 : 6, 0.28);
      }
      if (this.ui && this.ui.refreshHud) this.ui.refreshHud();
    }

    handleMeteorDeflected(meteor) {
      const pts = meteor ? Math.round(meteor.scoreValue * 0.65) : 45;
      this.score += pts;
      if (this.audio) this.audio.playDeflect();
      if (this.particles && meteor) {
        this.particles.emitBurst(meteor.x, meteor.y, "#ffe169", 10, 0.85);
        this.particles.emitRing(meteor.x, meteor.y, 34, "#ffe169");
        this.particles.emitText(meteor.x, meteor.y - 10, `DEFLECT +${pts}`, "#ffe169");
      }
      if (this.ui && this.ui.refreshHud) this.ui.refreshHud();
    }

    handleMeteorBlocked(meteor) {
      this.score += 15;
      if (this.audio) this.audio.playImpact();
      if (this.particles && meteor) {
        this.particles.emitBurst(meteor.x, meteor.y, "#38f2ff", 8, 0.7);
      }
      if (this.ui && this.ui.refreshHud) this.ui.refreshHud();
    }

    handleBarrierDestroyed(barrier) {
      if (this.audio) this.audio.playBarrierBreak();
      if (this.particles && barrier) {
        this.particles.emitBurst(barrier.x, barrier.y, barrier.preset.color, 18, 1.1);
        this.particles.emitRing(barrier.x, barrier.y, 44, "#ff5b6e");
      }
      this.triggerShake(5, 0.2);
    }

    handleStationHit(meteor, hitMod, dmg) {
      this.damageTakenTotal += dmg;
      if (this.audio) this.audio.playStationHit();
      if (this.particles && meteor) {
        this.particles.emitBurst(meteor.x, meteor.y, "#ff3b4e", 22, 1.2);
        this.particles.emitRing(meteor.x, meteor.y, 52, "#ff3b4e");
        this.particles.emitText(meteor.x, meteor.y - 12, `-${Math.round(dmg)} HULL`, "#ff5b6e");
      }
      this.triggerShake(9, 0.32);
      if (this.ui && this.ui.refreshHud) this.ui.refreshHud();
      if (!this.station.isOperational()) {
        this.finishMission(false, "Critical station structure destroyed.");
      }
    }

    finishMission(won, reason = "") {
      if (this.scene === SCENE.VICTORY || this.scene === SCENE.DEFEAT) return;
      if (won) {
        this.score += this.computeFinalBonus();
        const stars = this.evaluateStars(
          this.currentLevel,
          this.station,
          this.player.materials,
          this.player.maxMaterials
        );
        if (stars <= 0) {
          if (this.audio) this.audio.playDefeat();
          this.setScene(SCENE.DEFEAT);
          if (this.ui && this.ui.showDefeat) {
            this.ui.showDefeat(this.score, this.station.getHealthPercent(), "Station hull fell below required threshold.");
          }
          return;
        }
        if (this.audio) this.audio.playVictory();
        if (this.storage && this.currentLevel) {
          this.storage.recordLevelResult(this.currentLevel.id, this.score, stars);
        }
        this.setScene(SCENE.VICTORY);
        if (this.ui && this.ui.showVictory) {
          this.ui.showVictory(this.currentLevel, this.score, stars, this.station.getHealthPercent());
        }
      } else {
        if (this.audio) this.audio.playDefeat();
        this.setScene(SCENE.DEFEAT);
        if (this.ui && this.ui.showDefeat) {
          this.ui.showDefeat(this.score, this.station ? this.station.getHealthPercent() : 0, reason || "Station hull integrity failed.");
        }
      }
    }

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
      if (this.scene === SCENE.BUILD || this.scene === SCENE.WAVE || this.scene === SCENE.REPAIR) {
        this.missionTime += dt;
      }
      if (this.station) this.station.update(dt);
      if (this.barrierManager) this.barrierManager.update(dt);
      if (this.particles) this.particles.update(dt);
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeIntensity = 0;
      }
      if (this.scene === SCENE.WAVE && this.meteorManager) {
        if (this.gravityField && this.gravityField.pulsing) {
          this.gravityField.active = Math.sin(this.elapsedTime * 1.4) > -0.35;
        }
        if (this.currentLevel && this.currentLevel.solarInstabilityInterval && this.barrierManager) {
          this.solarTimer += dt;
          if (this.solarTimer >= this.currentLevel.solarInstabilityInterval) {
            this.solarTimer = 0;
            for (const b of this.barrierManager.barriers) {
              if (b.type !== "energy") {
                b.unstableTimer = 2.0;
              }
            }
          }
        }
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

        if (this.meteorManager.isWaveComplete() && this.station.isOperational()) {
          this.onWaveCompleted();
        }
      }
      if (this.ui && this.ui.refreshHud && (this.scene === SCENE.BUILD || this.scene === SCENE.WAVE || this.scene === SCENE.REPAIR)) {
        this.ui.refreshHud();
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
      if (this.shakeTime > 0 && this.shakeIntensity > 0) {
        const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        ctx.translate(sx, sy);
      }

      // Clip to logical game frame
      ctx.beginPath();
      ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.clip();

      this.renderBackdrop(ctx);

      if (this.scene !== SCENE.MENU) {
        this.renderConstructionGrid(ctx);
        this.renderGravityAnomaly(ctx);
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
        if (this.particles) this.particles.render(ctx);
      }

      ctx.restore();
    }

    renderBackdrop(ctx) {
      const env = this.currentLevel && this.scene !== SCENE.MENU ? this.currentLevel.environment : null;
      const centerTint = env && env.tint ? env.tint : "#0b1a36";
      const planetColor = env && env.planetColor ? env.planetColor : "rgba(68, 178, 255, 0.45)";

      const bg = ctx.createRadialGradient(
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5,
        30,
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5,
        LOGICAL_WIDTH * 0.72
      );
      bg.addColorStop(0, centerTint);
      bg.addColorStop(0.6, "#060e20");
      bg.addColorStop(1, "#02050d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      if (env && env.solarFlare) {
        const flare = ctx.createRadialGradient(LOGICAL_WIDTH * 0.92, LOGICAL_HEIGHT * 0.14, 20, LOGICAL_WIDTH * 0.92, LOGICAL_HEIGHT * 0.14, 340);
        flare.addColorStop(0, "rgba(255, 130, 45, 0.28)");
        flare.addColorStop(1, "rgba(255, 70, 20, 0)");
        ctx.fillStyle = flare;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }

      // Distant planets
      const p1 = ctx.createRadialGradient(1060, 165, 16, 1060, 165, 92);
      p1.addColorStop(0, planetColor);
      p1.addColorStop(0.7, "rgba(18, 56, 118, 0.28)");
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

    renderGravityAnomaly(ctx) {
      if (!this.gravityField) return;
      const gf = this.gravityField;
      ctx.save();
      const pulse = 0.75 + 0.25 * Math.sin(this.elapsedTime * 3.2);
      const grad = ctx.createRadialGradient(gf.x, gf.y, 6, gf.x, gf.y, 68 * pulse);
      grad.addColorStop(0, gf.active ? "rgba(255, 165, 65, 0.75)" : "rgba(255, 165, 65, 0.22)");
      grad.addColorStop(0.55, gf.active ? "rgba(255, 78, 45, 0.3)" : "rgba(255, 78, 45, 0.08)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gf.x, gf.y, 68 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = gf.active ? "rgba(255, 195, 95, 0.65)" : "rgba(255, 195, 95, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(gf.x, gf.y, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255, 210, 140, 0.85)";
      ctx.fillText(gf.active ? "SOLAR GRAVITY WELL" : "GRAVITY WELL (LOW)", gf.x, gf.y + 58);
      ctx.restore();
    }
  }

  window.ME.SCENE = SCENE;
  window.ME.LOGICAL_WIDTH = LOGICAL_WIDTH;
  window.ME.LOGICAL_HEIGHT = LOGICAL_HEIGHT;
  window.ME.GameEngine = GameEngine;
})();
