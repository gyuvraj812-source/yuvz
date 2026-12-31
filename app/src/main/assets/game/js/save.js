/* Stickman vs Zombies — LocalStorage Save Manager (Extended Edition) */
(function (global) {
  const SAVE_KEY = 'stickman_vs_zombies_save_v1';

  const DEFAULT_SAVE = {
    coins: 180,
    xp: 0,
    level: 1,
    skillPoints: 2,
    unlockedMission: 1,
    completedMissions: {}, // { "1": { stars: 3, bestTime: 42 } }
    selectedHero: 'striker',
    unlockedHeroes: ['striker'],
    selectedWeapon: 'blaster',
    unlockedWeapons: ['blaster'],
    weaponLevels: {
      blaster: 1,
      rapid: 1,
      energy: 1,
      freeze: 1,
      plasma: 1
    },
    consumables: {
      medkit: 2,
      shield: 1,
      grenade: 2
    },
    upgrades: {
      maxHp: 1,
      stamina: 1,
      speed: 1,
      magnet: 1
    },
    safehouse: {
      medbay: 1,
      armory: 1,
      barracks: 1,
      garage: 1,
      radar: 1
    },
    skills: {}, // { skillId: true }
    secretsFound: {}, // { "village_1": true }
    achievementsClaimed: {}, // { achId: true }
    daily: {
      lastClaimDate: '',
      streak: 0
    },
    cutscenesSeen: {},
    stats: {
      totalKills: 0,
      bossesDefeated: 0,
      missionsCleared: 0,
      bestEndlessWave: 0,
      bestEndlessKills: 0,
      vehiclesDriven: 0,
      roadkills: 0,
      companionsHired: 0,
      secretsCount: 0,
      coinsEarned: 180,
      shotsFired: 0,
      playTimeSec: 0
    },
    settings: {
      sfxEnabled: true,
      musicEnabled: true,
      sfxVolume: 0.8,
      musicVolume: 0.45,
      sensitivity: 1.0,
      quality: 'medium',
      vibration: true,
      weatherCycle: true
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeDeep(base, extra) {
    const out = clone(base);
    if (!extra || typeof extra !== 'object') return out;
    for (const k of Object.keys(extra)) {
      const bv = base[k];
      const ev = extra[k];
      if (bv && typeof bv === 'object' && !Array.isArray(bv) && ev && typeof ev === 'object' && !Array.isArray(ev)) {
        out[k] = mergeDeep(bv, ev);
      } else if (ev !== undefined) {
        out[k] = ev;
      }
    }
    return out;
  }

  const SaveManager = {
    data: clone(DEFAULT_SAVE),

    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          this.data = mergeDeep(DEFAULT_SAVE, JSON.parse(raw));
        } else {
          this.data = clone(DEFAULT_SAVE);
          this.save();
        }
      } catch (e) {
        console.warn('Save load failed, using defaults', e);
        this.data = clone(DEFAULT_SAVE);
      }
      return this.data;
    },

    save() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
        return true;
      } catch (e) {
        console.warn('Save write failed', e);
        return false;
      }
    },

    reset() {
      this.data = clone(DEFAULT_SAVE);
      this.save();
      return this.data;
    },

    addCoins(amount) {
      const a = Math.max(0, Math.floor(amount));
      this.data.coins = Math.max(0, Math.floor((this.data.coins || 0) + a));
      this.data.stats.coinsEarned = (this.data.stats.coinsEarned || 0) + a;
      this.save();
    },

    spendCoins(amount) {
      if ((this.data.coins || 0) < amount) return false;
      this.data.coins -= amount;
      this.save();
      return true;
    },

    addXP(amount) {
      this.data.xp = (this.data.xp || 0) + Math.floor(amount);
      let leveled = false;
      while (this.data.xp >= this.xpForNextLevel()) {
        this.data.xp -= this.xpForNextLevel();
        this.data.level = (this.data.level || 1) + 1;
        this.data.skillPoints = (this.data.skillPoints || 0) + 1;
        leveled = true;
      }
      this.save();
      return leveled;
    },

    xpForNextLevel() {
      return 120 + ((this.data.level || 1) - 1) * 65;
    },

    recordMissionClear(missionId, stars, timeSec) {
      const key = String(missionId);
      const prev = this.data.completedMissions[key];
      this.data.completedMissions[key] = {
        stars: prev ? Math.max(prev.stars, stars) : stars,
        bestTime: prev ? Math.min(prev.bestTime, timeSec) : timeSec
      };
      this.data.stats.missionsCleared = Object.keys(this.data.completedMissions).length;
      if (missionId >= this.data.unlockedMission && missionId < 20) {
        this.data.unlockedMission = missionId + 1;
      }
      this.save();
    },

    markSecret(secretId) {
      if (this.data.secretsFound[secretId]) return false;
      this.data.secretsFound[secretId] = true;
      this.data.stats.secretsCount = Object.keys(this.data.secretsFound).length;
      this.save();
      return true;
    },

    hasSkill(id) {
      return !!(this.data.skills && this.data.skills[id]);
    }
  };

  SaveManager.load();
  global.SVZSave = SaveManager;
})(window);
