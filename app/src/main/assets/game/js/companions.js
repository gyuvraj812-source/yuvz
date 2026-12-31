/* Stickman vs Zombies — Friendly Survivor NPC Companions */
(function (global) {
  class CompanionManager {
    constructor(scene) {
      this.scene = scene;
      this.allies = [];
    }

    clear() {
      for (const a of this.allies) {
        this.scene.remove(a.model.root);
      }
      this.allies = [];
    }

    spawnForMission(playerPos) {
      this.clear();
      const campLv = (global.SVZSave.data.safehouse.barracks) || 1;
      const count = campLv >= 4 ? 2 : 1; // Safe House Survivor Camp deploys 2 allies at Lv.4!
      const skins = ['emerald', 'nova'];

      for (let i = 0; i < count; i++) {
        const model = global.SVZBuildStickman(skins[i % skins.length]);
        model.root.scale.setScalar(0.88);
        const wpn = global.SVZWeapons.buildWeaponMesh('blaster');
        model.weaponSocket.add(wpn);

        // Bright green friendly ground ring
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.68, 0.06, 6, 16),
          new THREE.MeshBasicMaterial({ color: 0x4ade80 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.06;
        model.root.add(ring);

        const offsetX = i === 0 ? -2.2 : 2.2;
        const pos = new THREE.Vector3(playerPos.x + offsetX, 0, playerPos.z + 1.4);
        model.root.position.copy(pos);
        this.scene.add(model.root);

        this.allies.push({
          model,
          pos,
          offsetX,
          offsetZ: 2.0 + i * 0.6,
          fireCd: 0.4 + Math.random() * 0.4,
          animTime: Math.random() * 5,
          damage: 11 + (campLv - 1) * 5
        });
      }
      global.SVZSave.data.stats.companionsHired = Math.max(global.SVZSave.data.stats.companionsHired || 0, count);
    }

    update(dt, playerPos, zombies, env, onFireBolt) {
      const boost = global.SVZSave.hasSkill('allyboost');
      const fireRate = boost ? 0.48 : 0.78;
      const dmgMult = boost ? 1.4 : 1.0;

      for (const a of this.allies) {
        a.animTime += dt;
        a.fireCd -= dt;

        // Follow player formation
        const tx = playerPos.x + a.offsetX;
        const tz = playerPos.z + a.offsetZ;
        const dx = tx - a.pos.x;
        const dz = tz - a.pos.z;
        const dist = Math.hypot(dx, dz);
        let moving = 0;
        if (dist > 1.2) {
          const sp = Math.min(7.5, dist * 2.8);
          a.pos.x += (dx / dist) * sp * dt;
          a.pos.z += (dz / dist) * sp * dt;
          moving = 1;
          if (env) env.resolvePlayerCollision(a.pos, 0.45);
        }

        // Find nearest zombie to target
        let target = null;
        let bestD = 16;
        for (const z of zombies) {
          if (z.dying) continue;
          const zd = Math.hypot(z.pos.x - a.pos.x, z.pos.z - a.pos.z);
          if (zd < bestD) { bestD = zd; target = z; }
        }

        if (target) {
          const aimX = target.pos.x - a.pos.x;
          const aimZ = target.pos.z - a.pos.z;
          a.model.root.rotation.y = Math.atan2(aimX, aimZ);
          a.model.rightArm.rotation.x = -Math.PI * 0.48;
          if (a.fireCd <= 0 && onFireBolt) {
            a.fireCd = fireRate;
            const len = Math.hypot(aimX, aimZ) || 1;
            onFireBolt(
              new THREE.Vector3(a.pos.x, 1.15, a.pos.z),
              new THREE.Vector3(aimX / len, 0, aimZ / len),
              Math.round(a.damage * dmgMult)
            );
          }
        } else if (moving) {
          a.model.root.rotation.y = Math.atan2(dx, dz);
        }

        a.model.root.position.copy(a.pos);
        const swing = moving ? Math.sin(a.animTime * 10) * 0.65 : 0;
        a.model.leftLeg.rotation.x = swing;
        a.model.rightLeg.rotation.x = -swing;
        a.model.leftArm.rotation.x = -swing * 0.7;
      }
    }
  }

  global.SVZCompanions = CompanionManager;
})(window);
