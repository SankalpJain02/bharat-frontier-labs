/* ==========================================================================
   Bharat Frontier Labs — Pixel Canvas Engine (v3.1)
   1. Calibrated Cobalt Pixel-Cloud backgrounds (#0b21e2 -> #2b41fa max)
   2. Liquid Pay-style Scroll-Driven PixelDissolve transitions
      (8px/7px/6px cells, 2D fBm spires + scatter=0.5 sparks, live scroll tide)
   All animations respect prefers-reduced-motion and pause when off-screen.
   ========================================================================== */

(function () {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hash2D(x, y, seed) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smoothNoise(x, y, seed) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash2D(xi, yi, seed);
    const b = hash2D(xi + 1, yi, seed);
    const c = hash2D(xi, yi + 1, seed);
    const d = hash2D(xi + 1, yi + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y, seed) {
    return (
      smoothNoise(x, y, seed) * 0.56 +
      smoothNoise(x * 2.07, y * 2.07, seed + 17) * 0.29 +
      smoothNoise(x * 4.11, y * 4.11, seed + 53) * 0.15
    );
  }

  /* 1. Pixel-Cloud Background Canvases */
  function initPixelClouds() {
    const canvases = document.querySelectorAll("canvas.pixel-cloud-canvas");
    if (!canvases.length) return;

    const palette = [
      null,
      "#1026e8",
      "#152ced",
      "#1c33f2",
      "#233af6",
      "#2b41fa"
    ];

    canvases.forEach((canvas, idx) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const seed = Number(canvas.dataset.seed || (idx * 31 + 11));
      const cell = Number(canvas.dataset.cell || 8);
      let cols = 0;
      let rows = 0;
      let phase = 0;

      function resize() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        cols = Math.max(12, Math.ceil(rect.width / cell));
        rows = Math.max(8, Math.ceil(rect.height / cell));
        canvas.width = cols;
        canvas.height = rows;
        render(phase);
      }

      function render(t) {
        ctx.fillStyle = "#0b21e2";
        ctx.fillRect(0, 0, cols, rows);

        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const n = fbm(x * 0.048 + t * 0.32, y * 0.055 - t * 0.1, seed);
            const sparkle = hash2D(x, y, seed + 99);

            if (n > 0.54) {
              const lvl = Math.min(5, Math.floor((n - 0.54) / 0.075) + 1);
              ctx.fillStyle = palette[lvl];
              ctx.fillRect(x, y, 1, 1);
            } else if (sparkle > 0.994) {
              ctx.fillStyle = "rgba(255,255,255,0.16)";
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      }

      resize();
      new ResizeObserver(resize).observe(canvas);

      if (!prefersReducedMotion) {
        let lastFrame = 0;
        let visible = true;
        new IntersectionObserver(
          (entries) => { visible = entries[0].isIntersecting; },
          { threshold: 0.01 }
        ).observe(canvas);

        function tick(now) {
          if (visible && now - lastFrame > 180) {
            lastFrame = now;
            phase += 0.04;
            render(phase);
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }
    });
  }

  /* 2. Liquid Pay Scroll-Driven PixelDissolve Transitions */
  function initPixelWaves() {
    const canvases = Array.from(document.querySelectorAll("canvas.pixel-wave-canvas"));
    if (!canvases.length) return;

    const instances = canvases
      .map((canvas, idx) => {
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;

        const topColor = canvas.dataset.top || "#0b21e2";
        const bottomColor = canvas.dataset.bottom || "#ffffff";
        const solidEdge = canvas.dataset.solidEdge || (bottomColor.toLowerCase() === "#ffffff" ? "top" : "bottom");
        const seed = Number(canvas.dataset.seed || (idx * 19 + 7));
        const scatter = Number(canvas.dataset.scatter || 0.5);

        const state = {
          canvas,
          ctx,
          topColor,
          bottomColor,
          solidEdge,
          seed,
          scatter,
          cols: 0,
          rows: 0,
          lastProgress: -1,
          visible: true
        };

        function getCellSize() {
          if (window.innerWidth < 640) return 6;
          if (window.innerWidth < 1024) return 7;
          return 8;
        }

        function measure() {
          const rect = canvas.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const cell = getCellSize();
          state.cols = Math.max(24, Math.ceil(rect.width / cell));
          state.rows = Math.max(8, Math.ceil(rect.height / cell));
          canvas.width = state.cols;
          canvas.height = state.rows;
          state.lastProgress = -1;
          draw(computeProgress());
        }

        function computeProgress() {
          if (prefersReducedMotion) return 0.5;
          const rect = canvas.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          // Progress 0 as canvas enters viewport bottom -> 1 as it leaves viewport top (scrollSpan = 1)
          const raw = (vh - rect.top) / (vh + rect.height);
          return Math.min(1, Math.max(0, raw));
        }

        function draw(progress) {
          if (!state.cols || !state.rows) return;
          if (Math.abs(progress - state.lastProgress) < 0.002) return;
          state.lastProgress = progress;

          const { cols, rows } = state;
          // Fill color is the solid-edge color; bg is the opposing color
          const fillCol = solidEdge === "bottom" ? bottomColor : topColor;
          const bgCol = solidEdge === "bottom" ? topColor : bottomColor;

          ctx.fillStyle = bgCol;
          ctx.fillRect(0, 0, cols, rows);

          ctx.fillStyle = fillCol;

          // Scroll-driven vertical tide + organic pixel-flame noise drift
          // At progress 0 -> fill sits low (~0.24); at progress 1 -> surges high (~0.76)
          const tide = 0.24 + progress * 0.52;
          const noiseShiftY = progress * 2.2;
          const noiseShiftX = progress * 0.45;

          for (let y = 0; y < rows; y++) {
            // distFromSolid: 0 at solid edge -> 1 at open edge
            const distFromSolid =
              solidEdge === "bottom"
                ? (rows - 1 - y) / Math.max(1, rows - 1)
                : y / Math.max(1, rows - 1);

            // Guarantee crisp seamless connection along the solid edge row
            if (distFromSolid <= 0.14) {
              ctx.fillRect(0, y, cols, 1);
              continue;
            }
            // Keep open edge row cleanly clear
            if (distFromSolid >= 0.98) {
              continue;
            }

            // Normalized position above solid base
            const h = (distFromSolid - 0.14) / 0.84;

            for (let x = 0; x < cols; x++) {
              // Tall organic flame spires (lower horizontal freq, crisp vertical clusters)
              const spire = fbm(x * 0.11 + noiseShiftX, y * 0.15 + (solidEdge === "bottom" ? noiseShiftY : -noiseShiftY), seed);
              const detail = hash2D(x, y, seed + 41);

              // Liquid Pay style: cohesive pixel spires + stray floating sparks
              const field = spire * (1 - scatter * 0.45) + detail * (scatter * 0.65);
              const threshold = h * 1.18 + (0.5 - tide) * 0.62;

              if (field > threshold) {
                ctx.fillRect(x, y, 1, 1);
              } else if (h < tide + 0.34 && detail > 0.968 - (1 - h) * 0.035 && spire > 0.46) {
                // Crisp floating stray pixels above the spire crest
                ctx.fillRect(x, y, 1, 1);
              }
            }
          }
        }

        state.measure = measure;
        state.update = () => {
          if (state.visible) draw(computeProgress());
        };

        new IntersectionObserver(
          (entries) => {
            state.visible = entries[0].isIntersecting;
            if (state.visible) draw(computeProgress());
          },
          { rootMargin: "120px 0px" }
        ).observe(canvas);

        measure();
        new ResizeObserver(measure).observe(canvas);
        return state;
      })
      .filter(Boolean);

    if (!prefersReducedMotion && instances.length) {
      let rafId = null;
      function onScroll() {
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          instances.forEach((inst) => inst.update());
        });
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPixelClouds();
    initPixelWaves();
  });
})();
