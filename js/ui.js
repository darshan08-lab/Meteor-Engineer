(function () {
  "use strict";

  window.ME = window.ME || {};

  class UIManager {
    constructor() {
      this.screens = {
        menu: document.getElementById("screen-menu"),
        levels: document.getElementById("screen-levels"),
        howto: document.getElementById("screen-howto"),
        settings: document.getElementById("screen-settings"),
        credits: document.getElementById("screen-credits"),
        pause: document.getElementById("screen-pause"),
        defeat: document.getElementById("screen-defeat"),
        victory: document.getElementById("screen-victory")
      };
      this.hudEl = document.getElementById("hud-overlay");
      this.soundEnabled = true;
      this.engine = null;
      this._lastPaletteSig = "";
      this._lastObjSig = "";
      this.bindMenuNavigation();
      this.bindHudControls();
    }

    attachEngine(engine) {
      this.engine = engine;
      this.syncSettingsUI();
      this.renderLevelCards();
      this.refreshMenuSummary();
    }

    showScreen(name) {
      Object.entries(this.screens).forEach(([key, el]) => {
        if (!el) return;
        const active = key === name;
        el.hidden = !active;
        el.classList.toggle("active", active);
      });
      if (name === "levels") {
        this.renderLevelCards();
      } else if (name === "menu") {
        this.refreshMenuSummary();
      } else if (name === "settings") {
        this.syncSettingsUI();
      }
    }

    onSceneChange(scene) {
      const SCENE = window.ME.SCENE;
      if (scene === SCENE.MENU) {
        if (this.hudEl) this.hudEl.hidden = true;
        this.showScreen("menu");
        return;
      }

      if (scene === SCENE.PAUSED) {
        if (this.hudEl) this.hudEl.hidden = false;
        this.showScreen("pause");
        return;
      }

      if (scene === SCENE.VICTORY) {
        if (this.hudEl) this.hudEl.hidden = false;
        this.showScreen("victory");
        return;
      }

      if (scene === SCENE.DEFEAT) {
        if (this.hudEl) this.hudEl.hidden = false;
        this.showScreen("defeat");
        return;
      }

      if (this.hudEl) this.hudEl.hidden = false;
      this.showScreen(null);
      this.renderBarrierPalette();
      this.refreshHud();
    }

    bindMenuNavigation() {
      const unlockAudio = () => {
        if (this.engine && this.engine.audio) {
          this.engine.audio.unlock();
        }
      };

      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener("click", () => {
            unlockAudio();
            if (this.engine && this.engine.audio) this.engine.audio.playClick();
            fn();
          });
        }
      };

      bind("btn-play", () => {
        if (this.engine && typeof this.engine.startCampaignLevel === "function" && window.ME.LEVELS) {
          const targetId = this.engine.storage ? this.engine.storage.data.unlockedLevel : 1;
          this.engine.startCampaignLevel(targetId);
        } else {
          this.showScreen("levels");
        }
      });
      bind("btn-levels", () => this.showScreen("levels"));
      bind("btn-howto", () => this.showScreen("howto"));
      bind("btn-settings", () => this.showScreen("settings"));
      bind("btn-credits", () => this.showScreen("credits"));

      bind("btn-levels-back", () => this.showScreen("menu"));
      bind("btn-howto-back", () => this.showScreen("menu"));
      bind("btn-settings-back", () => this.showScreen("menu"));
      bind("btn-credits-back", () => this.showScreen("menu"));

      bind("btn-sound-toggle", () => {
        this.soundEnabled = !this.soundEnabled;
        if (this.engine && this.engine.storage) {
          const updated = this.engine.storage.updateSettings({ sfx: this.soundEnabled, music: this.soundEnabled });
          if (this.engine.audio) this.engine.audio.applySettings(updated);
        }
        this.syncSettingsUI();
      });

      const sfxEl = document.getElementById("setting-sfx");
      if (sfxEl) {
        sfxEl.addEventListener("change", () => {
          if (this.engine && this.engine.storage) {
            const updated = this.engine.storage.updateSettings({ sfx: sfxEl.checked });
            if (this.engine.audio) this.engine.audio.applySettings(updated);
          }
          this.syncSettingsUI();
        });
      }

      const musicEl = document.getElementById("setting-music");
      if (musicEl) {
        musicEl.addEventListener("change", () => {
          if (this.engine && this.engine.storage) {
            const updated = this.engine.storage.updateSettings({ music: musicEl.checked });
            if (this.engine.audio) this.engine.audio.applySettings(updated);
          }
          this.syncSettingsUI();
        });
      }

      const volEl = document.getElementById("setting-volume");
      if (volEl) {
        volEl.addEventListener("input", () => {
          if (this.engine && this.engine.storage) {
            const updated = this.engine.storage.updateSettings({ volume: Number(volEl.value) });
            if (this.engine.audio) this.engine.audio.applySettings(updated);
          }
        });
      }

      const shakeEl = document.getElementById("setting-shake");
      if (shakeEl) {
        shakeEl.addEventListener("change", () => {
          if (this.engine && this.engine.storage) {
            this.engine.storage.updateSettings({ screenShake: shakeEl.checked });
          }
        });
      }

      bind("btn-reset-progress", () => {
        const confirmed = typeof window.confirm === "function"
          ? window.confirm("Reset all unlocked levels, scores, and stars? This cannot be undone.")
          : true;
        if (confirmed && this.engine && this.engine.storage) {
          this.engine.storage.resetProgress();
          this.renderLevelCards();
          this.refreshMenuSummary();
        }
      });
    }

    syncSettingsUI() {
      const settings = this.engine && this.engine.storage
        ? this.engine.storage.data.settings
        : { sfx: this.soundEnabled, music: true, volume: 70, screenShake: true };
      this.soundEnabled = Boolean(settings.sfx || settings.music);

      const sfxEl = document.getElementById("setting-sfx");
      const musicEl = document.getElementById("setting-music");
      const volEl = document.getElementById("setting-volume");
      const shakeEl = document.getElementById("setting-shake");
      const toggleBtn = document.getElementById("btn-sound-toggle");

      if (sfxEl) sfxEl.checked = Boolean(settings.sfx);
      if (musicEl) musicEl.checked = Boolean(settings.music);
      if (volEl) volEl.value = String(settings.volume);
      if (shakeEl) shakeEl.checked = Boolean(settings.screenShake);
      if (toggleBtn) toggleBtn.textContent = `SOUND: ${this.soundEnabled ? "ON" : "OFF"}`;
    }

    refreshMenuSummary() {
      const el = document.getElementById("menu-campaign-summary");
      if (!el) return;
      if (this.engine && this.engine.storage) {
        const stars = this.engine.storage.getTotalStars();
        const total = this.engine.storage.data.totalScore;
        el.textContent = `CAMPAIGN SCORE: ${total} • STARS: ${stars} / 18 ★`;
      }
    }

    renderLevelCards() {
      const grid = document.getElementById("level-grid");
      if (!grid || !window.ME.LEVELS) return;
      const storage = this.engine ? this.engine.storage : null;
      grid.innerHTML = "";

      window.ME.LEVELS.forEach((level) => {
        const unlocked = storage ? storage.isLevelUnlocked(level.id) : level.id === 1;
        const progress = storage ? storage.getLevelProgress(level.id) : { completed: false, bestScore: 0, stars: 0 };

        const card = document.createElement("article");
        card.className = `level-card${unlocked ? "" : " locked"}`;
        const statusClass = progress.completed
          ? "level-status-done"
          : unlocked
            ? "level-status-open"
            : "level-status-locked";
        const statusText = progress.completed ? "COMPLETED" : unlocked ? "UNLOCKED" : "LOCKED";
        const starStr = `${"★".repeat(progress.stars)}${"☆".repeat(3 - progress.stars)}`;

        card.innerHTML = `
          <div>
            <div class="level-card-top">
              <span class="level-num">LEVEL 0${level.id}</span>
              <span class="level-diff">${level.difficulty}</span>
            </div>
            <h3>${level.name}</h3>
            <p>${level.description}</p>
          </div>
          <div>
            <div class="level-meta">
              <span class="level-stars">${starStr}</span>
              <span class="level-status-badge ${statusClass}">${statusText}</span>
            </div>
            <div class="level-meta">
              <span>Best Score</span>
              <strong>${progress.bestScore}</strong>
            </div>
            <button class="btn ${unlocked ? "btn-primary" : "btn-ghost"} btn-sm" type="button" style="width:100%;margin-top:0.65rem;" ${unlocked ? "" : "disabled"}>
              ${unlocked ? (progress.completed ? "REPLAY MISSION" : "DEPLOY") : "LOCKED"}
            </button>
          </div>
        `;

        const btn = card.querySelector("button");
        if (btn && unlocked) {
          btn.addEventListener("click", () => {
            if (this.engine && this.engine.startCampaignLevel) {
              this.engine.startCampaignLevel(level.id);
            }
          });
        }
        grid.appendChild(card);
      });
    }

    bindHudControls() {
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", fn);
      };

      bind("btn-hud-pause", () => this.engine && this.engine.togglePause());
      bind("btn-resume", () => this.engine && this.engine.togglePause());
      bind("btn-pause-restart", () => this.engine && this.engine.restartCurrentLevel && this.engine.restartCurrentLevel());
      bind("btn-pause-levels", () => {
        if (this.engine) this.engine.setScene(window.ME.SCENE.MENU);
        this.showScreen("levels");
      });
      bind("btn-pause-menu", () => {
        if (this.engine) this.engine.setScene(window.ME.SCENE.MENU);
      });

      bind("btn-defeat-retry", () => this.engine && this.engine.restartCurrentLevel && this.engine.restartCurrentLevel());
      bind("btn-defeat-levels", () => {
        if (this.engine) this.engine.setScene(window.ME.SCENE.MENU);
        this.showScreen("levels");
      });

      bind("btn-victory-replay", () => this.engine && this.engine.restartCurrentLevel && this.engine.restartCurrentLevel());
      bind("btn-victory-levels", () => {
        if (this.engine) this.engine.setScene(window.ME.SCENE.MENU);
        this.showScreen("levels");
      });
      bind("btn-victory-next", () => {
        if (this.engine && this.engine.currentLevel && this.engine.startCampaignLevel) {
          const nextId = this.engine.currentLevel.id + 1;
          if (nextId <= 6) {
            this.engine.startCampaignLevel(nextId);
          } else {
            this.engine.setScene(window.ME.SCENE.MENU);
            this.showScreen("levels");
          }
        }
      });

      bind("btn-rotate-barrier", () => {
        if (this.engine && this.engine.player && this.engine.isConstructionAllowed()) {
          this.engine.player.rotatePreview(Math.PI / 12);
        }
      });

      bind("btn-cancel-place", () => {
        if (this.engine && this.engine.player) {
          this.engine.player.preview.active = false;
          this.engine.player.repairMode = false;
          this.refreshHud();
        }
      });

      bind("btn-repair-mode", () => {
        if (this.engine && this.engine.player && this.engine.isConstructionAllowed()) {
          this.engine.player.toggleRepairMode();
          this.refreshHud();
        }
      });

      bind("btn-start-wave", () => {
        if (this.engine) this.engine.startNextWave();
      });
    }

    renderBarrierPalette() {
      const container = document.getElementById("barrier-palette");
      if (!container || !this.engine || !this.engine.player || !window.ME.BARRIER_TYPES) return;
      const types = window.ME.BARRIER_TYPES;
      const player = this.engine.player;
      const canBuild = this.engine.isConstructionAllowed();
      const sig = `${player.unlockedTypes.join(",")}|${player.selectedType}|${player.repairMode}|${player.materials}|${canBuild}`;
      if (sig === this._lastPaletteSig) return;
      this._lastPaletteSig = sig;

      container.innerHTML = "";

      Object.values(types).forEach((preset) => {
        const unlocked = player.unlockedTypes.includes(preset.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `barrier-btn${player.selectedType === preset.id && !player.repairMode ? " selected" : ""}`;
        btn.disabled = !unlocked || player.materials < preset.cost || !canBuild;
        btn.innerHTML = `<span>[${preset.key}] ${preset.shortName}</span><small>${unlocked ? `Cost ${preset.cost}` : "Locked"}</small>`;
        btn.addEventListener("click", () => {
          player.selectBarrierType(preset.id);
          this._lastPaletteSig = "";
          this.refreshHud();
        });
        container.appendChild(btn);
      });
    }

    refreshHud() {
      if (!this.engine || !this.engine.station || !this.engine.player) return;
      const level = this.engine.currentLevel;
      const station = this.engine.station;
      const player = this.engine.player;
      const healthPct = station.getHealthPercent();

      const setText = (id, txt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
      };

      setText("hud-level", level ? `LVL ${level.id}: ${level.name.toUpperCase()}` : "SANDBOX");
      setText("hud-health-text", `${healthPct}%`);
      setText("hud-materials", String(player.materials));
      setText("hud-durability", `${this.engine.barrierManager.getAverageDurabilityPercent()}%`);
      const totalWaves = level && level.waves ? level.waves.length : 1;
      setText("hud-wave", `${this.engine.currentWaveNumber} / ${totalWaves}`);
      setText("hud-score", String(this.engine.score));
      setText("hud-repairs", String(this.engine.repairsRemaining));

      const mins = String(Math.floor(this.engine.missionTime / 60)).padStart(2, "0");
      const secs = String(Math.floor(this.engine.missionTime % 60)).padStart(2, "0");
      setText("hud-time", `${mins}:${secs}`);

      const healthBar = document.getElementById("hud-health-bar");
      if (healthBar) {
        healthBar.style.width = `${healthPct}%`;
        healthBar.style.background = healthPct > 50
          ? "linear-gradient(90deg, #38ef7d, #38f2ff)"
          : healthPct > 25
            ? "linear-gradient(90deg, #ffd15c, #ff8c38)"
            : "linear-gradient(90deg, #ff3b4e, #ff7647)";
      }

      const repairBtn = document.getElementById("btn-repair-mode");
      if (repairBtn) {
        repairBtn.classList.toggle("btn-active-mode", Boolean(player.repairMode));
        repairBtn.disabled = !this.engine.isConstructionAllowed() || this.engine.repairsRemaining <= 0;
      }

      const waveBtn = document.getElementById("btn-start-wave");
      if (waveBtn) {
        const isBuild = this.engine.isConstructionAllowed();
        waveBtn.disabled = !isBuild;
        waveBtn.textContent = isBuild ? "LAUNCH WAVE" : "WAVE ACTIVE";
      }

      const objList = document.getElementById("hud-objectives-list");
      if (objList && level && level.objectives) {
        const minHp = level.starThresholds ? level.starThresholds.minHealth : 30;
        const modStatuses = station.getCriticalModulesStatus()
          .filter((m) => m.id !== "core")
          .map((m) => `<li class="${m.alive ? "obj-ok" : "obj-fail"}">&bull; ${m.name}: ${Math.max(0, Math.round((m.health / m.maxHealth) * 100))}%</li>`)
          .join("");
        const nextHtml = level.objectives
          .map((obj) => `<li class="${healthPct >= minHp ? "obj-ok" : "obj-fail"}">&bull; ${obj}</li>`)
          .join("") + modStatuses;
        if (nextHtml !== this._lastObjSig) {
          this._lastObjSig = nextHtml;
          objList.innerHTML = nextHtml;
        }
      }

      const tutEl = document.getElementById("hud-tutorial-banner");
      if (tutEl) {
        if (level && level.tutorialHint && this.engine.isConstructionAllowed()) {
          tutEl.hidden = false;
          tutEl.textContent = level.tutorialHint;
        } else {
          tutEl.hidden = true;
        }
      }

      this.renderBarrierPalette();
    }

    showDefeat(score, healthPct, reason) {
      const setText = (id, txt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
      };
      setText("defeat-score", String(score));
      setText("defeat-health", `${healthPct}%`);
      setText("defeat-reason", reason);
    }

    showVictory(level, score, stars, healthPct) {
      const setText = (id, txt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
      };
      const isFinal = level && level.id === 6;
      setText("victory-kicker", isFinal ? "CAMPAIGN COMPLETE" : "SECTOR SECURED");
      setText("victory-title", isFinal ? "GALAXY SAVED" : "MISSION COMPLETED");
      setText("victory-subtitle", isFinal
        ? "All 6 sectors defended and the Apocalypse Core has been neutralized!"
        : `Sector ${level ? level.id : ""} defended successfully.`);
      setText("victory-stars", `${"★".repeat(stars)}${"☆".repeat(3 - stars)}`);
      setText("victory-score", String(score));
      setText("victory-survival", `${healthPct}%`);

      const nextBtn = document.getElementById("btn-victory-next");
      if (nextBtn) {
        nextBtn.hidden = Boolean(isFinal);
      }
    }
  }

  window.ME.UIManager = UIManager;
})();
