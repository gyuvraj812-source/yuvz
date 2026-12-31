/* Stickman vs Zombies — 3D Cartoon Stickman Hero System */
(function (global) {
  const HERO_DEFS = [
    {
      id: 'striker',
      name: 'Cyan Striker',
      icon: '🥷',
      cost: 0,
      bodyHex: 0x06b6d4,
      accentHex: 0xffffff,
      bandanaHex: 0x22d3ee,
      cssColor: 'linear-gradient(135deg,#06b6d4,#0284c7)',
      hpBonus: 0,
      speedBonus: 0,
      damageBonus: 0,
      hat: 'bandana',
      desc: 'Balanced agile fighter with twin cyan bandana tails.'
    },
    {
      id: 'blaze',
      name: 'Blaze Runner',
      icon: '🔥',
      cost: 180,
      bodyHex: 0xf97316,
      accentHex: 0xfde047,
      bandanaHex: 0xef4444,
      cssColor: 'linear-gradient(135deg,#fb923c,#dc2626)',
      hpBonus: 0,
      speedBonus: 1.5,
      damageBonus: 0.05,
      hat: 'spikes',
      desc: 'Blazing sprint speed & fiery spiky hair crest.'
    },
    {
      id: 'emerald',
      name: 'Emerald Ninja',
      icon: '🍀',
      cost: 320,
      bodyHex: 0x22c55e,
      accentHex: 0x0f172a,
      bandanaHex: 0xa3e635,
      cssColor: 'linear-gradient(135deg,#4ade80,#15803d)',
      hpBonus: 15,
      speedBonus: 0.8,
      damageBonus: 0.1,
      hat: 'hood',
      desc: 'Stealthy green ninja with sharper attacks.'
    },
    {
      id: 'captain',
      name: 'Gold Captain',
      icon: '👑',
      cost: 500,
      bodyHex: 0xeab308,
      accentHex: 0x1e3a8a,
      bandanaHex: 0xef4444,
      cssColor: 'linear-gradient(135deg,#facc15,#ca8a04)',
      hpBonus: 45,
      speedBonus: 0.3,
      damageBonus: 0.12,
      hat: 'crown',
      desc: 'Armored hero with high HP and flowing cape!'
    },
    {
      id: 'volt',
      name: 'Shadow Volt',
      icon: '⚡',
      cost: 700,
      bodyHex: 0x6366f1,
      accentHex: 0x38bdf8,
      bandanaHex: 0xc084fc,
      cssColor: 'linear-gradient(135deg,#818cf8,#4c1d95)',
      hpBonus: 30,
      speedBonus: 1.3,
      damageBonus: 0.2,
      hat: 'visor',
      desc: 'Cyber visor fighter with +20% blaster damage.'
    },
    {
      id: 'nova',
      name: 'Frost Nova',
      icon: '❄',
      cost: 950,
      bodyHex: 0xe0f2fe,
      accentHex: 0x0284c7,
      bandanaHex: 0x38bdf8,
      cssColor: 'linear-gradient(135deg,#bae6fd,#0369a1)',
      hpBonus: 65,
      speedBonus: 1.0,
      damageBonus: 0.22,
      hat: 'halo',
      desc: 'Elite winter guardian with huge shield & power.'
    },
    {
      id: 'phantom',
      name: 'Neon Phantom',
      icon: '👻',
      cost: 1100,
      bodyHex: 0xec4899,
      accentHex: 0x22d3ee,
      bandanaHex: 0xf472b6,
      cssColor: 'linear-gradient(135deg,#ec4899,#6d28d9)',
      hpBonus: 40,
      speedBonus: 2.0,
      damageBonus: 0.25,
      hat: 'visor',
      desc: 'Arcade vaporwave runner with blistering speed.'
    },
    {
      id: 'solar',
      name: 'Solar Knight',
      icon: '☀',
      cost: 1250,
      bodyHex: 0xfbbf24,
      accentHex: 0xffffff,
      bandanaHex: 0xf97316,
      cssColor: 'linear-gradient(135deg,#fde047,#ea580c)',
      hpBonus: 85,
      speedBonus: 0.8,
      damageBonus: 0.26,
      hat: 'crown',
      desc: 'Radiant golden champion with massive armor!'
    },
    {
      id: 'toxic',
      name: 'Toxic Punk',
      icon: '☢',
      cost: 1400,
      bodyHex: 0x84cc16,
      accentHex: 0x18181b,
      bandanaHex: 0xa3e635,
      cssColor: 'linear-gradient(135deg,#a3e635,#365314)',
      hpBonus: 55,
      speedBonus: 1.5,
      damageBonus: 0.3,
      hat: 'spikes',
      desc: 'Spiky lime rebel built for Endless Survival.'
    },
    {
      id: 'cosmic',
      name: 'Cosmic Ace',
      icon: '🚀',
      cost: 1650,
      bodyHex: 0x0ea5e9,
      accentHex: 0xfde047,
      bandanaHex: 0xc084fc,
      cssColor: 'linear-gradient(135deg,#38bdf8,#7e22ce)',
      hpBonus: 95,
      speedBonus: 1.8,
      damageBonus: 0.35,
      hat: 'halo',
      desc: 'Legendary galaxy hero forged by Yuvraj Studios!'
    }
  ];

  function getHeroDef(id) {
    return HERO_DEFS.find(h => h.id === id) || HERO_DEFS[0];
  }

  function buildStickmanModel(heroId) {
    const def = getHeroDef(heroId);
    const root = new THREE.Group();

    const bodyMat = new THREE.MeshToonMaterial({ color: def.bodyHex });
    const accentMat = new THREE.MeshToonMaterial({ color: def.accentHex });
    const darkMat = new THREE.MeshToonMaterial({ color: 0x0f172a });
    const bandMat = new THREE.MeshToonMaterial({ color: def.bandanaHex });

    // Body pivot for bouncing/leaning animations
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.95;
    root.add(bodyPivot);

    // Sleek cartoon stickman torso capsule
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 12), bodyMat);
    torso.position.y = 0.36;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Chest emblem belt
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.23, 0.14, 12), accentMat);
    belt.position.y = 0.14;
    bodyPivot.add(belt);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.44), accentMat);
    sash.position.y = 0.38;
    sash.rotation.z = 0.35;
    bodyPivot.add(sash);

    // Head
    const headPivot = new THREE.Group();
    headPivot.position.y = 0.98;
    bodyPivot.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), bodyMat);
    head.castShadow = true;
    headPivot.add(head);

    // Expressive cartoon eyes (white sclera + dark pupils + brow)
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09131f });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), eyeWhiteMat);
    eyeL.scale.set(1, 1.15, 0.55);
    eyeL.position.set(-0.12, 0.03, 0.31);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;
    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pupilMat);
    pupilL.position.set(-0.12, 0.02, 0.35);
    const pupilR = pupilL.clone();
    pupilR.position.x = 0.12;
    headPivot.add(eyeL, eyeR, pupilL, pupilR);

    // Determined eyebrows
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.04), darkMat);
    browL.position.set(-0.12, 0.13, 0.33);
    browL.rotation.z = -0.22;
    const browR = browL.clone();
    browR.position.x = 0.12;
    browR.rotation.z = 0.22;
    headPivot.add(browL, browR);

    // Hat / Accessory variants
    const bandanaTails = new THREE.Group();
    if (def.hat === 'bandana' || def.hat === 'hood') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 16), bandMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.15;
      headPivot.add(band);
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.44), bandMat);
      t1.position.set(-0.08, 0.13, -0.45);
      t1.rotation.y = 0.25;
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.38), bandMat);
      t2.position.set(0.09, 0.06, -0.42);
      t2.rotation.y = -0.25;
      bandanaTails.add(t1, t2);
      headPivot.add(bandanaTails);
    } else if (def.hat === 'spikes') {
      for (let i = -1; i <= 1; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 6), accentMat);
        sp.position.set(i * 0.14, 0.42, -0.04);
        sp.rotation.x = -0.35;
        sp.rotation.z = -i * 0.22;
        headPivot.add(sp);
      }
    } else if (def.hat === 'crown') {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.2, 6), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xb45309, emissiveIntensity: 0.25 }));
      crown.position.y = 0.38;
      headPivot.add(crown);
    } else if (def.hat === 'visor') {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x06b6d4, emissiveIntensity: 0.8 }));
      visor.position.set(0, 0.04, 0.31);
      headPivot.add(visor);
    } else if (def.hat === 'halo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 20), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.9 }));
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.52;
      headPivot.add(halo);
    }

    // Optional heroic cape for Captain / Nova / Volt
    let cape = null;
    if (def.hat === 'crown' || def.hat === 'halo' || def.hat === 'visor') {
      cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.82, 0.06), bandMat);
      cape.position.set(0, 0.3, -0.26);
      cape.rotation.x = 0.18;
      bodyPivot.add(cape);
    }

    // Arms (jointed spherical shoulders + cylinder limbs + cartoon gloves)
    function makeArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.34, 0.64, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.52, 8), bodyMat);
      upper.position.y = -0.24;
      upper.castShadow = true;
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), accentMat);
      glove.position.y = -0.5;
      pivot.add(upper, glove);
      return pivot;
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    bodyPivot.add(leftArm, rightArm);

    // Weapon socket on right hand
    const weaponSocket = new THREE.Group();
    weaponSocket.position.set(0, -0.45, 0.16);
    weaponSocket.rotation.x = Math.PI / 2;
    rightArm.add(weaponSocket);

    // Legs
    function makeLeg(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.14, 0.95, 0);
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.78, 8), bodyMat);
      limb.position.y = -0.39;
      limb.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.32), darkMat);
      shoe.position.set(0, -0.82, 0.06);
      shoe.castShadow = true;
      pivot.add(limb, shoe);
      return pivot;
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    root.add(leftLeg, rightLeg);

    // Soft ground shadow disc (looks great on low-poly mobile even without heavy shadows)
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.03;
    root.add(blob);

    // Melee energy arc (shown briefly during melee hit)
    const slashArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 8, 18, Math.PI * 0.85),
      new THREE.MeshBasicMaterial({ color: def.bandanaHex, transparent: true, opacity: 0.9 })
    );
    slashArc.rotation.x = Math.PI / 2;
    slashArc.rotation.z = -Math.PI * 0.42;
    slashArc.position.set(0, 1.15, 0.75);
    slashArc.visible = false;
    root.add(slashArc);

    // Energy Shield bubble (shown when shield consumable is active)
    const shieldDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, wireframe: true })
    );
    shieldDome.position.y = 1.1;
    shieldDome.visible = false;
    root.add(shieldDome);

    return {
      root, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg,
      weaponSocket, bandanaTails, cape, eyeL, eyeR, slashArc, shieldDome, bodyMat, def
    };
  }

  class PlayerController {
    constructor(scene) {
      this.scene = scene;
      this.pos = new THREE.Vector3(0, 0, 0);
      this.vel = new THREE.Vector3(0, 0, 0);
      this.yaw = 0;
      this.grounded = true;
      this.hp = 100;
      this.maxHp = 100;
      this.stamina = 100;
      this.maxStamina = 100;
      this.invuln = 0;
      this.hitFlash = 0;
      this.shootAnim = 0;
      this.meleeAnim = 0;
      this.animTime = 0;
      this.blinkTimer = 2.5;
      this.stepTimer = 0;
      this.victory = false;
      this.model = null;
      this.weaponMesh = null;
      this.muzzleTimer = 0;

      // Weapon runtime state
      this.currentWeaponId = 'blaster';
      this.ammoMap = {};
      this.reloadTimer = 0;
      this.fireCooldown = 0;
      this.meleeCooldown = 0;

      this.rebuildFromSave();
    }

    rebuildFromSave() {
      const save = global.SVZSave.data;
      if (this.model) {
        this.scene.remove(this.model.root);
      }
      this.heroDef = getHeroDef(save.selectedHero);
      this.model = buildStickmanModel(this.heroDef.id);
      this.model.root.position.copy(this.pos);
      this.scene.add(this.model.root);

      this.maxHp = 100 + this.heroDef.hpBonus + (save.upgrades.maxHp - 1) * 25;
      this.hp = this.maxHp;
      this.maxStamina = 100 + (save.upgrades.stamina - 1) * 20;
      this.stamina = this.maxStamina;
      this.baseSpeed = 7.4 + this.heroDef.speedBonus + (save.upgrades.speed - 1) * 0.6;
      const armoryLv = (save.safehouse && save.safehouse.armory) || 1;
      const novaSkill = global.SVZSave.hasSkill('megablast') ? 0.25 : 0;
      this.damageMult = 1 + this.heroDef.damageBonus + (armoryLv - 1) * 0.1 + novaSkill;
      this.shieldTimer = 0;

      this.setWeapon(save.selectedWeapon || 'blaster', true);
    }

    setWeapon(weaponId, fillAmmo = false) {
      const save = global.SVZSave.data;
      if (!save.unlockedWeapons.includes(weaponId)) {
        weaponId = 'blaster';
      }
      this.currentWeaponId = weaponId;
      save.selectedWeapon = weaponId;
      this.reloadTimer = 0;

      const ws = this.model.weaponSocket;
      while (ws.children.length > 0) ws.remove(ws.children[0]);
      this.weaponMesh = global.SVZWeapons.buildWeaponMesh(weaponId);
      ws.add(this.weaponMesh);

      const stats = this.getWeaponStats();
      if (fillAmmo || this.ammoMap[weaponId] === undefined) {
        this.ammoMap[weaponId] = stats.magSize;
      }
    }

    getWeaponStats() {
      const lv = (global.SVZSave.data.weaponLevels[this.currentWeaponId]) || 1;
      return global.SVZWeapons.getStats(this.currentWeaponId, lv);
    }

    getAmmo() {
      return this.ammoMap[this.currentWeaponId] || 0;
    }

    cycleWeapon() {
      const unlocked = global.SVZSave.data.unlockedWeapons;
      if (unlocked.length <= 1) return false;
      const idx = unlocked.indexOf(this.currentWeaponId);
      const next = unlocked[(idx + 1) % unlocked.length];
      this.setWeapon(next, false);
      global.SVZAudio.click();
      return true;
    }

    startReload() {
      const stats = this.getWeaponStats();
      if (this.reloadTimer > 0 || this.getAmmo() >= stats.magSize) return false;
      this.reloadTimer = stats.reloadTime;
      global.SVZAudio.reload();
      return true;
    }

    resetForMission(x = 0, z = 0) {
      this.pos.set(x, 0, z);
      this.vel.set(0, 0, 0);
      this.yaw = 0;
      this.grounded = true;
      this.victory = false;
      this.invuln = 0.8;
      this.hitFlash = 0;
      this.shootAnim = 0;
      this.meleeAnim = 0;
      this.reloadTimer = 0;
      this.fireCooldown = 0;
      this.meleeCooldown = 0;
      this.rebuildFromSave();
      for (const w of global.SVZSave.data.unlockedWeapons) {
        const st = global.SVZWeapons.getStats(w, global.SVZSave.data.weaponLevels[w] || 1);
        this.ammoMap[w] = st.magSize;
      }
      this.model.root.position.copy(this.pos);
    }

    activateShield(seconds = 7.5) {
      this.shieldTimer = Math.max(this.shieldTimer || 0, seconds);
      if (this.model && this.model.shieldDome) this.model.shieldDome.visible = true;
      global.SVZAudio.shield();
    }

    takeDamage(dmg) {
      if (this.invuln > 0 || this.hp <= 0 || this.victory) return false;
      if (this.shieldTimer > 0) {
        this.invuln = 0.25;
        return false; // blocked by active shield!
      }
      const iron = global.SVZSave.hasSkill('ironskin') ? 0.82 : 1.0;
      this.hp = Math.max(0, this.hp - Math.max(1, Math.round(dmg * iron)));
      this.invuln = 0.65;
      this.hitFlash = 0.28;
      global.SVZAudio.playerHit();
      return true;
    }

    heal(amount) {
      this.hp = Math.min(this.maxHp, this.hp + amount);
    }

    triggerShootVisual() {
      this.shootAnim = 0.14;
      this.muzzleTimer = 0.06;
      if (this.weaponMesh && this.weaponMesh.userData.muzzle) {
        this.weaponMesh.userData.muzzle.visible = true;
        this.weaponMesh.userData.muzzle.rotation.z = Math.random() * Math.PI;
      }
    }

    triggerMeleeVisual() {
      this.meleeAnim = 0.26;
      this.meleeCooldown = 0.42;
      if (this.model.slashArc) {
        this.model.slashArc.visible = true;
      }
      global.SVZAudio.melee();
    }

    update(dt, moveX, moveZ, sprinting, jumpPressed, isHomeDemo) {
      this.animTime += dt;
      if (this.invuln > 0) this.invuln -= dt;
      if (this.fireCooldown > 0) this.fireCooldown -= dt;
      if (this.meleeCooldown > 0) this.meleeCooldown -= dt;
      if (this.shootAnim > 0) this.shootAnim -= dt;
      if (this.meleeAnim > 0) {
        this.meleeAnim -= dt;
        if (this.meleeAnim <= 0 && this.model.slashArc) {
          this.model.slashArc.visible = false;
        }
      }
      if (this.muzzleTimer > 0) {
        this.muzzleTimer -= dt;
        if (this.muzzleTimer <= 0 && this.weaponMesh && this.weaponMesh.userData.muzzle) {
          this.weaponMesh.userData.muzzle.visible = false;
        }
      }
      if (this.reloadTimer > 0) {
        this.reloadTimer -= dt;
        if (this.reloadTimer <= 0) {
          this.ammoMap[this.currentWeaponId] = this.getWeaponStats().magSize;
        }
      }
      if (this.shieldTimer > 0) {
        this.shieldTimer -= dt;
        if (this.model.shieldDome) {
          this.model.shieldDome.visible = true;
          this.model.shieldDome.rotation.y += dt * 1.8;
        }
        if (this.shieldTimer <= 0 && this.model.shieldDome) {
          this.model.shieldDome.visible = false;
        }
      }

      // Safe House Med Bay passive auto-regen
      const medLv = (global.SVZSave.data.safehouse && global.SVZSave.data.safehouse.medbay) || 1;
      if (!isHomeDemo && medLv > 1 && this.hp > 0 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + (medLv - 1) * 1.4 * dt);
      }

      // Hit flash feedback
      if (this.hitFlash > 0) {
        this.hitFlash -= dt;
        this.model.bodyMat.emissive.setHex(0xef4444);
        this.model.bodyMat.emissiveIntensity = Math.max(0, this.hitFlash * 3.0);
      } else {
        this.model.bodyMat.emissiveIntensity = 0;
      }

      // Movement & Stamina
      const moveMag = Math.min(1, Math.hypot(moveX, moveZ));
      let actualSprint = false;
      const nitro = global.SVZSave.hasSkill('secondwind');
      if (!isHomeDemo && moveMag > 0.15 && sprinting && this.stamina > 6) {
        actualSprint = true;
        this.stamina = Math.max(0, this.stamina - (nitro ? 19 : 28) * dt);
      } else {
        this.stamina = Math.min(this.maxStamina, this.stamina + (nitro ? 29 : 20) * dt);
      }

      const speed = this.baseSpeed * (actualSprint ? (nitro ? 1.66 : 1.48) : 1.0);
      this.vel.x = moveX * speed;
      this.vel.z = moveZ * speed;

      if (jumpPressed && this.grounded && !isHomeDemo) {
        this.vel.y = 9.2;
        this.grounded = false;
        global.SVZAudio.jump();
      }

      // Gravity
      this.vel.y -= 24 * dt;
      this.pos.x += this.vel.x * dt;
      this.pos.y += this.vel.y * dt;
      this.pos.z += this.vel.z * dt;

      if (this.pos.y <= 0) {
        this.pos.y = 0;
        this.vel.y = 0;
        this.grounded = true;
      }

      // Footsteps
      if (!isHomeDemo && this.grounded && moveMag > 0.25) {
        this.stepTimer -= dt * (actualSprint ? 1.45 : 1.0);
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.34;
          global.SVZAudio.step();
        }
      }

      // Sync visual transform & procedural animations
      const m = this.model;
      m.root.position.copy(this.pos);
      m.root.rotation.y = this.yaw;

      // Eyes blink
      this.blinkTimer -= dt;
      const blinkScale = (this.blinkTimer < 0.12) ? 0.15 : 1.15;
      m.eyeL.scale.y = blinkScale;
      m.eyeR.scale.y = blinkScale;
      if (this.blinkTimer < 0) this.blinkTimer = 2.2 + Math.random() * 2.5;

      // Tail & cape flutter
      if (m.bandanaTails) {
        m.bandanaTails.rotation.x = Math.sin(this.animTime * 8) * 0.18 + moveMag * 0.35;
      }
      if (m.cape) {
        m.cape.rotation.x = 0.18 + Math.sin(this.animTime * 7) * 0.1 + moveMag * 0.45;
      }

      if (this.victory) {
        m.bodyPivot.position.y = 0.95 + Math.abs(Math.sin(this.animTime * 7)) * 0.35;
        m.leftArm.rotation.x = -Math.PI + Math.sin(this.animTime * 10) * 0.35;
        m.rightArm.rotation.x = -Math.PI - Math.sin(this.animTime * 10) * 0.35;
        m.leftLeg.rotation.x = 0;
        m.rightLeg.rotation.x = 0;
        return;
      }

      if (!this.grounded) {
        m.leftLeg.rotation.x = -0.5;
        m.rightLeg.rotation.x = 0.55;
        m.leftArm.rotation.x = -0.8;
        m.bodyPivot.rotation.x = 0.1;
      } else if (moveMag > 0.1) {
        const freq = actualSprint ? 15 : 10;
        const swing = Math.sin(this.animTime * freq) * (actualSprint ? 0.95 : 0.72) * moveMag;
        m.leftLeg.rotation.x = swing;
        m.rightLeg.rotation.x = -swing;
        m.leftArm.rotation.x = -swing * 0.8;
        m.bodyPivot.position.y = 0.95 + Math.abs(Math.cos(this.animTime * freq)) * 0.08;
        m.bodyPivot.rotation.x = actualSprint ? 0.18 : 0.08;
      } else {
        m.leftLeg.rotation.x *= 0.82;
        m.rightLeg.rotation.x *= 0.82;
        m.leftArm.rotation.x = Math.sin(this.animTime * 2.5) * 0.08;
        m.bodyPivot.position.y = 0.95 + Math.sin(this.animTime * 3.0) * 0.04;
        m.bodyPivot.rotation.x *= 0.85;
      }

      // Aim weapon arm forward with recoil & melee swing
      if (this.meleeAnim > 0) {
        const p = 1 - (this.meleeAnim / 0.26);
        m.rightArm.rotation.x = -1.2;
        m.rightArm.rotation.y = Math.sin(p * Math.PI) * 1.4 - 0.6;
        m.slashArc.rotation.z = -1.4 + p * 2.8;
      } else {
        m.rightArm.rotation.y = 0;
        m.rightArm.rotation.x = -Math.PI * 0.48 - (this.shootAnim > 0 ? this.shootAnim * 2.2 : 0);
      }
    }
  }

  global.SVZHeroes = HERO_DEFS;
  global.SVZPlayer = PlayerController;
  global.SVZBuildStickman = buildStickmanModel;
})(window);
