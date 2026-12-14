(() => {
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const dots = Array.from(document.querySelectorAll('.slide-dot'));
  const btnOpenInvitation = document.getElementById('btnOpenInvitation');
  const btnBackToTop = document.getElementById('btnBackToTop');
  const btnSaveCalendar = document.getElementById('btnSaveCalendar');
  const btnAutoTour = document.getElementById('btnAutoTour');
  const btnToggleMusic = document.getElementById('btnToggleMusic');
  const toastEl = document.getElementById('toast');

  let currentSceneIndex = 0;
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
   * Entrance Reveal & Active Slide Dot Tracking
   * --------------------------------------------------- */
  function setActiveDot(index) {
    currentSceneIndex = index;
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index);
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-inview', entry.isIntersecting);
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            const idx = scenes.indexOf(entry.target);
            if (idx !== -1 && entry.intersectionRatio >= 0.45) {
              setActiveDot(idx);
            }
          }
        });
      },
      { threshold: [0.05, 0.48] }
    );

    scenes.forEach((scene) => observer.observe(scene));
  } else {
    scenes.forEach((scene) => {
      scene.classList.add('is-visible', 'is-inview');
    });
  }

  // Trigger the authored cover arch entrance after first paint
  if (scenes[0]) {
    scenes[0].classList.add('is-inview');
    requestAnimationFrame(() => {
      scenes[0].classList.add('is-visible');
    });
  }

  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('is-tab-hidden', document.hidden);
  });

  function scrollToScene(idOrIndex) {
    const target =
      typeof idOrIndex === 'number'
        ? scenes[idOrIndex]
        : document.getElementById(idOrIndex);
    if (target) {
      const idx = scenes.indexOf(target);
      if (idx !== -1) setActiveDot(idx);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      stopAutoTour();
      scrollToScene(dot.dataset.target);
    });
  });

  if (btnOpenInvitation) {
    btnOpenInvitation.addEventListener('click', () => {
      if (!musicPlaying && !userMutedMusic) {
        startMusic();
      }
      scrollToScene('akad');
    });
  }

  if (btnBackToTop) {
    btnBackToTop.addEventListener('click', () => {
      stopAutoTour();
      scrollToScene('cover');
    });
  }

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
      scrollToScene(nextIndex);
    }, 6500);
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

  // Pause auto-tour immediately on manual wheel or touch interaction
  ['wheel', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, () => stopAutoTour(), { passive: true });
  });

  /* -----------------------------------------------------
   * Save Calendar (.ics download)
   * --------------------------------------------------- */
  if (btnSaveCalendar) {
    btnSaveCalendar.addEventListener('click', () => {
      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Sherlyn & Robby Wedding//ID',
        'BEGIN:VEVENT',
        'UID:sherlyn-robby-20240112@undangan.local',
        'DTSTAMP:20240101T000000Z',
        'DTSTART:20240112T010000Z',
        'DTEND:20240112T070000Z',
        'SUMMARY:Pernikahan Sherlyn & Robby',
        'DESCRIPTION:Akad Nikah (08.00 WIB) & Resepsi Pernikahan (10.00 WIB) - Sherlyn Agatha Monica & Robby Hermawan',
        'LOCATION:Kediaman Mempelai Wanita, Jl. Raya Sine RT.02/RW.10, Kec. Sine, Kab. Ngawi, Jawa Timur',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Pernikahan-Sherlyn-Robby.ics';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Jadwal acara siap disimpan ke kalender.');
    });
  }
})();
