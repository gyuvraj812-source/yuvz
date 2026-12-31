/* Stickman vs Zombies — Low-Poly 3D Environment Builder (8 Unique Themes) */
(function (global) {
  function makeGroundTexture(hexColor, pathHex, envId) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const base = new THREE.Color(hexColor);
    ctx.fillStyle = '#' + base.getHexString();
    ctx.fillRect(0, 0, 256, 256);

    if (envId === 'hospital' || envId === 'lab' || envId === 'subway') {
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 4;
      for (let i = 0; i <= 256; i += 64) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
      }
    } else if (envId === 'city') {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 40; i++) {
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 12, 12);
      }
    } else {
      // Soft cartoon speckles for grass/desert/snow
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      for (let i = 0; i < 65; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    return tex;
  }

  class EnvironmentBuilder {
    constructor(scene) {
      this.scene = scene;
      this.group = new THREE.Group();
      this.scene.add(this.group);
      this.obstacles = []; // { minX, maxX, minZ, maxZ }
      this.animatedProps = [];
      this.weatherParticles = null;
      this.weatherType = 'none';
      this.objectives = []; // collectibles / survivors / escape gate
      this.secrets = []; // hidden glowing star relics
      this.arenaHalf = 36;
      this.lights = [];
      this.baseSky = new THREE.Color(0x7dd3fc);
      this.lightningTimer = 4.5;
      this.lightningFlash = 0;
    }

    clear() {
      this.scene.remove(this.group);
      this.group = new THREE.Group();
      this.scene.add(this.group);
      for (const l of this.lights) this.scene.remove(l);
      this.lights = [];
      this.obstacles = [];
      this.animatedProps = [];
      this.objectives = [];
      this.secrets = [];
      this.weatherParticles = null;
      this.weatherType = 'none';
      this.lightningFlash = 0;
    }

    addBoxCollider(x, z, w, d) {
      this.obstacles.push({
        minX: x - w / 2, maxX: x + w / 2,
        minZ: z - d / 2, maxZ: z + d / 2
      });
    }

    build(mission, quality = 'medium') {
      this.clear();
      const env = global.SVZEnvs[mission.env] || global.SVZEnvs.village;
      const size = mission.arenaSize || 38;
      this.arenaHalf = size * 0.5 - 1.5;

      // Sky & Fog + dynamic weather override
      const weatherMode = mission.weather || env.weather || 'clear';
      this.baseSky = new THREE.Color(env.sky);
      this.scene.background = this.baseSky.clone();
      const fogDensity = weatherMode === 'fog' ? 0.032 : weatherMode === 'storm' ? 0.022 : (quality === 'low' ? 0.011 : 0.0145);
      this.scene.fog = new THREE.FogExp2(env.fog, fogDensity);

      // Lighting
      const amb = new THREE.HemisphereLight(env.ambient, 0x1e293b, env.ambientInt);
      const sun = new THREE.DirectionalLight(env.sun, env.sunInt);
      sun.position.set(22, 36, 18);
      if (quality !== 'low') {
        sun.castShadow = true;
        sun.shadow.mapSize.set(quality === 'high' ? 1024 : 512, quality === 'high' ? 1024 : 512);
        const d = size * 0.65;
        sun.shadow.camera.left = -d;
        sun.shadow.camera.right = d;
        sun.shadow.camera.top = d;
        sun.shadow.camera.bottom = -d;
      }
      this.scene.add(amb, sun);
      this.lights.push(amb, sun);

      // Ground
      const gTex = makeGroundTexture(env.ground, env.path, mission.env);
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(size + 36, size + 36),
        new THREE.MeshLambertMaterial({ map: gTex })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.group.add(ground);

      // Center decorative crossroad / path
      const pathMat = new THREE.MeshLambertMaterial({ color: env.path });
      const road1 = new THREE.Mesh(new THREE.PlaneGeometry(6.2, size), pathMat);
      road1.rotation.x = -Math.PI / 2;
      road1.position.y = 0.015;
      road1.receiveShadow = true;
      const road2 = new THREE.Mesh(new THREE.PlaneGeometry(size, 6.2), pathMat);
      road2.rotation.x = -Math.PI / 2;
      road2.position.y = 0.016;
      road2.receiveShadow = true;
      this.group.add(road1, road2);

      // Perimeter cartoon boundary fence/walls
      this.buildPerimeter(size, mission.env, env.accent);

      // Theme-specific props & cover structures
      this.buildThemeProps(mission.env, mission.subtype, size, env.accent);

      // Instanced decorative grass/rocks around the edge for rich visuals & mobile FPS
      this.buildDecorativeClusters(mission.env, size, quality);

      // Weather particles (rain, storm, snow, dust, fireflies, leaves, bubbles)
      this.buildWeather(weatherMode, size, quality);

      // Mission objectives (escape gate / survivors / collectibles)
      this.buildObjectives(mission);

      // Hidden secret relic star tucked in a corner!
      this.buildSecrets(mission);
    }

    buildSecrets(mission) {
      if (!mission.region || mission.id === undefined) return;
      const secretId = `${mission.region}_m${mission.id}`;
      if (global.SVZSave && global.SVZSave.data.secretsFound[secretId]) return;
      const h = this.arenaHalf - 2.6;
      const corners = [[-h, h], [h, h], [-h, -h], [h, -h]];
      const [sx, sz] = corners[(mission.id || 1) % 4];
      const g = new THREE.Group();
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55),
        new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xa855f7, emissiveIntensity: 0.9 })
      );
      star.position.y = 1.25;
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.82, 0.06, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xf0abfc })
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.y = 0.14;
      g.add(star, aura);
      g.position.set(sx, 0, sz);
      this.group.add(g);
      this.secrets.push({ id: secretId, mesh: g, star, pos: g.position.clone(), found: false });
    }

    buildPerimeter(size, envId, accent) {
      const half = size * 0.5;
      const wallColor = envId === 'snow' ? 0x64748b : envId === 'desert' ? 0x92400e : envId === 'lab' ? 0x0f766e : envId === 'hospital' ? 0x93c5fd : 0x334155;
      const wallMat = new THREE.MeshToonMaterial({ color: wallColor });
      const capMat = new THREE.MeshToonMaterial({ color: accent });

      const wallH = envId === 'subway' || envId === 'lab' ? 3.2 : 1.75;
      const sides = [
        { x: 0, z: -half, w: size + 1.4, d: 1.2 },
        { x: 0, z: half, w: size + 1.4, d: 1.2 },
        { x: -half, z: 0, w: 1.2, d: size + 1.4 },
        { x: half, z: 0, w: 1.2, d: size + 1.4 }
      ];
      for (const s of sides) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(s.w, wallH, s.d), wallMat);
        w.position.set(s.x, wallH / 2, s.z);
        w.receiveShadow = true;
        this.group.add(w);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.1, 0.25, s.d + 0.1), capMat);
        cap.position.set(s.x, wallH + 0.1, s.z);
        this.group.add(cap);
      }

      // Corner glowing beacons for spatial orientation
      const poleMat = new THREE.MeshToonMaterial({ color: 0x1e293b });
      const bulbMat = new THREE.MeshBasicMaterial({ color: accent });
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 4.2, 8), poleMat);
          pole.position.set(sx * (half - 0.6), 2.1, sz * (half - 0.6));
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), bulbMat);
          bulb.position.set(sx * (half - 0.6), 4.4, sz * (half - 0.6));
          this.group.add(pole, bulb);
        }
      }
    }

    buildHouse(x, z, w, h, d, wallColor, roofColor) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshToonMaterial({ color: wallColor }));
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.6, 4), new THREE.MeshToonMaterial({ color: roofColor }));
      roof.position.y = h + 1.25;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof);

      // Door & windows
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.12), new THREE.MeshToonMaterial({ color: 0x78350f }));
      door.position.set(0, 0.95, d / 2 + 0.04);
      const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.12), winMat);
      win1.position.set(-w * 0.26, h * 0.56, d / 2 + 0.04);
      const win2 = win1.clone();
      win2.position.x = w * 0.26;
      g.add(door, win1, win2);

      g.position.set(x, 0, z);
      this.group.add(g);
      this.addBoxCollider(x, z, w, d);
    }

    buildTree(x, z, foliageColor, snowCap = false) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.2, 8), new THREE.MeshToonMaterial({ color: 0x78350f }));
      trunk.position.y = 1.1;
      trunk.castShadow = true;
      g.add(trunk);

      const crown = new THREE.Group();
      crown.position.y = 2.6;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.8, 7), new THREE.MeshToonMaterial({ color: foliageColor }));
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.2, 7), new THREE.MeshToonMaterial({ color: snowCap ? 0xf8fafc : foliageColor }));
      c2.position.y = 1.45;
      c2.castShadow = true;
      crown.add(c1, c2);
      g.add(crown);

      g.position.set(x, 0, z);
      this.group.add(g);
      this.animatedProps.push({ obj: crown, type: 'sway', phase: Math.random() * 6.28 });
      this.addBoxCollider(x, z, 1.3, 1.3);
    }

    buildCrate(x, z, color = 0xb45309, s = 1.5) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshToonMaterial({ color }));
      m.position.set(x, s / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
      this.addBoxCollider(x, z, s, s);
    }

    buildThemeProps(envId, subtype, size, accent) {
      const r = size * 0.3;
      const spots = [
        [-r, -r], [r, -r], [-r, r], [r, r],
        [0, -r * 0.85], [-r * 0.85, 0], [r * 0.85, 0]
      ];

      if (envId === 'village') {
        this.buildHouse(-r, -r, 5.2, 3.6, 4.6, 0xfef3c7, 0xd97706);
        this.buildHouse(r, -r, 5.0, 3.4, 4.5, 0xe2e8f0, 0x0284c7);
        this.buildHouse(-r, r, 4.8, 3.4, 4.4, 0xfde68a, 0xb91c1c);
        this.buildTree(r, r, 0x4d7c0f);
        this.buildTree(-r * 0.45, -r * 0.25, 0x65a30d);
        this.buildCrate(r * 0.45, 0.2, 0xb45309, 1.4);
      } else if (envId === 'forest') {
        for (const [tx, tz] of [[-r, -r], [r, -r], [-r, r], [r, r], [-r * 0.55, 0], [r * 0.55, -2.5], [0, -r * 0.9], [-2, r * 0.78]]) {
          this.buildTree(tx, tz, 0x16a34a);
        }
        this.buildCrate(4, 4, 0x78350f, 1.4);
        this.buildCrate(-5, 5, 0x78350f, 1.4);
      } else if (envId === 'city') {
        this.buildHouse(-r, -r, 5.6, subtype === 'school' ? 5.2 : 6.6, 5.2, 0x475569, 0x334155);
        this.buildHouse(r, -r, 5.6, 7.2, 5.2, 0x64748b, 0x1e293b);
        this.buildHouse(-r, r, 5.4, 5.4, 4.8, 0x334155, 0x0f172a);
        this.buildCrate(r * 0.55, r * 0.55, 0x0ea5e9, 1.8);
        this.buildCrate(-r * 0.3, -2.5, 0xf59e0b, 1.5);
        if (subtype === 'bridge') {
          this.buildCrate(4.5, 0, 0x94a3b8, 1.6);
          this.buildCrate(-4.5, 0, 0x94a3b8, 1.6);
        }
      } else if (envId === 'hospital') {
        this.buildHouse(-r, -r, 6.2, 4.8, 5.0, 0xf1f5f9, 0xef4444);
        this.buildHouse(r, -r, 5.2, 4.2, 4.6, 0xe2e8f0, 0x38bdf8);
        this.buildCrate(-r * 0.65, r * 0.6, 0xef4444, 1.5);
        this.buildCrate(r * 0.65, r * 0.6, 0x38bdf8, 1.5);
        this.buildCrate(0, -r * 0.6, 0xf8fafc, 1.6);
      } else if (envId === 'subway') {
        // Subway pillars & glowing train car blocks
        const pillarMat = new THREE.MeshToonMaterial({ color: 0x64748b });
        for (const [px, pz] of [[-r * 0.7, -r * 0.6], [r * 0.7, -r * 0.6], [-r * 0.7, r * 0.6], [r * 0.7, r * 0.6]]) {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.6, 1.8), pillarMat);
          pil.position.set(px, 2.3, pz);
          this.group.add(pil);
          this.addBoxCollider(px, pz, 1.8, 1.8);
        }
        // Stylized subway car
        this.buildCrate(-r * 0.65, 0, 0x0284c7, 2.8);
        this.buildCrate(r * 0.65, 0, 0x0284c7, 2.8);
      } else if (envId === 'desert') {
        this.buildHouse(-r, -r, 5.2, 3.3, 4.6, 0xfde68a, 0xd97706);
        this.buildHouse(r, -r, 4.8, 3.0, 4.4, 0xfed7aa, 0xb45309);
        // Cartoon cacti
        const cacMat = new THREE.MeshToonMaterial({ color: 0x16a34a });
        for (const [cx, cz] of [[-r * 0.6, r * 0.7], [r * 0.65, r * 0.55], [0, -r * 0.75]]) {
          const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 2.8, 8), cacMat);
          c.position.set(cx, 1.4, cz);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.38, 0.38), cacMat);
          arm.position.set(cx, 1.8, cz);
          this.group.add(c, arm);
          this.addBoxCollider(cx, cz, 1.2, 1.2);
        }
      } else if (envId === 'snow') {
        this.buildHouse(-r, -r, 5.0, 3.6, 4.5, 0xe0f2fe, 0x0284c7);
        this.buildHouse(r, -r, 4.8, 3.4, 4.5, 0xf8fafc, 0x2563eb);
        this.buildTree(-r * 0.65, r * 0.65, 0x0f766e, true);
        this.buildTree(r * 0.65, r * 0.65, 0x0f766e, true);
        this.buildTree(0, -r * 0.8, 0x0f766e, true);
        this.buildCrate(4.8, 1.2, 0xbae6fd, 1.6);
      } else {
        // Secret Laboratory / Power Station
        const tankMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.45, transparent: true, opacity: 0.8 });
        for (const [lx, lz] of spots.slice(0, 4)) {
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.8, 12), tankMat);
          tank.position.set(lx, 1.9, lz);
          this.group.add(tank);
          this.addBoxCollider(lx, lz, 2.2, 2.2);
          this.animatedProps.push({ obj: tank, type: 'pulse', phase: Math.random() * 6 });
        }
        this.buildCrate(0, -r * 0.65, 0x334155, 2.0);
      }
    }

    buildDecorativeClusters(envId, size, quality) {
      const count = quality === 'low' ? 14 : quality === 'high' ? 40 : 24;
      const geo = envId === 'city' || envId === 'lab' || envId === 'subway' || envId === 'hospital'
        ? new THREE.BoxGeometry(0.45, 0.45, 0.45)
        : new THREE.ConeGeometry(0.32, 0.9, 5);
      const col = envId === 'snow' ? 0xbae6fd : envId === 'desert' ? 0xb45309 : envId === 'lab' ? 0x22d3ee : 0x4d7c0f;
      const mat = new THREE.MeshToonMaterial({ color: col });
      const inst = new THREE.InstancedMesh(geo, mat, count);
      const dummy = new THREE.Object3D();
      const half = size * 0.45;
      for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * size * 0.9;
        const z = (Math.random() - 0.5) * size * 0.9;
        dummy.position.set(Math.abs(x) < 4 && Math.abs(z) < 4 ? x + half * 0.6 : x, 0.25, z);
        dummy.rotation.y = Math.random() * Math.PI * 2;
        const s = 0.65 + Math.random() * 0.9;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      this.group.add(inst);
    }

    buildWeather(type, size, quality) {
      this.weatherType = type;
      if (type === 'none' || type === 'clear' || quality === 'low') return;
      const isRain = (type === 'rain' || type === 'storm');
      const count = isRain ? (quality === 'high' ? 240 : 140) : (quality === 'high' ? 140 : 75);
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * size * 1.1;
        positions[i * 3 + 1] = 0.8 + Math.random() * 14;
        positions[i * 3 + 2] = (Math.random() - 0.5) * size * 1.1;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const color = isRain ? 0x93c5fd : type === 'snow' ? 0xffffff : type === 'fireflies' ? 0xfde047 : type === 'bubbles' ? 0x67e8f9 : type === 'leaves' ? 0xf59e0b : 0xfde68a;
      const mat = new THREE.PointsMaterial({ color, size: isRain ? 0.24 : type === 'snow' ? 0.35 : 0.28, transparent: true, opacity: isRain ? 0.72 : 0.85 });
      const pts = new THREE.Points(geo, mat);
      this.group.add(pts);
      this.weatherParticles = pts;
    }

    findClearSpot(x, z, pad = 1.6) {
      const lim = this.arenaHalf - 1.6;
      const clamp = (v) => Math.max(-lim, Math.min(lim, v));
      const isClear = (cx, cz) => {
        for (const ob of this.obstacles) {
          if (cx > ob.minX - pad && cx < ob.maxX + pad && cz > ob.minZ - pad && cz < ob.maxZ + pad) return false;
        }
        return true;
      };
      const sx = clamp(x), sz = clamp(z);
      if (isClear(sx, sz)) return [sx, sz];
      for (let r = 1.8; r <= 12; r += 1.4) {
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
          const cx = clamp(sx + Math.cos(a) * r);
          const cz = clamp(sz + Math.sin(a) * r);
          if (isClear(cx, cz)) return [cx, cz];
        }
      }
      return [0, 0];
    }

    buildObjectives(mission) {
      const half = this.arenaHalf * 0.72;
      if (mission.type === 'escape') {
        const [ex, ez] = this.findClearSpot(0, -half, 1.8);
        const g = new THREE.Group();
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.1, 0.2, 10, 24),
          new THREE.MeshBasicMaterial({ color: 0x4ade80 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.15;
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(1.7, 1.7, 8, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
        );
        beam.position.y = 4;
        g.add(ring, beam);
        g.position.set(ex, 0, ez);
        this.group.add(g);
        this.objectives.push({ kind: 'escape', mesh: g, pos: g.position.clone(), done: false, radius: 2.8 });
      } else if (mission.type === 'collect') {
        const coords = [
          [-half * 0.78, -half * 0.55],
          [half * 0.78, -half * 0.55],
          [-half * 0.65, half * 0.65],
          [half * 0.65, half * 0.65],
          [0, -half * 0.85]
        ];
        for (let i = 0; i < mission.targetCount; i++) {
          const [rawX, rawZ] = coords[i % coords.length];
          const [cx, cz] = this.findClearSpot(rawX, rawZ, 1.5);
          const g = new THREE.Group();
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.62),
            new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.75 })
          );
          gem.position.y = 1.25;
          const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.95, 0.08, 8, 18),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
          );
          halo.rotation.x = Math.PI / 2;
          halo.position.y = 0.1;
          g.add(gem, halo);
          g.position.set(cx, 0, cz);
          this.group.add(g);
          this.objectives.push({ kind: 'collect', mesh: g, gem, pos: g.position.clone(), done: false, radius: 2.1 });
        }
      } else if (mission.type === 'rescue') {
        const coords = [
          [-half * 0.72, -half * 0.6],
          [half * 0.72, -half * 0.6],
          [0, -half * 0.85]
        ];
        for (let i = 0; i < mission.targetCount; i++) {
          const [rawX, rawZ] = coords[i % coords.length];
          const [rx, rz] = this.findClearSpot(rawX, rawZ, 1.7);
          const g = new THREE.Group();
          const helper = global.SVZBuildStickman('nova');
          helper.root.scale.setScalar(0.85);
          g.add(helper.root);
          const cage = new THREE.Mesh(
            new THREE.CylinderGeometry(1.4, 1.4, 2.8, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, wireframe: true })
          );
          cage.position.y = 1.4;
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(1.7, 0.1, 8, 18),
            new THREE.MeshBasicMaterial({ color: 0xfde047 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.12;
          g.add(cage, ring);
          g.position.set(rx, 0, rz);
          this.group.add(g);
          this.objectives.push({ kind: 'rescue', mesh: g, cage, pos: g.position.clone(), done: false, radius: 2.5 });
        }
      }
    }

    update(dt, time) {
      for (const p of this.animatedProps) {
        if (p.type === 'sway') {
          p.obj.rotation.z = Math.sin(time * 1.4 + p.phase) * 0.06;
        } else if (p.type === 'pulse') {
          const s = 1 + Math.sin(time * 2.5 + p.phase) * 0.03;
          p.obj.scale.set(s, 1, s);
        }
      }
      for (const obj of this.objectives) {
        if (obj.done) continue;
        if (obj.kind === 'collect' && obj.gem) {
          obj.gem.rotation.y += dt * 2.2;
          obj.gem.position.y = 1.25 + Math.sin(time * 3.5) * 0.22;
        } else if (obj.kind === 'escape') {
          obj.mesh.rotation.y += dt * 1.2;
        } else if (obj.kind === 'rescue' && obj.cage) {
          obj.cage.rotation.y += dt * 0.9;
        }
      }
      for (const sec of this.secrets) {
        if (sec.found) continue;
        sec.star.rotation.y += dt * 3.0;
        sec.star.position.y = 1.25 + Math.sin(time * 4.2) * 0.24;
      }
      if (this.weatherParticles) {
        const arr = this.weatherParticles.geometry.attributes.position.array;
        const isRain = (this.weatherType === 'rain' || this.weatherType === 'storm');
        const fallSpeed = isRain ? 18.5 : this.weatherType === 'snow' ? 2.4 : this.weatherType === 'bubbles' ? -1.4 : 0.8;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= fallSpeed * dt;
          if (!isRain) arr[i] += Math.sin(time + i) * 0.4 * dt;
          if (arr[i + 1] < 0.2) arr[i + 1] = 14;
          if (arr[i + 1] > 15) arr[i + 1] = 0.5;
        }
        this.weatherParticles.geometry.attributes.position.needsUpdate = true;
      }

      // Dynamic day-night sky cycle + thunderstorm lightning flashes
      if (global.SVZSave && global.SVZSave.data.settings.weatherCycle) {
        const sunLight = this.lights[1];
        const cycle = (Math.sin(time * 0.08) + 1) * 0.5; // gentle day-dusk-day cycle
        const nightTint = new THREE.Color(0x0f172a);
        if (this.lightningFlash > 0) {
          this.lightningFlash -= dt;
          this.scene.background.setHex(0xe0f2fe);
          if (sunLight) sunLight.intensity = 2.4;
        } else {
          this.scene.background.copy(this.baseSky).lerp(nightTint, (1 - cycle) * 0.42);
          if (sunLight) sunLight.intensity = 0.55 + cycle * 0.55;
        }

        if (this.weatherType === 'storm') {
          this.lightningTimer -= dt;
          if (this.lightningTimer <= 0) {
            this.lightningTimer = 4.5 + Math.random() * 6.5;
            this.lightningFlash = 0.16;
            if (global.SVZAudio) global.SVZAudio.thunder();
          }
        }
      }
    }

    resolvePlayerCollision(pos, radius = 0.52) {
      const h = this.arenaHalf;
      pos.x = Math.max(-h, Math.min(h, pos.x));
      pos.z = Math.max(-h, Math.min(h, pos.z));
      for (const ob of this.obstacles) {
        const minX = ob.minX - radius, maxX = ob.maxX + radius;
        const minZ = ob.minZ - radius, maxZ = ob.maxZ + radius;
        if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
          const dl = Math.abs(pos.x - minX);
          const dr = Math.abs(maxX - pos.x);
          const dt = Math.abs(pos.z - minZ);
          const db = Math.abs(maxZ - pos.z);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) pos.x = minX;
          else if (m === dr) pos.x = maxX;
          else if (m === dt) pos.z = minZ;
          else pos.z = maxZ;
        }
      }
    }
  }

  global.SVZEnvBuilder = EnvironmentBuilder;
})(window);
