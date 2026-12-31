/* Stickman vs Zombies — 5 Cartoon 3D Weapons & Upgrade System */
(function (global) {
  const WEAPON_DEFS = [
    {
      id: 'blaster',
      name: 'Basic Blaster',
      shortName: 'BLASTER',
      icon: '🔫',
      cost: 0,
      color: '#22d3ee',
      projColor: 0x38bdf8,
      bodyColor: 0x0ea5e9,
      accentColor: 0xfde047,
      damage: 24,
      cooldown: 0.28,
      magSize: 12,
      reloadTime: 1.05,
      speed: 34,
      radius: 0.26,
      splash: 0,
      freeze: 0,
      desc: 'Reliable cartoon ray blaster with crisp shots.'
    },
    {
      id: 'rapid',
      name: 'Rapid Blaster',
      shortName: 'RAPID',
      icon: '⚡',
      cost: 220,
      color: '#a3e635',
      projColor: 0xa3e635,
      bodyColor: 0x65a30d,
      accentColor: 0xfacc15,
      damage: 16,
      cooldown: 0.115,
      magSize: 28,
      reloadTime: 1.25,
      speed: 38,
      radius: 0.22,
      splash: 0,
      freeze: 0,
      desc: 'Blazing fire rate that shreds fast zombie packs.'
    },
    {
      id: 'energy',
      name: 'Energy Launcher',
      shortName: 'LAUNCHER',
      icon: '💥',
      cost: 420,
      color: '#fb923c',
      projColor: 0xfb923c,
      bodyColor: 0xea580c,
      accentColor: 0xfef08a,
      damage: 58,
      cooldown: 0.62,
      magSize: 6,
      reloadTime: 1.45,
      speed: 24,
      radius: 0.42,
      splash: 3.8,
      freeze: 0,
      desc: 'Launches bouncy energy orbs with comic blast splash.'
    },
    {
      id: 'freeze',
      name: 'Freeze Blaster',
      shortName: 'FREEZE',
      icon: '❄',
      cost: 600,
      color: '#67e8f9',
      projColor: 0x67e8f9,
      bodyColor: 0x0284c7,
      accentColor: 0xe0f2fe,
      damage: 28,
      cooldown: 0.24,
      magSize: 16,
      reloadTime: 1.15,
      speed: 32,
      radius: 0.3,
      splash: 1.8,
      freeze: 2.6,
      desc: 'Chills and slows zombies with icy crystal bursts!'
    },
    {
      id: 'plasma',
      name: 'Plasma Cannon',
      shortName: 'PLASMA',
      rarity: 'LEGENDARY',
      icon: '🔥',
      cost: 900,
      color: '#c084fc',
      projColor: 0xc084fc,
      bodyColor: 0x7e22ce,
      accentColor: 0x38bdf8,
      damage: 90,
      cooldown: 0.48,
      magSize: 10,
      reloadTime: 1.4,
      speed: 36,
      radius: 0.46,
      splash: 3.2,
      freeze: 0,
      desc: 'Heavy sci-fi cannon built to melt giant bosses.'
    }
  ];

  const RARITIES = { blaster: 'COMMON', rapid: 'RARE', energy: 'EPIC', freeze: 'EPIC', plasma: 'LEGENDARY' };

  function getDef(id) {
    const d = WEAPON_DEFS.find(w => w.id === id) || WEAPON_DEFS[0];
    return { ...d, rarity: d.rarity || RARITIES[d.id] || 'COMMON' };
  }

  function getStats(id, level = 1) {
    const def = getDef(id);
    const lv = Math.max(1, level);
    const fastReload = (global.SVZSave && global.SVZSave.hasSkill('fastreload')) ? 0.7 : 1.0;
    return {
      ...def,
      level: lv,
      damage: Math.round(def.damage * (1 + (lv - 1) * 0.24)),
      cooldown: Math.max(0.072, def.cooldown * Math.pow(0.94, lv - 1)),
      magSize: def.magSize + (lv - 1) * (def.id === 'rapid' ? 5 : 2),
      reloadTime: Math.max(0.45, def.reloadTime * Math.pow(0.93, lv - 1) * fastReload),
      upgradeCost: Math.round((115 + def.cost * 0.32) * lv)
    };
  }

  // Build unique stylized low-poly 3D weapon mesh attached to hero hand
  function buildWeaponMesh(id) {
    const def = getDef(id);
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshToonMaterial({ color: def.bodyColor });
    const darkMat = new THREE.MeshToonMaterial({ color: 0x1e293b });
    const accentMat = new THREE.MeshStandardMaterial({
      color: def.accentColor,
      emissive: def.accentColor,
      emissiveIntensity: 0.45,
      roughness: 0.25
    });

    // Grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.14), darkMat);
    grip.position.set(0, -0.1, 0);
    grip.rotation.x = 0.2;
    group.add(grip);

    if (id === 'blaster') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.5), bodyMat);
      body.position.set(0, 0.06, 0.18);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.24, 10), darkMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.07, 0.48);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 12), accentMat);
      ring.position.set(0, 0.07, 0.56);
      group.add(body, barrel, ring);
    } else if (id === 'rapid') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.66), bodyMat);
      body.position.set(0, 0.08, 0.24);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), darkMat);
      b1.rotation.x = Math.PI / 2;
      b1.position.set(-0.05, 0.09, 0.62);
      const b2 = b1.clone();
      b2.position.x = 0.05;
      const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10), accentMat);
      cell.rotation.z = Math.PI / 2;
      cell.position.set(0, -0.02, 0.3);
      group.add(body, b1, b2, cell);
    } else if (id === 'energy') {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.78, 12), bodyMat);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, 0.1, 0.26);
      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 12), accentMat);
      nozzle.rotation.x = -Math.PI / 2;
      nozzle.position.set(0, 0.1, 0.72);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), accentMat);
      core.position.set(0, 0.26, 0.2);
      group.add(tube, nozzle, core);
    } else if (id === 'freeze') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.6), bodyMat);
      body.position.set(0, 0.08, 0.22);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), accentMat);
      crystal.position.set(0, 0.22, 0.26);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 6), accentMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(0, 0.08, 0.64);
      group.add(body, crystal, cone);
    } else {
      // Plasma Cannon
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.8), bodyMat);
      body.position.set(0, 0.1, 0.28);
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.42), darkMat);
      railL.position.set(-0.12, 0.1, 0.76);
      const railR = railL.clone();
      railR.position.x = 0.12;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), accentMat);
      orb.position.set(0, 0.1, 0.74);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.3), accentMat);
      fin.position.set(0, 0.26, 0.15);
      group.add(body, railL, railR, orb, fin);
    }

    // Muzzle flash sprite
    const flash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 })
    );
    flash.position.set(0, 0.09, 0.82);
    flash.visible = false;
    group.add(flash);
    group.userData.muzzle = flash;
    return group;
  }

  global.SVZWeapons = {
    DEFS: WEAPON_DEFS,
    getDef,
    getStats,
    buildWeaponMesh
  };
})(window);
