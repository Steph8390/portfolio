(function () {
  "use strict";

  const DATA = window.ARCHIVE_DATA;
  if (!DATA) return;

  const projects = DATA.projects;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     HELPERS
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    const toast = document.getElementById("toastBanner");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  function buildWaveformSvg(seed) {
    const bars = 26;
    let rects = "";
    for (let i = 0; i < bars; i++) {
      const h = 8 + Math.round(Math.abs(Math.sin((i + 1) * (seed * 0.7 + 0.45))) * 24);
      const y = Math.round((36 - h) / 2);
      rects += `<rect x="${i * 10}" y="${y}" width="5" height="${h}" fill="#C16E4B" opacity="${0.45 + (i % 3) * 0.2}"/>`;
    }
    return `<svg class="plate-wave-svg" viewBox="0 0 ${bars * 10} 36" preserveAspectRatio="none" aria-hidden="true">${rects}</svg>`;
  }

  /* ------------------------------------------------------------------------
     1. CUSTOM ARCHIVAL CURSOR
     ------------------------------------------------------------------------ */
  const cursor = document.getElementById("archivalCursor");
  const cursorLabel = document.getElementById("cursorLabel");
  if (cursor && window.matchMedia("(pointer: fine)").matches && !prefersReducedMotion) {
    cursor.classList.add("is-active");
    let cx = -100;
    let cy = -100;

    document.addEventListener("mousemove", (e) => {
      cx = e.clientX;
      cy = e.clientY;
      cursor.style.transform = `translate3d(${cx - 5}px, ${cy - 5}px, 0)`;

      const target = e.target.closest("[data-cursor]");
      if (target) {
        cursor.classList.add("is-hovering", "has-label");
        if (cursorLabel) cursorLabel.textContent = target.dataset.cursor;
      } else if (e.target.closest("a, button, input")) {
        cursor.classList.add("is-hovering");
        cursor.classList.remove("has-label");
      } else {
        cursor.classList.remove("is-hovering", "has-label");
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. MOBILE MENU & SCROLL SPY
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById("menuToggle");
  const mobileIndex = document.getElementById("mobileIndex");
  if (menuToggle && mobileIndex) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      mobileIndex.hidden = isOpen;
    });

    mobileIndex.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        mobileIndex.hidden = true;
      });
    });
  }

  const navLinks = document.querySelectorAll(".masthead-nav a[data-nav]");
  const observedSections = Array.from(navLinks)
    .map((a) => document.getElementById(a.dataset.nav))
    .filter(Boolean);

  if ("IntersectionObserver" in window && observedSections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((link) => {
              link.classList.toggle("is-current", link.dataset.nav === entry.target.id);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -50% 0px" }
    );
    observedSections.forEach((sec) => spyObserver.observe(sec));
  }

  /* ------------------------------------------------------------------------
     3. COVER INTERACTIVE WAVEFORM CANVAS
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("coverWaveform");
  const waveformHz = document.getElementById("waveformHz");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let phase = 0;
    let intensity = 0.55;
    let freqMult = 1.0;

    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      freqMult = 0.7 + nx * 1.4;
      intensity = 0.35 + (1 - ny) * 0.65;
      if (waveformHz) {
        const khz = (44.1 + nx * 51.9).toFixed(1);
        waveformHz.textContent = `${khz} kHz · LIVE`;
      }
    });

    canvas.addEventListener("mouseleave", () => {
      freqMult = 1.0;
      intensity = 0.55;
      if (waveformHz) waveformHz.textContent = "44.1 kHz · 24-BIT";
    });

    function drawWave() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Baseline rule
      ctx.strokeStyle = "rgba(36, 35, 33, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      // Primary burnt orange signal wave
      ctx.strokeStyle = "#C16E4B";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const norm = x / w;
        const envelope = Math.sin(norm * Math.PI);
        const y =
          h / 2 +
          Math.sin(norm * 14 * freqMult + phase) * 26 * intensity * envelope +
          Math.cos(norm * 29 * freqMult - phase * 1.4) * 10 * intensity * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Secondary ink harmonic
      ctx.strokeStyle = "rgba(36, 35, 33, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const norm = x / w;
        const envelope = Math.sin(norm * Math.PI);
        const y =
          h / 2 +
          Math.sin(norm * 9 * freqMult - phase * 0.8) * 18 * intensity * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (!prefersReducedMotion) {
        phase += 0.035;
        requestAnimationFrame(drawWave);
      }
    }

    drawWave();
  }

  /* ------------------------------------------------------------------------
     4. THE ARCHIVE — HORIZONTAL EXHIBITION RAIL & LEDGER
     ------------------------------------------------------------------------ */
  const archiveRail = document.getElementById("archiveRail");
  const ledgerRows = document.getElementById("ledgerRows");
  const archiveCounter = document.getElementById("archiveCounter");
  const categoryTabs = document.querySelectorAll(".cat-tab");
  let activeCategory = "all";

  function renderSpecimenVisual(p, idx) {
    if (p.posterUrl) {
      return `<img src="${escapeHtml(p.posterUrl)}" alt="Still frame from ${escapeHtml(p.title)}" loading="lazy" />`;
    }
    const toneClass = idx % 3 === 1 ? "is-rose" : idx % 3 === 2 ? "is-olive" : "";
    const badge = p.freq || p.plateCode || p.mediumTag;
    return `
      <div class="archival-plate ${toneClass}">
        <span class="plate-badge">${escapeHtml(badge)}</span>
        <div class="plate-center-title">${escapeHtml(p.title)}</div>
        ${buildWaveformSvg(idx + 1)}
      </div>
    `;
  }

  function renderArchive(category) {
    const filtered = category === "all" ? projects : projects.filter((p) => p.category === category);
    if (archiveCounter) {
      archiveCounter.textContent = `01 — ${String(filtered.length).padStart(2, "0")}`;
    }

    if (archiveRail) {
      archiveRail.innerHTML = filtered
        .map(
          (p, i) => `
          <article class="archive-specimen" data-aspect="${escapeHtml(p.aspect)}" data-open-project="${escapeHtml(p.id)}" data-cursor="DOSSIER">
            <div class="specimen-header">
              <span class="specimen-code">${escapeHtml(p.code)}</span>
              <span>${escapeHtml(p.mediumTag)}</span>
            </div>
            <div class="specimen-visual">
              ${renderSpecimenVisual(p, i)}
              <div class="specimen-hover-reveal">
                <span class="hover-role">${escapeHtml(p.role)}</span>
                <p class="hover-summary">${escapeHtml(p.summary)}</p>
                <span class="hover-cta">OPEN DOSSIER →</span>
              </div>
            </div>
            <div class="specimen-body">
              <h3 class="specimen-title">${escapeHtml(p.title)}</h3>
              <p class="specimen-role">${escapeHtml(p.format)} · ${escapeHtml(p.role)}</p>
              <p class="specimen-note">“${escapeHtml(p.annotation)}”</p>
              <button class="specimen-open-btn" type="button" data-open-project="${escapeHtml(p.id)}">INSPECT SPECIMEN ↗</button>
            </div>
          </article>
        `
        )
        .join("");

      archiveRail.scrollTo({ left: 0, behavior: "smooth" });
    }

    if (ledgerRows) {
      ledgerRows.innerHTML = filtered
        .map(
          (p) => `
          <div class="ledger-row" data-open-project="${escapeHtml(p.id)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(p.title)} dossier">
            <div class="ledger-title-cell">
              <span class="mono-label">${escapeHtml(p.code)}</span>
              <strong>${escapeHtml(p.title)}</strong>
            </div>
            <span>${escapeHtml(p.format)} — ${escapeHtml(p.role)}</span>
            <span class="mono-label">${escapeHtml(p.categoryLabel)}</span>
            <button class="ledger-action" type="button" data-open-project="${escapeHtml(p.id)}">OPEN ↗</button>
          </div>
        `
        )
        .join("");
    }
  }

  categoryTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeCategory = tab.dataset.category || "all";
      categoryTabs.forEach((t) => {
        const isCurrent = t === tab;
        t.classList.toggle("is-active", isCurrent);
        t.setAttribute("aria-selected", String(isCurrent));
      });
      renderArchive(activeCategory);
    });
  });

  // Rail scroll buttons & drag-to-scroll
  const prevRailBtn = document.getElementById("archiveScrollPrev");
  const nextRailBtn = document.getElementById("archiveScrollNext");
  if (archiveRail && prevRailBtn && nextRailBtn) {
    prevRailBtn.addEventListener("click", () => {
      archiveRail.scrollBy({ left: -400, behavior: "smooth" });
    });
    nextRailBtn.addEventListener("click", () => {
      archiveRail.scrollBy({ left: 400, behavior: "smooth" });
    });

    let isDown = false;
    let hasDragged = false;
    let startX = 0;
    let scrollLeft = 0;

    archiveRail.addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) return;
      isDown = true;
      hasDragged = false;
      startX = e.pageX - archiveRail.offsetLeft;
      scrollLeft = archiveRail.scrollLeft;
    });
    window.addEventListener("mouseup", () => {
      isDown = false;
      setTimeout(() => {
        hasDragged = false;
      }, 60);
    });
    archiveRail.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      const x = e.pageX - archiveRail.offsetLeft;
      if (Math.abs(x - startX) > 6) hasDragged = true;
      e.preventDefault();
      archiveRail.scrollLeft = scrollLeft - (x - startX) * 1.25;
    });
    archiveRail.addEventListener(
      "click",
      (e) => {
        if (hasDragged) {
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true
    );
  }

  renderArchive(activeCategory);

  /* ------------------------------------------------------------------------
     5. SOUND IS A VISUAL — TURNTABLE, MULTI-TRACK & 5 FEATURED AUDIO WORKS
     ------------------------------------------------------------------------ */
  const soundIds = [
    "for-the-love-of-music",
    "estranged",
    "all-i-ask-for",
    "would-you-run-up-that-hill",
    "kaafi-hai-na"
  ];
  const soundWorks = soundIds
    .map((id) => projects.find((p) => p.id === id))
    .filter(Boolean);

  const soundCatalogue = document.getElementById("soundCatalogue");
  const vinylPlatter = document.getElementById("vinylPlatter");
  const toggleTurntableBtn = document.getElementById("toggleTurntableBtn");
  const turntableStatus = document.getElementById("turntableStatus");
  const vinylCatLabel = document.getElementById("vinylCatLabel");
  const vinylTrackTitle = document.getElementById("vinylTrackTitle");
  const vinylTrackRole = document.getElementById("vinylTrackRole");
  const activeSoundNote = document.getElementById("activeSoundNote");
  const openActiveSoundDossier = document.getElementById("openActiveSoundDossier");
  const loadDeckEmbedBtn = document.getElementById("loadDeckEmbedBtn");
  const deckEmbedSlot = document.getElementById("deckEmbedSlot");
  const trackBarsContainers = document.querySelectorAll(".track-bars");

  let activeSoundProject = soundWorks[0];

  function populateMultiTrackBars(seedIndex) {
    trackBarsContainers.forEach((container) => {
      const lane = Number(container.dataset.track || 1);
      const count = 28;
      let spans = "";
      for (let i = 0; i < count; i++) {
        const wave = Math.abs(Math.sin((i + 1) * 0.42 + seedIndex * 1.1 + lane * 0.9));
        const pct = Math.round(20 + wave * 78);
        spans += `<span style="height:${pct}%"></span>`;
      }
      container.innerHTML = spans;
    });
  }

  function resetDeckEmbed() {
    if (deckEmbedSlot) {
      deckEmbedSlot.hidden = true;
      deckEmbedSlot.innerHTML = "";
    }
    if (loadDeckEmbedBtn) {
      loadDeckEmbedBtn.textContent = "PREVIEW ON DECK ▶";
      loadDeckEmbedBtn.setAttribute("aria-expanded", "false");
    }
  }

  function selectSoundWork(project, idx) {
    activeSoundProject = project;
    if (vinylCatLabel) vinylCatLabel.textContent = `${project.code} · ${project.mediumTag}`;
    if (vinylTrackTitle) vinylTrackTitle.textContent = project.title;
    if (vinylTrackRole) vinylTrackRole.textContent = project.role;
    if (activeSoundNote) activeSoundNote.textContent = project.annotation;
    populateMultiTrackBars(idx + 1);
    resetDeckEmbed();

    document.querySelectorAll(".sound-cassette").forEach((el) => {
      el.classList.toggle("is-selected", el.dataset.projectId === project.id);
    });
  }

  if (soundCatalogue) {
    soundCatalogue.innerHTML = soundWorks
      .map(
        (p, idx) => `
        <article class="sound-cassette ${idx === 0 ? "is-selected" : ""}" data-project-id="${escapeHtml(p.id)}" data-sound-idx="${idx}" data-cursor="LISTEN">
          <div class="cassette-top">
            <span class="cassette-index">SIDE A · TRACK 0${idx + 1} · ${escapeHtml(p.code)}</span>
            <span class="cassette-format">${escapeHtml(p.format)}</span>
          </div>
          <h3 class="cassette-title">${escapeHtml(p.title)}</h3>
          <p class="cassette-role">Role: ${escapeHtml(p.role)}</p>
          <p class="cassette-desc">${escapeHtml(p.summary)}</p>
          <div class="cassette-actions">
            <button class="cassette-btn" type="button" data-open-project="${escapeHtml(p.id)}">OPEN AUDIO DOSSIER ↗</button>
            ${
              p.spotifyUrl
                ? `<a class="cassette-link" href="${escapeHtml(p.spotifyUrl)}" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗</a>`
                : p.youtubeUrl
                ? `<a class="cassette-link" href="${escapeHtml(p.youtubeUrl)}" target="_blank" rel="noopener noreferrer">WATCH ON YOUTUBE ↗</a>`
                : `<span class="mono-label">STUDIO ARCHIVE MASTER</span>`
            }
          </div>
        </article>
      `
      )
      .join("");

    soundCatalogue.querySelectorAll(".sound-cassette").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        const idx = Number(card.dataset.soundIdx || 0);
        if (soundWorks[idx]) {
          selectSoundWork(soundWorks[idx], idx);
        }
      });
    });
  }

  if (activeSoundProject) {
    selectSoundWork(activeSoundProject, 0);
  }

  if (openActiveSoundDossier) {
    openActiveSoundDossier.addEventListener("click", () => {
      if (activeSoundProject) openDossier(activeSoundProject.id);
    });
  }

  if (loadDeckEmbedBtn && deckEmbedSlot) {
    loadDeckEmbedBtn.addEventListener("click", () => {
      if (!activeSoundProject) return;
      const isOpen = !deckEmbedSlot.hidden;
      if (isOpen) {
        resetDeckEmbed();
        return;
      }
      deckEmbedSlot.hidden = false;
      loadDeckEmbedBtn.textContent = "HIDE DECK PREVIEW −";
      loadDeckEmbedBtn.setAttribute("aria-expanded", "true");

      if (activeSoundProject.spotifyId) {
        deckEmbedSlot.innerHTML = `<iframe src="https://open.spotify.com/embed/episode/${encodeURIComponent(activeSoundProject.spotifyId)}?utm_source=generator" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="${escapeHtml(activeSoundProject.title)} Spotify Player"></iframe>`;
      } else if (activeSoundProject.youtubeId && window.location.protocol !== "file:") {
        deckEmbedSlot.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeSoundProject.youtubeId)}?rel=0" height="215" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="${escapeHtml(activeSoundProject.title)} Video Player"></iframe>`;
      } else if (activeSoundProject.youtubeUrl) {
        deckEmbedSlot.innerHTML = `<p class="deck-note">Audio/visual mix for <strong>${escapeHtml(activeSoundProject.title)}</strong> (${escapeHtml(activeSoundProject.role)}). Open the dossier or <a href="${escapeHtml(activeSoundProject.youtubeUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--rose);">watch on YouTube ↗</a>.</p>`;
      } else {
        deckEmbedSlot.innerHTML = `<p class="deck-note">Studio archive master: <strong>${escapeHtml(activeSoundProject.title)}</strong> — ${escapeHtml(activeSoundProject.summary)}</p>`;
      }
    });
  }

  if (toggleTurntableBtn && vinylPlatter && turntableStatus) {
    toggleTurntableBtn.addEventListener("click", () => {
      const spinning = vinylPlatter.classList.toggle("is-spinning");
      toggleTurntableBtn.setAttribute("aria-pressed", String(spinning));
      turntableStatus.textContent = spinning ? "SPINNING" : "PAUSED";
    });
  }

  /* ------------------------------------------------------------------------
     6. FRAME BY FRAME — CTRL + Z, KAAFI HAI NA, STOA
     ------------------------------------------------------------------------ */
  const frameIds = ["ctrl-z", "kaafi-hai-na", "stoa"];
  const frameWorks = frameIds
    .map((id) => projects.find((p) => p.id === id))
    .filter(Boolean);

  const frameNotebook = document.getElementById("frameNotebook");
  const ratioButtons = document.querySelectorAll(".ratio-btn");

  function renderFrameNotebook(ratioFilter) {
    if (!frameNotebook) return;
    const list =
      ratioFilter === "all"
        ? frameWorks
        : frameWorks.filter((p) => p.aspectRatio === ratioFilter);

    frameNotebook.innerHTML = list
      .map(
        (p, idx) => `
        <article class="film-slate-card" data-film-index="${idx}" ${list.length === 1 ? 'data-filtered="single"' : ""} data-cursor="SCREEN">
          <div class="slate-sprocket-bar" aria-hidden="true"></div>
          <div class="slate-meta-strip">
            <span>${escapeHtml(p.shotCode || p.code)}</span>
            <span>ASPECT · ${escapeHtml(p.aspectRatio || "16:9")}</span>
          </div>
          <div class="slate-viewport" data-ratio="${escapeHtml(p.aspectRatio || "16:9")}" data-open-project="${escapeHtml(p.id)}">
            ${
              p.posterUrl
                ? `<img src="${escapeHtml(p.posterUrl)}" alt="Still frame from ${escapeHtml(p.title)}" loading="lazy" />`
                : `
                <div class="vertical-reel-frame">
                  <span class="mono-label">9:16 VERTICAL SLATE</span>
                  <div class="reel-title">${escapeHtml(p.title)}</div>
                  <span class="mono-label">${escapeHtml(p.role)}</span>
                </div>
              `
            }
            <div class="slate-play-overlay">
              <span class="slate-play-pill">${p.youtubeId ? "▶ SCREEN FILM" : "OPEN REEL NOTEBOOK ↗"}</span>
            </div>
          </div>
          <div class="slate-body">
            <h3 class="slate-title">${escapeHtml(p.title)}</h3>
            <p class="slate-role">${escapeHtml(p.format)} · ${escapeHtml(p.role)}</p>
            <p class="slate-desc">${escapeHtml(p.summary)}</p>
            <div class="slate-footer">
              <button class="slate-btn" type="button" data-open-project="${escapeHtml(p.id)}">VIEW PRODUCTION NOTES ↗</button>
              ${
                p.youtubeUrl
                  ? `<a class="mono-label" href="${escapeHtml(p.youtubeUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--rose);text-decoration:none;">YOUTUBE ↗</a>`
                  : `<span class="mono-label" style="color:var(--rose);">REEL PRODUCTION</span>`
              }
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  ratioButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      ratioButtons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      renderFrameNotebook(btn.dataset.ratio || "all");
    });
  });

  renderFrameNotebook("all");

  /* ------------------------------------------------------------------------
     7. STORIES ON AIR — RADIO TUNER & BROADSHEET ARCHIVE
     ------------------------------------------------------------------------ */
  const radioIds = [
    "campus-calling-1",
    "campus-calling-2",
    "whats-behind-the-story",
    "bengalurus-vinyl-revival"
  ];
  const radioWorks = radioIds
    .map((id) => projects.find((p) => p.id === id))
    .filter(Boolean);

  const broadsheetGrid = document.getElementById("broadsheetGrid");
  const additionalBroadcastsEl = document.getElementById("additionalBroadcasts");
  const freqSlider = document.getElementById("freqSlider");
  const tunerMhz = document.getElementById("tunerMhz");
  const tunerTag = document.getElementById("tunerTag");
  const tunerTitle = document.getElementById("tunerTitle");
  const tunerListenBtn = document.getElementById("tunerListenBtn");
  const presetBtns = document.querySelectorAll(".preset-btn");
  const liveFreqReadout = document.getElementById("liveFreqReadout");

  let currentTunedProject = radioWorks[0];

  function renderBroadsheet() {
    if (broadsheetGrid) {
      broadsheetGrid.innerHTML = radioWorks
        .map(
          (p, i) => `
          <article class="broadsheet-story ${i === 0 ? "is-tuned" : ""}" data-radio-id="${escapeHtml(p.id)}">
            <div>
              <div class="story-kicker-row">
                <span class="mono-label">${escapeHtml(p.format)}</span>
                <span class="story-freq-pill">${escapeHtml(p.freq)}</span>
              </div>
              <h3 class="story-headline">${escapeHtml(p.title)}</h3>
              <p class="story-byline">Role: ${escapeHtml(p.role)}</p>
              <p class="story-copy">${escapeHtml(p.summary)}</p>
            </div>
            <div>
              <div class="story-controls">
                <button class="cassette-btn js-toggle-spotify" type="button" data-spotify-id="${escapeHtml(p.spotifyId)}" aria-expanded="false">
                  ▶ PLAY ON AIR
                </button>
                <button class="specimen-open-btn" type="button" data-open-project="${escapeHtml(p.id)}">OPEN DISPATCH ↗</button>
                <a class="cassette-link" href="${escapeHtml(p.spotifyUrl)}" target="_blank" rel="noopener noreferrer">SPOTIFY ↗</a>
              </div>
              <div class="inline-player-wrap" hidden></div>
            </div>
          </article>
        `
        )
        .join("");
    }

    if (additionalBroadcastsEl && Array.isArray(DATA.additionalBroadcasts)) {
      additionalBroadcastsEl.innerHTML = DATA.additionalBroadcasts
        .map(
          (ep) => `
          <article class="mini-broadcast">
            <div class="mini-broadcast-top">
              <span>${escapeHtml(ep.tag)}</span>
              <span>${escapeHtml(ep.freq)}</span>
            </div>
            <h4>${escapeHtml(ep.title)}</h4>
            <p>${escapeHtml(ep.desc)}</p>
            <div class="story-controls">
              <button class="cassette-btn js-toggle-spotify" type="button" data-spotify-id="${escapeHtml(ep.spotifyId)}" aria-expanded="false">▶ PLAY EPISODE</button>
              <a class="cassette-link" href="${escapeHtml(ep.spotifyUrl)}" target="_blank" rel="noopener noreferrer">SPOTIFY ↗</a>
            </div>
            <div class="inline-player-wrap" hidden></div>
          </article>
        `
        )
        .join("");
    }
  }

  function tuneToFrequency(val) {
    const num = parseFloat(val);
    if (tunerMhz) tunerMhz.textContent = `${num.toFixed(1)} MHz`;
    if (liveFreqReadout) liveFreqReadout.textContent = `${num.toFixed(1)} MHz · ON AIR`;

    let closest = radioWorks[0];
    let minDiff = Infinity;
    radioWorks.forEach((p) => {
      const f = parseFloat(p.freq);
      const diff = Math.abs(f - num);
      if (diff < minDiff) {
        minDiff = diff;
        closest = p;
      }
    });

    currentTunedProject = closest;
    if (tunerTag) tunerTag.textContent = closest.format;
    if (tunerTitle) tunerTitle.textContent = closest.title;

    document.querySelectorAll(".broadsheet-story").forEach((el) => {
      el.classList.toggle("is-tuned", el.dataset.radioId === closest.id);
    });
    presetBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.projectId === closest.id);
    });
  }

  renderBroadsheet();

  if (freqSlider) {
    freqSlider.addEventListener("input", (e) => {
      tuneToFrequency(e.target.value);
    });
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const freq = btn.dataset.freq;
      if (freqSlider) freqSlider.value = freq;
      tuneToFrequency(freq);
    });
  });

  if (tunerListenBtn) {
    tunerListenBtn.addEventListener("click", () => {
      if (currentTunedProject) openDossier(currentTunedProject.id);
    });
  }

  // Inline Spotify Player Toggles (delegated)
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".js-toggle-spotify");
    if (!btn) return;
    const container = btn.closest(".broadsheet-story, .mini-broadcast");
    const playerWrap = container ? container.querySelector(".inline-player-wrap") : null;
    const spotifyId = btn.dataset.spotifyId;
    if (!playerWrap || !spotifyId) return;

    const isOpen = btn.getAttribute("aria-expanded") === "true";

    // Collapse any other open Spotify embed
    document.querySelectorAll(".js-toggle-spotify[aria-expanded='true']").forEach((otherBtn) => {
      if (otherBtn === btn) return;
      otherBtn.setAttribute("aria-expanded", "false");
      otherBtn.textContent = otherBtn.closest(".broadsheet-story") ? "▶ PLAY ON AIR" : "▶ PLAY EPISODE";
      const otherWrap = otherBtn.closest(".broadsheet-story, .mini-broadcast")?.querySelector(".inline-player-wrap");
      if (otherWrap) {
        otherWrap.hidden = true;
        otherWrap.innerHTML = "";
      }
    });

    if (isOpen) {
      btn.setAttribute("aria-expanded", "false");
      btn.textContent = btn.closest(".broadsheet-story") ? "▶ PLAY ON AIR" : "▶ PLAY EPISODE";
      playerWrap.hidden = true;
      playerWrap.innerHTML = "";
    } else {
      btn.setAttribute("aria-expanded", "true");
      btn.textContent = "− HIDE PLAYER";
      const iframe = document.createElement("iframe");
      iframe.src = `https://open.spotify.com/embed/episode/${encodeURIComponent(spotifyId)}?utm_source=generator`;
      iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      iframe.loading = "lazy";
      iframe.title = "4C Radio Spotify Player";
      playerWrap.innerHTML = "";
      playerWrap.appendChild(iframe);
      playerWrap.hidden = false;
    }
  });

  /* ------------------------------------------------------------------------
     8. BEHIND THE CONTENT — JOYRISE NGO GALLERY
     ------------------------------------------------------------------------ */
  const joyriseGallery = document.getElementById("joyriseGallery");
  const jrFilters = document.querySelectorAll(".jr-filter");

  function renderJoyRise(filterType) {
    if (!joyriseGallery || !Array.isArray(DATA.joyrisePlates)) return;
    const items =
      filterType === "all"
        ? DATA.joyrisePlates
        : DATA.joyrisePlates.filter((item) => item.type === filterType);

    joyriseGallery.innerHTML = items
      .map(
        (item) => `
        <article class="jr-plate" data-type="${escapeHtml(item.type)}" data-cursor="CASE STUDY">
          <div class="jr-plate-bar">
            <span>${escapeHtml(item.index)} · ${escapeHtml(item.typeLabel)}</span>
            <span>${escapeHtml(item.ratio)}</span>
          </div>
          <div class="jr-canvas" data-open-project="joyrise-ngo" style="cursor:pointer;">
            <span class="mono-label" style="color:var(--rose);">${escapeHtml(item.handle)}</span>
            <h3 class="jr-canvas-title">${escapeHtml(item.title)}</h3>
            <div class="jr-slide-strip">
              ${item.slides.map((s) => `<span>${escapeHtml(s)}</span>`).join("")}
            </div>
          </div>
          <div class="jr-caption-box">
            <span class="mono-label">${escapeHtml(item.deliverable)}</span>
            <p>${escapeHtml(item.caption)}</p>
          </div>
        </article>
      `
      )
      .join("");
  }

  jrFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      jrFilters.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      renderJoyRise(btn.dataset.jr || "all");
    });
  });

  renderJoyRise("all");

  /* ------------------------------------------------------------------------
     9. IMMERSIVE PROJECT DOSSIER VIEW
     ------------------------------------------------------------------------ */
  const dossierOverlay = document.getElementById("dossierOverlay");
  const dossierCode = document.getElementById("dossierCode");
  const dossierCategory = document.getElementById("dossierCategory");
  const dossierMediaStage = document.getElementById("dossierMediaStage");
  const dossierFormat = document.getElementById("dossierFormat");
  const dossierTitle = document.getElementById("dossierTitle");
  const dossierAnnotation = document.getElementById("dossierAnnotation");
  const dossierSummary = document.getElementById("dossierSummary");
  const dossierRole = document.getElementById("dossierRole");
  const dossierYear = document.getElementById("dossierYear");
  const dossierContributionList = document.getElementById("dossierContributionList");
  const dossierToolChips = document.getElementById("dossierToolChips");
  const dossierExternalActions = document.getElementById("dossierExternalActions");
  const dossierPrevBtn = document.getElementById("dossierPrevBtn");
  const dossierNextBtn = document.getElementById("dossierNextBtn");
  const dossierCloseBtn = document.getElementById("dossierCloseBtn");

  let activeProjectIndex = -1;

  function renderDossierStage(project) {
    if (!dossierMediaStage) return;
    dossierMediaStage.classList.remove("is-spotify");
    dossierMediaStage.innerHTML = "";

    const isFileProtocol = window.location.protocol === "file:";

    if (project.mediaType === "youtube" && project.youtubeId) {
      if (isFileProtocol) {
        dossierMediaStage.innerHTML = `
          <div class="dossier-fallback-plate">
            <img src="${escapeHtml(project.posterUrl)}" alt="${escapeHtml(project.title)} still frame" />
            <span class="mono-label" style="color:var(--rose);">LOCAL FILE PREVIEW</span>
            <p style="margin:0;font-size:0.9rem;">YouTube blocks embedded iframes on direct <code>file://</code> URLs. Serve via HTTP (<code>npx serve .</code>) or click <strong>Watch on YouTube ↗</strong> to stream.</p>
          </div>
        `;
      } else {
        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(project.youtubeId)}?rel=0`;
        iframe.title = `${project.title} — Video Player`;
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.allowFullscreen = true;
        dossierMediaStage.appendChild(iframe);
      }
      return;
    }

    if (project.mediaType === "spotify" && project.spotifyId) {
      dossierMediaStage.classList.add("is-spotify");
      const iframe = document.createElement("iframe");
      iframe.src = `https://open.spotify.com/embed/episode/${encodeURIComponent(project.spotifyId)}?utm_source=generator`;
      iframe.title = `${project.title} — Spotify Broadcast`;
      iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      dossierMediaStage.appendChild(iframe);
      return;
    }

    // Editorial specimen plate for studio audio, STOA reel, and JoyRise case study
    dossierMediaStage.innerHTML = `
      <div class="dossier-fallback-plate">
        <span class="mono-label" style="color:var(--rose);">${escapeHtml(project.plateCode || project.mediumTag)}</span>
        <div style="font-family:var(--serif);font-size:2.4rem;line-height:1.05;font-style:italic;">
          ${escapeHtml(project.title)}
        </div>
        ${buildWaveformSvg(activeProjectIndex + 2)}
        <p style="margin:0;font-size:0.9rem;color:rgba(245,240,231,0.78);">
          ${escapeHtml(project.annotation)}
        </p>
      </div>
    `;
  }

  function openDossier(projectId) {
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx === -1 || !dossierOverlay) return;
    activeProjectIndex = idx;
    const project = projects[idx];

    if (dossierCode) dossierCode.textContent = project.code;
    if (dossierCategory) dossierCategory.textContent = project.categoryLabel;
    if (dossierFormat) dossierFormat.textContent = project.format;
    if (dossierTitle) dossierTitle.textContent = project.title;
    if (dossierAnnotation) dossierAnnotation.textContent = `“${project.annotation}”`;
    if (dossierSummary) dossierSummary.textContent = project.summary;
    if (dossierRole) dossierRole.textContent = project.role;
    if (dossierYear) dossierYear.textContent = project.year;

    if (dossierContributionList) {
      dossierContributionList.innerHTML = project.contribution
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("");
    }

    if (dossierToolChips) {
      dossierToolChips.innerHTML = project.tools
        .map((t) => `<span>${escapeHtml(t)}</span>`)
        .join("");
    }

    if (dossierExternalActions) {
      let actionsHtml = "";
      if (project.youtubeUrl) {
        actionsHtml += `<a class="dossier-ext-link" href="${escapeHtml(project.youtubeUrl)}" target="_blank" rel="noopener noreferrer">WATCH ON YOUTUBE ↗</a>`;
      }
      if (project.spotifyUrl) {
        actionsHtml += `<a class="dossier-ext-link" href="${escapeHtml(project.spotifyUrl)}" target="_blank" rel="noopener noreferrer">LISTEN ON SPOTIFY ↗</a>`;
      }
      dossierExternalActions.innerHTML = actionsHtml;
    }

    renderDossierStage(project);

    dossierOverlay.hidden = false;
    dossierOverlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (history.replaceState) {
      history.replaceState(null, "", `#project/${project.id}`);
    }
  }

  function closeDossier() {
    if (!dossierOverlay) return;
    dossierOverlay.hidden = true;
    dossierOverlay.setAttribute("aria-hidden", "true");
    if (dossierMediaStage) dossierMediaStage.innerHTML = "";
    document.body.style.overflow = "";
    if (window.location.hash.startsWith("#project/") && history.replaceState) {
      history.replaceState(null, "", "#archive");
    }
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-project]");
    if (!trigger) return;
    if (e.target.closest("a")) return;
    const id = trigger.dataset.openProject;
    if (id) openDossier(id);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches(".ledger-row[data-open-project]")) {
      openDossier(e.target.dataset.openProject);
    }
    if (!dossierOverlay || dossierOverlay.hidden) return;
    if (e.key === "Escape") closeDossier();
    if (e.key === "ArrowRight") {
      const next = (activeProjectIndex + 1) % projects.length;
      openDossier(projects[next].id);
    }
    if (e.key === "ArrowLeft") {
      const prev = (activeProjectIndex - 1 + projects.length) % projects.length;
      openDossier(projects[prev].id);
    }
  });

  if (dossierPrevBtn) {
    dossierPrevBtn.addEventListener("click", () => {
      const prev = (activeProjectIndex - 1 + projects.length) % projects.length;
      openDossier(projects[prev].id);
    });
  }

  if (dossierNextBtn) {
    dossierNextBtn.addEventListener("click", () => {
      const next = (activeProjectIndex + 1) % projects.length;
      openDossier(projects[next].id);
    });
  }

  if (dossierCloseBtn) {
    dossierCloseBtn.addEventListener("click", closeDossier);
  }

  if (dossierOverlay) {
    dossierOverlay.addEventListener("click", (e) => {
      if (e.target === dossierOverlay) closeDossier();
    });
  }

  // Deep-link hash support on load
  if (window.location.hash.startsWith("#project/")) {
    const slug = window.location.hash.replace("#project/", "").trim();
    if (projects.some((p) => p.id === slug)) {
      openDossier(slug);
    }
  }

  /* ------------------------------------------------------------------------
     10. SCROLL REVEAL & EMAIL COPY
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  const copyEmailBtn = document.getElementById("copyEmailBtn");
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.dataset.email || DATA.meta.email;
      try {
        await navigator.clipboard.writeText(email);
        showToast("COPIED EMAIL · " + email);
      } catch (_) {
        showToast("EMAIL · " + email);
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. GENTLE SCROLL PARALLAX
     ------------------------------------------------------------------------ */
  const parallaxEls = document.querySelectorAll("[data-parallax]");
  if (parallaxEls.length && !prefersReducedMotion) {
    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const y = window.scrollY;
          parallaxEls.forEach((el) => {
            const factor = parseFloat(el.dataset.parallax || "0.05");
            const offset = Math.min(36, y * factor);
            el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
          });
          ticking = false;
        });
      },
      { passive: true }
    );
  }
})();
