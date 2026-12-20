/* ==========================================================================
   Bharat Frontier Labs — Minimal Interactions (v4 SEO + Two-Sided Leads)
   1. Sticky cobalt header scroll state
   2. Word-by-word scroll illumination on cobalt manifesto
   3. Copy & download buttons (including target-id copy/download)
   4. /datasets/ progressive filter on static pre-rendered HTML cards
   5. Buyer (/contact/) & Seller (/sell-data/#submit) direct-POST + mailto fallback forms
   6. /sell-data/calculator/ interactive benchmark & readiness estimator
   7. /datasets/indic-voice/ synchronized transcript timeline visualizer
   ========================================================================== */

(function () {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FORM_ENDPOINT = window.BFL_FORM_ENDPOINT || "";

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
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2800);
  }
  window.bflToast = showToast;

  function trackLeadEvent(contentName, side) {
    try {
      if (typeof window.fbq === "function") {
        window.fbq("track", "Lead", { content_name: contentName, content_category: side });
      }
    } catch {}
  }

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
    el.innerHTML = words.map((w) => `<span class="manifesto-word">${w}</span>`).join(" ");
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
      spans.forEach((span, idx) => span.classList.toggle("is-lit", idx < litCount));
    }
    function schedule() {
      if (!rafId) rafId = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
  }

  /* Copy & Download Buttons */
  function initCopyAndDownloadButtons() {
    document.addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-copy], [data-copy-target]");
      if (copyBtn) {
        let text = copyBtn.getAttribute("data-copy");
        const targetId = copyBtn.getAttribute("data-copy-target");
        if (!text && targetId) {
          const targetEl = document.getElementById(targetId);
          text = targetEl ? targetEl.textContent : "";
        }
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          showToast(copyBtn.getAttribute("data-copy-toast") || "Copied to clipboard.");
          const orig = copyBtn.textContent;
          if (copyBtn.hasAttribute("data-copy-label")) {
            copyBtn.textContent = "Copied";
            setTimeout(() => { copyBtn.textContent = orig; }, 1600);
          }
        } catch {
          showToast("Select and copy the text directly.");
        }
        return;
      }

      const dlBtn = e.target.closest("[data-download-target]");
      if (dlBtn) {
        const targetEl = document.getElementById(dlBtn.getAttribute("data-download-target"));
        if (!targetEl) return;
        const filename = dlBtn.getAttribute("data-download-filename") || "bharat-frontier-template.txt";
        const blob = new Blob([targetEl.textContent || ""], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("Template downloaded.");
      }
    });
  }

  /* Dataset Library Filter (/datasets/) — Progressive Enhancement over Pre-Rendered HTML */
  function initCatalogGrid() {
    const grid = document.querySelector("[data-dataset-grid]");
    if (!grid) return;
    const filterButtons = document.querySelectorAll("[data-filter-category]");
    const staticCards = Array.from(grid.querySelectorAll("[data-category]"));

    if (staticCards.length > 0) {
      filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const active = btn.dataset.filterCategory || "all";
          filterButtons.forEach((b) => {
            const isAct = b === btn;
            b.classList.toggle("is-active", isAct);
            b.setAttribute("aria-pressed", String(isAct));
          });
          staticCards.forEach((card) => {
            const show = active === "all" || card.dataset.category === active;
            card.hidden = !show;
          });
        });
      });
      return;
    }

    if (!Array.isArray(window.BFL_DATASETS)) return;
    let active = "all";
    function render() {
      const items = window.BFL_DATASETS.filter((d) => active === "all" || d.category === active);
      grid.innerHTML = items.map((item) => `
        <article class="stream-card" data-category="${item.category}">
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
        </article>`).join("");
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

  /* Shared Serverless POST + Mailto Fallback Helper */
  async function dispatchLead(endpoint, payload) {
    if (!endpoint) return { posted: false };
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      return { posted: resp.ok };
    } catch {
      return { posted: false };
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

  function validateBasicField(input, labelHint) {
    if (!input) return true;
    const val = input.value.trim();
    if (input.name === "full_name") {
      if (!val) {
        setFieldError(input, `Enter your name for ${labelHint}.`);
        return false;
      }
      setFieldError(input, "");
      return true;
    }
    if (input.name === "email") {
      if (!val) {
        setFieldError(input, `Enter your work email for ${labelHint}.`);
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

  /* Buyer Contact / Sample Request Form (/contact/) */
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
        if (presetDataset.includes("voice") || presetDataset.includes("audio") || presetDataset.includes("tts")) modSelect.value = "Voice & Speech";
        else if (presetDataset.includes("custom")) modSelect.value = "Custom Field Capture";
        else if (presetDataset.includes("robotics") || presetDataset.includes("warehouse") || presetDataset.includes("harness")) modSelect.value = "Egocentric Robotics";
      }
      if (notesEl && !notesEl.value) {
        notesEl.value = `Requesting a 10-minute raw sample slice for ${presetDataset}.`;
      }
    }

    [nameEl, emailEl].forEach((input) => {
      if (!input) return;
      input.addEventListener("blur", () => validateBasicField(input, "sample delivery"));
      input.addEventListener("input", () => {
        if (input.getAttribute("aria-invalid") === "true") validateBasicField(input, "sample delivery");
      });
    });

    const resultBox = document.getElementById("sample-form-result");
    const mailtoLink = document.getElementById("sample-mailto-link");
    const copyBtn = document.getElementById("sample-copy-brief");
    const previewPre = document.getElementById("sample-brief-preview");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const hp = form.querySelector("[name='website_hp']");
      if (hp && hp.value) return;
      if (!validateBasicField(nameEl, "sample delivery")) { nameEl.focus(); return; }
      if (!validateBasicField(emailEl, "sample delivery")) { emailEl.focus(); return; }

      const originalLabel = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting brief...";
      }

      const fd = new FormData(form);
      const name = String(fd.get("full_name") || "").trim();
      const email = String(fd.get("email") || "").trim();
      const modality = String(fd.get("modality") || "Manufacturing Video");
      const brief = String(fd.get("brief") || "").trim();

      const subject = `[Sample Request] ${modality} - ${name}`;
      const body = [
        `Type: Buyer Sample Request`,
        `Name: ${name}`,
        `Work Email: ${email}`,
        `Modality: ${modality}`,
        `Page: ${window.location.href}`,
        ``,
        `Spec:`,
        brief || "Requesting an unedited 10-minute raw sample slice and JSONL schema."
      ].join("\n");

      const endpoint = form.getAttribute("data-endpoint") || FORM_ENDPOINT;
      const res = await dispatchLead(endpoint, { lead_type: "buyer_sample", name, email, modality, brief, source_url: window.location.href });
      trackLeadEvent(modality, "buy_ai_data");

      if (mailtoLink) {
        mailtoLink.href = `mailto:founder@bharatfrontierlabs.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
      if (previewPre) previewPre.textContent = res.posted ? `Submitted directly to Bharat Frontier Labs.\n\n${body}` : body;
      if (copyBtn) copyBtn.setAttribute("data-copy", body);
      if (resultBox) resultBox.hidden = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
      showToast(res.posted ? "Sample brief submitted. Founder reply inside 12 hours." : "Brief ready. Click Open in Email or Copy Brief.");
    });
  }

  /* Seller Inventory Intake Form (/sell-data/#submit) */
  function initSellerForm() {
    const form = document.querySelector("[data-seller-form]");
    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    const presetMod = params.get("modality");
    const presetSummary = params.get("summary");
    const nameEl = form.querySelector("[name='full_name']");
    const emailEl = form.querySelector("[name='email']");
    const modSelect = form.querySelector("[name='modality']");
    const briefEl = form.querySelector("[name='brief']");
    const submitBtn = form.querySelector("button[type='submit']");

    if (presetMod && modSelect) {
      const opt = Array.from(modSelect.options).find((o) => o.value.toLowerCase().includes(presetMod.toLowerCase()));
      if (opt) modSelect.value = opt.value;
    }
    if (presetSummary && briefEl && !briefEl.value) {
      briefEl.value = presetSummary;
    }

    [nameEl, emailEl].forEach((input) => {
      if (!input) return;
      input.addEventListener("blur", () => validateBasicField(input, "inventory review"));
      input.addEventListener("input", () => {
        if (input.getAttribute("aria-invalid") === "true") validateBasicField(input, "inventory review");
      });
    });

    const resultBox = document.getElementById("seller-form-result");
    const mailtoLink = document.getElementById("seller-mailto-link");
    const copyBtn = document.getElementById("seller-copy-brief");
    const previewPre = document.getElementById("seller-brief-preview");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const hp = form.querySelector("[name='website_hp']");
      if (hp && hp.value) return;
      if (!validateBasicField(nameEl, "inventory review")) { nameEl.focus(); return; }
      if (!validateBasicField(emailEl, "inventory review")) { emailEl.focus(); return; }

      const originalLabel = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Preparing inventory brief...";
      }

      const fd = new FormData(form);
      const name = String(fd.get("full_name") || "").trim();
      const email = String(fd.get("email") || "").trim();
      const orgType = String(fd.get("org_type") || "");
      const modality = String(fd.get("modality") || "");
      const volume = String(fd.get("volume") || "");
      const rights = String(fd.get("rights_status") || "");
      const deal = String(fd.get("deal_type") || "");
      const brief = String(fd.get("brief") || "").trim();

      const subject = `[Sell AI Data] ${modality} (${volume}) - ${name}`;
      const body = [
        `Type: Data Seller Inventory Submission`,
        `Name: ${name}`,
        `Work Email: ${email}`,
        `Seller Category: ${orgType}`,
        `Modality: ${modality}`,
        `Estimated Volume: ${volume}`,
        `Rights & Consent Status: ${rights}`,
        `Preferred Structure: ${deal}`,
        ``,
        `Archive Details:`,
        brief || "Requesting commercial evaluation for AI training data licensing."
      ].join("\n");

      const endpoint = form.getAttribute("data-endpoint") || FORM_ENDPOINT;
      const res = await dispatchLead(endpoint, { lead_type: "seller_inventory", name, email, orgType, modality, volume, rights, deal, brief, source_url: window.location.href });
      trackLeadEvent(modality, "sell_ai_data");

      if (mailtoLink) {
        mailtoLink.href = `mailto:founder@bharatfrontierlabs.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
      if (previewPre) previewPre.textContent = res.posted ? `Submitted directly to Bharat Frontier Labs.\n\n${body}` : body;
      if (copyBtn) copyBtn.setAttribute("data-copy", body);
      if (resultBox) resultBox.hidden = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
      showToast(res.posted ? "Inventory brief submitted." : "Inventory brief ready. Send via Email or Copy Brief.");
    });
  }

  /* Interactive Seller Value & Readiness Calculator (/sell-data/calculator/) */
  function initSellerCalculator() {
    const root = document.querySelector("[data-seller-calculator]");
    if (!root) return;

    const modEl = document.getElementById("calc-modality");
    const hrsEl = document.getElementById("calc-hours");
    const excEl = document.getElementById("calc-exclusivity");
    const unpEl = document.getElementById("calc-unpublished");
    const clrEl = document.getElementById("calc-clear-rights");
    const relEl = document.getElementById("calc-releases");
    const metaEl = document.getElementById("calc-metadata");

    const scoreOut = document.getElementById("calc-score");
    const tierOut = document.getElementById("calc-tier");
    const rangeOut = document.getElementById("calc-range");
    const srcOut = document.getElementById("calc-source");
    const advOut = document.getElementById("calc-advice");
    const submitLink = document.getElementById("calc-submit-link");

    function fmtUsd(n) {
      return "$" + Math.round(n).toLocaleString("en-US");
    }

    function recalc() {
      const mod = modEl.value;
      const hrs = Math.max(1, Number(hrsEl.value) || 1);
      const exc = excEl.value;
      const unp = unpEl.checked;
      const clr = clrEl.checked;
      const rel = relEl.checked;
      const hasMeta = metaEl.checked;

      let score = 20;
      if (hrs >= 100) score += 20;
      else if (hrs >= 10) score += 12;
      else score += 4;
      if (unp) score += 20;
      if (clr) score += 15;
      if (rel) score += 15;
      if (hasMeta) score += 10;
      score = Math.min(100, score);

      scoreOut.textContent = `${score} / 100`;
      if (score >= 80) {
        tierOut.textContent = "Strong commercial archive profile ready for buyer sample evaluation.";
      } else if (score >= 55) {
        tierOut.textContent = "Viable archive with 1-2 clearance or packaging steps to complete before licensing.";
      } else {
        tierOut.textContent = "Early-stage archive. Clear rights, volume (10+ hrs), or releases before pitching AI labs.";
      }

      let rangeText = "Custom quote after sample review";
      let sourceText = "Publicly standardized per-hour tables do not apply uniformly across speech, telephony, or document archives; AI labs quote per-hour or flat tier after checking audio isolation, PII scrubbing, and transcript depth.";

      if (mod === "raw_video" || mod === "factory_pov") {
        let lowHr = exc === "rev_share" ? 10 : 60;
        let highHr = exc === "rev_share" ? 50 : 240;
        if (!unp) { lowHr *= 0.25; highHr *= 0.35; }
        if (exc === "exclusive") { lowHr *= 1.25; highHr *= 1.4; }
        rangeText = `${fmtUsd(lowHr * hrs)} - ${fmtUsd(highHr * hrs)}`;
        sourceText = exc === "rev_share"
          ? "Sourced benchmark: Public aggregator reports (Newsflare) cite $10-$50+/hr utilized on revenue-share tracks. Not a guaranteed BFL quote."
          : "Sourced benchmark: Public industry reports (Bloomberg, FileYield) cite $1-$4/min ($60-$240/hr) for unpublished raw video; adjusted here for exclusivity and raw status. Not a guaranteed BFL quote.";
      } else if (mod === "active_egocentric") {
        rangeText = `${fmtUsd(6 * hrs)} - ${fmtUsd(15 * hrs)}`;
        sourceText = "Sourced benchmark: Public crowdsourced robotics recording reports (CrossingHurdles) cite $6-$15+/approved hr for commissioned first-person tasks. Direct B2B facility programs are quoted separately.";
      }

      rangeOut.textContent = rangeText;
      srcOut.textContent = sourceText;

      const blockers = [];
      if (hrs < 10) blockers.push("Bundle to 10+ hours before pitching enterprise buyers.");
      if (!unp) blockers.push("Previously uploaded social/web clips earn sharply less than unpublished masters.");
      if (!clr) blockers.push("Strip copyrighted background music and client-owned logos before sampling.");
      if (!rel) blockers.push("Use below-chin framing, face redaction, or signed AI releases.");
      if (!hasMeta) blockers.push("Adding transcripts, timestamps, or scene tags accelerates lab evaluation.");
      advOut.textContent = blockers.length ? blockers[0] : "All core readiness checks pass. Submit a 5-10 minute sample description for commercial review.";

      const summary = `Calculator Profile: ${modEl.options[modEl.selectedIndex].text}, ${hrs} hrs/units, ${excEl.options[excEl.selectedIndex].text}, Readiness ${score}/100.`;
      submitLink.href = `/sell-data/?modality=${encodeURIComponent(mod.includes("audio") ? "Audio" : mod.includes("doc") ? "Documents" : "Video")}&summary=${encodeURIComponent(summary)}#submit`;
    }

    [modEl, hrsEl, excEl, unpEl, clrEl, relEl, metaEl].forEach((el) => {
      if (el) el.addEventListener("input", recalc);
      if (el) el.addEventListener("change", recalc);
    });
    recalc();
  }

  /* Interactive Transcript Timeline Visualizer (/datasets/indic-voice/) */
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
    initCopyAndDownloadButtons();
    initCatalogGrid();
    initContactForm();
    initSellerForm();
    initSellerCalculator();
    initAudioWaveformPreview();
  });
})();
