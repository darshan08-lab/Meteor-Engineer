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
        credits: document.getElementById("screen-credits")
      };
      this.soundEnabled = true;
      this.bindMenuNavigation();
    }

    showScreen(name) {
      Object.entries(this.screens).forEach(([key, el]) => {
        if (!el) return;
        el.hidden = key !== name;
        el.classList.toggle("active", key === name);
      });
    }

    onSceneChange(scene) {
      if (scene === window.ME.SCENE.MENU) {
        this.showScreen("menu");
      }
    }

    bindMenuNavigation() {
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", fn);
      };

      bind("btn-play", () => this.showScreen("levels"));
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
        const btn = document.getElementById("btn-sound-toggle");
        if (btn) btn.textContent = `SOUND: ${this.soundEnabled ? "ON" : "OFF"}`;
      });
    }
  }

  window.ME.UIManager = UIManager;
})();
