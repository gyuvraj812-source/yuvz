/* Stickman vs Zombies — UI Manager (Extended Edition — Made by Yuv) */
(function (global) {
  function qs(id) { return document.getElementById(id); }

  const UPGRADE_DEFS = [
    { key: 'maxHp',   name: 'Vitality Armor',  icon: '❤', desc: '+25 Max Health per level', baseCost: 110, maxLv: 8 },
    { key: 'stamina', name: 'Turbo Stamina',   icon: '⚡', desc: '+20 Max Stamina per level', baseCost: 90,  maxLv: 8 },
    { key: 'speed',   name: 'Agile Sneakers',  icon: '👟', desc: '+0.6 Move Speed per level', baseCost: 120, maxLv: 6 },
    { key: 'magnet',  name: 'Coin Magnet',     icon: '🧲', desc: 'Wider auto-pickup radius',  baseCost: 100, maxLv: 6 }
  ];

  const CONSUMABLE_DEFS = [
    { key: 'medkit',  name: 'Medkit',  icon: '✚', cost: 65, desc: 'Heal +55 HP' },
    { key: 'shield',  name: 'Shield',  icon: '🛡', cost: 85, desc: '7.5s Immunity' },
    { key: 'grenade', name: 'Grenade', icon: '💣', cost: 95, desc: 'Mega Area Blast' }
  ];

  const RARITY_COLOR = { COMMON: '#cbd5e1', RARE: '#67e8f9', EPIC: '#fb923c', LEGENDARY: '#e879f9' };

  const UI = {
    app: null,
    toastTimer: null,
    rewardTab: 'daily',

    init(app) {
      this.app = app;
      this.bindButtons();
      this.syncAll();
    },

    bindButtons() {
      const click = (id, fn) => {
        const el = qs(id);
        if (el) el.addEventListener('click', () => { global.SVZAudio.unlock(); global.SVZAudio.click(); fn(); });
      };

      // Home actions
      click('btn-play-continue', () => this.app.startMission(global.SVZSave.data.unlockedMission));
      click('btn-play-endless', () => this.app.startEndless());
      click('btn-open-world', () => this.openModal('panel-world'));
      click('btn-open-missions', () => this.openModal('panel-missions'));
      click('btn-open-characters', () => this.openModal('panel-characters'));
      click('btn-open-weapons', () => this.openModal('panel-weapons'));
      click('btn-open-safehouse', () => this.openModal('panel-safehouse'));
      click('btn-open-skills', () => this.openModal('panel-skills'));
      click('btn-open-daily', () => this.openModal('panel-daily'));
      click('btn-open-stats', () => this.openModal('panel-stats'));
      click('btn-open-cutscenes', () => this.openModal('panel-cutscenes'));
      click('btn-open-shop', () => this.openModal('panel-shop'));
      click('btn-open-settings', () => this.openModal('panel-settings'));
      click('btn-open-credits', () => this.openModal('panel-credits'));

      // Cutscene buttons
      click('cs-next-btn', () => global.SVZCutscenes.next());
      click('cs-skip-btn', () => global.SVZCutscenes.finish());

      // Daily / Achievements tabs
      click('tab-daily-btn', () => { this.rewardTab = 'daily'; this.renderDailyAndAchievements(); });
      click('tab-ach-btn', () => { this.rewardTab = 'ach'; this.renderDailyAndAchievements(); });

      // Consumable quick-belt during gameplay
      click('btn-use-medkit', () => this.app.useConsumable('medkit'));
      click('btn-use-shield', () => this.app.useConsumable('shield'));
      click('btn-use-grenade', () => this.app.useConsumable('grenade'));

      // Vehicle button during gameplay
      click('btn-vehicle', () => this.app.toggleVehicle());

      // Quick toggles
      click('btn-quick-sound', () => {
        const s = global.SVZSave.data.settings;
        s.sfxEnabled = !s.sfxEnabled;
        global.SVZSave.save();
        this.syncSettings();
      });
      click('btn-quick-music', () => {
        const s = global.SVZSave.data.settings;
        s.musicEnabled = !s.musicEnabled;
        global.SVZSave.save();
        global.SVZAudio.refreshMusic();
        this.syncSettings();
      });

      // Modal close buttons
      document.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', () => {
          global.SVZAudio.click();
          this.closeModal(btn.getAttribute('data-close'));
        });
      });

      // Pause
      click('btn-pause', () => this.app.togglePause());
      click('btn-resume', () => this.app.togglePause());
      click('btn-pause-restart', () => {
        this.closeAllModals();
        if (this.app.isEndless) this.app.startEndless();
        else this.app.startMission(this.app.currentMission.id);
      });
      click('btn-pause-settings', () => this.openModal('panel-settings'));
      click('btn-pause-home', () => { this.closeAllModals(); this.app.goHome(); });

      // Victory
      click('btn-next-mission', () => {
        this.closeAllModals();
        const nextId = this.app.currentMission.id >= 20 ? 1 : this.app.currentMission.id + 1;
        this.app.startMission(nextId);
      });
      click('btn-victory-replay', () => { this.closeAllModals(); this.app.startMission(this.app.currentMission.id); });
      click('btn-victory-home', () => { this.closeAllModals(); this.app.goHome(); });

      // Game Over
      click('btn-retry-mission', () => {
        this.closeAllModals();
        if (this.app.isEndless) this.app.startEndless();
        else this.app.startMission(this.app.currentMission.id);
      });
      click('btn-gameover-home', () => { this.closeAllModals(); this.app.goHome(); });

      // Settings controls
      click('toggle-sfx', () => {
        global.SVZSave.data.settings.sfxEnabled = !global.SVZSave.data.settings.sfxEnabled;
        global.SVZSave.save();
        this.syncSettings();
      });
      click('toggle-music', () => {
        global.SVZSave.data.settings.musicEnabled = !global.SVZSave.data.settings.musicEnabled;
        global.SVZSave.save();
        global.SVZAudio.refreshMusic();
        this.syncSettings();
      });
      click('toggle-weather', () => {
        global.SVZSave.data.settings.weatherCycle = !global.SVZSave.data.settings.weatherCycle;
        global.SVZSave.save();
        this.syncSettings();
      });
      click('toggle-vibe', () => {
        global.SVZSave.data.settings.vibration = !global.SVZSave.data.settings.vibration;
        global.SVZSave.save();
        this.syncSettings();
      });

      const rSfx = qs('range-sfx-vol');
      if (rSfx) rSfx.addEventListener('input', () => {
        global.SVZSave.data.settings.sfxVolume = rSfx.value / 100;
        qs('val-sfx-vol').textContent = `${rSfx.value}%`;
        global.SVZSave.save();
      });
      const rMus = qs('range-music-vol');
      if (rMus) rMus.addEventListener('input', () => {
        global.SVZSave.data.settings.musicVolume = rMus.value / 100;
        qs('val-music-vol').textContent = `${rMus.value}%`;
        global.SVZSave.save();
      });
      const rSens = qs('range-sens');
      if (rSens) rSens.addEventListener('input', () => {
        const v = rSens.value / 10;
        global.SVZSave.data.settings.sensitivity = v;
        qs('val-sens').textContent = `${v.toFixed(1)}x`;
        global.SVZSave.save();
      });

      document.querySelectorAll('#quality-segment button').forEach(b => {
        b.addEventListener('click', () => {
          global.SVZAudio.click();
          const q = b.getAttribute('data-q');
          global.SVZSave.data.settings.quality = q;
          global.SVZSave.save();
          this.app.applyQuality(q);
          this.syncSettings();
        });
      });

      click('btn-reset-save', () => {
        if (confirm('Reset all mission progress, coins, skins, skills, and stats?')) {
          global.SVZSave.reset();
          this.app.player.rebuildFromSave();
          this.syncAll();
          this.showToast('Save data reset');
        }
      });
    },

    setScreen(screenId) {
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      const target = qs(screenId);
      if (target) target.classList.add('active');
    },

    openModal(id) {
      if (id === 'panel-world') this.renderWorldMap();
      if (id === 'panel-missions') this.renderMissions();
      if (id === 'panel-characters') this.renderCharacters();
      if (id === 'panel-weapons') this.renderWeapons();
      if (id === 'panel-safehouse') this.renderSafeHouse();
      if (id === 'panel-skills') this.renderSkills();
      if (id === 'panel-daily') this.renderDailyAndAchievements();
      if (id === 'panel-stats') this.renderStats();
      if (id === 'panel-cutscenes') this.renderCutscenesList();
      if (id === 'panel-shop') this.renderShop();
      if (id === 'panel-settings') this.syncSettings();
      this.syncCoins();
      const el = qs(id);
      if (el) el.classList.add('active');
    },

    closeModal(id) {
      const el = qs(id);
      if (el) el.classList.remove('active');
    },

    closeAllModals() {
      document.querySelectorAll('.modal-screen').forEach(m => m.classList.remove('active'));
    },

    hasOpenModal() {
      return !!document.querySelector('.modal-screen.active');
    },

    syncAll() {
      this.syncCoins();
      this.syncSettings();
      const save = global.SVZSave.data;
      const doneCount = Object.keys(save.completedMissions).length;
      if (qs('home-progress-val')) qs('home-progress-val').textContent = `${doneCount}/20`;
      if (qs('home-level-val')) qs('home-level-val').textContent = save.level || 1;
      const nextM = global.SVZMissions.find(m => m.id === save.unlockedMission) || global.SVZMissions[0];
      if (qs('home-next-mission-label')) qs('home-next-mission-label').textContent = `MISSION ${nextM.id}`;
      const hero = global.SVZHeroes.find(h => h.id === save.selectedHero) || global.SVZHeroes[0];
      if (qs('home-hero-tag')) qs('home-hero-tag').textContent = `HERO: ${hero.name.toUpperCase()} • ${save.unlockedHeroes.length}/10 SKINS`;

      // Notification dot for Daily Login / Unclaimed Achievements
      const hasReward = global.SVZProgression.canClaimDaily() || global.SVZProgression.countUnclaimedAchievements() > 0;
      const badge = qs('badge-rewards');
      if (badge) badge.classList.toggle('hidden', !hasReward);

      this.syncBelt();
    },

    syncBelt() {
      const c = global.SVZSave.data.consumables || {};
      if (qs('cnt-medkit')) qs('cnt-medkit').textContent = c.medkit || 0;
      if (qs('cnt-shield')) qs('cnt-shield').textContent = c.shield || 0;
      if (qs('cnt-grenade')) qs('cnt-grenade').textContent = c.grenade || 0;
    },

    syncCoins() {
      const c = global.SVZSave.data.coins || 0;
      const h = qs('home-coin-val');
      if (h) h.textContent = c;
      document.querySelectorAll('.sync-coins').forEach(el => { el.textContent = c; });
    },

    syncSettings() {
      const s = global.SVZSave.data.settings;
      const qSound = qs('btn-quick-sound');
      const qMusic = qs('btn-quick-music');
      if (qSound) {
        qSound.classList.toggle('muted', !s.sfxEnabled);
        qs('quick-sound-icon').textContent = s.sfxEnabled ? '🔊' : '🔇';
      }
      if (qMusic) qMusic.classList.toggle('muted', !s.musicEnabled);
      const tSfx = qs('toggle-sfx'), tMus = qs('toggle-music'), tVib = qs('toggle-vibe'), tWea = qs('toggle-weather');
      if (tSfx) { tSfx.textContent = s.sfxEnabled ? 'ON' : 'OFF'; tSfx.classList.toggle('on', s.sfxEnabled); }
      if (tMus) { tMus.textContent = s.musicEnabled ? 'ON' : 'OFF'; tMus.classList.toggle('on', s.musicEnabled); }
      if (tVib) { tVib.textContent = s.vibration ? 'ON' : 'OFF'; tVib.classList.toggle('on', s.vibration); }
      if (tWea) { tWea.textContent = s.weatherCycle ? 'ON' : 'OFF'; tWea.classList.toggle('on', s.weatherCycle); }

      if (qs('range-sfx-vol')) { qs('range-sfx-vol').value = Math.round(s.sfxVolume * 100); qs('val-sfx-vol').textContent = `${Math.round(s.sfxVolume * 100)}%`; }
      if (qs('range-music-vol')) { qs('range-music-vol').value = Math.round(s.musicVolume * 100); qs('val-music-vol').textContent = `${Math.round(s.musicVolume * 100)}%`; }
      if (qs('range-sens')) { qs('range-sens').value = Math.round(s.sensitivity * 10); qs('val-sens').textContent = `${s.sensitivity.toFixed(1)}x`; }
      document.querySelectorAll('#quality-segment button').forEach(b => b.classList.toggle('active', b.getAttribute('data-q') === s.quality));
    },

    renderWorldMap() {
      const grid = qs('world-regions-grid');
      if (!grid) return;
      grid.innerHTML = '';
      const save = global.SVZSave.data;
      for (const reg of global.SVZProgression.REGIONS) {
        const cleared = reg.missions.filter(id => !!save.completedMissions[String(id)]).length;
        const firstUnlocked = reg.missions.find(id => id <= save.unlockedMission) || reg.missions[0];
        const unlocked = firstUnlocked <= save.unlockedMission;
        const secFound = Object.keys(save.secretsFound).filter(k => k.startsWith(reg.id + '_')).length;

        const card = document.createElement('div');
        card.className = 'region-card';
        card.style.background = reg.bg;
        card.innerHTML = `
          <div class="region-top"><span>${reg.icon}</span><span class="region-weather">${reg.weather}</span></div>
          <div class="region-name">${reg.name}</div>
          <div class="region-desc">${reg.desc}</div>
          <div class="region-meta"><span>★ ${cleared}/${reg.missions.length} Missions</span><span>💎 ${secFound} Secrets</span></div>
          <div class="region-actions">
            <button class="card-action-btn equip btn-explore">EXPLORE</button>
            <button class="card-action-btn ${unlocked ? 'equipped' : 'buy'} btn-go" ${unlocked ? '' : 'disabled'}>${unlocked ? 'M' + firstUnlocked + ' ▶' : 'LOCKED'}</button>
          </div>
        `;
        card.querySelector('.btn-explore').addEventListener('click', () => {
          global.SVZAudio.click();
          this.closeAllModals();
          this.app.startExploreRegion(reg);
        });
        if (unlocked) {
          card.querySelector('.btn-go').addEventListener('click', () => {
            global.SVZAudio.click();
            this.closeAllModals();
            this.app.startMission(firstUnlocked);
          });
        }
        grid.appendChild(card);
      }
    },

    renderMissions() {
      const grid = qs('missions-grid');
      if (!grid) return;
      grid.innerHTML = '';
      const save = global.SVZSave.data;
      for (const m of global.SVZMissions) {
        const unlocked = m.id <= save.unlockedMission;
        const done = save.completedMissions[String(m.id)];
        const tile = document.createElement('button');
        tile.className = 'mission-tile' + (done ? ' completed' : '') + (m.boss ? ' boss' : '') + (!unlocked ? ' locked' : '');
        const stars = done ? '★'.repeat(done.stars) + '☆'.repeat(3 - done.stars) : '☆☆☆';
        tile.innerHTML = `
          ${!unlocked ? '<span class="mt-lock">🔒</span>' : ''}
          <div class="mt-top"><span class="mt-num">M${m.id}${m.boss ? ' • BOSS' : ''}</span><span class="mt-stars">${stars}</span></div>
          <div class="mt-title">${m.title}</div>
          <div class="mt-env">${global.SVZEnvs[m.env].name} • ${m.weather || 'clear'}</div>
          <div class="mt-reward">+${m.reward} ●</div>
        `;
        if (unlocked) {
          tile.addEventListener('click', () => {
            global.SVZAudio.click();
            this.closeAllModals();
            this.app.startMission(m.id);
          });
        }
        grid.appendChild(tile);
      }
    },

    renderCharacters() {
      const grid = qs('characters-grid');
      if (!grid) return;
      grid.innerHTML = '';
      const save = global.SVZSave.data;
      for (const h of global.SVZHeroes) {
        const unlocked = save.unlockedHeroes.includes(h.id);
        const selected = save.selectedHero === h.id;
        const card = document.createElement('div');
        card.className = 'item-card' + (selected ? ' selected' : '');
        const btnLabel = selected ? 'EQUIPPED' : unlocked ? 'EQUIP' : `BUY ${h.cost} ●`;
        const btnClass = selected ? 'equipped' : unlocked ? 'equip' : 'buy';
        card.innerHTML = `
          <div class="item-swatch" style="background:${h.cssColor}">${h.icon}</div>
          <div class="item-title">${h.name}</div>
          <div class="item-desc">${h.desc}</div>
          <div class="item-stats">
            <span>+${h.hpBonus} HP</span>
            <span>+${h.speedBonus.toFixed(1)} SPD</span>
            <span>+${Math.round(h.damageBonus * 100)}% DMG</span>
          </div>
          <button class="card-action-btn ${btnClass}" ${(!unlocked && save.coins < h.cost) ? 'disabled' : ''}>${btnLabel}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          global.SVZAudio.unlock();
          if (selected) return;
          if (unlocked) {
            save.selectedHero = h.id;
            global.SVZSave.save();
            global.SVZAudio.click();
          } else if (global.SVZSave.spendCoins(h.cost)) {
            save.unlockedHeroes.push(h.id);
            save.selectedHero = h.id;
            global.SVZSave.save();
            global.SVZAudio.pickup();
          }
          this.app.player.rebuildFromSave();
          this.renderCharacters();
          this.syncAll();
        });
        grid.appendChild(card);
      }
    },

    renderWeapons() {
      const invRow = qs('inventory-items-row');
      const save = global.SVZSave.data;
      if (invRow) {
        invRow.innerHTML = '';
        for (const it of CONSUMABLE_DEFS) {
          const cnt = save.consumables[it.key] || 0;
          const chip = document.createElement('div');
          chip.className = 'inv-chip';
          chip.innerHTML = `
            <div><strong>${it.icon} ${it.name} (${cnt})</strong><div style="font-size:10px;color:var(--muted)">${it.desc}</div></div>
            <button class="inv-buy-btn" ${save.coins < it.cost ? 'disabled' : ''}>+${it.cost} ●</button>
          `;
          chip.querySelector('button').addEventListener('click', () => {
            if (global.SVZSave.spendCoins(it.cost)) {
              save.consumables[it.key] = cnt + 1;
              global.SVZSave.save();
              global.SVZAudio.pickup();
              this.renderWeapons();
              this.syncAll();
            }
          });
          invRow.appendChild(chip);
        }
      }

      const grid = qs('weapons-grid');
      if (!grid) return;
      grid.innerHTML = '';
      for (const w of global.SVZWeapons.DEFS) {
        const unlocked = save.unlockedWeapons.includes(w.id);
        const selected = save.selectedWeapon === w.id;
        const lv = save.weaponLevels[w.id] || 1;
        const st = global.SVZWeapons.getStats(w.id, lv);
        const card = document.createElement('div');
        card.className = 'item-card' + (selected ? ' selected' : '');
        const btnLabel = selected ? 'EQUIPPED' : unlocked ? 'EQUIP' : `BUY ${w.cost} ●`;
        const btnClass = selected ? 'equipped' : unlocked ? 'equip' : 'buy';
        card.innerHTML = `
          <span class="rarity-pill" style="background:${RARITY_COLOR[st.rarity] || '#cbd5e1'}">${st.rarity}</span>
          <div class="item-swatch" style="background:${w.color}33; color:${w.color}">${w.icon}</div>
          <div class="item-title">${w.name} <small style="color:var(--lime-bright)">Lv.${lv}</small></div>
          <div class="item-desc">${w.desc}</div>
          <div class="item-stats">
            <span>DMG ${st.damage}</span>
            <span>MAG ${st.magSize}</span>
            ${w.freeze ? '<span>FREEZE</span>' : ''}
            ${w.splash ? '<span>SPLASH</span>' : ''}
          </div>
          <button class="card-action-btn ${btnClass}" ${(!unlocked && save.coins < w.cost) ? 'disabled' : ''}>${btnLabel}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          global.SVZAudio.unlock();
          if (selected) return;
          if (unlocked) {
            save.selectedWeapon = w.id;
            global.SVZSave.save();
            global.SVZAudio.click();
          } else if (global.SVZSave.spendCoins(w.cost)) {
            save.unlockedWeapons.push(w.id);
            save.selectedWeapon = w.id;
            global.SVZSave.save();
            global.SVZAudio.pickup();
          }
          this.app.player.setWeapon(save.selectedWeapon, true);
          this.renderWeapons();
          this.syncAll();
        });
        grid.appendChild(card);
      }
    },

    renderSafeHouse() {
      const list = qs('safehouse-list');
      if (!list) return;
      list.innerHTML = '';
      const save = global.SVZSave.data;
      for (const f of global.SVZProgression.SAFEHOUSE_FACILITIES) {
        const lv = save.safehouse[f.key] || 1;
        const cost = f.baseCost * lv;
        const maxed = lv >= f.maxLv;
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `
          <div class="shop-info">
            <div class="shop-name">${f.icon} ${f.name}</div>
            <div class="shop-sub">${f.desc}</div>
            <div class="shop-level">LEVEL ${lv} / ${f.maxLv}</div>
          </div>
          <button class="shop-buy-btn" ${(maxed || save.coins < cost) ? 'disabled' : ''}>${maxed ? 'MAXED' : `${cost} ●`}</button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          if (!maxed && global.SVZSave.spendCoins(cost)) {
            save.safehouse[f.key] = lv + 1;
            global.SVZSave.save();
            global.SVZAudio.levelUp();
            this.app.player.rebuildFromSave();
            this.renderSafeHouse();
            this.syncAll();
          }
        });
        list.appendChild(row);
      }
    },

    renderSkills() {
      const grid = qs('skills-grid');
      if (!grid) return;
      grid.innerHTML = '';
      const save = global.SVZSave.data;
      if (qs('skill-points-val')) qs('skill-points-val').textContent = save.skillPoints || 0;
      for (const sk of global.SVZProgression.SKILL_TREE) {
        const unlocked = !!save.skills[sk.id];
        const reqMet = !sk.req || !!save.skills[sk.req];
        const canBuy = !unlocked && reqMet && (save.skillPoints || 0) >= sk.cost;
        const card = document.createElement('div');
        card.className = 'skill-card' + (unlocked ? ' unlocked' : '');
        card.innerHTML = `
          <div class="skill-branch">${sk.branch}</div>
          <div class="item-title">${sk.icon} ${sk.name}</div>
          <div class="item-desc">${sk.desc}</div>
          <button class="card-action-btn ${unlocked ? 'equipped' : canBuy ? 'buy' : 'equip'}" ${canBuy ? '' : 'disabled'}>
            ${unlocked ? 'UNLOCKED' : !reqMet ? 'LOCKED' : `UNLOCK (${sk.cost} SP)`}
          </button>
        `;
        if (canBuy) {
          card.querySelector('button').addEventListener('click', () => {
            if (global.SVZProgression.unlockSkill(sk.id)) {
              global.SVZAudio.levelUp();
              this.app.player.rebuildFromSave();
              this.renderSkills();
              this.syncAll();
            }
          });
        }
        grid.appendChild(card);
      }
    },

    renderDailyAndAchievements() {
      const dailyWrap = qs('daily-calendar-wrap');
      const achWrap = qs('achievements-list-wrap');
      qs('tab-daily-btn').classList.toggle('active', this.rewardTab === 'daily');
      qs('tab-ach-btn').classList.toggle('active', this.rewardTab === 'ach');
      dailyWrap.classList.toggle('hidden', this.rewardTab !== 'daily');
      achWrap.classList.toggle('hidden', this.rewardTab !== 'ach');

      const save = global.SVZSave.data;
      const canClaim = global.SVZProgression.canClaimDaily();
      const nextDay = (save.daily.streak % 7) + 1;

      dailyWrap.innerHTML = '';
      for (const r of global.SVZProgression.DAILY_REWARDS) {
        const claimed = !canClaim ? r.day <= save.daily.streak : r.day < nextDay;
        const isToday = canClaim && r.day === nextDay;
        const card = document.createElement('div');
        card.className = 'day-card' + (claimed ? ' claimed' : '') + (isToday ? ' today' : '');
        card.innerHTML = `
          <div style="font-size:11px;font-weight:900;color:var(--cyan)">DAY ${r.day}</div>
          <div style="font-size:24px">${isToday ? '🎁' : claimed ? '✅' : '●'}</div>
          <div style="font-size:11px;font-weight:800">${r.label}</div>
          ${isToday ? '<button class="inv-buy-btn" style="margin-top:4px">CLAIM</button>' : ''}
        `;
        if (isToday) {
          card.querySelector('button').addEventListener('click', () => {
            const res = global.SVZProgression.claimDaily();
            if (res) {
              global.SVZAudio.levelUp();
              this.showToast(`Day ${res.streak}: ${res.reward.label}!`);
              this.renderDailyAndAchievements();
              this.syncAll();
            }
          });
        }
        dailyWrap.appendChild(card);
      }

      achWrap.innerHTML = '';
      for (const a of global.SVZProgression.ACHIEVEMENTS) {
        const done = a.check(save);
        const claimed = !!save.achievementsClaimed[a.id];
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `
          <div class="shop-info">
            <div class="shop-name">${a.icon} ${a.title}</div>
            <div class="shop-sub">${a.desc}</div>
            <div class="shop-level">${claimed ? 'CLAIMED' : done ? 'READY TO CLAIM!' : 'IN PROGRESS'}</div>
          </div>
          <button class="shop-buy-btn" ${(!done || claimed) ? 'disabled' : ''}>${claimed ? 'DONE' : `+${a.reward} ●`}</button>
        `;
        if (done && !claimed) {
          row.querySelector('button').addEventListener('click', () => {
            if (global.SVZProgression.claimAchievement(a.id)) {
              global.SVZAudio.levelUp();
              this.renderDailyAndAchievements();
              this.syncAll();
            }
          });
        }
        achWrap.appendChild(row);
      }
    },

    renderStats() {
      const save = global.SVZSave.data;
      const st = save.stats;
      const needXp = global.SVZSave.xpForNextLevel();
      if (qs('stats-level-val')) qs('stats-level-val').textContent = save.level || 1;
      if (qs('stats-xp-text')) qs('stats-xp-text').textContent = `${save.xp || 0} / ${needXp}`;
      if (qs('stats-xp-fill')) qs('stats-xp-fill').style.width = `${Math.min(100, ((save.xp || 0) / needXp) * 100)}%`;
      const mins = Math.floor((st.playTimeSec || 0) / 60);
      const grid = qs('stats-grid');
      if (!grid) return;
      const items = [
        ['TOTAL KILLS', st.totalKills || 0],
        ['BOSSES KO', st.bossesDefeated || 0],
        ['MISSIONS CLEAR', `${st.missionsCleared || 0}/20`],
        ['BEST ENDLESS', `W${st.bestEndlessWave || 0}`],
        ['ENDLESS KILLS', st.bestEndlessKills || 0],
        ['SECRET RELICS', st.secretsCount || 0],
        ['ROADKILLS', st.roadkills || 0],
        ['SKINS OWNED', `${save.unlockedHeroes.length}/10`],
        ['DAILY STREAK', `${save.daily.streak || 0}d`],
        ['COINS EARNED', st.coinsEarned || 0],
        ['ACHIEVEMENTS', `${Object.keys(save.achievementsClaimed).length}/12`],
        ['PLAY TIME', `${mins}m`]
      ];
      grid.innerHTML = items.map(([k, v]) => `<div class="stat-tile"><span>${k}</span><strong>${v}</strong></div>`).join('');
    },

    renderCutscenesList() {
      const list = qs('cutscenes-list');
      if (!list) return;
      list.innerHTML = '';
      for (const [id, cs] of Object.entries(global.SVZCutscenes.LIST)) {
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `
          <div class="shop-info"><div class="shop-name">🎬 ${cs.title}</div><div class="shop-sub">${cs.slides.length} panels</div></div>
          <button class="shop-buy-btn">WATCH</button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          this.closeAllModals();
          global.SVZCutscenes.play(id, null, true);
        });
        list.appendChild(row);
      }
    },

    renderShop() {
      const list = qs('shop-grid');
      if (!list) return;
      list.innerHTML = '';
      const save = global.SVZSave.data;
      for (const u of UPGRADE_DEFS) {
        const lv = save.upgrades[u.key] || 1;
        const cost = u.baseCost * lv;
        const maxed = lv >= u.maxLv;
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `
          <div class="shop-info">
            <div class="shop-name">${u.icon} ${u.name}</div>
            <div class="shop-sub">${u.desc}</div>
            <div class="shop-level">LEVEL ${lv} / ${u.maxLv}</div>
          </div>
          <button class="shop-buy-btn" ${(maxed || save.coins < cost) ? 'disabled' : ''}>${maxed ? 'MAXED' : `${cost} ●`}</button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          if (!maxed && global.SVZSave.spendCoins(cost)) {
            save.upgrades[u.key] = lv + 1;
            global.SVZSave.save();
            global.SVZAudio.pickup();
            this.app.player.rebuildFromSave();
            this.renderShop();
            this.syncAll();
          }
        });
        list.appendChild(row);
      }
      for (const wId of save.unlockedWeapons) {
        const lv = save.weaponLevels[wId] || 1;
        const st = global.SVZWeapons.getStats(wId, lv);
        const maxed = lv >= 8;
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `
          <div class="shop-info">
            <div class="shop-name">${st.icon} ${st.name} Upgrade</div>
            <div class="shop-sub">DMG ${st.damage} • MAG ${st.magSize} • Faster Reload</div>
            <div class="shop-level">LEVEL ${lv} / 8</div>
          </div>
          <button class="shop-buy-btn" ${(maxed || save.coins < st.upgradeCost) ? 'disabled' : ''}>${maxed ? 'MAXED' : `${st.upgradeCost} ●`}</button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          if (!maxed && global.SVZSave.spendCoins(st.upgradeCost)) {
            save.weaponLevels[wId] = lv + 1;
            global.SVZSave.save();
            global.SVZAudio.pickup();
            this.app.player.setWeapon(save.selectedWeapon, true);
            this.renderShop();
            this.syncAll();
          }
        });
        list.appendChild(row);
      }
    },

    updateHUD(state) {
      const { player, mission, wave, totalWaves, enemiesLeft, missionCoins, objText, objPct, boss, isEndless, showVehicleBtn, driving } = state;
      const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
      qs('hud-hp-fill').style.width = `${hpPct}%`;
      qs('hud-hp-text').textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
      qs('hud-st-fill').style.width = `${Math.max(0, Math.min(100, (player.stamina / player.maxStamina) * 100))}%`;
      qs('hud-wave-chip').textContent = isEndless ? `WAVE ${wave}` : `WAVE ${Math.min(wave, totalWaves)}/${totalWaves}`;
      qs('hud-enemy-count').textContent = enemiesLeft;
      qs('hud-mission-coins').textContent = missionCoins;
      qs('hud-mission-title').textContent = isEndless ? 'ENDLESS SURVIVAL' : (mission.id === 0 ? `EXPLORE: ${mission.title.toUpperCase()}` : `M${mission.id}: ${mission.title.toUpperCase()}`);
      qs('hud-objective').textContent = objText;
      qs('hud-obj-fill').style.width = `${Math.min(100, Math.max(0, objPct))}%`;

      const wst = player.getWeaponStats();
      qs('hud-weapon-name').textContent = driving ? 'RESCUE ROVER' : wst.name.toUpperCase();
      qs('hud-ammo').textContent = driving ? 'TURBO READY' : `${player.getAmmo()} / ${wst.magSize}`;
      qs('hud-reload-hint').classList.toggle('hidden', driving || player.reloadTimer <= 0);

      const vBtn = qs('btn-vehicle');
      if (vBtn) {
        vBtn.classList.toggle('hidden', !showVehicleBtn && !driving);
        qs('vehicle-btn-lbl').textContent = driving ? 'EXIT' : 'DRIVE';
      }

      const bWrap = qs('boss-bar-wrap');
      if (boss && !boss.dying) {
        bWrap.classList.remove('hidden');
        qs('boss-name').textContent = boss.bossName || 'BOSS ZOMBIE';
        qs('boss-hp-num').textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
        qs('boss-bar-fill').style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
      } else {
        bWrap.classList.add('hidden');
      }
      this.syncBelt();
    },

    drawMinimap(playerPos, playerYaw, zombies, objectives, secrets, companions, roverPos, arenaHalf) {
      const c = qs('minimap-canvas');
      if (!c) return;
      const ctx = c.getContext('2d');
      const w = c.width, h = c.height, r = w / 2;
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.beginPath();
      ctx.arc(r, r, r - 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 22, 38, 0.88)';
      ctx.fill();
      ctx.clip();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(r, r, r * 0.5, 0, Math.PI * 2); ctx.stroke();

      const radarBoost = 1 + ((global.SVZSave.data.safehouse.radar || 1) - 1) * 0.1;
      const scale = ((r - 6) / (arenaHalf || 20)) * 1.15 / Math.min(1.4, radarBoost);
      const toMap = (x, z) => [r + (x - playerPos.x) * scale, r + (z - playerPos.z) * scale];

      // Secret relics (purple diamond ping)
      for (const s of (secrets || [])) {
        if (s.found) continue;
        const [mx, my] = toMap(s.pos.x, s.pos.z);
        ctx.fillStyle = '#e879f9';
        ctx.beginPath(); ctx.arc(mx, my, 3.6, 0, Math.PI * 2); ctx.fill();
      }

      // Rover vehicle (amber square)
      if (roverPos) {
        const [vx, vy] = toMap(roverPos.x, roverPos.z);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(vx - 3.5, vy - 3.5, 7, 7);
      }

      // Friendly companions (bright green)
      for (const ally of (companions || [])) {
        const [ax, ay] = toMap(ally.pos.x, ally.pos.z);
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.arc(ax, ay, 3, 0, Math.PI * 2); ctx.fill();
      }

      // Mission objectives + edge navigation pointer!
      let nearestObj = null;
      let nearestDist = Infinity;
      for (const o of (objectives || [])) {
        if (o.done) continue;
        const [mx, my] = toMap(o.pos.x, o.pos.z);
        ctx.fillStyle = o.kind === 'escape' ? '#4ade80' : '#fde047';
        ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, Math.PI * 2); ctx.fill();
        const d = Math.hypot(o.pos.x - playerPos.x, o.pos.z - playerPos.z);
        if (d < nearestDist) { nearestDist = d; nearestObj = o; }
      }
      if (nearestObj) {
        const ang = Math.atan2(nearestObj.pos.z - playerPos.z, nearestObj.pos.x - playerPos.x);
        const px = r + Math.cos(ang) * (r - 8);
        const py = r + Math.sin(ang) * (r - 8);
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
      }

      // Zombies
      for (const z of zombies) {
        if (z.dying) continue;
        const [mx, my] = toMap(z.pos.x, z.pos.z);
        ctx.fillStyle = z.isBoss ? '#ef4444' : '#a3e635';
        ctx.beginPath(); ctx.arc(mx, my, z.isBoss ? 5 : 2.6, 0, Math.PI * 2); ctx.fill();
      }

      // Player center arrow
      ctx.translate(r, r);
      ctx.rotate(-playerYaw);
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },

    flash(type) {
      const el = qs(type === 'heal' ? 'heal-flash' : type === 'freeze' ? 'freeze-flash' : 'damage-flash');
      if (!el) return;
      el.style.opacity = '0.9';
      setTimeout(() => { el.style.opacity = '0'; }, 130);
    },

    popup(text, color = '#fde047', screenX = null, screenY = null) {
      const wrap = qs('floating-popups');
      if (!wrap) return;
      const el = document.createElement('div');
      el.className = 'comic-popup';
      el.textContent = text;
      el.style.color = color;
      el.style.left = `${screenX !== null ? screenX : (window.innerWidth * (0.42 + Math.random() * 0.16))}px`;
      el.style.top = `${screenY !== null ? screenY : (window.innerHeight * (0.34 + Math.random() * 0.12))}px`;
      wrap.appendChild(el);
      setTimeout(() => el.remove(), 820);
    },

    showToast(text, duration = 2200) {
      const t = qs('mission-toast');
      if (!t) return;
      t.textContent = text;
      t.classList.remove('hidden');
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => t.classList.add('hidden'), duration);
    },

    showVictory(mission, reward, kills, timeSec, stars, unlockNote) {
      qs('victory-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      qs('victory-mission-name').textContent = `Mission ${mission.id}: ${mission.title}`;
      qs('victory-coins').textContent = `+${reward} ●`;
      qs('victory-kills').textContent = kills;
      const mins = Math.floor(timeSec / 60);
      const secs = Math.floor(timeSec % 60);
      qs('victory-time').textContent = `${mins}:${String(secs).padStart(2, '0')}`;
      const ub = qs('victory-unlock-banner');
      if (unlockNote) { ub.textContent = unlockNote; ub.classList.remove('hidden'); }
      else { ub.classList.add('hidden'); }
      qs('btn-next-mission').textContent = mission.id >= 20 ? 'PLAY AGAIN ▶' : 'NEXT MISSION ▶';
      qs('victory-screen').classList.add('active');
    },

    showGameOver(reason, kills, earnedCoins) {
      qs('gameover-reason').textContent = reason;
      qs('gameover-kills').textContent = kills;
      qs('gameover-coins').textContent = `+${earnedCoins} ●`;
      qs('gameover-screen').classList.add('active');
    }
  };

  global.SVZUI = UI;
})(window);
