(function () {
  "use strict";

  window.ME = window.ME || {};

  class PlayerController {
    constructor(engine) {
      this.engine = engine;
      this.selectedType = "basic";
      this.unlockedTypes = ["basic"];
      this.materials = 120;
      this.maxMaterials = 120;
      this.preview = {
        active: false,
        x: 640,
        y: 220,
        angle: 0
      };
      this.repairMode = false;
      this.touchState = {
        active: false,
        startX: 0,
        startY: 0,
        moved: false
      };
      this.bindInputs();
    }

    resetForLevel(materials, unlockedTypes) {
      this.materials = materials;
      this.maxMaterials = materials;
      this.unlockedTypes = unlockedTypes && unlockedTypes.length > 0 ? unlockedTypes.slice() : ["basic"];
      this.selectedType = this.unlockedTypes[0];
      this.repairMode = false;
      this.preview.active = false;
      this.preview.angle = 0;
    }

    selectBarrierType(typeId) {
      if (!this.unlockedTypes.includes(typeId)) return false;
      this.selectedType = typeId;
      this.repairMode = false;
      return true;
    }

    toggleRepairMode() {
      if (this.engine.repairsRemaining <= 0) {
        this.repairMode = false;
        return false;
      }
      this.repairMode = !this.repairMode;
      this.preview.active = !this.repairMode;
      return this.repairMode;
    }

    rotatePreview(deltaAngle = Math.PI / 12) {
      this.preview.angle = (this.preview.angle + deltaAngle) % (Math.PI * 2);
    }

    autoOrientPreview(station) {
      if (!station) return;
      const radial = Math.atan2(this.preview.y - station.y, this.preview.x - station.x);
      this.preview.angle = radial + Math.PI * 0.5;
    }

    bindInputs() {
      const canvas = this.engine.canvas;
      if (!canvas) return;

      canvas.addEventListener("mousemove", (e) => {
        if (!this.engine.isConstructionAllowed()) return;
        const pt = this.engine.screenToWorld(e.clientX, e.clientY);
        this.preview.x = pt.x;
        this.preview.y = pt.y;
        this.preview.active = pt.inside && !this.repairMode;
      });

      canvas.addEventListener("mouseleave", () => {
        this.preview.active = false;
      });

      canvas.addEventListener("wheel", (e) => {
        if (!this.engine.isConstructionAllowed()) return;
        e.preventDefault();
        this.rotatePreview(e.deltaY > 0 ? Math.PI / 12 : -Math.PI / 12);
      }, { passive: false });

      canvas.addEventListener("mousedown", (e) => {
        if (this.engine.scene === window.ME.SCENE.PAUSED) return;
        const pt = this.engine.screenToWorld(e.clientX, e.clientY);
        if (!pt.inside) return;

        if (e.button === 2) {
          this.handleCancelOrRemove(pt.x, pt.y);
          return;
        }
        if (e.button === 0) {
          this.handlePrimaryAction(pt.x, pt.y);
        }
      });

      canvas.addEventListener("contextmenu", (e) => {
        e.preventDefault();
      });

      // Touch controls for mobile / tablet
      canvas.addEventListener("touchstart", (e) => {
        if (this.engine.audio) this.engine.audio.unlock();
        if (this.engine.scene === window.ME.SCENE.PAUSED || !this.engine.isConstructionAllowed()) return;
        if (e.touches.length !== 1) return;
        e.preventDefault();

        const touch = e.touches[0];
        const pt = this.engine.screenToWorld(touch.clientX, touch.clientY);
        this.touchState.active = true;
        this.touchState.startX = pt.x;
        this.touchState.startY = pt.y;
        this.touchState.moved = false;

        this.preview.x = pt.x;
        this.preview.y = pt.y;
        this.preview.active = !this.repairMode && pt.inside;
      }, { passive: false });

      canvas.addEventListener("touchmove", (e) => {
        if (!this.touchState.active || !this.engine.isConstructionAllowed()) return;
        if (e.touches.length !== 1) return;
        e.preventDefault();

        const touch = e.touches[0];
        const pt = this.engine.screenToWorld(touch.clientX, touch.clientY);
        if (Math.hypot(pt.x - this.touchState.startX, pt.y - this.touchState.startY) > 10) {
          this.touchState.moved = true;
        }
        this.preview.x = pt.x;
        this.preview.y = pt.y;
        this.preview.active = !this.repairMode && pt.inside;
      }, { passive: false });

      canvas.addEventListener("touchend", (e) => {
        if (!this.touchState.active) return;
        e.preventDefault();
        const wasInside = this.preview.x >= 0 && this.preview.y >= 0;
        this.touchState.active = false;
        if (!this.engine.isConstructionAllowed() || !wasInside) return;

        if (this.repairMode) {
          this.engine.tryRepairAt(this.preview.x, this.preview.y);
          return;
        }

        // Tap or drag-release onto a valid zone deploys barrier
        this.engine.tryPlaceBarrier(this.preview.x, this.preview.y, this.preview.angle, this.selectedType);
      }, { passive: false });

      canvas.addEventListener("touchcancel", () => {
        this.touchState.active = false;
        this.preview.active = false;
      });

      window.addEventListener("keydown", (e) => {
        if (this.engine.scene === window.ME.SCENE.MENU) return;

        if (e.key === "p" || e.key === "P") {
          this.engine.togglePause();
          return;
        }

        if (this.engine.scene === window.ME.SCENE.PAUSED) return;

        if (e.key === "r" || e.key === "R") {
          if (this.engine.isConstructionAllowed()) {
            this.rotatePreview(Math.PI / 12);
          }
          return;
        }

        if (e.key === "f" || e.key === "F") {
          if (this.engine.isConstructionAllowed()) {
            this.toggleRepairMode();
            if (this.engine.ui && this.engine.ui.refreshHud) this.engine.ui.refreshHud();
          }
          return;
        }

        if (e.key === "Escape") {
          this.preview.active = false;
          this.repairMode = false;
          return;
        }

        if (e.code === "Space") {
          if (this.engine.scene === window.ME.SCENE.BUILD || this.engine.scene === window.ME.SCENE.REPAIR) {
            e.preventDefault();
            this.engine.startNextWave();
          }
          return;
        }

        const keyMap = {
          "1": "basic",
          "2": "reinforced",
          "3": "energy",
          "4": "reflective",
          "5": "repairable"
        };
        if (keyMap[e.key]) {
          this.selectBarrierType(keyMap[e.key]);
          if (this.engine.ui && this.engine.ui.refreshHud) this.engine.ui.refreshHud();
        }
      });
    }

    handlePrimaryAction(x, y) {
      if (!this.engine.isConstructionAllowed()) return;
      this.preview.x = x;
      this.preview.y = y;

      if (this.repairMode) {
        this.engine.tryRepairAt(x, y);
        return;
      }

      this.engine.tryPlaceBarrier(x, y, this.preview.angle, this.selectedType);
    }

    handleCancelOrRemove(x, y) {
      if (!this.engine.isConstructionAllowed()) return;
      if (this.repairMode) {
        this.repairMode = false;
        if (this.engine.ui && this.engine.ui.refreshHud) this.engine.ui.refreshHud();
        return;
      }
      if (this.engine.tryRemoveBarrierAt(x, y)) return;
      this.preview.active = false;
    }
  }

  window.ME.PlayerController = PlayerController;
})();
