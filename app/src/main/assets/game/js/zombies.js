/* Stickman vs Zombies — Cartoon 3D Zombie AI & Boss System */
(function (global) {
  const ZOMBIE_TYPES = {
    normal:  { hp: 55,  speed: 2.9, damage: 10, scale: 1.0,  skin: 0x84cc16, shirt: 0x475569, pants: 0x1e293b, score: 15 },
    fast:    { hp: 38,  speed: 4.9, damage: 8,  scale: 0.9,  skin: 0xa3e635, shirt: 0x0ea5e9, pants: 0x0f172a, score: 20 },
    heavy:   { hp: 140, speed: 2.15,damage: 18, scale: 1.32, skin: 0x65a30d, shirt: 0x9a3412, pants: 0x292524, score: 30 },
    armored: { hp: 190, speed: 2.55,damage: 16, scale: 1.15, skin: 0x4ade80, shirt: 0x334155, pants: 0x0f172a, score: 40, helmet: true },
    boss:    { hp: 560, speed: 3.1, damage: 24, scale: 2.35, skin: 0x4d7c0f, shirt: 0x7c2d12, pants: 0x18181b, score: 200, boss: true }
  };

  function buildZombieModel(type, bossOverride) {
    const cfg = ZOMBIE_TYPES[type] || ZOMBIE_TYPES.normal;
    const scale = (bossOverride && bossOverride.scale) || cfg.scale;
    const skinColor = (bossOverride && bossOverride.color) || cfg.skin;

    const root = new THREE.Group();
    const skinMat = new THREE.MeshToonMaterial({ color: skinColor });
    const shirtMat = new THREE.MeshToonMaterial({ color: cfg.boss || bossOverride ? 0x3b0764 : cfg.shirt });
    const pantsMat = new THREE.MeshToonMaterial({ color: cfg.pants });

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.9;
    root.add(bodyPivot);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.34), shirtMat);
    torso.position.y = 0.36;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Head (slightly big cartoonish silhouette)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 14), skinMat);
    head.position.set(0, 0.98, 0.04);
    head.castShadow = true;
    bodyPivot.add(head);

    // Googly funny cartoon zombie eyes
    const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: bossOverride || cfg.boss ? 0xff2222 : 0x000000 });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), eyeWhite);
    eL.position.set(-0.12, 1.03, 0.31);
    const eR = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), eyeWhite);
    eR.position.set(0.12, 1.05, 0.31);
    const pL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), pupilMat);
    pL.position.set(-0.12, 1.02, 0.39);
    const pR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), pupilMat);
    pR.position.set(0.13, 1.06, 0.38);
    bodyPivot.add(eL, eR, pL, pR);

    // Comic open mouth with goofy tooth
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.08), new THREE.MeshBasicMaterial({ color: 0x3f0e1c }));
    mouth.position.set(0, 0.85, 0.31);
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    tooth.position.set(-0.06, 0.88, 0.34);
    bodyPivot.add(mouth, tooth);

    // Armor helmet
    if (cfg.helmet) {
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.39, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 })
      );
      helmet.position.set(0, 1.01, 0.03);
      bodyPivot.add(helmet);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.56, 0.08), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.55 }));
      shield.position.set(-0.34, 0.42, 0.32);
      bodyPivot.add(shield);
    }

    // Boss crown / spikes
    if (bossOverride && bossOverride.crown) {
      const crownMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.4 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.16, 6), crownMat);
      base.position.set(0, 1.36, 0.04);
      bodyPivot.add(base);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), crownMat);
        sp.position.set(Math.cos(a) * 0.23, 1.52, Math.sin(a) * 0.23 + 0.04);
        bodyPivot.add(sp);
      }
    } else if (bossOverride || cfg.boss) {
      const hornMat = new THREE.MeshToonMaterial({ color: 0xfef08a });
      const hL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), hornMat);
      hL.position.set(-0.24, 1.32, 0.04);
      hL.rotation.z = 0.4;
      const hR = hL.clone();
      hR.position.x = 0.24;
      hR.rotation.z = -0.4;
      bodyPivot.add(hL, hR);
    }

    // Zombie outstretched arms
    function makeArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.36, 0.6, 0);
      pivot.rotation.x = -Math.PI * 0.46;
      const limb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), skinMat);
      limb.position.y = -0.24;
      limb.castShadow = true;
      pivot.add(limb);
      return pivot;
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    bodyPivot.add(leftArm, rightArm);

    // Legs
    function makeLeg(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.16, 0.9, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.85, 0.22), pantsMat);
      leg.position.y = -0.42;
      leg.castShadow = true;
      pivot.add(leg);
      return pivot;
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    root.add(leftLeg, rightLeg);

    // Soft ground shadow
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 12),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.03;
    root.add(blob);

    // World-space miniature HP bar for Armored/Heavy zombies
    let miniHpFill = null;
    if (type === 'heavy' || type === 'armored') {
      const barGroup = new THREE.Group();
      barGroup.position.y = 2.55;
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.13), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }));
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
      fill.position.z = 0.01;
      barGroup.add(bg, fill);
      root.add(barGroup);
      miniHpFill = { group: barGroup, fill };
    }

    root.scale.setScalar(scale);

    return {
      root, bodyPivot, leftArm, rightArm, leftLeg, rightLeg,
      skinMat, shirtMat, origSkin: skinColor, miniHpFill
    };
  }

  class ZombieManager {
    constructor(scene) {
      this.scene = scene;
      this.zombies = [];
      this.nextId = 1;
    }

    clear() {
      for (const z of this.zombies) {
        this.scene.remove(z.model.root);
      }
      this.zombies = [];
    }

    spawn(type, x, z, missionLevel = 1, bossOverride = null) {
      const cfg = ZOMBIE_TYPES[type] || ZOMBIE_TYPES.normal;
      const hpScale = 1 + (missionLevel - 1) * 0.05;
      const maxHp = Math.round((bossOverride && bossOverride.hp) ? bossOverride.hp : cfg.hp * hpScale);
      const speed = (bossOverride && bossOverride.speed) ? bossOverride.speed : cfg.speed + Math.min(1.4, missionLevel * 0.04);
      const damage = (bossOverride && bossOverride.damage) ? bossOverride.damage : Math.round(cfg.damage * (1 + missionLevel * 0.02));
      const scale = (bossOverride && bossOverride.scale) ? bossOverride.scale : cfg.scale;

      const model = buildZombieModel(type, bossOverride);
      model.root.position.set(x, 0, z);
      this.scene.add(model.root);

      const entity = {
        id: this.nextId++,
        type,
        isBoss: !!(bossOverride || cfg.boss),
        bossName: bossOverride ? bossOverride.name : 'GIANT ZOMBIE',
        pos: new THREE.Vector3(x, 0, z),
        hp: maxHp,
        maxHp,
        speed,
        damage,
        scale,
        radius: 0.62 * Math.min(2.1, scale * 0.92),
        score: bossOverride ? 250 : cfg.score,
        attackCd: 0.6,
        slamCd: 5.5,
        hitFlash: 0,
        freezeTimer: 0,
        animPhase: Math.random() * Math.PI * 2,
        dying: false,
        deathTimer: 0,
        model
      };
      this.zombies.push(entity);
      return entity;
    }

    getActiveCount() {
      let c = 0;
      for (const z of this.zombies) if (!z.dying) c++;
      return c;
    }

    getActiveBoss() {
      return this.zombies.find(z => z.isBoss && !z.dying) || null;
    }

    damageZombie(z, amount, freezeSec = 0) {
      if (z.dying) return false;
      z.hp -= amount;
      z.hitFlash = 0.16;
      if (freezeSec > 0) {
        z.freezeTimer = Math.max(z.freezeTimer, freezeSec);
      }
      if (z.hp <= 0) {
        z.hp = 0;
        z.dying = true;
        z.deathTimer = 0.36;
        global.SVZAudio.zombiePop();
        return true; // killed
      } else {
        global.SVZAudio.zombieHit();
        return false;
      }
    }

    update(dt, playerPos, obstacles, arenaHalf, camera, callbacks) {
      for (let i = this.zombies.length - 1; i >= 0; i--) {
        const z = this.zombies[i];
        const m = z.model;

        if (z.dying) {
          z.deathTimer -= dt;
          const t = Math.max(0, z.deathTimer / 0.36);
          m.root.scale.setScalar(z.scale * (0.2 + t * 1.1));
          m.root.rotation.y += dt * 10;
          m.root.position.y = (1 - t) * 1.4;
          if (z.deathTimer <= 0) {
            this.scene.remove(m.root);
            this.zombies.splice(i, 1);
          }
          continue;
        }

        z.animPhase += dt * (z.freezeTimer > 0 ? 2.2 : 6.5);
        if (z.hitFlash > 0) z.hitFlash -= dt;
        if (z.freezeTimer > 0) z.freezeTimer -= dt;
        if (z.attackCd > 0) z.attackCd -= dt;

        // Visual tint for hit / freeze
        if (z.hitFlash > 0) {
          m.skinMat.color.setHex(0xffffff);
          m.skinMat.emissive.setHex(0xfde047);
          m.skinMat.emissiveIntensity = 0.65;
        } else if (z.freezeTimer > 0) {
          m.skinMat.color.setHex(0x67e8f9);
          m.skinMat.emissive.setHex(0x0284c7);
          m.skinMat.emissiveIntensity = 0.4;
        } else {
          m.skinMat.color.setHex(m.origSkin);
          m.skinMat.emissiveIntensity = 0;
        }

        // Direction toward player
        const dx = playerPos.x - z.pos.x;
        const dz = playerPos.z - z.pos.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        let dirX = dx / dist;
        let dirZ = dz / dist;

        // Simple soft separation between zombies so they spread naturally
        for (let j = 0; j < this.zombies.length; j++) {
          if (i === j || this.zombies[j].dying) continue;
          const o = this.zombies[j];
          const sx = z.pos.x - o.pos.x;
          const sz = z.pos.z - o.pos.z;
          const sd = Math.hypot(sx, sz);
          const minDist = (z.radius + o.radius) * 0.95;
          if (sd > 0.01 && sd < minDist) {
            const push = (minDist - sd) / minDist;
            dirX += (sx / sd) * push * 1.1;
            dirZ += (sz / sd) * push * 1.1;
          }
        }

        // Normalize movement vector
        const nLen = Math.hypot(dirX, dirZ) || 1;
        dirX /= nLen;
        dirZ /= nLen;

        const moveSpeed = z.speed * (z.freezeTimer > 0 ? 0.36 : 1.0);
        const attackRange = 1.45 + z.radius * 0.6;

        if (dist > attackRange * 0.85) {
          const nextX = z.pos.x + dirX * moveSpeed * dt;
          const nextZ = z.pos.z + dirZ * moveSpeed * dt;

          // Obstacle sliding collision
          let bx = nextX, bz = nextZ;
          for (const ob of obstacles) {
            const minX = ob.minX - z.radius, maxX = ob.maxX + z.radius;
            const minZ = ob.minZ - z.radius, maxZ = ob.maxZ + z.radius;
            if (bx > minX && bx < maxX && bz > minZ && bz < maxZ) {
              if (z.pos.x <= minX || z.pos.x >= maxX) bx = z.pos.x;
              if (z.pos.z <= minZ || z.pos.z >= maxZ) bz = z.pos.z;
            }
          }
          z.pos.x = Math.max(-arenaHalf, Math.min(arenaHalf, bx));
          z.pos.z = Math.max(-arenaHalf, Math.min(arenaHalf, bz));
        } else if (z.attackCd <= 0 && callbacks && callbacks.onAttackPlayer) {
          z.attackCd = z.isBoss ? 1.15 : 1.0;
          callbacks.onAttackPlayer(z.damage, z);
          m.leftArm.rotation.x = -Math.PI * 0.8;
          m.rightArm.rotation.x = -Math.PI * 0.8;
        }

        // Boss ground slam special attack pattern
        if (z.isBoss && callbacks && callbacks.onBossSlam) {
          z.slamCd -= dt;
          if (z.slamCd <= 0 && dist < 8.5) {
            z.slamCd = 6.2;
            callbacks.onBossSlam(z);
          }
        }

        // Face player & animate shambling walk
        m.root.position.set(z.pos.x, 0, z.pos.z);
        m.root.rotation.y = Math.atan2(dx, dz);

        const swing = Math.sin(z.animPhase) * 0.65;
        m.leftLeg.rotation.x = swing;
        m.rightLeg.rotation.x = -swing;
        m.bodyPivot.rotation.z = Math.sin(z.animPhase * 0.5) * 0.08;
        m.bodyPivot.position.y = 0.9 + Math.abs(Math.cos(z.animPhase)) * 0.07;
        m.leftArm.rotation.x = -Math.PI * 0.45 + Math.sin(z.animPhase) * 0.16;
        m.rightArm.rotation.x = -Math.PI * 0.45 - Math.sin(z.animPhase) * 0.16;

        // Billboarding mini HP bar
        if (m.miniHpFill && camera) {
          const ratio = Math.max(0.01, z.hp / z.maxHp);
          m.miniHpFill.fill.scale.x = ratio;
          m.miniHpFill.fill.position.x = -(1 - ratio) * 0.44;
          m.miniHpFill.group.lookAt(camera.position);
        }
      }
    }
  }

  global.SVZZombieTypes = ZOMBIE_TYPES;
  global.SVZZombies = ZombieManager;
})(window);
