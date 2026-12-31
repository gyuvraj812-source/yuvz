/* Stickman vs Zombies — Main 3D Game Engine & Loop (Yuv Studios Extended Edition) */
(function (global) {
  class GameApp {
    constructor() {
      this.mode = 'loading'; // loading | home | playing | paused | victory | gameover
      this.isEndless = false;
      this.isExplore = false;
      this.scene = null;
      this.camera = null;
      this.renderer = null;
      this.player = null;
      this.zombies = null;
      this.companions = null;
      this.vehicles = null;
      this.env = null;
      this.controls = null;

      // Pooled projectiles & cartoon FX particles
      this.projectiles = [];
      this.particles = [];
      this.coins = [];
      this.shockwaves = [];
      this.projPoolGeo = new THREE.SphereGeometry(0.28, 8, 8);
      this.partPoolGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
      this.coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10);
      this.coinMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.65 });

      // Smooth camera orbit
      this.camYaw = 0;
      this.camPitch = 0.36;
      this.camShake = 0;
      this.clock = 0;
      this.lastTime = 0;
      this.playSaveTick = 0;

      // Active mission state
      this.currentMission = global.SVZMissions[0];
      this.wave = 1;
      this.waveSpawned = false;
      this.waveDelay = 0;
      this.kills = 0;
      this.collected = 0;
      this.missionCoins = 0;
      this.missionTime = 0;
      this.bossSpawned = false;

      this.init();
    }

    init() {
      const loadingFill = document.getElementById('loading-bar-fill');
      const loadingStatus = document.getElementById('loading-status');
      if (loadingFill) loadingFill.style.width = '50%';

      const canvas = document.getElementById('game-canvas');
      const initW = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 800);
      const initH = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 450);

      try {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(60, initW / initH, 0.1, 190);

        try {
          this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: global.SVZSave.data.settings.quality !== 'low',
            precision: 'mediump',
            failIfMajorPerformanceCaveat: false
          });
        } catch (e1) {
          this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: false,
            precision: 'mediump',
            failIfMajorPerformanceCaveat: false
          });
        }
        this.applyQuality(global.SVZSave.data.settings.quality);

        window.addEventListener('resize', () => this.onResize());
        document.addEventListener('visibilitychange', () => {
          if (document.hidden && this.mode === 'playing') this.togglePause();
        });

        this.env = new global.SVZEnvBuilder(this.scene);
        this.player = new global.SVZPlayer(this.scene);
        this.zombies = new global.SVZZombies(this.scene);
        this.companions = new global.SVZCompanions(this.scene);
        this.vehicles = new global.SVZVehicles(this.scene);
        this.controls = new global.SVZControls({
          onReload: () => { if (this.mode === 'playing' && !this.vehicles.driving) this.player.startReload(); },
          onSwitchWeapon: () => { if (this.mode === 'playing' && !this.vehicles.driving) this.player.cycleWeapon(); },
          onPause: () => { if (this.mode === 'playing' || this.mode === 'paused') this.togglePause(); }
        });

        global.SVZUI.init(this);
        if (loadingFill) loadingFill.style.width = '100%';

        // Show "MADE BY YUVRAJ" studio intro briefly before entering the live 3D home screen
        setTimeout(() => {
          try {
            this.goHome();
            this.lastTime = performance.now();
            requestAnimationFrame((t) => this.loop(t));
          } catch (err) {
            console.error('goHome failed:', err);
            global.SVZUI.setScreen('home-screen');
          }
        }, 900);
      } catch (e) {
        console.error('Game init error:', e);
        if (loadingStatus) loadingStatus.textContent = 'Starting fallback view...';
        try { global.SVZUI.init(this); } catch (_) {}
        setTimeout(() => {
          const ls = document.getElementById('loading-screen');
          const hs = document.getElementById('home-screen');
          if (ls) ls.classList.remove('active');
          if (hs) hs.classList.add('active');
        }, 600);
      }
    }

    applyQuality(q) {
      if (!this.renderer) return;
      const w = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 800);
      const h = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 450);
      const dpr = q === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : q === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 1.45);
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = q !== 'low';
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    onResize() {
      if (!this.camera || !this.renderer) return;
      const w = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 800);
      const h = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 450);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.applyQuality(global.SVZSave.data.settings.quality);
    }

    clearDynamicFX() {
      for (const p of this.projectiles) this.scene.remove(p.mesh);
      for (const pt of this.particles) this.scene.remove(pt.mesh);
      for (const c of this.coins) this.scene.remove(c.mesh);
      for (const sw of this.shockwaves) this.scene.remove(sw.mesh);
      this.projectiles = [];
      this.particles = [];
      this.coins = [];
      this.shockwaves = [];
    }

    goHome() {
      this.mode = 'home';
      this.isEndless = false;
      this.isExplore = false;
      this.clearDynamicFX();
      this.controls.resetAll();
      this.zombies.clear();
      this.companions.clear();
      this.vehicles.clear();

      const showcaseMission = { id: 1, env: 'village', subtype: 'village', weather: 'clear', type: 'survive', arenaSize: 34 };
      this.env.build(showcaseMission, global.SVZSave.data.settings.quality);
      this.player.resetForMission(0, 0);
      this.player.model.root.visible = true;
      this.player.yaw = 0.25;

      const types = ['normal', 'fast', 'heavy', 'armored'];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        this.zombies.spawn(types[i % types.length], Math.cos(ang) * 9.5, Math.sin(ang) * 9.5, 1);
      }

      global.SVZUI.closeAllModals();
      global.SVZUI.setScreen('home-screen');
      global.SVZUI.syncAll();
      global.SVZAudio.startMusic('menu');
    }

    launchMissionCore(m, isEndless = false, isExplore = false) {
      this.currentMission = m;
      this.isEndless = isEndless;
      this.isExplore = isExplore;
      this.mode = 'playing';
      this.wave = 1;
      this.waveSpawned = false;
      this.waveDelay = 0.4;
      this.kills = 0;
      this.collected = 0;
      this.missionCoins = 0;
      this.missionTime = 0;
      this.bossSpawned = false;
      this.gateToastShown = false;
      this.camYaw = 0;
      this.camPitch = 0.34;

      this.clearDynamicFX();
      this.zombies.clear();
      this.controls.resetAll();

      this.env.build(m, global.SVZSave.data.settings.quality);
      this.player.resetForMission(0, m.type === 'escape' ? this.env.arenaHalf * 0.65 : 2);
      this.player.model.root.visible = true;
      this.companions.spawnForMission(this.player.pos);
      this.vehicles.spawn(5.5, 4.5);

      global.SVZUI.closeAllModals();
      global.SVZUI.setScreen('hud-screen');
      global.SVZUI.showToast(isEndless ? 'ENDLESS SURVIVAL: Survive as long as you can!' : `M${m.id}: ${m.desc}`, 2800);
      global.SVZAudio.startMusic('battle');
    }

    startMission(missionId) {
      const m = global.SVZMissions.find(x => x.id === missionId) || global.SVZMissions[0];
      if (m.cutscene && global.SVZCutscenes && !global.SVZSave.data.cutscenesSeen[m.cutscene]) {
        global.SVZCutscenes.play(m.cutscene, () => this.launchMissionCore(m, false, false));
      } else {
        this.launchMissionCore(m, false, false);
      }
    }

    startEndless() {
      const endlessCfg = {
        id: 0,
        region: 'metro',
        title: 'Endless Survival',
        env: 'city',
        subtype: 'night',
        weather: 'storm',
        type: 'survive',
        waves: 999,
        zombiesPerWave: 6,
        mix: ['normal', 'fast', 'heavy', 'armored'],
        reward: 0,
        desc: 'Endless waves! Boss every 3 waves!',
        arenaSize: 44
      };
      this.launchMissionCore(endlessCfg, true, false);
    }

    startExploreRegion(reg) {
      const exploreCfg = {
        id: 0,
        region: reg.id,
        title: reg.name,
        env: reg.env,
        subtype: reg.env,
        weather: reg.id === 'frost' ? 'snow' : reg.id === 'metro' ? 'storm' : reg.id === 'dunes' ? 'dust' : 'rain',
        type: 'survive',
        waves: 999,
        zombiesPerWave: 4,
        mix: ['normal', 'fast'],
        reward: 0,
        desc: `Free roam ${reg.name}: Drive Rover & hunt secrets!`,
        arenaSize: 48
      };
      this.launchMissionCore(exploreCfg, true, true);
    }

    toggleVehicle() {
      if (this.mode !== 'playing') return;
      if (this.vehicles.toggleDrive(this.player)) {
        global.SVZUI.popup(this.vehicles.driving ? 'VROOM!' : 'EXITED', '#f59e0b');
      }
    }

    useConsumable(key) {
      if (this.mode !== 'playing') return;
      const save = global.SVZSave.data;
      if (!save.consumables[key] || save.consumables[key] <= 0) {
        global.SVZUI.showToast(`No ${key} left! Buy in Gear.`);
        return;
      }
      save.consumables[key]--;
      global.SVZSave.save();
      global.SVZUI.syncBelt();

      if (key === 'medkit') {
        this.player.heal(55);
        global.SVZAudio.pickup();
        global.SVZUI.flash('heal');
        global.SVZUI.popup('+55 HP!', '#4ade80');
      } else if (key === 'shield') {
        this.player.activateShield(7.5);
        global.SVZUI.flash('freeze');
        global.SVZUI.popup('SHIELD ON!', '#38bdf8');
      } else if (key === 'grenade') {
        global.SVZAudio.explosion();
        this.spawnShockwave(this.player.pos.x, this.player.pos.z, 0xf97316);
        this.camShake = 0.5;
        let hit = 0;
        for (const z of this.zombies.zombies) {
          if (z.dying) continue;
          const d = Math.hypot(z.pos.x - this.player.pos.x, z.pos.z - this.player.pos.z);
          if (d < 11.5) {
            hit++;
            if (this.zombies.damageZombie(z, 180, 0)) this.onZombieKilled(z);
          }
        }
        global.SVZUI.popup(`KABOOM! x${hit}`, '#fb923c');
      }
    }

    togglePause() {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        this.controls.resetAll();
        document.getElementById('pause-mission-label').textContent = this.isEndless ? `Endless Wave ${this.wave}` : `Mission ${this.currentMission.id}: ${this.currentMission.title}`;
        document.getElementById('pause-screen').classList.add('active');
      } else if (this.mode === 'paused') {
        this.mode = 'playing';
        global.SVZUI.closeModal('pause-screen');
        global.SVZUI.closeModal('panel-settings');
      }
    }

    handleBack() {
      if (global.SVZCutscenes && global.SVZCutscenes.isActive()) {
        global.SVZCutscenes.finish();
        return true;
      }
      if (global.SVZUI.hasOpenModal()) {
        if (this.mode === 'paused') {
          if (document.getElementById('panel-settings').classList.contains('active')) {
            global.SVZUI.closeModal('panel-settings');
          } else {
            this.togglePause();
          }
          return true;
        }
        global.SVZUI.closeAllModals();
        return true;
      }
      if (this.mode === 'playing') {
        this.togglePause();
        return true;
      }
      return false;
    }

    spawnWave(waveNum) {
      const m = this.currentMission;
      const half = this.env.arenaHalf - 1.8;
      let count = m.zombiesPerWave + (this.isEndless ? Math.min(12, Math.floor(waveNum * 1.1)) : (waveNum - 1));
      if (m.type === 'boss' && waveNum === 1) count = Math.max(3, Math.floor(m.zombiesPerWave * 0.7));

      for (let i = 0; i < count; i++) {
        const type = m.mix[Math.floor(Math.random() * m.mix.length)];
        const side = i % 4;
        let x = 0, z = 0;
        if (side === 0) { x = (Math.random() - 0.5) * half * 1.8; z = -half; }
        else if (side === 1) { x = (Math.random() - 0.5) * half * 1.8; z = half; }
        else if (side === 2) { x = -half; z = (Math.random() - 0.5) * half * 1.8; }
        else { x = half; z = (Math.random() - 0.5) * half * 1.8; }
        this.zombies.spawn(type, x, z, this.isEndless ? waveNum : m.id);
      }

      if (this.isEndless && waveNum % 3 === 0) {
        this.zombies.spawn('boss', 0, -half + 2, waveNum, {
          name: `ENDLESS BOSS W${waveNum}`,
          hp: 420 + waveNum * 110,
          scale: 2.35,
          color: 0x7e22ce,
          speed: 3.15 + Math.min(0.8, waveNum * 0.04),
          damage: 20 + waveNum,
          crown: true
        });
        global.SVZAudio.bossIntro();
        global.SVZUI.showToast(`BOSS WAVE ${waveNum}!`, 2100);
      } else if (waveNum > 1) {
        global.SVZUI.showToast(this.isEndless ? `WAVE ${waveNum}!` : `WAVE ${waveNum} / ${m.waves}!`, 1700);
        global.SVZAudio.zombieGroan();
      }
    }

    spawnBurst(pos, colorHex, count = 10, speed = 7) {
      const maxParticles = global.SVZSave.data.settings.quality === 'low' ? 35 : 85;
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= maxParticles) break;
        const mesh = new THREE.Mesh(this.partPoolGeo, new THREE.MeshBasicMaterial({ color: colorHex }));
        mesh.position.copy(pos);
        mesh.scale.setScalar(0.6 + Math.random() * 0.9);
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vel: new THREE.Vector3((Math.random() - 0.5) * speed, 2.5 + Math.random() * speed * 0.8, (Math.random() - 0.5) * speed),
          life: 0.42 + Math.random() * 0.35
        });
      }
    }

    spawnCoin(x, z, value = 10) {
      const bonus = global.SVZSave.hasSkill('coinstorm') ? 1.4 : 1.0;
      const radar = 1 + ((global.SVZSave.data.safehouse.radar || 1) - 1) * 0.1;
      const mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, 0.75, z);
      this.scene.add(mesh);
      this.coins.push({ mesh, value: Math.round(value * bonus * radar), life: 22 });
    }

    spawnShockwave(x, z, colorHex = 0xef4444) {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(1.0, 0.16, 8, 24),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, 0.15, z);
      this.scene.add(mesh);
      this.shockwaves.push({ mesh, life: 0.55, maxLife: 0.55, maxRadius: 7.2 });
    }

    spawnAllyBolt(origin, dir, damage) {
      const mesh = new THREE.Mesh(this.projPoolGeo, new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
      mesh.scale.setScalar(0.75);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      this.projectiles.push({ mesh, vel: dir.multiplyScalar(28), damage, splash: 0, freeze: 0, color: 0x4ade80, radius: 0.22, life: 1.0 });
    }

    fireWeapon() {
      if (this.vehicles.driving) {
        global.SVZAudio.horn();
        return;
      }
      const p = this.player;
      if (p.fireCooldown > 0 || p.reloadTimer > 0) return;
      if (p.getAmmo() <= 0) { p.startReload(); return; }

      const st = p.getWeaponStats();
      p.ammoMap[p.currentWeaponId]--;
      p.fireCooldown = st.cooldown;
      p.triggerShootVisual();
      global.SVZAudio.shoot(p.currentWeaponId);
      global.SVZSave.data.stats.shotsFired = (global.SVZSave.data.stats.shotsFired || 0) + 1;

      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      let bestDir = forward.clone();
      let bestScore = 0.76;
      for (const z of this.zombies.zombies) {
        if (z.dying) continue;
        const toZ = new THREE.Vector3(z.pos.x - p.pos.x, 0, z.pos.z - p.pos.z);
        const dist = toZ.length();
        if (dist > 26 || dist < 0.1) continue;
        toZ.normalize();
        const dot = forward.dot(toZ);
        if (dot > bestScore) { bestScore = dot; bestDir = toZ; }
      }
      p.yaw = Math.atan2(bestDir.x, bestDir.z);

      const isCrit = global.SVZSave.hasSkill('crit') && Math.random() < 0.22;
      const dmg = Math.round(st.damage * p.damageMult * (isCrit ? 2 : 1));

      const projMesh = new THREE.Mesh(this.projPoolGeo, new THREE.MeshBasicMaterial({ color: isCrit ? 0xfde047 : st.projColor }));
      projMesh.scale.setScalar((st.radius / 0.26) * (isCrit ? 1.25 : 1));
      projMesh.position.set(p.pos.x + bestDir.x * 0.9, p.pos.y + 1.28, p.pos.z + bestDir.z * 0.9);
      this.scene.add(projMesh);

      this.projectiles.push({
        mesh: projMesh,
        vel: bestDir.multiplyScalar(st.speed),
        damage: dmg,
        splash: st.splash,
        freeze: st.freeze,
        color: isCrit ? 0xfde047 : st.projColor,
        radius: st.radius,
        life: 1.25
      });

      if (isCrit) global.SVZUI.popup('CRIT!', '#fde047');
      this.camShake = Math.max(this.camShake, st.splash > 0 ? 0.16 : 0.05);
      if (p.ammoMap[p.currentWeaponId] <= 0) p.startReload();
    }

    performMelee() {
      if (this.vehicles.driving) return;
      const p = this.player;
      if (p.meleeCooldown > 0) return;
      p.triggerMeleeVisual();
      const dmg = Math.round(42 * p.damageMult);
      let hitAny = false;
      for (const z of this.zombies.zombies) {
        if (z.dying) continue;
        const d = Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z);
        if (d < 3.4 + z.radius) {
          hitAny = true;
          const killed = this.zombies.damageZombie(z, dmg, 0);
          const nx = (z.pos.x - p.pos.x) / (d || 1);
          const nz = (z.pos.z - p.pos.z) / (d || 1);
          z.pos.x += nx * 1.4;
          z.pos.z += nz * 1.4;
          this.spawnBurst(new THREE.Vector3(z.pos.x, 1.3, z.pos.z), 0xfde047, 7, 6);
          if (killed) this.onZombieKilled(z);
        }
      }
      if (hitAny) {
        global.SVZUI.popup('BONK!', '#fde047');
        this.camShake = Math.max(this.camShake, 0.14);
      }
    }

    onZombieKilled(z, viaVehicle = false) {
      this.kills++;
      const stats = global.SVZSave.data.stats;
      stats.totalKills = (stats.totalKills || 0) + 1;
      if (viaVehicle) stats.roadkills = (stats.roadkills || 0) + 1;
      if (z.isBoss) stats.bossesDefeated = (stats.bossesDefeated || 0) + 1;
      if (global.SVZSave.hasSkill('vampire')) this.player.heal(4);

      if (global.SVZSave.addXP(z.isBoss ? 85 : 14)) {
        global.SVZAudio.levelUp();
        global.SVZUI.popup(`LEVEL ${global.SVZSave.data.level}!`, '#38bdf8');
      }

      this.spawnBurst(new THREE.Vector3(z.pos.x, 1.2, z.pos.z), z.isBoss ? 0xfacc15 : 0xa3e635, z.isBoss ? 22 : 12, z.isBoss ? 11 : 7);
      const dropCount = z.isBoss ? 5 : 1;
      for (let i = 0; i < dropCount; i++) {
        this.spawnCoin(z.pos.x + (Math.random() - 0.5) * 1.5, z.pos.z + (Math.random() - 0.5) * 1.5, z.isBoss ? 30 : 12);
      }
      if (z.isBoss) {
        global.SVZAudio.explosion();
        global.SVZUI.popup('BOSS KO!', '#fde047');
        this.spawnShockwave(z.pos.x, z.pos.z, 0xfacc15);
      } else if (viaVehicle) {
        global.SVZUI.popup('SMASH!', '#fb923c');
      } else if (Math.random() < 0.35) {
        global.SVZUI.popup(['POW!', 'ZAP!', 'POP!', 'BOOM!'][Math.floor(Math.random() * 4)], '#a3e635');
      }
    }

    completeMission() {
      if (this.mode !== 'playing' || this.isEndless) return;
      this.mode = 'victory';
      this.player.victory = true;
      this.controls.resetAll();

      const m = this.currentMission;
      const hpRatio = this.player.hp / this.player.maxHp;
      const stars = hpRatio > 0.7 ? 3 : hpRatio > 0.35 ? 2 : 1;
      const totalReward = m.reward + this.missionCoins;

      const prevUnlocked = global.SVZSave.data.unlockedMission;
      global.SVZSave.addCoins(totalReward);
      global.SVZSave.addXP(65 + m.id * 10);
      global.SVZSave.recordMissionClear(m.id, stars, Math.round(this.missionTime));

      let unlockNote = '';
      if (m.id === prevUnlocked && m.id < 20) unlockNote = `UNLOCKED: Mission ${m.id + 1} (${global.SVZMissions[m.id].title})`;
      else if (m.id === 20) unlockNote = 'CHAMPION! You conquered all 20 missions!';

      global.SVZAudio.stopMusic();
      global.SVZAudio.victory();
      global.SVZUI.syncAll();

      if (m.id === 20 && global.SVZCutscenes) {
        global.SVZCutscenes.play('m20_finale', () => global.SVZUI.showVictory(m, totalReward, this.kills, this.missionTime, stars, unlockNote));
      } else {
        global.SVZUI.showVictory(m, totalReward, this.kills, this.missionTime, stars, unlockNote);
      }
    }

    failMission(reason) {
      if (this.mode !== 'playing') return;
      this.mode = 'gameover';
      this.controls.resetAll();
      if (this.isEndless) {
        const st = global.SVZSave.data.stats;
        st.bestEndlessWave = Math.max(st.bestEndlessWave || 0, this.wave);
        st.bestEndlessKills = Math.max(st.bestEndlessKills || 0, this.kills);
        reason = `Survived to Wave ${this.wave} (${this.kills} KO)!`;
      }
      if (this.missionCoins > 0) global.SVZSave.addCoins(this.missionCoins);
      global.SVZSave.save();
      global.SVZAudio.stopMusic();
      global.SVZAudio.defeat();
      global.SVZUI.syncAll();
      global.SVZUI.showGameOver(reason, this.kills, this.missionCoins);
    }

    updateHome(dt) {
      this.clock += dt;
      this.env.update(dt, this.clock);
      const ang = this.clock * 0.24;
      this.camera.position.set(Math.sin(ang) * 7.4, 3.3, Math.cos(ang) * 7.4);
      this.camera.lookAt(0, 1.5, 0);
      this.player.yaw = Math.sin(this.clock * 0.5) * 0.6 + 0.3;
      this.player.update(dt, 0, 0, false, false, true);

      const t = this.clock;
      this.zombies.zombies.forEach((z, idx) => {
        const a = t * 0.36 + (idx / this.zombies.zombies.length) * Math.PI * 2;
        const r = 9.2 + Math.sin(t + idx) * 1.1;
        z.model.root.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        z.model.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        const sw = Math.sin(t * 5 + idx) * 0.6;
        z.model.leftLeg.rotation.x = sw;
        z.model.rightLeg.rotation.x = -sw;
      });
    }

    updatePlaying(dt) {
      this.clock += dt;
      this.missionTime += dt;
      this.playSaveTick += dt;
      if (this.playSaveTick > 5) {
        global.SVZSave.data.stats.playTimeSec = (global.SVZSave.data.stats.playTimeSec || 0) + this.playSaveTick;
        this.playSaveTick = 0;
        global.SVZSave.save();
      }

      const m = this.currentMission;
      const inp = this.controls.sample();
      this.camYaw -= inp.camDX;
      this.camPitch = Math.max(0.14, Math.min(0.82, this.camPitch + inp.camDY));

      if (this.vehicles.driving) {
        this.vehicles.update(dt, inp.moveX, inp.moveY, inp.sprinting, this.player, this.env, this.zombies.zombies, (z, dmg, yaw) => {
          const killed = this.zombies.damageZombie(z, dmg, 0);
          z.pos.x += Math.sin(yaw) * 2.4;
          z.pos.z += Math.cos(yaw) * 2.4;
          this.camShake = Math.max(this.camShake, 0.22);
          if (killed) this.onZombieKilled(z, true);
        });
        this.camYaw = this.vehicles.yaw + Math.PI;
      } else {
        this.vehicles.update(dt, 0, 0, false, this.player, this.env, this.zombies.zombies, null);
        const fwdX = -Math.sin(this.camYaw), fwdZ = -Math.cos(this.camYaw);
        const rightX = Math.cos(this.camYaw), rightZ = -Math.sin(this.camYaw);
        const moveX = rightX * inp.moveX + fwdX * (-inp.moveY);
        const moveZ = rightZ * inp.moveX + fwdZ * (-inp.moveY);
        if (Math.hypot(moveX, moveZ) > 0.15) this.player.yaw = Math.atan2(moveX, moveZ);
        if (inp.melee) this.performMelee();
        if (inp.shooting) this.fireWeapon();
        this.player.update(dt, moveX, moveZ, inp.sprinting, inp.jump, false);
        this.env.resolvePlayerCollision(this.player.pos, 0.52);
      }

      this.env.update(dt, this.clock);
      this.companions.update(dt, this.player.pos, this.zombies.zombies, this.env, (orig, dir, dmg) => this.spawnAllyBolt(orig, dir, dmg));

      // Secret Relic pickups!
      for (const sec of (this.env.secrets || [])) {
        if (sec.found) continue;
        if (Math.hypot(this.player.pos.x - sec.pos.x, this.player.pos.z - sec.pos.z) < 2.2) {
          sec.found = true;
          sec.mesh.visible = false;
          if (global.SVZSave.markSecret(sec.id)) {
            this.missionCoins += 90;
            global.SVZSave.addXP(50);
            global.SVZAudio.secret();
            global.SVZUI.popup('SECRET +90 ●!', '#e879f9');
            this.spawnBurst(new THREE.Vector3(sec.pos.x, 1.4, sec.pos.z), 0xe879f9, 18, 9);
          }
        }
      }

      // Wave spawning
      if (!this.waveSpawned) {
        this.waveDelay -= dt;
        if (this.waveDelay <= 0) {
          this.waveSpawned = true;
          this.spawnWave(this.wave);
          if (m.boss && !this.bossSpawned && (m.type === 'boss' || this.wave === m.waves)) {
            this.bossSpawned = true;
            this.zombies.spawn('boss', 0, -this.env.arenaHalf + 3, m.id, m.boss);
            global.SVZAudio.bossIntro();
            global.SVZUI.showToast(`BOSS: ${m.boss.name}!`, 2400);
          }
        }
      } else if (this.zombies.getActiveCount() === 0 && (this.isEndless || this.wave < m.waves)) {
        this.wave++;
        this.waveSpawned = false;
        this.waveDelay = 1.6;
        if (this.isEndless) {
          global.SVZSave.data.stats.bestEndlessWave = Math.max(global.SVZSave.data.stats.bestEndlessWave || 0, this.wave);
        }
      }

      // Mission objectives
      for (const obj of this.env.objectives) {
        if (obj.done) continue;
        const d = Math.hypot(this.player.pos.x - obj.pos.x, this.player.pos.z - obj.pos.z);
        if (d < obj.radius) {
          if (obj.kind === 'escape') {
            if (this.kills >= (m.killTarget || 0)) { obj.done = true; this.completeMission(); return; }
          } else {
            obj.done = true;
            this.collected++;
            obj.mesh.visible = false;
            this.player.heal(20);
            global.SVZAudio.pickup();
            global.SVZUI.flash('heal');
            global.SVZUI.popup(obj.kind === 'rescue' ? 'RESCUED!' : 'COLLECTED!', '#4ade80');
            this.spawnBurst(new THREE.Vector3(obj.pos.x, 1.4, obj.pos.z), 0xfde047, 14, 7);
          }
        }
      }

      // Zombies AI
      this.zombies.update(dt, this.player.pos, this.env.obstacles, this.env.arenaHalf, this.camera, {
        onAttackPlayer: (dmg) => {
          if (this.vehicles.driving) dmg = Math.round(dmg * 0.35);
          if (this.player.takeDamage(dmg)) {
            global.SVZUI.flash('damage');
            this.camShake = Math.max(this.camShake, 0.28);
            if (this.player.hp <= 0) this.failMission('The zombies overwhelmed you!');
          }
        },
        onBossSlam: (boss) => {
          this.spawnShockwave(boss.pos.x, boss.pos.z, 0xef4444);
          global.SVZAudio.explosion();
          this.camShake = Math.max(this.camShake, 0.42);
          const d = Math.hypot(this.player.pos.x - boss.pos.x, this.player.pos.z - boss.pos.z);
          if (d < 6.4 && this.player.pos.y < 0.8) {
            if (this.player.takeDamage(Math.round(boss.damage * 1.15))) {
              global.SVZUI.flash('damage');
              if (this.player.hp <= 0) this.failMission('Knocked out by the Boss slam!');
            }
          }
        }
      });

      // Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        pr.mesh.position.addScaledVector(pr.vel, dt);
        let hit = false;
        for (const ob of this.env.obstacles) {
          if (pr.mesh.position.x > ob.minX && pr.mesh.position.x < ob.maxX && pr.mesh.position.z > ob.minZ && pr.mesh.position.z < ob.maxZ && pr.mesh.position.y < 3.4) { hit = true; break; }
        }
        if (!hit) {
          for (const z of this.zombies.zombies) {
            if (z.dying) continue;
            if (Math.hypot(pr.mesh.position.x - z.pos.x, pr.mesh.position.z - z.pos.z) < z.radius + pr.radius) {
              hit = true;
              if (pr.splash > 0) {
                global.SVZAudio.explosion();
                this.spawnShockwave(pr.mesh.position.x, pr.mesh.position.z, pr.color);
                for (const oz of this.zombies.zombies) {
                  if (oz.dying) continue;
                  if (Math.hypot(oz.pos.x - pr.mesh.position.x, oz.pos.z - pr.mesh.position.z) <= pr.splash + oz.radius) {
                    if (this.zombies.damageZombie(oz, pr.damage, pr.freeze)) this.onZombieKilled(oz);
                  }
                }
              } else {
                if (this.zombies.damageZombie(z, pr.damage, pr.freeze)) this.onZombieKilled(z);
                if (pr.freeze > 0) global.SVZUI.flash('freeze');
              }
              break;
            }
          }
        }
        if (hit || pr.life <= 0) {
          this.spawnBurst(pr.mesh.position, pr.color, hit ? 6 : 2, 4.5);
          this.scene.remove(pr.mesh);
          this.projectiles.splice(i, 1);
        }
      }

      // Coins
      const magnetRange = 2.8 + (global.SVZSave.data.upgrades.magnet - 1) * 1.1;
      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        c.life -= dt;
        c.mesh.rotation.z += dt * 4.5;
        const dx = this.player.pos.x - c.mesh.position.x, dz = this.player.pos.z - c.mesh.position.z;
        const d = Math.hypot(dx, dz);
        if (d < magnetRange) { c.mesh.position.x += (dx / (d || 1)) * 11 * dt; c.mesh.position.z += (dz / (d || 1)) * 11 * dt; }
        if (d < 1.25) { this.missionCoins += c.value; global.SVZAudio.pickup(); this.scene.remove(c.mesh); this.coins.splice(i, 1); }
        else if (c.life <= 0) { this.scene.remove(c.mesh); this.coins.splice(i, 1); }
      }

      // Particles & Shockwaves
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.vel.y -= 16 * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.scale.multiplyScalar(0.95);
        if (pt.life <= 0) { this.scene.remove(pt.mesh); this.particles.splice(i, 1); }
      }
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        const prog = 1 - Math.max(0, sw.life / sw.maxLife);
        sw.mesh.scale.setScalar(0.5 + prog * sw.maxRadius);
        sw.mesh.material.opacity = 1 - prog;
        if (sw.life <= 0) { this.scene.remove(sw.mesh); this.shockwaves.splice(i, 1); }
      }

      // Smooth 3rd-person orbit camera
      const camDist = this.vehicles.driving ? 11.4 : 9.2;
      const targetPos = new THREE.Vector3(
        this.player.pos.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * camDist,
        this.player.pos.y + 1.8 + Math.sin(this.camPitch) * camDist,
        this.player.pos.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * camDist
      );
      this.camera.position.lerp(targetPos, Math.min(1, dt * 11));
      if (this.camShake > 0) {
        this.camera.position.x += (Math.random() - 0.5) * this.camShake;
        this.camera.position.y += (Math.random() - 0.5) * this.camShake;
        this.camShake = Math.max(0, this.camShake - dt * 1.4);
      }
      this.camera.lookAt(this.player.pos.x, this.player.pos.y + 1.5, this.player.pos.z);

      // Objectives & Win check
      const boss = this.zombies.getActiveBoss();
      let objText = m.desc;
      let objPct = 0;
      if (this.isEndless) {
        objText = this.isExplore ? `Explore ${m.title} • ${this.kills} KO` : `Wave ${this.wave} • ${this.kills} KO`;
        objPct = (this.kills % 10) * 10;
      } else if (m.type === 'survive') {
        const left = this.zombies.getActiveCount();
        objText = `Wave ${this.wave}/${m.waves} • ${this.kills} KO`;
        objPct = ((this.wave - 1) / m.waves) * 100 + (left === 0 ? 100 / m.waves : 0);
        if (this.waveSpawned && this.wave >= m.waves && left === 0 && !boss) this.completeMission();
      } else if (m.type === 'boss') {
        objText = boss ? `Defeat ${boss.bossName}!` : 'Boss Defeated!';
        objPct = boss ? (1 - boss.hp / boss.maxHp) * 100 : 100;
        if (this.bossSpawned && !boss) this.completeMission();
      } else if (m.type === 'collect') {
        objText = `${m.itemName || 'Items'}: ${this.collected}/${m.targetCount}`;
        objPct = (this.collected / m.targetCount) * 100;
        if (this.collected >= m.targetCount) this.completeMission();
      } else if (m.type === 'rescue') {
        objText = `Survivors Rescued: ${this.collected}/${m.targetCount}`;
        objPct = (this.collected / m.targetCount) * 100;
        if (this.collected >= m.targetCount) this.completeMission();
      } else if (m.type === 'escape') {
        const need = m.killTarget || 0;
        if (this.kills >= need && !this.gateToastShown) {
          this.gateToastShown = true;
          global.SVZAudio.pickup();
          global.SVZUI.showToast('ESCAPE GATE UNLOCKED! Follow the green beacon!', 2600);
        }
        objText = this.kills < need ? `Clear zombies (${this.kills}/${need}) → Gate` : 'Enter the green escape gate!';
        objPct = Math.min(100, (this.kills / Math.max(1, need)) * 100);
      }

      global.SVZUI.updateHUD({
        player: this.player,
        mission: m,
        wave: this.wave,
        totalWaves: m.waves,
        enemiesLeft: this.zombies.getActiveCount(),
        missionCoins: this.missionCoins,
        objText,
        objPct,
        boss,
        isEndless: this.isEndless && !this.isExplore,
        showVehicleBtn: this.vehicles.isNearPlayer(this.player.pos),
        driving: this.vehicles.driving
      });
      global.SVZUI.drawMinimap(
        this.player.pos, this.camYaw, this.zombies.zombies,
        this.env.objectives, this.env.secrets, this.companions.allies,
        this.vehicles.rover ? this.vehicles.pos : null, this.env.arenaHalf
      );
    }

    loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      try {
        if (this.mode === 'home') this.updateHome(dt);
        else if (this.mode === 'playing') this.updatePlaying(dt);
        else if (this.mode === 'victory') { this.clock += dt; this.player.update(dt, 0, 0, false, false, true); this.env.update(dt, this.clock); }
        if (this.renderer && this.scene && this.camera) {
          this.renderer.render(this.scene, this.camera);
        }
      } catch (err) {
        console.error('Frame error:', err);
      } finally {
        requestAnimationFrame((t) => this.loop(t));
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.SVZApp = new GameApp();
  });
})(window);
