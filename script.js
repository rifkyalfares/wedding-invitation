(() => {
  const scrollViewport = document.getElementById('scrollViewport');
  const stage = document.getElementById('stage');
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const dots = Array.from(document.querySelectorAll('.slide-dot'));
  const btnOpenInvitation = document.getElementById('btnOpenInvitation');
  const btnBackToTop = document.getElementById('btnBackToTop');
  const btnPrevScene = document.getElementById('btnPrevScene');
  const btnNextScene = document.getElementById('btnNextScene');
  const btnSaveCalendar = document.getElementById('btnSaveCalendar');
  const btnAutoTour = document.getElementById('btnAutoTour');
  const btnToggleMusic = document.getElementById('btnToggleMusic');
  const toastEl = document.getElementById('toast');

  let currentSceneIndex = 0;
  let leaveTimer = null;
  let toastTimer = null;
  let toastHideTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    requestAnimationFrame(() => {
      toastEl.classList.add('is-open');
    });
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-open');
      toastHideTimer = setTimeout(() => {
        toastEl.hidden = true;
      }, 180);
    }, 2800);
  }

  /* -----------------------------------------------------
   * Personalized Guest Name via ?to=
   * --------------------------------------------------- */
  const params = new URLSearchParams(window.location.search);
  const toGuest = params.get('to');
  if (toGuest && toGuest.trim()) {
    const guestGreeting = document.getElementById('guestGreeting');
    const guestName = document.getElementById('guestName');
    if (guestGreeting && guestName) {
      guestName.textContent = toGuest.trim();
      guestGreeting.hidden = false;
    }
  }

  /* -----------------------------------------------------
   * No-Scroll Scene Deck & Veiled Crossfade Transitions
   * --------------------------------------------------- */
  function updateControlsState(index) {
    dots.forEach((dot, i) => {
      const active = i === index;
      dot.classList.toggle('is-active', active);
      if (active) {
        dot.setAttribute('aria-current', 'step');
      } else {
        dot.removeAttribute('aria-current');
      }
    });
    if (btnPrevScene) btnPrevScene.disabled = index === 0;
    if (btnNextScene) btnNextScene.disabled = index === scenes.length - 1;
  }

  function goToScene(idOrIndex, { immediate = false } = {}) {
    const target =
      typeof idOrIndex === 'number'
        ? scenes[idOrIndex]
        : document.getElementById(idOrIndex);
    if (!target) return;

    const nextIndex = scenes.indexOf(target);
    if (nextIndex === -1) return;

    if (!immediate && nextIndex === currentSceneIndex && target.classList.contains('is-active')) {
      return;
    }

    const prevScene = scenes[currentSceneIndex];
    const direction = nextIndex >= currentSceneIndex ? 'forward' : 'backward';
    if (stage) {
      stage.dataset.direction = direction;
    }

    clearTimeout(leaveTimer);
    scenes.forEach((scene) => {
      if (scene !== target) {
        scene.classList.remove('is-active', 'is-inview', 'is-leaving');
      }
    });

    if (!immediate && prevScene && prevScene !== target) {
      prevScene.classList.add('is-leaving');
      leaveTimer = setTimeout(() => {
        prevScene.classList.remove('is-leaving');
      }, 920);
    }

    currentSceneIndex = nextIndex;
    updateControlsState(nextIndex);

    target.scrollTop = 0;
    target.classList.add('is-inview', 'is-active');
    requestAnimationFrame(() => {
      target.classList.add('is-visible');
    });
  }

  // Initialize deck at Scene 1 (#cover) with authored entrance
  if (scenes[0]) {
    updateControlsState(0);
    scenes[0].classList.add('is-inview', 'is-active');
    requestAnimationFrame(() => {
      scenes[0].classList.add('is-visible');
    });
  }

  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('is-tab-hidden', document.hidden);
  });

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      stopAutoTour();
      goToScene(dot.dataset.target);
    });
  });

  if (btnPrevScene) {
    btnPrevScene.addEventListener('click', () => {
      stopAutoTour();
      if (currentSceneIndex > 0) {
        goToScene(currentSceneIndex - 1);
      }
    });
  }

  if (btnNextScene) {
    btnNextScene.addEventListener('click', () => {
      stopAutoTour();
      if (currentSceneIndex < scenes.length - 1) {
        goToScene(currentSceneIndex + 1);
      }
    });
  }

  if (btnOpenInvitation) {
    btnOpenInvitation.addEventListener('click', () => {
      if (!musicPlaying && !userMutedMusic) {
        startMusic();
      }
      goToScene('akad');
    });
  }

  if (btnBackToTop) {
    btnBackToTop.addEventListener('click', () => {
      stopAutoTour();
      goToScene('cover');
    });
  }

  /* -----------------------------------------------------
   * Native Scroll-Sensor, Wheel, Swipe & Keyboard Navigation
   * --------------------------------------------------- */
  let navLockUntil = 0;

  function stepSceneByDelta(directionDelta) {
    const now = Date.now();
    if (now < navLockUntil) return;
    navLockUntil = now + 1000;

    stopAutoTour();
    if (directionDelta > 0 && currentSceneIndex < scenes.length - 1) {
      goToScene(currentSceneIndex + 1);
    } else if (directionDelta < 0 && currentSceneIndex > 0) {
      goToScene(currentSceneIndex - 1);
    }
  }

  if (scrollViewport) {
    const REST_SCROLL_TOP = 500;
    let isResettingScroll = false;

    const recenterScroll = () => {
      isResettingScroll = true;
      scrollViewport.scrollTop = REST_SCROLL_TOP;
      requestAnimationFrame(() => {
        isResettingScroll = false;
      });
    };

    recenterScroll();

    scrollViewport.addEventListener(
      'scroll',
      () => {
        if (isResettingScroll) return;
        const delta = scrollViewport.scrollTop - REST_SCROLL_TOP;
        if (Math.abs(delta) < 6) return;
        recenterScroll();
        stepSceneByDelta(delta);
      },
      { passive: true }
    );
  }

  function canSceneScrollVertically(deltaY) {
    const activeScene = scenes[currentSceneIndex];
    if (!activeScene) return false;
    const maxScroll = activeScene.scrollHeight - activeScene.clientHeight;
    if (maxScroll <= 2) return false;
    const style = window.getComputedStyle(activeScene);
    if (style.overflowY !== 'auto' && style.overflowY !== 'scroll') return false;
    if (deltaY > 0 && activeScene.scrollTop < maxScroll - 2) return true;
    if (deltaY < 0 && activeScene.scrollTop > 2) return true;
    return false;
  }

  let wheelSum = 0;
  let wheelResetTimer = null;

  window.addEventListener(
    'wheel',
    (e) => {
      const unitScale = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? window.innerHeight : 1;
      const dy = e.deltaY * unitScale;
      if (dy === 0) return;

      if (canSceneScrollVertically(dy)) {
        wheelSum = 0;
        return;
      }

      e.preventDefault();

      const now = Date.now();
      if (now < navLockUntil) {
        wheelSum = 0;
        return;
      }

      // Reset accumulator if wheel direction reverses or pauses briefly
      if ((wheelSum > 0 && dy < 0) || (wheelSum < 0 && dy > 0)) {
        wheelSum = 0;
      }
      wheelSum += dy;
      clearTimeout(wheelResetTimer);
      wheelResetTimer = setTimeout(() => {
        wheelSum = 0;
      }, 180);

      if (Math.abs(wheelSum) >= 16) {
        const directionDelta = wheelSum;
        wheelSum = 0;
        stepSceneByDelta(directionDelta);
      }
    },
    { capture: true, passive: false }
  );

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartScrollTop = 0;

  window.addEventListener(
    'touchstart',
    (e) => {
      stopAutoTour();
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        const activeScene = scenes[currentSceneIndex];
        touchStartScrollTop = activeScene ? activeScene.scrollTop : 0;
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dy) < 42 || Math.abs(dy) < Math.abs(dx) * 1.15) return;

      const activeScene = scenes[currentSceneIndex];
      if (activeScene && Math.abs(activeScene.scrollTop - touchStartScrollTop) > 4) {
        return;
      }
      if (canSceneScrollVertically(-dy)) {
        return;
      }

      stepSceneByDelta(-dy); // swipe up => next (positive)
    },
    { passive: true }
  );

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      stopAutoTour();
      if (currentSceneIndex < scenes.length - 1) goToScene(currentSceneIndex + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      stopAutoTour();
      if (currentSceneIndex > 0) goToScene(currentSceneIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      stopAutoTour();
      goToScene(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      stopAutoTour();
      goToScene(scenes.length - 1);
    }
  });

  /* -----------------------------------------------------
   * Gentle Synthesized Romantic Piano Loop (Web Audio API)
   * --------------------------------------------------- */
  let audioCtx = null;
  let musicTimer = null;
  let musicPlaying = false;
  let userMutedMusic = false;
  let chordStep = 0;

  // Warm C - G - Am - F arpeggiated progression
  const CHORD_NOTES = [
    [261.63, 329.63, 392.0, 523.25], // C major
    [196.0, 293.66, 392.0, 493.88],  // G major
    [220.0, 329.63, 440.0, 523.25],  // A minor
    [174.61, 261.63, 349.23, 440.0], // F major
  ];

  function playSoftNote(freq, startTime, duration = 1.4, peak = 0.032) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peak, startTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  function scheduleBar() {
    if (!audioCtx || !musicPlaying) return;
    const chord = CHORD_NOTES[chordStep % CHORD_NOTES.length];
    const now = audioCtx.currentTime;
    chord.forEach((freq, idx) => {
      playSoftNote(freq, now + idx * 0.38, 1.85, idx === 0 ? 0.03 : 0.022);
    });
    chordStep += 1;
  }

  function updateMusicButton() {
    if (!btnToggleMusic) return;
    btnToggleMusic.setAttribute('aria-pressed', String(musicPlaying));
    btnToggleMusic.title = musicPlaying ? 'Jeda Musik' : 'Musik Latar';
  }

  function startMusic() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast('Browser tidak mendukung audio latar.');
      return;
    }
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (musicPlaying) return;
    musicPlaying = true;
    userMutedMusic = false;
    updateMusicButton();
    scheduleBar();
    musicTimer = setInterval(scheduleBar, 2200);
  }

  function stopMusic(manual = false) {
    musicPlaying = false;
    if (manual) userMutedMusic = true;
    clearInterval(musicTimer);
    musicTimer = null;
    updateMusicButton();
  }

  if (btnToggleMusic) {
    btnToggleMusic.addEventListener('click', () => {
      if (musicPlaying) {
        stopMusic(true);
      } else {
        startMusic();
      }
    });
  }

  /* -----------------------------------------------------
   * Auto-Play Tour Mode (recreates video flow)
   * --------------------------------------------------- */
  let autoTourTimer = null;
  let autoTourActive = false;

  function updateAutoTourButton() {
    if (!btnAutoTour) return;
    btnAutoTour.setAttribute('aria-pressed', String(autoTourActive));
    const playIcon = btnAutoTour.querySelector('.icon-play');
    const pauseIcon = btnAutoTour.querySelector('.icon-pause');
    if (playIcon && pauseIcon) {
      playIcon.hidden = autoTourActive;
      pauseIcon.hidden = !autoTourActive;
    }
  }

  function stopAutoTour() {
    if (!autoTourActive) return;
    autoTourActive = false;
    clearInterval(autoTourTimer);
    autoTourTimer = null;
    updateAutoTourButton();
  }

  function startAutoTour() {
    autoTourActive = true;
    updateAutoTourButton();
    if (!musicPlaying && !userMutedMusic) {
      startMusic();
    }
    autoTourTimer = setInterval(() => {
      const nextIndex = (currentSceneIndex + 1) % scenes.length;
      goToScene(nextIndex);
    }, 7500);
  }

  if (btnAutoTour) {
    btnAutoTour.addEventListener('click', () => {
      if (autoTourActive) {
        stopAutoTour();
      } else {
        startAutoTour();
      }
    });
  }

  /* -----------------------------------------------------
   * Save Calendar (.ics download)
   * --------------------------------------------------- */
  if (btnSaveCalendar) {
    btnSaveCalendar.addEventListener('click', () => {
      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Eko & Ayu Wedding//ID',
        'BEGIN:VEVENT',
        'UID:eko-ayu-20270101@undangan.local',
        'DTSTAMP:20261214T000000Z',
        'DTSTART:20270101T010000Z',
        'DTEND:20270101T070000Z',
        'SUMMARY:Pernikahan Eko & Ayu',
        'DESCRIPTION:Akad Nikah (08.00 WIB) & Resepsi Pernikahan (10.00 WIB) - Eko Haryanto & Sri Tuti Rahayu',
        'LOCATION:Blok Kartadara RT/RW 068/012, Kel. Cigadung, Kec. Subang, Kab. Subang',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Pernikahan-Eko-Ayu.ics';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Jadwal acara siap disimpan ke kalender.');
    });
  }

  /* -----------------------------------------------------
   * Copy Bank Account Number (Transfer Kado)
   * --------------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  document.querySelectorAll('.btn-copy-rek').forEach((btn) => {
    let resetTimer = null;
    btn.addEventListener('click', () => {
      const rek = btn.dataset.rek;
      const bank = btn.dataset.bank || 'Rekening';
      if (!rek) return;
      copyText(rek)
        .then(() => {
          const label = btn.querySelector('span');
          if (label) label.textContent = 'Tersalin';
          btn.classList.add('is-copied');
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            if (label) label.textContent = 'Salin No. Rek';
            btn.classList.remove('is-copied');
          }, 1800);
          showToast(`Nomor rekening ${bank} berhasil disalin.`);
        })
        .catch(() => {
          showToast('Gagal menyalin nomor rekening.');
        });
    });
  });
})();
