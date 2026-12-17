(function () {
  "use strict";

  window.ME = window.ME || {};

  const STORAGE_KEY = "meteor_engineer_save_v1";

  function createDefaultSave() {
    return {
      version: 1,
      unlockedLevel: 1,
      levels: {},
      totalScore: 0,
      settings: {
        sfx: true,
        music: true,
        volume: 70,
        screenShake: true
      }
    };
  }

  class StorageManager {
    constructor(storageImpl = null) {
      this.storage = storageImpl || (typeof window !== "undefined" && window.localStorage ? window.localStorage : null);
      this.data = this.load();
    }

    sanitize(raw) {
      const def = createDefaultSave();
      if (!raw || typeof raw !== "object") return def;

      const unlocked = Number.isInteger(raw.unlockedLevel)
        ? Math.max(1, Math.min(6, raw.unlockedLevel))
        : 1;

      const cleanLevels = {};
      if (raw.levels && typeof raw.levels === "object") {
        for (let id = 1; id <= 6; id += 1) {
          const entry = raw.levels[String(id)] || raw.levels[id];
          if (entry && typeof entry === "object") {
            cleanLevels[String(id)] = {
              completed: Boolean(entry.completed),
              bestScore: Math.max(0, Number(entry.bestScore) || 0),
              stars: Math.max(0, Math.min(3, Number(entry.stars) || 0))
            };
          }
        }
      }

      const rawSettings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
      const settings = {
        sfx: typeof rawSettings.sfx === "boolean" ? rawSettings.sfx : true,
        music: typeof rawSettings.music === "boolean" ? rawSettings.music : true,
        volume: typeof rawSettings.volume === "number" ? Math.max(0, Math.min(100, rawSettings.volume)) : 70,
        screenShake: typeof rawSettings.screenShake === "boolean" ? rawSettings.screenShake : true
      };

      const totalScore = Object.values(cleanLevels).reduce((sum, item) => sum + item.bestScore, 0);

      return {
        version: 1,
        unlockedLevel: unlocked,
        levels: cleanLevels,
        totalScore,
        settings
      };
    }

    load() {
      if (!this.storage) return createDefaultSave();
      try {
        const rawText = this.storage.getItem(STORAGE_KEY);
        if (!rawText) return createDefaultSave();
        const parsed = JSON.parse(rawText);
        return this.sanitize(parsed);
      } catch (_err) {
        return createDefaultSave();
      }
    }

    save() {
      if (!this.storage) return false;
      try {
        this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        return true;
      } catch (_err) {
        return false;
      }
    }

    isLevelUnlocked(levelId) {
      return Number(levelId) <= this.data.unlockedLevel;
    }

    getLevelProgress(levelId) {
      return this.data.levels[String(levelId)] || { completed: false, bestScore: 0, stars: 0 };
    }

    getTotalStars() {
      return Object.values(this.data.levels).reduce((sum, item) => sum + (item.stars || 0), 0);
    }

    recordLevelResult(levelId, score, stars) {
      const id = Math.max(1, Math.min(6, Number(levelId)));
      const key = String(id);
      const prev = this.getLevelProgress(id);

      this.data.levels[key] = {
        completed: true,
        bestScore: Math.max(prev.bestScore, Math.max(0, Math.round(score))),
        stars: Math.max(prev.stars, Math.max(1, Math.min(3, Math.round(stars))))
      };

      if (id >= this.data.unlockedLevel && id < 6) {
        this.data.unlockedLevel = id + 1;
      }

      this.data.totalScore = Object.values(this.data.levels).reduce((sum, item) => sum + item.bestScore, 0);
      this.save();
      return this.data;
    }

    updateSettings(partial) {
      this.data.settings = {
        ...this.data.settings,
        ...partial
      };
      this.save();
      return this.data.settings;
    }

    resetProgress() {
      const currentSettings = { ...this.data.settings };
      this.data = createDefaultSave();
      this.data.settings = currentSettings;
      this.save();
      return this.data;
    }
  }

  window.ME.STORAGE_KEY = STORAGE_KEY;
  window.ME.StorageManager = StorageManager;
})();
