/* Stickman vs Zombies — Progression: Daily Rewards, Achievements, Skill Tree & World Regions */
(function (global) {
  const REGIONS = [
    {
      id: 'valley',
      name: 'Emerald Valley',
      icon: '🏡',
      color: '#22c55e',
      bg: 'linear-gradient(135deg,#15803d,#0f172a)',
      missions: [1, 2, 3, 4],
      env: 'village',
      weather: 'Rain / Clear',
      secretsTotal: 3,
      desc: 'Abandoned village and dark pine woods where the outbreak began.'
    },
    {
      id: 'metro',
      name: 'Neon City',
      icon: '🌆',
      color: '#38bdf8',
      bg: 'linear-gradient(135deg,#0284c7,#1e1b4b)',
      missions: [5, 6, 7, 8, 9, 10],
      env: 'city',
      weather: 'Night Storm',
      secretsTotal: 3,
      desc: 'Streets, school, bridge, hospital and the Giant Zombie arena.'
    },
    {
      id: 'dunes',
      name: 'Scorched Dunes',
      icon: '🏜',
      color: '#f59e0b',
      bg: 'linear-gradient(135deg,#d97706,#451a03)',
      missions: [11, 12, 15],
      env: 'desert',
      weather: 'Heat Haze & Dust',
      secretsTotal: 3,
      desc: 'Sun-baked desert town, deep subway, and Sand Golem canyon.'
    },
    {
      id: 'frost',
      name: 'Frostbite Peaks',
      icon: '❄',
      color: '#67e8f9',
      bg: 'linear-gradient(135deg,#0369a1,#0f172a)',
      missions: [16, 17, 20],
      env: 'snow',
      weather: 'Blizzard & Fog',
      secretsTotal: 3,
      desc: 'Frozen mountain village, icy prison, and the final Last Stand.'
    },
    {
      id: 'omega',
      name: 'Omega Lab',
      icon: '🧪',
      color: '#c084fc',
      bg: 'linear-gradient(135deg,#7e22ce,#0f172a)',
      missions: [13, 14, 18, 19],
      env: 'lab',
      weather: 'Power Surge',
      secretsTotal: 3,
      desc: 'Secret outbreak facility, power cores, and the Zombie King!'
    }
  ];

  const DAILY_REWARDS = [
    { day: 1, coins: 100, item: 'medkit', qty: 1, label: '100 ● + Medkit' },
    { day: 2, coins: 150, item: 'grenade', qty: 1, label: '150 ● + Grenade' },
    { day: 3, coins: 220, item: 'shield', qty: 1, label: '220 ● + Shield' },
    { day: 4, coins: 300, item: 'medkit', qty: 2, label: '300 ● + 2 Meds' },
    { day: 5, coins: 400, item: 'grenade', qty: 2, label: '400 ● + 2 Nades' },
    { day: 6, coins: 500, item: 'shield', qty: 2, label: '500 ● + 2 Shields' },
    { day: 7, coins: 850, sp: 1, label: '850 ● + 1 Skill Pt' }
  ];

  const SKILL_TREE = [
    { id: 'crit',      branch: 'COMBAT',   name: 'Comic Crit',     icon: '💥', cost: 1, desc: '22% chance for 2x MEGA CRIT hits.' },
    { id: 'fastreload',branch: 'COMBAT',   name: 'Snap Reload',    icon: '⚡', cost: 1, req: 'crit', desc: 'Reload all weapons 30% faster.' },
    { id: 'megablast', branch: 'COMBAT',   name: 'Nova Rounds',    icon: '🔥', cost: 2, req: 'fastreload', desc: '+25% damage with every weapon.' },
    { id: 'ironskin',  branch: 'SURVIVAL', name: 'Iron Skin',      icon: '🛡', cost: 1, desc: 'Take 18% less damage from zombies.' },
    { id: 'vampire',   branch: 'SURVIVAL', name: 'Hero Drain',     icon: '❤', cost: 1, req: 'ironskin', desc: 'Restore +4 HP on every zombie KO.' },
    { id: 'secondwind',branch: 'SURVIVAL', name: 'Nitro Sprint',   icon: '💨', cost: 2, req: 'vampire', desc: '+20% sprint speed & faster stamina.' },
    { id: 'coinstorm', branch: 'TECH',     name: 'Coin Storm',     icon: '●', cost: 1, desc: '+40% bonus coins from defeated foes.' },
    { id: 'allyboost', branch: 'TECH',     name: 'Squad Leader',   icon: '🤝', cost: 1, req: 'coinstorm', desc: 'Companions fire 40% faster & harder.' },
    { id: 'turbocar',  branch: 'TECH',     name: 'Turbo Bumper',   icon: '🚙', cost: 2, req: 'allyboost', desc: 'Vehicles move 30% faster & extra HP.' }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_kill',  title: 'First Pop!',        icon: '🎯', desc: 'Defeat 10 zombies.',            reward: 100, check: s => s.stats.totalKills >= 10 },
    { id: 'slayer_100',  title: 'Zombie Sweeper',    icon: '⚔', desc: 'Defeat 100 zombies.',           reward: 350, check: s => s.stats.totalKills >= 100 },
    { id: 'boss_1',      title: 'Boss Crusher',      icon: '👑', desc: 'Defeat any campaign boss.',     reward: 250, check: s => s.stats.bossesDefeated >= 1 },
    { id: 'boss_4',      title: 'Titan Tamer',       icon: '🏆', desc: 'Defeat 4 bosses.',              reward: 600, check: s => s.stats.bossesDefeated >= 4 },
    { id: 'missions_5',  title: 'Rising Hero',       icon: '🗺', desc: 'Clear 5 campaign missions.',    reward: 220, check: s => s.stats.missionsCleared >= 5 },
    { id: 'missions_20', title: 'Legend of Yuvraj',  icon: '🌟', desc: 'Clear all 20 missions!',        reward: 1200,check: s => s.stats.missionsCleared >= 20 },
    { id: 'endless_5',   title: 'Wave Survivor',     icon: '♾', desc: 'Reach Wave 5 in Endless Mode.', reward: 260, check: s => s.stats.bestEndlessWave >= 5 },
    { id: 'secrets_3',   title: 'Secret Finder',     icon: '💎', desc: 'Find 3 hidden secret relics.',  reward: 240, check: s => s.stats.secretsCount >= 3 },
    { id: 'driver',      title: 'Road Warrior',      icon: '🚙', desc: 'Smash 5 zombies with a vehicle.',reward: 200, check: s => s.stats.roadkills >= 5 },
    { id: 'collector',   title: 'Style Icon',        icon: '🎨', desc: 'Unlock 4 stickman skins.',      reward: 300, check: s => s.unlockedHeroes.length >= 4 },
    { id: 'builder',     title: 'Safe House Pro',    icon: '🏠', desc: 'Upgrade any facility to Lv.3.', reward: 240, check: s => Object.values(s.safehouse).some(v => v >= 3) },
    { id: 'skilled',     title: 'Skill Master',      icon: '✨', desc: 'Unlock 3 skills in Skill Tree.',reward: 300, check: s => Object.keys(s.skills).length >= 3 }
  ];

  const SAFEHOUSE_FACILITIES = [
    { key: 'medbay',   name: 'Med Bay',        icon: '🏥', baseCost: 140, maxLv: 5, desc: 'Auto-regenerates HP during missions.' },
    { key: 'armory',   name: 'Armory',         icon: '🔫', baseCost: 160, maxLv: 5, desc: '+10% global weapon damage per level.' },
    { key: 'barracks', name: 'Survivor Camp',  icon: '🤝', baseCost: 180, maxLv: 4, desc: 'Deploys stronger NPC companions with you!' },
    { key: 'garage',   name: 'Rover Garage',   icon: '🚙', baseCost: 170, maxLv: 5, desc: 'Boosts vehicle armor & smash speed.' },
    { key: 'radar',    name: 'Solar Radar',    icon: '📡', baseCost: 150, maxLv: 5, desc: 'Higher coin drops & wider minimap secret pings.' }
  ];

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const Progression = {
    REGIONS,
    DAILY_REWARDS,
    SKILL_TREE,
    ACHIEVEMENTS,
    SAFEHOUSE_FACILITIES,

    canClaimDaily() {
      return global.SVZSave.data.daily.lastClaimDate !== todayStr();
    },

    claimDaily() {
      if (!this.canClaimDaily()) return null;
      const d = global.SVZSave.data.daily;
      const nextStreak = (d.streak % 7) + 1;
      const reward = DAILY_REWARDS[nextStreak - 1];
      d.lastClaimDate = todayStr();
      d.streak = nextStreak;
      global.SVZSave.addCoins(reward.coins);
      if (reward.item) {
        global.SVZSave.data.consumables[reward.item] = (global.SVZSave.data.consumables[reward.item] || 0) + (reward.qty || 1);
      }
      if (reward.sp) {
        global.SVZSave.data.skillPoints = (global.SVZSave.data.skillPoints || 0) + reward.sp;
      }
      global.SVZSave.save();
      return { streak: nextStreak, reward };
    },

    unlockSkill(skillId) {
      const save = global.SVZSave.data;
      const def = SKILL_TREE.find(s => s.id === skillId);
      if (!def || save.skills[skillId]) return false;
      if (def.req && !save.skills[def.req]) return false;
      if ((save.skillPoints || 0) < def.cost) return false;
      save.skillPoints -= def.cost;
      save.skills[skillId] = true;
      global.SVZSave.save();
      return true;
    },

    claimAchievement(achId) {
      const save = global.SVZSave.data;
      const def = ACHIEVEMENTS.find(a => a.id === achId);
      if (!def || save.achievementsClaimed[achId] || !def.check(save)) return false;
      save.achievementsClaimed[achId] = true;
      global.SVZSave.addCoins(def.reward);
      global.SVZSave.addXP(40);
      return true;
    },

    countUnclaimedAchievements() {
      const save = global.SVZSave.data;
      return ACHIEVEMENTS.filter(a => !save.achievementsClaimed[a.id] && a.check(save)).length;
    }
  };

  global.SVZProgression = Progression;
})(window);
