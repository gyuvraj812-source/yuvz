/* Stickman vs Zombies — All 20 Handcrafted Missions & Environment Definitions */
(function (global) {
  const ENVIRONMENTS = {
    village: {
      name: 'Abandoned Village',
      sky: 0x7dd3fc,
      fog: 0x93c5fd,
      ground: 0x5c8a3c,
      path: 0xb6956a,
      accent: 0xd97706,
      ambient: 0xffffff,
      sun: 0xfff7d6,
      ambientInt: 0.72,
      sunInt: 0.95,
      weather: 'leaves'
    },
    forest: {
      name: 'Dark Forest',
      sky: 0x264653,
      fog: 0x2a5256,
      ground: 0x2f6838,
      path: 0x6b5344,
      accent: 0x1b4332,
      ambient: 0xc2f0c2,
      sun: 0xd8f3dc,
      ambientInt: 0.65,
      sunInt: 0.75,
      weather: 'fireflies'
    },
    city: {
      name: 'City Streets',
      sky: 0x1e293b,
      fog: 0x334155,
      ground: 0x475569,
      path: 0x334155,
      accent: 0xf59e0b,
      ambient: 0x93c5fd,
      sun: 0xfef3c7,
      ambientInt: 0.62,
      sunInt: 0.85,
      weather: 'sparks'
    },
    hospital: {
      name: 'City Hospital',
      sky: 0xb8d8e8,
      fog: 0xcbe3ef,
      ground: 0xdbeafe,
      path: 0x93c5fd,
      accent: 0xef4444,
      ambient: 0xffffff,
      sun: 0xe0f2fe,
      ambientInt: 0.82,
      sunInt: 0.85,
      weather: 'none'
    },
    subway: {
      name: 'Underground Subway',
      sky: 0x181c2b,
      fog: 0x1e2436,
      ground: 0x3f4454,
      path: 0x272a36,
      accent: 0x38bdf8,
      ambient: 0x7dd3fc,
      sun: 0x60a5fa,
      ambientInt: 0.68,
      sunInt: 0.7,
      weather: 'sparks'
    },
    desert: {
      name: 'Desert Town',
      sky: 0xfcd34d,
      fog: 0xfde68a,
      ground: 0xd9a05b,
      path: 0xb87e42,
      accent: 0xb45309,
      ambient: 0xfff3c4,
      sun: 0xfffbeb,
      ambientInt: 0.8,
      sunInt: 1.05,
      weather: 'dust'
    },
    snow: {
      name: 'Snow Village',
      sky: 0xbae6fd,
      fog: 0xdbeafe,
      ground: 0xeff6ff,
      path: 0x94a3b8,
      accent: 0x0284c7,
      ambient: 0xe0f2fe,
      sun: 0xffffff,
      ambientInt: 0.84,
      sunInt: 0.9,
      weather: 'snow'
    },
    lab: {
      name: 'Secret Laboratory',
      sky: 0x0f172a,
      fog: 0x132a3e,
      ground: 0x1e293b,
      path: 0x0f766e,
      accent: 0x22d3ee,
      ambient: 0x5eead4,
      sun: 0x67e8f9,
      ambientInt: 0.7,
      sunInt: 0.95,
      weather: 'bubbles'
    }
  };

  // All 20 missions: 4 unique campaign bosses + M20 finale, 5 regions, dynamic weather & cutscenes
  const MISSIONS = [
    { id: 1,  region: 'valley', title: 'The Beginning',        env: 'village',  subtype: 'village',   weather: 'clear', type: 'escape',   targetCount: 1,  killTarget: 5,  waves: 1, zombiesPerWave: 6,  mix: ['normal'], reward: 110, desc: 'Defeat 5 zombies & reach the green escape gate!', arenaSize: 38, boss: null, cutscene: 'intro' },
    { id: 2,  region: 'valley', title: 'Zombie Attack',        env: 'village',  subtype: 'village',   weather: 'rain',  type: 'survive',  targetCount: 12, waves: 2, zombiesPerWave: 6,  mix: ['normal', 'fast'], reward: 130, desc: 'Survive 2 waves in the village rain!', arenaSize: 36, boss: null },
    { id: 3,  region: 'valley', title: 'Forest Danger',        env: 'forest',   subtype: 'forest',    weather: 'fog',   type: 'collect',  targetCount: 4,  waves: 2, zombiesPerWave: 6,  mix: ['normal', 'fast'], reward: 150, desc: 'Find 4 lost supply packs in the foggy forest.', arenaSize: 42, boss: null, itemName: 'Supply Pack' },
    { id: 4,  region: 'valley', title: 'Rescue Mission',       env: 'forest',   subtype: 'camp',      weather: 'rain',  type: 'rescue',   targetCount: 2,  waves: 2, zombiesPerWave: 7,  mix: ['normal', 'fast'], reward: 170, desc: 'Rescue 2 trapped survivors in the forest camp!', arenaSize: 40, boss: null },
    { id: 5,  region: 'metro',  title: 'The Abandoned School', env: 'city',     subtype: 'school',    weather: 'fog',   type: 'boss',     targetCount: 1,  waves: 1, zombiesPerWave: 6,  mix: ['normal', 'fast', 'heavy'], reward: 240, desc: 'Defeat Boss #1: Iron Warden!', arenaSize: 40, boss: { name: 'IRON WARDEN', hp: 460, scale: 2.05, color: 0x64748b, speed: 3.1, damage: 18 }, cutscene: 'm5_warden' },
    { id: 6,  region: 'metro',  title: 'Night Survival',       env: 'city',     subtype: 'night',     weather: 'storm', type: 'survive',  targetCount: 18, waves: 3, zombiesPerWave: 6,  mix: ['normal', 'fast', 'heavy'], reward: 210, desc: 'Survive 3 fierce thunderstorm waves!', arenaSize: 38, boss: null },
    { id: 7,  region: 'metro',  title: 'The Bridge',           env: 'city',     subtype: 'bridge',    weather: 'rain',  type: 'escape',   targetCount: 1,  killTarget: 10, waves: 2, zombiesPerWave: 7,  mix: ['normal', 'fast', 'heavy'], reward: 230, desc: 'Clear 10 zombies and cross the bridge beacon!', arenaSize: 44, boss: null },
    { id: 8,  region: 'metro',  title: 'Hospital Escape',      env: 'hospital', subtype: 'hospital',  weather: 'fog',   type: 'collect',  targetCount: 4,  waves: 2, zombiesPerWave: 8,  mix: ['normal', 'fast', 'armored'], reward: 250, desc: 'Collect 4 medical kits & keep moving!', arenaSize: 40, boss: null, itemName: 'Med Kit' },
    { id: 9,  region: 'metro',  title: 'The Warehouse',        env: 'city',     subtype: 'warehouse', weather: 'storm', type: 'collect',  targetCount: 5,  waves: 3, zombiesPerWave: 7,  mix: ['normal', 'heavy', 'armored'], reward: 270, desc: 'Grab 5 essential resource crates.', arenaSize: 42, boss: null, itemName: 'Resource Crate' },
    { id: 10, region: 'metro',  title: 'First Boss',           env: 'village',  subtype: 'bossarena', weather: 'storm', type: 'boss',     targetCount: 1,  waves: 1, zombiesPerWave: 5,  mix: ['normal', 'fast'], reward: 380, desc: 'Defeat Boss #2: Giant Zombie!', arenaSize: 38, boss: { name: 'GIANT ZOMBIE', hp: 620, scale: 2.38, color: 0x4d7c0f, speed: 3.15, damage: 22 }, cutscene: 'm10_giant' },
    { id: 11, region: 'dunes',  title: 'Desert Town',          env: 'desert',   subtype: 'desert',    weather: 'dust',  type: 'survive',  targetCount: 20, waves: 3, zombiesPerWave: 7,  mix: ['normal', 'fast', 'heavy'], reward: 300, desc: 'Clear the dusty desert town of zombies!', arenaSize: 42, boss: null },
    { id: 12, region: 'dunes',  title: 'The Subway',           env: 'subway',   subtype: 'subway',    weather: 'fog',   type: 'escape',   targetCount: 1,  killTarget: 14, waves: 2, zombiesPerWave: 9,  mix: ['fast', 'heavy', 'armored'], reward: 320, desc: 'Fight through the subway to the exit gate!', arenaSize: 44, boss: null },
    { id: 13, region: 'omega',  title: 'Power Station',        env: 'lab',      subtype: 'power',     weather: 'storm', type: 'collect',  targetCount: 4,  waves: 3, zombiesPerWave: 7,  mix: ['normal', 'fast', 'armored'], reward: 340, desc: 'Activate 4 power cores to restore electricity!', arenaSize: 42, boss: null, itemName: 'Power Core' },
    { id: 14, region: 'omega',  title: 'The Laboratory',       env: 'lab',      subtype: 'lab',       weather: 'bubbles',type: 'collect', targetCount: 5,  waves: 3, zombiesPerWave: 8,  mix: ['fast', 'heavy', 'armored'], reward: 360, desc: 'Gather 5 glowing data vials about the outbreak.', arenaSize: 42, boss: null, itemName: 'Data Vial' },
    { id: 15, region: 'dunes',  title: 'Heavy Attack',         env: 'desert',   subtype: 'canyon',    weather: 'dust',  type: 'boss',     targetCount: 1,  waves: 1, zombiesPerWave: 7,  mix: ['fast', 'heavy', 'armored'], reward: 460, desc: 'Defeat Boss #3: Sand Golem!', arenaSize: 42, boss: { name: 'SAND GOLEM', hp: 820, scale: 2.6, color: 0xb45309, speed: 3.2, damage: 25 }, cutscene: 'm15_golem' },
    { id: 16, region: 'frost',  title: 'Snow Village',         env: 'snow',     subtype: 'snow',      weather: 'snow',  type: 'collect',  targetCount: 4,  waves: 3, zombiesPerWave: 8,  mix: ['normal', 'fast', 'armored'], reward: 420, desc: 'Recover 4 thermal beacons in the snowstorm.', arenaSize: 44, boss: null, itemName: 'Beacon' },
    { id: 17, region: 'frost',  title: 'The Prison',           env: 'subway',   subtype: 'prison',    weather: 'fog',   type: 'rescue',   targetCount: 3,  waves: 3, zombiesPerWave: 8,  mix: ['fast', 'heavy', 'armored'], reward: 450, desc: 'Free all 3 trapped survivors inside the prison!', arenaSize: 42, boss: null },
    { id: 18, region: 'omega',  title: 'Final Preparation',    env: 'lab',      subtype: 'lab',       weather: 'storm', type: 'collect',  targetCount: 5,  waves: 3, zombiesPerWave: 9,  mix: ['fast', 'heavy', 'armored'], reward: 480, desc: 'Secure 5 plasma cells for the final battle!', arenaSize: 44, boss: null, itemName: 'Plasma Cell' },
    { id: 19, region: 'omega',  title: 'Zombie King',          env: 'city',     subtype: 'kingarena', weather: 'storm', type: 'boss',     targetCount: 1,  waves: 1, zombiesPerWave: 6,  mix: ['fast', 'armored'], reward: 680, desc: 'Defeat Boss #4: Zombie King!', arenaSize: 42, boss: { name: 'ZOMBIE KING', hp: 1050, scale: 2.85, color: 0x7e22ce, speed: 3.45, damage: 28, crown: true }, cutscene: 'm19_king' },
    { id: 20, region: 'frost',  title: 'Last Stand',           env: 'snow',     subtype: 'final',     weather: 'storm', type: 'survive',  targetCount: 30, waves: 4, zombiesPerWave: 8,  mix: ['normal', 'fast', 'heavy', 'armored'], reward: 950, desc: 'Survive 4 waves & defeat Omega Titan!', arenaSize: 44, boss: { name: 'OMEGA TITAN', hp: 1200, scale: 3.0, color: 0xbe123c, speed: 3.6, damage: 30, crown: true }, cutscene: 'm20_finale' }
  ];

  global.SVZEnvs = ENVIRONMENTS;
  global.SVZMissions = MISSIONS;
})(window);
