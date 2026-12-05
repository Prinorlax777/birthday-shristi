(() => {
  "use strict";

  /* =========================================================
   * 1. Celebratory Hearts & Sparkles Canvas FX
   * ========================================================= */
  const fx = (() => {
    const canvas = document.getElementById("fx-canvas");
    if (!canvas) return { burst: () => {} };

    const ctx = canvas.getContext("2d");
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = [];
    let rafId = null;
    const colors = ["#ffffff", "#ffd166", "#ff758f", "#ffb3c1", "#f4d678"];

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    function burst(cx = w / 2, cy = h / 2, amount = 46) {
      for (let i = 0; i < amount; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 5.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.2,
          gravity: 0.09,
          size: 5 + Math.random() * 6,
          isHeart: i % 2 === 0,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.14,
          color: colors[i % colors.length],
          alpha: 1
        });
      }
      if (!rafId) rafId = requestAnimationFrame(loop);
    }

    function drawHeart(p) {
      const s = p.size;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * 0.4);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s * 0.65, -s * 0.25, -s * 1.1, s * 0.55, 0, s * 1.15);
      ctx.bezierCurveTo(s * 1.1, s * 0.55, s * 0.65, -s * 0.25, 0, s * 0.35);
      ctx.fill();
      ctx.restore();
    }

    function loop() {
      ctx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.rot += p.rotSpeed;
        p.alpha -= 0.015;

        if (p.isHeart) {
          drawHeart(p);
        } else {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
          ctx.restore();
        }

        if (p.alpha <= 0) particles.splice(i, 1);
      }

      if (particles.length > 0) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }

    return { burst };
  })();

  /* =========================================================
   * 2. Direct Auto-Playing Music Controller ("Timi Nai Hau")
   * ========================================================= */
  const music = (() => {
    const audioEl = document.getElementById("bg-audio");
    const miniPlayer = document.getElementById("mini-player");
    const miniPlayBtn = document.getElementById("mini-play-btn");
    const miniMuteBtn = document.getElementById("mini-mute-btn");
    const miniStatus = document.getElementById("mini-status");
    const mp3Input = document.getElementById("mp3-input");
    const mp3InputSecondary = document.getElementById("mp3-input-secondary");

    const bigVinyl = document.getElementById("big-vinyl");
    const bigPlayBtn = document.getElementById("big-play-btn");
    const bigPlayLabel = document.getElementById("big-play-label");
    const songSeek = document.getElementById("song-seek");
    const timeCur = document.getElementById("time-current");
    const timeDur = document.getElementById("time-duration");

    const iconPlay = miniPlayBtn.querySelector(".icon-play");
    const iconPause = miniPlayBtn.querySelector(".icon-pause");
    const iconVolOn = miniMuteBtn.querySelector(".icon-vol-on");
    const iconVolOff = miniMuteBtn.querySelector(".icon-vol-off");

    let isPlaying = false;
    let isMuted = false;
    let mp3Available = true;
    let usingFallback = false;
    let manualOverride = false;
    let isAttemptingPlay = false;

    // Gentle acoustic Web Audio fallback if MP3 cannot load
    let audioCtx = null;
    let masterGain = null;
    let fallbackTimer = null;
    let step = 0;
    const chords = [
      [196.0, 246.94, 293.66, 392.0],
      [146.83, 220.0, 293.66, 369.99],
      [164.81, 246.94, 329.63, 392.0],
      [130.81, 196.0, 261.63, 329.63]
    ];

    function formatTime(sec) {
      if (!Number.isFinite(sec) || sec < 0) return "0:00";
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${s < 10 ? "0" : ""}${s}`;
    }

    function ensureCtx() {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = isMuted ? 0 : 0.22;
        masterGain.connect(audioCtx.destination);
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function playAcousticPluck(freq) {
      if (!audioCtx || !masterGain) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.32, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 1.6);
    }

    function startFallback() {
      const ctx = ensureCtx();
      if (!ctx) return;
      stopFallback();
      usingFallback = true;
      isPlaying = true;
      const tick = () => {
        const chord = chords[Math.floor(step / 4) % chords.length];
        playAcousticPluck(chord[step % 4]);
        step += 1;
      };
      tick();
      fallbackTimer = setInterval(tick, 480);
      syncUI();
    }

    function stopFallback() {
      if (fallbackTimer) {
        clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
      usingFallback = false;
    }

    function syncUI() {
      miniPlayer.classList.toggle("is-playing", isPlaying);
      iconPlay.hidden = isPlaying;
      iconPause.hidden = !isPlaying;
      iconVolOn.hidden = isMuted;
      iconVolOff.hidden = !isMuted;

      if (bigVinyl) bigVinyl.classList.toggle("is-spinning", isPlaying);
      if (bigPlayLabel) bigPlayLabel.textContent = isPlaying ? "Pause Song" : "Play Song";

      if (isMuted) {
        miniStatus.textContent = "Muted";
      } else if (isPlaying) {
        miniStatus.textContent = usingFallback ? "Acoustic fallback" : "Playing now";
      } else {
        miniStatus.textContent = "Tap seal to play";
      }
    }

    async function playDirect() {
      if (isAttemptingPlay) return isPlaying;
      isAttemptingPlay = true;
      try {
        if (mp3Available) {
          try {
            stopFallback();
            audioEl.muted = isMuted;
            await audioEl.play();
            isPlaying = true;
            syncUI();
            return true;
          } catch (err) {
            if (audioEl.error || (err && err.name === "NotSupportedError")) {
              mp3Available = false;
              startFallback();
              return true;
            }
            // Autoplay blocked prior to user click — keep ready for first click
            isPlaying = false;
            syncUI();
            return false;
          }
        }
        startFallback();
        return true;
      } finally {
        isAttemptingPlay = false;
      }
    }

    function pause() {
      audioEl.pause();
      stopFallback();
      isPlaying = false;
      syncUI();
    }

    function togglePlay() {
      manualOverride = true;
      if (isPlaying) pause();
      else playDirect();
    }

    function toggleMute() {
      manualOverride = true;
      isMuted = !isMuted;
      audioEl.muted = isMuted;
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.22, audioCtx.currentTime, 0.04);
      }
      syncUI();
    }

    function loadCustomFile(file) {
      if (!file) return;
      const url = URL.createObjectURL(file);
      stopFallback();
      audioEl.src = url;
      audioEl.load();
      mp3Available = true;
      manualOverride = true;
      playDirect();
    }

    audioEl.volume = 0.78;
    audioEl.addEventListener("error", () => {
      mp3Available = false;
      if (isPlaying && !usingFallback) startFallback();
      else syncUI();
    });

    audioEl.addEventListener("timeupdate", () => {
      if (!audioEl.duration) return;
      const pct = (audioEl.currentTime / audioEl.duration) * 100;
      if (songSeek) songSeek.value = String(pct);
      if (timeCur) timeCur.textContent = formatTime(audioEl.currentTime);
      if (timeDur) timeDur.textContent = formatTime(audioEl.duration);
    });

    audioEl.addEventListener("loadedmetadata", () => {
      if (timeDur) timeDur.textContent = formatTime(audioEl.duration);
    });

    if (songSeek) {
      songSeek.addEventListener("input", () => {
        if (!audioEl.duration) return;
        audioEl.currentTime = (Number(songSeek.value) / 100) * audioEl.duration;
      });
    }

    miniPlayBtn.addEventListener("click", togglePlay);
    miniMuteBtn.addEventListener("click", toggleMute);
    if (bigPlayBtn) bigPlayBtn.addEventListener("click", togglePlay);

    mp3Input.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) loadCustomFile(e.target.files[0]);
      mp3Input.value = "";
    });

    if (mp3InputSecondary) {
      mp3InputSecondary.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) loadCustomFile(e.target.files[0]);
        mp3InputSecondary.value = "";
      });
    }

    // Attempt immediate autoplay on load
    playDirect();

    // Ensure playback begins directly on the very first user gesture if browser blocked pre-gesture autoplay
    function onFirstGesture(e) {
      if (e.target.closest("#mini-player")) {
        cleanup();
        return;
      }
      cleanup();
      if (!isPlaying && !manualOverride) {
        playDirect();
      }
    }

    function cleanup() {
      document.removeEventListener("click", onFirstGesture, true);
      document.removeEventListener("keydown", onFirstGesture, true);
    }

    document.addEventListener("click", onFirstGesture, true);
    document.addEventListener("keydown", onFirstGesture, true);

    return {
      ensurePlaying: () => {
        if (!isPlaying && !manualOverride) playDirect();
      }
    };
  })();

  /* =========================================================
   * 3. Scratch-to-Reveal Card (Photo 6: Forever You)
   * ========================================================= */
  const scratchCard = (() => {
    const frame = document.querySelector(".scratch-card-frame");
    const canvas = document.getElementById("scratch-canvas");
    const prompt = document.getElementById("scratch-prompt");
    const revealAllBtn = document.getElementById("scratch-reveal-all");
    const resetBtn = document.getElementById("scratch-reset");

    if (!frame || !canvas) return { init: () => {} };

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let isDrawing = false;
    let isRevealed = false;
    let strokeCounter = 0;

    function paintFoil() {
      const rect = frame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      canvas.width = Math.round(rect.width);
      canvas.height = Math.round(rect.height);

      ctx.globalCompositeOperation = "source-over";
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, "#f5d0d6");
      grad.addColorStop(0.35, "#f4d678");
      grad.addColorStop(0.68, "#e6b8c0");
      grad.addColorStop(1, "#e7c16a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle diagonal shimmer texture
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 2;
      for (let i = -canvas.height; i < canvas.width + canvas.height; i += 14) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + canvas.height, canvas.height);
        ctx.stroke();
      }

      isRevealed = false;
      strokeCounter = 0;
      frame.classList.remove("is-revealed");
      if (prompt) prompt.classList.remove("is-hidden");
      if (revealAllBtn) revealAllBtn.hidden = false;
      if (resetBtn) resetBtn.hidden = true;
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    function scratchAt(x, y) {
      if (isRevealed) return;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();

      if (prompt && !prompt.classList.contains("is-hidden")) {
        prompt.classList.add("is-hidden");
      }

      strokeCounter += 1;
      if (strokeCounter % 8 === 0) {
        checkCoverage();
      }
    }

    function checkCoverage() {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      let total = 0;
      // Sample every 16th pixel for fast coverage check
      for (let i = 3; i < data.length; i += 64) {
        total += 1;
        if (data[i] < 128) cleared += 1;
      }
      if (total > 0 && cleared / total >= 0.42) {
        finishReveal();
      }
    }

    function finishReveal() {
      if (isRevealed) return;
      isRevealed = true;
      frame.classList.add("is-revealed");
      if (prompt) prompt.classList.add("is-hidden");
      if (revealAllBtn) revealAllBtn.hidden = true;
      if (resetBtn) resetBtn.hidden = false;

      const rect = frame.getBoundingClientRect();
      fx.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 54);
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (isRevealed) return;
      isDrawing = true;
      canvas.setPointerCapture(e.pointerId);
      const pos = getPos(e);
      scratchAt(pos.x, pos.y);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDrawing || isRevealed) return;
      const pos = getPos(e);
      scratchAt(pos.x, pos.y);
    });

    const stopDraw = () => {
      if (!isDrawing) return;
      isDrawing = false;
      if (!isRevealed) checkCoverage();
    };

    canvas.addEventListener("pointerup", stopDraw);
    canvas.addEventListener("pointercancel", stopDraw);

    if (revealAllBtn) revealAllBtn.addEventListener("click", finishReveal);
    if (resetBtn) resetBtn.addEventListener("click", paintFoil);

    return {
      initIfNeeded: () => {
        if (!isRevealed) paintFoil();
      }
    };
  })();

  /* =========================================================
   * 3B. Big Animated Bouquet Page (Touch -> Falling Flowers)
   * ========================================================= */
  const bigBouquet = (() => {
    const canvas = document.getElementById("bouquet-canvas");
    const bouquetBtn = document.getElementById("big-bouquet-btn");
    const showerBtn = document.getElementById("shower-flowers-btn");
    const stage = document.getElementById("bouquet-stage");

    if (!canvas || !bouquetBtn) return { setActive: () => {} };

    const ctx = canvas.getContext("2d");
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flowers = [];
    let rafId = null;
    let active = false;
    let ambientTimer = null;

    const petalColors = ["#ff4d6d", "#ff8fa3", "#ffb3c1", "#ffe5ec", "#fbbf24", "#e11d48"];

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    function spawnFlower(x, y, bursty = false) {
      const types = ["blossom", "blossom", "petal", "petal", "sunpetal"];
      const kind = types[Math.floor(Math.random() * types.length)];
      const color =
        kind === "sunpetal"
          ? "#fbbf24"
          : petalColors[Math.floor(Math.random() * petalColors.length)];

      flowers.push({
        kind,
        x,
        y,
        vx: bursty ? (Math.random() - 0.5) * 5.2 : (Math.random() - 0.5) * 0.9,
        vy: bursty ? -1.5 - Math.random() * 2.8 : 1.1 + Math.random() * 1.4,
        gravity: bursty ? 0.055 : 0.012,
        maxVy: 2.3 + Math.random() * 1.6,
        size: kind === "blossom" ? 9 + Math.random() * 8 : 7 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.07,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.45 + Math.random() * 0.75,
        flipPhase: Math.random() * Math.PI * 2,
        color,
        alpha: 0.96
      });
    }

    function shower(originX, originY, count = 38) {
      const rect = bouquetBtn.getBoundingClientRect();
      const bx = rect.width ? rect.left + rect.width / 2 : w / 2;
      const by = rect.height ? rect.top + rect.height * 0.34 : h * 0.36;

      for (let i = 0; i < count; i += 1) {
        const fromTouch = originX != null && i < Math.floor(count * 0.45);
        const sx = fromTouch
          ? originX + (Math.random() - 0.5) * 56
          : bx + (Math.random() - 0.5) * Math.min(260, w * 0.55);
        const sy = fromTouch
          ? originY + (Math.random() - 0.5) * 44
          : by + (Math.random() - 0.5) * 90;
        spawnFlower(sx, sy, true);
      }

      // Also drop a gentle curtain from top
      for (let i = 0; i < 14; i += 1) {
        spawnFlower(Math.random() * w, -18 - Math.random() * 60, false);
      }

      bouquetBtn.classList.remove("is-touched");
      void bouquetBtn.offsetWidth;
      bouquetBtn.classList.add("is-touched");

      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function drawBlossom(p) {
      const r = p.size;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.55 + Math.abs(Math.cos(p.flipPhase)) * 0.45);

      ctx.fillStyle = p.color;
      for (let i = 0; i < 5; i += 1) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * r * 0.52,
          Math.sin(a) * r * 0.52,
          r * 0.46,
          r * 0.28,
          a,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = "#fde68a";
      ctx.fill();
      ctx.restore();
    }

    function drawPetal(p) {
      const s = p.size;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.5 + Math.abs(Math.cos(p.flipPhase)) * 0.5);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.9, -s * 0.35, s * 0.75, s * 0.75, 0, s);
      ctx.bezierCurveTo(-s * 0.75, s * 0.75, -s * 0.9, -s * 0.35, 0, -s);
      ctx.fill();
      ctx.restore();
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);

      for (let i = flowers.length - 1; i >= 0; i -= 1) {
        const p = flowers[i];
        p.swayPhase += 0.035;
        p.flipPhase += 0.05;
        p.rot += p.rotSpeed;

        p.vx *= 0.985;
        p.vy = Math.min(p.maxVy, p.vy + p.gravity);
        p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.vy;

        if (p.y > h * 0.84) {
          p.alpha -= 0.018;
        }

        if (p.kind === "blossom") drawBlossom(p);
        else drawPetal(p);

        if (p.y > h + 40 || p.alpha <= 0) {
          flowers.splice(i, 1);
        }
      }

      if (flowers.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function handleTouch(e) {
      if (e.target.closest("[data-goto], #shower-flowers-btn")) return;
      shower(e.clientX, e.clientY, 42);
    }

    bouquetBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      shower(e.clientX, e.clientY, 48);
    });

    if (showerBtn) {
      showerBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        shower(null, null, 56);
      });
    }

    if (stage) {
      stage.addEventListener("pointerdown", handleTouch);
    }

    return {
      setActive: (isNowActive) => {
        active = isNowActive;
        if (ambientTimer) {
          clearInterval(ambientTimer);
          ambientTimer = null;
        }
        if (active) {
          // Gentle opening shower on entry
          setTimeout(() => {
            if (active) shower(null, null, 34);
          }, 180);
          ambientTimer = setInterval(() => {
            if (!active) return;
            spawnFlower(Math.random() * w, -18, false);
            if (!rafId) rafId = requestAnimationFrame(tick);
          }, 420);
        } else {
          flowers = [];
          ctx.clearRect(0, 0, w, h);
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        }
      }
    };
  })();

  /* =========================================================
   * 4. Scene Navigation & Interactive Flows
   * ========================================================= */
  function initScenes() {
    const scenes = Array.from(document.querySelectorAll(".scene"));
    const openSealBtn = document.getElementById("open-seal-btn");
    const heroClickArea = document.getElementById("hero-click-area");
    const openLetterBtn = document.getElementById("open-letter-btn");
    const foldMsgBtn = document.getElementById("fold-msg-btn");
    const msgCollageView = document.getElementById("msg-collage-view");
    const msgLetterView = document.getElementById("msg-letter-view");
    const openMusicVinyl = document.getElementById("open-music-vinyl");

    function showScene(sceneId) {
      scenes.forEach((sc) => {
        sc.classList.toggle("is-active", sc.id === sceneId);
        if (sc.id === sceneId) sc.scrollTop = 0;
      });

      if (sceneId === "scene-message") {
        msgCollageView.hidden = false;
        msgLetterView.hidden = true;
      }

      if (sceneId === "scene-cake") {
        requestAnimationFrame(() => scratchCard.initIfNeeded());
      }

      bigBouquet.setActive(sceneId === "scene-bouquet");
    }

    // Scene 1: Click wax seal to open + start music directly
    if (openSealBtn) {
      openSealBtn.addEventListener("click", () => {
        if (openSealBtn.classList.contains("is-opening")) return;
        openSealBtn.classList.add("is-opening");
        music.ensurePlaying();
        fx.burst(window.innerWidth / 2, window.innerHeight / 2, 36);

        setTimeout(() => {
          showScene("scene-hero");
          setTimeout(() => openSealBtn.classList.remove("is-opening"), 600);
        }, 540);
      });
    }

    // Scene 2: Click anywhere on hero cover -> "These are for you" hub
    if (heroClickArea) {
      heroClickArea.addEventListener("click", () => showScene("scene-hub"));
      heroClickArea.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          showScene("scene-hub");
        }
      });
    }

    // Generic [data-goto] buttons
    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-goto");
        if (target) showScene(target);
      });
    });

    // Scene 4: Open letter from polaroid collage
    if (openLetterBtn) {
      openLetterBtn.addEventListener("click", () => {
        msgCollageView.hidden = true;
        msgLetterView.hidden = false;
      });
    }

    if (foldMsgBtn) {
      foldMsgBtn.addEventListener("click", () => {
        msgLetterView.hidden = true;
        msgCollageView.hidden = false;
      });
    }

    // Scene 6 -> Scene 7: Click spinning vinyl disc
    if (openMusicVinyl) {
      openMusicVinyl.addEventListener("click", () => {
        showScene("scene-music");
      });
    }
  }

  /* =========================================================
   * 5. Photo Lightbox Modal
   * ========================================================= */
  function initPhotoModal() {
    const modal = document.getElementById("photo-modal");
    const backdrop = document.getElementById("modal-backdrop");
    const closeBtn = document.getElementById("modal-close");
    const modalImg = document.getElementById("modal-img");
    const modalCap = document.getElementById("modal-caption");

    if (!modal) return;

    function open(src, caption) {
      modalImg.src = src;
      modalImg.alt = caption || "Photo memory";
      modalCap.textContent = caption || "";
      modal.hidden = false;
    }

    function close() {
      modal.hidden = true;
    }

    document.querySelectorAll("[data-photo]").forEach((el) => {
      el.addEventListener("click", () => {
        open(el.getAttribute("data-photo"), el.getAttribute("data-caption"));
      });
    });

    closeBtn.addEventListener("click", close);
    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) close();
    });
  }

  function retryImageFromRoot(img) {
    if (img.dataset.retriedRoot) return;
    const src = img.getAttribute("src") || "";
    if (src.startsWith("./photos/")) {
      img.dataset.retriedRoot = "1";
      img.src = `./${src.slice("./photos/".length)}`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    // If photos were uploaded to the root instead of ./photos/, fall back automatically
    // (Check both already-failed images and any still-loading images)
    document.querySelectorAll("img").forEach((img) => {
      if (img.complete && img.naturalWidth === 0) {
        retryImageFromRoot(img);
      } else {
        img.addEventListener("error", () => retryImageFromRoot(img));
      }
    });

    initScenes();
    initPhotoModal();
  });
})();
