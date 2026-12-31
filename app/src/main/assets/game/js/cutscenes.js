/* Stickman vs Zombies — Cinematic Story Cutscenes (Yuv Studios) */
(function (global) {
  const CUTSCENES = {
    intro: {
      title: 'PROLOGUE: THE OUTBREAK',
      slides: [
        { speaker: 'NARRATOR', icon: '🌍', color: '#38bdf8', text: 'A bright peaceful valley fell under a silly green zombie storm overnight!' },
        { speaker: 'HERO', icon: '🥷', color: '#22d3ee', text: 'Relax everyone — grab a blaster, fire up the Rover, and let us save every region!' },
        { speaker: 'SURVIVOR', icon: '🤝', color: '#a3e635', text: 'Check the World Map, upgrade your Safe House, and hunt down all 4 Bosses!' }
      ]
    },
    m5_warden: {
      title: 'BOSS APPROACH: SCHOOL WARDEN',
      slides: [
        { speaker: 'RADIO', icon: '📡', color: '#f59e0b', text: 'Warning! Heavy footsteps detected inside the Abandoned School yard!' },
        { speaker: 'IRON WARDEN', icon: '🛡', color: '#fb7185', text: 'GRRROOOAAR! Nobody takes my shiny gold keys!' }
      ]
    },
    m10_giant: {
      title: 'BOSS APPROACH: GIANT ZOMBIE',
      slides: [
        { speaker: 'HERO', icon: '⚡', color: '#22d3ee', text: 'Wait... why is the ground shaking like a giant trampoline?!' },
        { speaker: 'GIANT ZOMBIE', icon: '👹', color: '#a3e635', text: 'STOMP! TIME FOR A MEGA SHOCKWAVE!' }
      ]
    },
    m15_golem: {
      title: 'BOSS APPROACH: SAND GOLEM',
      slides: [
        { speaker: 'COMPANION', icon: '🏜', color: '#f59e0b', text: 'That canyon dust storm just stood up and grew horns!' },
        { speaker: 'SAND GOLEM', icon: '🗿', color: '#fb923c', text: 'NONE SHALL CROSS SCORCHED DUNES!' }
      ]
    },
    m19_king: {
      title: 'FINAL BOSS: ZOMBIE KING',
      slides: [
        { speaker: 'ZOMBIE KING', icon: '👑', color: '#c084fc', text: 'You cleared my valley, city, and dunes... now face my ROYAL CROWN!' },
        { speaker: 'HERO', icon: '🔥', color: '#fde047', text: 'Final showdown starts right now. All squads, move in!' }
      ]
    },
    m20_finale: {
      title: 'VICTORY: LEGEND OF YUVRAJ',
      slides: [
        { speaker: 'NARRATOR', icon: '🎉', color: '#a3e635', text: 'Against every wave and titan boss, the stickman heroes saved the entire world!' },
        { speaker: 'YUVRAJ STUDIOS', icon: '★', color: '#fde047', text: 'Thank you for playing Stickman vs Zombies! Try Endless Mode to beat your high score!' }
      ]
    }
  };

  let active = null;
  let slideIdx = 0;
  let onDoneCb = null;
  let typeTimer = null;

  function qs(id) { return document.getElementById(id); }

  const Cutscenes = {
    LIST: CUTSCENES,

    isActive() {
      return !!active;
    },

    play(id, onDone, force = false) {
      const def = CUTSCENES[id];
      if (!def) { if (onDone) onDone(); return; }
      if (!force && global.SVZSave.data.cutscenesSeen[id]) {
        if (onDone) onDone();
        return;
      }
      global.SVZSave.data.cutscenesSeen[id] = true;
      global.SVZSave.save();

      active = def;
      slideIdx = 0;
      onDoneCb = onDone || null;
      const overlay = qs('cutscene-overlay');
      if (!overlay) { if (onDone) onDone(); return; }
      overlay.classList.add('active');
      this.renderSlide();
    },

    renderSlide() {
      if (!active) return;
      const s = active.slides[slideIdx];
      qs('cs-title').textContent = active.title;
      qs('cs-portrait').textContent = s.icon;
      qs('cs-portrait').style.borderColor = s.color;
      qs('cs-speaker').textContent = s.speaker;
      qs('cs-speaker').style.color = s.color;
      qs('cs-step').textContent = `${slideIdx + 1} / ${active.slides.length}`;
      qs('cs-next-btn').textContent = (slideIdx >= active.slides.length - 1) ? 'START ▶' : 'NEXT ▶';

      const textEl = qs('cs-text');
      textEl.textContent = '';
      if (typeTimer) clearInterval(typeTimer);
      let i = 0;
      typeTimer = setInterval(() => {
        i++;
        textEl.textContent = s.text.slice(0, i);
        if (i >= s.text.length) {
          clearInterval(typeTimer);
          typeTimer = null;
        }
      }, 18);
    },

    next() {
      if (!active) return;
      global.SVZAudio.click();
      if (typeTimer) {
        clearInterval(typeTimer);
        typeTimer = null;
        qs('cs-text').textContent = active.slides[slideIdx].text;
        return;
      }
      if (slideIdx < active.slides.length - 1) {
        slideIdx++;
        this.renderSlide();
      } else {
        this.finish();
      }
    },

    finish() {
      if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
      active = null;
      const overlay = qs('cutscene-overlay');
      if (overlay) overlay.classList.remove('active');
      const cb = onDoneCb;
      onDoneCb = null;
      if (cb) cb();
    }
  };

  global.SVZCutscenes = Cutscenes;
})(window);
