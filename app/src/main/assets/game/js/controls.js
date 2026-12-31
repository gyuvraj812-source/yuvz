/* Stickman vs Zombies — Multi-Touch Android Pointer Controls + Keyboard Fallback */
(function (global) {
  class InputController {
    constructor(callbacks) {
      this.cb = callbacks || {};
      this.moveX = 0; // -1..1
      this.moveY = 0; // -1..1 (up is -1)
      this.cameraDeltaX = 0;
      this.cameraDeltaY = 0;
      this.shooting = false;
      this.sprinting = false;
      this.sprintToggled = false;
      this.jumpQueued = false;
      this.meleeQueued = false;
      this.keys = {};

      // Pointer tracking for true multi-touch
      this.joyPointerId = null;
      this.joyOrigin = { x: 0, y: 0 };
      this.camPointerId = null;
      this.camLast = { x: 0, y: 0 };
      this.shootPointerId = null;

      this.bindDOM();
    }

    bindDOM() {
      const joyZone = document.getElementById('joystick-zone');
      const joyBase = document.getElementById('joystick-base');
      const joyKnob = document.getElementById('joystick-knob');
      const camZone = document.getElementById('camera-zone');
      const btnShoot = document.getElementById('btn-shoot');
      const btnMelee = document.getElementById('btn-melee');
      const btnJump = document.getElementById('btn-jump');
      const btnSprint = document.getElementById('btn-sprint');
      const btnReload = document.getElementById('btn-reload');
      const btnSwitch = document.getElementById('btn-weapon-switch');

      const maxRadius = 42;

      // LEFT: Virtual 360° Joystick
      if (joyZone && joyBase && joyKnob) {
        const updateJoy = (clientX, clientY) => {
          let dx = clientX - this.joyOrigin.x;
          let dy = clientY - this.joyOrigin.y;
          const dist = Math.hypot(dx, dy);
          if (dist > maxRadius) {
            dx = (dx / dist) * maxRadius;
            dy = (dy / dist) * maxRadius;
          }
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
          this.moveX = dx / maxRadius;
          this.moveY = dy / maxRadius;
        };

        joyZone.addEventListener('pointerdown', (e) => {
          if (this.joyPointerId !== null) return;
          e.preventDefault();
          global.SVZAudio.unlock();
          this.joyPointerId = e.pointerId;
          try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
          const rect = joyBase.getBoundingClientRect();
          this.joyOrigin.x = rect.left + rect.width / 2;
          this.joyOrigin.y = rect.top + rect.height / 2;
          updateJoy(e.clientX, e.clientY);
        }, { passive: false });

        joyZone.addEventListener('pointermove', (e) => {
          if (e.pointerId !== this.joyPointerId) return;
          e.preventDefault();
          updateJoy(e.clientX, e.clientY);
        }, { passive: false });

        const endJoy = (e) => {
          if (e.pointerId !== this.joyPointerId) return;
          this.joyPointerId = null;
          this.moveX = 0;
          this.moveY = 0;
          joyKnob.style.transform = 'translate(0px, 0px)';
        };
        joyZone.addEventListener('pointerup', endJoy);
        joyZone.addEventListener('pointercancel', endJoy);
      }

      // RIGHT: Camera Orbit Touch Pad
      if (camZone) {
        camZone.addEventListener('pointerdown', (e) => {
          if (this.camPointerId !== null) return;
          e.preventDefault();
          global.SVZAudio.unlock();
          this.camPointerId = e.pointerId;
          try { camZone.setPointerCapture(e.pointerId); } catch (_) {}
          this.camLast.x = e.clientX;
          this.camLast.y = e.clientY;
        }, { passive: false });

        camZone.addEventListener('pointermove', (e) => {
          if (e.pointerId !== this.camPointerId) return;
          e.preventDefault();
          const sens = (global.SVZSave ? global.SVZSave.data.settings.sensitivity : 1.0);
          this.cameraDeltaX += (e.clientX - this.camLast.x) * 0.0065 * sens;
          this.cameraDeltaY += (e.clientY - this.camLast.y) * 0.0042 * sens;
          this.camLast.x = e.clientX;
          this.camLast.y = e.clientY;
        }, { passive: false });

        const endCam = (e) => {
          if (e.pointerId !== this.camPointerId) return;
          this.camPointerId = null;
        };
        camZone.addEventListener('pointerup', endCam);
        camZone.addEventListener('pointercancel', endCam);
      }

      // SHOOT (hold for auto-fire!)
      if (btnShoot) {
        btnShoot.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          global.SVZAudio.unlock();
          this.shootPointerId = e.pointerId;
          this.shooting = true;
          btnShoot.classList.add('pressed');
          try { btnShoot.setPointerCapture(e.pointerId); } catch (_) {}
        }, { passive: false });

        const endShoot = (e) => {
          if (this.shootPointerId !== null && e.pointerId !== this.shootPointerId) return;
          this.shootPointerId = null;
          this.shooting = false;
          btnShoot.classList.remove('pressed');
        };
        btnShoot.addEventListener('pointerup', endShoot);
        btnShoot.addEventListener('pointercancel', endShoot);
      }

      // MELEE
      if (btnMelee) {
        btnMelee.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          global.SVZAudio.unlock();
          this.meleeQueued = true;
          btnMelee.classList.add('pressed');
        }, { passive: false });
        btnMelee.addEventListener('pointerup', () => btnMelee.classList.remove('pressed'));
        btnMelee.addEventListener('pointercancel', () => btnMelee.classList.remove('pressed'));
      }

      // JUMP
      if (btnJump) {
        btnJump.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          global.SVZAudio.unlock();
          this.jumpQueued = true;
          btnJump.classList.add('pressed');
        }, { passive: false });
        btnJump.addEventListener('pointerup', () => btnJump.classList.remove('pressed'));
        btnJump.addEventListener('pointercancel', () => btnJump.classList.remove('pressed'));
      }

      // SPRINT (toggle on tap for comfortable thumb play!)
      if (btnSprint) {
        btnSprint.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          global.SVZAudio.unlock();
          this.sprintToggled = !this.sprintToggled;
          btnSprint.classList.toggle('active', this.sprintToggled);
          global.SVZAudio.click();
        }, { passive: false });
      }

      // RELOAD
      if (btnReload) {
        btnReload.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          global.SVZAudio.unlock();
          if (this.cb.onReload) this.cb.onReload();
          btnReload.classList.add('pressed');
        }, { passive: false });
        btnReload.addEventListener('pointerup', () => btnReload.classList.remove('pressed'));
      }

      // WEAPON SWITCH
      if (btnSwitch) {
        btnSwitch.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          global.SVZAudio.unlock();
          if (this.cb.onSwitchWeapon) this.cb.onSwitchWeapon();
          btnSwitch.classList.add('pressed');
        }, { passive: false });
        btnSwitch.addEventListener('pointerup', () => btnSwitch.classList.remove('pressed'));
      }

      // Keyboard fallback (Emulator / Desktop Chrome testing)
      window.addEventListener('keydown', (e) => {
        this.keys[e.code] = true;
        if (e.code === 'Space') this.jumpQueued = true;
        if (e.code === 'KeyE' || e.code === 'KeyK') this.meleeQueued = true;
        if (e.code === 'KeyR' && this.cb.onReload) this.cb.onReload();
        if (e.code === 'KeyQ' && this.cb.onSwitchWeapon) this.cb.onSwitchWeapon();
        if ((e.code === 'Escape' || e.code === 'KeyP') && this.cb.onPause) this.cb.onPause();
      });
      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });
    }

    resetAll() {
      this.moveX = 0;
      this.moveY = 0;
      this.cameraDeltaX = 0;
      this.cameraDeltaY = 0;
      this.shooting = false;
      this.jumpQueued = false;
      this.meleeQueued = false;
      this.joyPointerId = null;
      this.camPointerId = null;
      this.shootPointerId = null;
      const joyKnob = document.getElementById('joystick-knob');
      if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
      document.querySelectorAll('.touch-btn.pressed').forEach(b => b.classList.remove('pressed'));
    }

    sample() {
      let mx = this.moveX;
      let my = this.moveY;
      if (this.keys['KeyW']) my -= 1;
      if (this.keys['KeyS']) my += 1;
      if (this.keys['KeyA']) mx -= 1;
      if (this.keys['KeyD']) mx += 1;
      const len = Math.hypot(mx, my);
      if (len > 1) { mx /= len; my /= len; }

      let cdx = this.cameraDeltaX;
      let cdy = this.cameraDeltaY;
      this.cameraDeltaX = 0;
      this.cameraDeltaY = 0;
      if (this.keys['ArrowLeft']) cdx -= 0.05;
      if (this.keys['ArrowRight']) cdx += 0.05;
      if (this.keys['ArrowUp']) cdy -= 0.03;
      if (this.keys['ArrowDown']) cdy += 0.03;

      const jump = this.jumpQueued;
      const melee = this.meleeQueued;
      this.jumpQueued = false;
      this.meleeQueued = false;

      return {
        moveX: mx,
        moveY: my,
        camDX: cdx,
        camDY: cdy,
        shooting: this.shooting || !!this.keys['KeyF'] || !!this.keys['KeyJ'],
        sprinting: this.sprintToggled || !!this.keys['ShiftLeft'] || !!this.keys['ShiftRight'],
        jump,
        melee
      };
    }
  }

  global.SVZControls = InputController;
})(window);
