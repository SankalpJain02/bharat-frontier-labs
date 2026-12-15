/* ==========================================================================
   Bharat Frontier Labs — Minimal Interactions (v3)
   1. Sticky cobalt header scroll state
   2. Word-by-word scroll illumination on cobalt manifesto
   3. Copy buttons & status toast
   4. /datasets/ catalog filter
   5. /contact/ sample request form with blur validation & loading state
   6. /datasets/indic-voice/ interactive waveform scrubber
   ========================================================================== */

(function () {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let toastTimer = null;
  function showToast(message) {
    let el = document.getElementById("bfl-status-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "bfl-status-toast";
      el.className = "status-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2600);
  }
  window.bflToast = showToast;

  function initHeaderScroll() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Word-by-Word Scroll Illumination on Cobalt Manifesto */
  function initWordManifesto() {
    const el = document.querySelector("[data-word-manifesto]");
    if (!el) return;
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map((w) => `<span class="manifesto-word">${w}</span>`)
      .join(" ");

    const spans = Array.from(el.querySelectorAll(".manifesto-word"));
    if (prefersReducedMotion) {
      spans.forEach((s) => s.classList.add("is-lit"));
      return;
    }

    let rafId = null;
    function update() {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.78;
      const end = vh * 0.42 - rect.height;
      const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      const litCount = Math.round(progress * spans.length);
      spans.forEach((span, idx) => {
        span.classList.toggle("is-lit", idx < litCount);
      });
    }

    function schedule() {
      if (!rafId) rafId = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
  }

  /* Copy Buttons */
  function initCopyButtons() {
    document.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-copy]");
      if (!btn) return;
      const text = btn.getAttribute("data-copy");
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast(btn.getAttribute("data-copy-toast") || "Copied to clipboard.");
        const orig = btn.textContent;
        if (btn.hasAttribute("data-copy-label")) {
          btn.textContent = "Copied";
          setTimeout(() => { btn.textContent = orig; }, 1600);
        }
      } catch {
        showToast("Select and copy the text directly.");
      }
    });
  }

  /* Dataset Library Grid (/datasets/) — Clean text hierarchy, zero middot pills */
  function initCatalogGrid() {
    const grid = document.querySelector("[data-dataset-grid]");
    if (!grid || !Array.isArray(window.BFL_DATASETS)) return;

    const filterButtons = document.querySelectorAll("[data-filter-category]");
    let active = "all";

    function render() {
      const items = window.BFL_DATASETS.filter((d) => active === "all" || d.category === active);
      grid.innerHTML = items
        .map(
          (item) => `
        <article class="stream-card">
          <div class="stream-card-head">
            <span class="stream-path">${item.categoryLabel}</span>
            <span class="stream-license">${item.license}</span>
          </div>
          <div class="stream-count">${item.metric}</div>
          <h2 class="stream-name">${item.title}</h2>
          <p class="stream-desc">${item.summary}</p>
          <div class="stream-fields">${item.corridor}, ${item.format}</div>
          <div class="stream-actions">
            <a class="stream-link" href="${item.url}">Explore dataset &rarr;</a>
            <a class="stream-link is-secondary" href="/contact/?dataset=${encodeURIComponent(item.id)}#sample">Request sample</a>
          </div>
        </article>`
        )
        .join("");
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        active = btn.dataset.filterCategory || "all";
        filterButtons.forEach((b) => {
          const isAct = b === btn;
          b.classList.toggle("is-active", isAct);
          b.setAttribute("aria-pressed", String(isAct));
        });
        render();
      });
    });

    render();
  }

  /* Contact Sample Request Form with Live Blur Validation & Loading State */
  function initContactForm() {
    const form = document.querySelector("[data-sample-form]");
    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    const presetDataset = params.get("dataset");
    const nameEl = form.querySelector("[name='full_name']");
    const emailEl = form.querySelector("[name='email']");
    const modSelect = form.querySelector("[name='modality']");
    const notesEl = form.querySelector("[name='brief']");
    const submitBtn = form.querySelector("button[type='submit']");

    if (presetDataset) {
      if (modSelect) {
        if (presetDataset.includes("voice") || presetDataset.includes("audio")) modSelect.value = "Voice & Speech";
        else if (presetDataset.includes("custom")) modSelect.value = "Custom Field Capture";
      }
      if (notesEl && !notesEl.value) {
        notesEl.value = `Requesting a 10-minute raw sample slice for ${presetDataset}.`;
      }
    }

    function setFieldError(input, message) {
      if (!input) return;
      const errEl = document.getElementById(`${input.id}-error`);
      if (message) {
        input.setAttribute("aria-invalid", "true");
        if (errEl) {
          errEl.textContent = message;
          errEl.hidden = false;
        }
      } else {
        input.removeAttribute("aria-invalid");
        if (errEl) {
          errEl.textContent = "";
          errEl.hidden = true;
        }
      }
    }

    function validateField(input) {
      if (!input) return true;
      const val = input.value.trim();
      if (input.name === "full_name") {
        if (!val) {
          setFieldError(input, "Enter your name so we know who to address the sample to.");
          return false;
        }
        setFieldError(input, "");
        return true;
      }
      if (input.name === "email") {
        if (!val) {
          setFieldError(input, "Enter your work email for sample delivery.");
          return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          setFieldError(input, "Enter a valid email address, such as alex@ailab.com.");
          return false;
        }
        setFieldError(input, "");
        return true;
      }
      return true;
    }

    [nameEl, emailEl].forEach((input) => {
      if (!input) return;
      input.addEventListener("blur", () => validateField(input));
      input.addEventListener("input", () => {
        if (input.getAttribute("aria-invalid") === "true") validateField(input);
      });
    });

    const resultBox = document.getElementById("sample-form-result");
    const mailtoLink = document.getElementById("sample-mailto-link");
    const copyBtn = document.getElementById("sample-copy-brief");
    const previewPre = document.getElementById("sample-brief-preview");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const hp = form.querySelector("[name='website_hp']");
      if (hp && hp.value) return;

      const nameOk = validateField(nameEl);
      const emailOk = validateField(emailEl);
      if (!nameOk) {
        nameEl.focus();
        return;
      }
      if (!emailOk) {
        emailEl.focus();
        return;
      }

      const originalLabel = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Preparing brief\u2026";
      }

      const fd = new FormData(form);
      const name = String(fd.get("full_name") || "").trim();
      const email = String(fd.get("email") || "").trim();
      const modality = String(fd.get("modality") || "Manufacturing Video");
      const brief = String(fd.get("brief") || "").trim();

      const subject = `[Sample Request] ${modality} - ${name}`;
      const body = [
        `Name: ${name}`,
        `Work Email: ${email}`,
        `Modality: ${modality}`,
        ``,
        `Spec:`,
        brief || "Requesting an unedited 10-minute raw sample slice and JSONL schema."
      ].join("\n");

      setTimeout(() => {
        if (mailtoLink) {
          mailtoLink.href = `mailto:founder@bharatfrontierlabs.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        }
        if (previewPre) previewPre.textContent = body;
        if (copyBtn) copyBtn.setAttribute("data-copy", body);
        if (resultBox) resultBox.hidden = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
        }
        showToast("Brief ready. Send directly to founder@bharatfrontierlabs.com.");
      }, prefersReducedMotion ? 0 : 220);
    });
  }

  /* Interactive Audio Waveform Preview (/datasets/indic-voice/) */
  function initAudioWaveformPreview() {
    const box = document.querySelector("[data-audio-preview]");
    if (!box) return;
    const canvas = box.querySelector("canvas.waveform-canvas");
    const playBtn = box.querySelector("[data-audio-play]");
    const timeEl = box.querySelector("[data-audio-time]");
    const lines = Array.from(box.querySelectorAll("[data-transcript-line]"));
    if (!canvas || !playBtn) return;

    const ctx = canvas.getContext("2d");
    const duration = 8.4;
    let playing = false;
    let currentTime = 0;
    let lastTs = 0;

    const bars = 84;
    const heights = Array.from({ length: bars }, (_, i) => {
      if ((i >= 27 && i <= 30) || (i >= 54 && i <= 57)) return 0.12;
      const w = Math.abs(Math.sin(i * 0.42)) * 0.55 + Math.abs(Math.cos(i * 0.17 + 1.2)) * 0.35 + 0.15;
      return Math.min(0.95, Math.max(0.14, w));
    });

    function draw() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(54 * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, 54);
      const gap = 2;
      const barW = Math.max(2, (rect.width - gap * (bars - 1)) / bars);
      const ratio = currentTime / duration;
      for (let i = 0; i < bars; i++) {
        const bh = Math.round(heights[i] * 46);
        ctx.fillStyle = i / bars <= ratio ? "#0b21e2" : "#bfc8f8";
        ctx.fillRect(i * (barW + gap), Math.round((54 - bh) / 2), barW, bh);
      }
    }

    function sync() {
      if (timeEl) timeEl.textContent = `00:0${currentTime.toFixed(1)} / 00:0${duration.toFixed(1)}`;
      lines.forEach((line) => {
        const s = Number(line.dataset.start || 0);
        const e = Number(line.dataset.end || 0);
        line.classList.toggle("is-active", currentTime >= s && currentTime <= e);
      });
    }

    function setPlaying(state) {
      playing = state;
      playBtn.setAttribute("aria-pressed", String(state));
      playBtn.innerHTML = state
        ? '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5L13.5 8L4 13.5V2.5Z"/></svg>';
      if (state) {
        lastTs = performance.now();
        requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      if (!playing) return;
      currentTime += (now - lastTs) / 1000;
      lastTs = now;
      if (currentTime >= duration) {
        currentTime = 0;
        setPlaying(false);
      }
      draw();
      sync();
      if (playing) requestAnimationFrame(tick);
    }

    playBtn.addEventListener("click", () => setPlaying(!playing));
    canvas.addEventListener("click", (e) => {
      const rect = canvas.getBoundingClientRect();
      currentTime = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * duration;
      draw();
      sync();
    });
    lines.forEach((line) => {
      line.style.cursor = "pointer";
      line.addEventListener("click", () => {
        currentTime = Number(line.dataset.start || 0) + 0.05;
        draw();
        sync();
      });
    });

    draw();
    sync();
    new ResizeObserver(draw).observe(canvas);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initHeaderScroll();
    initWordManifesto();
    initCopyButtons();
    initCatalogGrid();
    initContactForm();
    initAudioWaveformPreview();
  });
})();
