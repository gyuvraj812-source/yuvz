/* Stickman vs Zombies — Drivable 3D Cartoon Rescue Rover Vehicle */
(function (global) {
  function buildRoverMesh() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshToonMaterial({ color: 0xf59e0b });
    const trimMat = new THREE.MeshToonMaterial({ color: 0x0f172a });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.2 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // Chassis
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 3.3), bodyMat);
    base.position.y = 0.75;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Cabin / Roll cage
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.85, 1.75), trimMat);
    cab.position.set(0, 1.45, -0.1);
    cab.castShadow = true;
    group.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.14), glassMat);
    windshield.position.set(0, 1.42, 0.78);
    group.add(windshield);

    // Front bumper bar
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.34, 0.3), trimMat);
    bumper.position.set(0, 0.58, 1.75);
    group.add(bumper);

    // Headlights
    const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lampMat);
    l1.position.set(-0.7, 0.86, 1.66);
    const l2 = l1.clone();
    l2.position.x = 0.7;
    group.add(l1, l2);

    // Roof siren light
    const siren = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.26), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    siren.position.set(0, 1.98, 0.2);
    group.add(siren);

    // 4 Oversized cartoon wheels
    const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.38, 12);
    const wheelMat = new THREE.MeshToonMaterial({ color: 0x1e293b });
    const rimMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const wheels = [];
    for (const [wx, wz] of [[-1.15, 1.05], [1.15, 1.05], [-1.15, -1.05], [1.15, -1.05]]) {
      const wPivot = new THREE.Group();
      wPivot.position.set(wx, 0.5, wz);
      const tire = new THREE.Mesh(wheelGeo, wheelMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.41, 8), rimMat);
      rim.rotation.z = Math.PI / 2;
      wPivot.add(tire, rim);
      group.add(wPivot);
      wheels.push(wPivot);
    }

    // Soft indicator ring when empty so players immediately spot it
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.08, 6, 24),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.7 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    group.add(ring);

    return { group, wheels, ring, siren };
  }

  class VehicleManager {
    constructor(scene) {
      this.scene = scene;
      this.rover = null;
      this.driving = false;
      this.pos = new THREE.Vector3(5, 0, 5);
      this.yaw = 0;
      this.speed = 0;
      this.smashCd = 0;
    }

    clear() {
      if (this.rover) {
        this.scene.remove(this.rover.group);
        this.rover = null;
      }
      this.driving = false;
      this.speed = 0;
    }

    spawn(x = 5.5, z = 4.5) {
      this.clear();
      this.rover = buildRoverMesh();
      this.pos.set(x, 0, z);
      this.yaw = -0.35;
      this.rover.group.position.copy(this.pos);
      this.rover.group.rotation.y = this.yaw;
      this.scene.add(this.rover.group);
    }

    isNearPlayer(playerPos) {
      if (!this.rover) return false;
      return Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z) < 4.2;
    }

    toggleDrive(player) {
      if (!this.rover) return false;
      if (this.driving) {
        this.driving = false;
        this.rover.ring.visible = true;
        player.model.root.visible = true;
        player.pos.set(this.pos.x + Math.cos(this.yaw) * 2.2, 0, this.pos.z - Math.sin(this.yaw) * 2.2);
        global.SVZAudio.click();
        return true;
      }
      if (this.isNearPlayer(player.pos)) {
        this.driving = true;
        this.rover.ring.visible = false;
        player.model.root.visible = false;
        global.SVZAudio.horn();
        global.SVZSave.data.stats.vehiclesDriven = (global.SVZSave.data.stats.vehiclesDriven || 0) + 1;
        global.SVZSave.save();
        return true;
      }
      return false;
    }

    update(dt, moveX, moveY, sprinting, player, env, zombies, onSmashZombie) {
      if (!this.rover) return;
      if (this.smashCd > 0) this.smashCd -= dt;
      this.rover.siren.visible = Math.floor(performance.now() / 220) % 2 === 0;

      if (!this.driving) {
        this.rover.ring.rotation.z += dt * 1.2;
        return;
      }

      const garageLv = (global.SVZSave.data.safehouse.garage) || 1;
      const turboSkill = global.SVZSave.hasSkill('turbocar') ? 1.3 : 1.0;
      const maxSpd = (13.5 + (garageLv - 1) * 1.4) * (sprinting ? 1.32 : 1.0) * turboSkill;

      const throttle = -moveY; // up joystick drives forward
      if (Math.abs(throttle) > 0.08) {
        this.speed = Math.max(-6, Math.min(maxSpd, this.speed + throttle * 24 * dt));
      } else {
        this.speed *= Math.pow(0.25, dt);
      }
      if (Math.abs(moveX) > 0.08) {
        const turnDir = this.speed >= -0.2 ? 1 : -1;
        this.yaw -= moveX * 2.8 * turnDir * dt;
      }

      this.pos.x += Math.sin(this.yaw) * this.speed * dt;
      this.pos.z += Math.cos(this.yaw) * this.speed * dt;
      if (env) env.resolvePlayerCollision(this.pos, 1.45);

      this.rover.group.position.copy(this.pos);
      this.rover.group.rotation.y = this.yaw;
      for (const w of this.rover.wheels) {
        w.rotation.x += this.speed * dt * 1.8;
      }

      // Sync player position inside rover
      player.pos.set(this.pos.x, 0, this.pos.z);
      player.yaw = this.yaw;

      // Smash zombies at speed!
      if (Math.abs(this.speed) > 3.2 && this.smashCd <= 0) {
        for (const z of zombies) {
          if (z.dying) continue;
          const d = Math.hypot(z.pos.x - this.pos.x, z.pos.z - this.pos.z);
          if (d < 2.2 + z.radius) {
            this.smashCd = 0.16;
            const dmg = Math.round(75 + garageLv * 18 + Math.abs(this.speed) * 3);
            if (onSmashZombie) onSmashZombie(z, dmg, this.yaw);
            break;
          }
        }
      }
    }
  }

  global.SVZVehicles = VehicleManager;
})(window);
