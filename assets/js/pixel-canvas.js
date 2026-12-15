/* ==========================================================================
   Bharat Frontier Labs — Pixel Canvas Engine
   1. Animated Pixel-Cloud backgrounds behind #0b21e2 cobalt sections
   2. 90px & 168px Pixel-Dither edge wave transitions (Mindcase + Liquid Pay)
   3. Pixelated Cobalt Radar Sphere for "How It Works"
   All respect prefers-reduced-motion.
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
      "#1329eb",
      "#1b33f5",
      "#2741fc",
      "#3651ff",
      "#4f67ff"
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
            const n = fbm(x * 0.048 + t * 0.35, y * 0.055 - t * 0.12, seed);
            const sparkle = hash2D(x, y, seed + 99);

            // Organic cloud clusters matching Mindcase's cobalt pixel atmosphere
            if (n > 0.54) {
              const lvl = Math.min(5, Math.floor((n - 0.54) / 0.075) + 1);
              ctx.fillStyle = palette[lvl];
              ctx.fillRect(x, y, 1, 1);
            } else if (sparkle > 0.992) {
              ctx.fillStyle = "rgba(255,255,255,0.20)";
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      }

      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      if (!prefersReducedMotion) {
        let lastFrame = 0;
        let visible = true;
        const io = new IntersectionObserver(
          (entries) => { visible = entries[0].isIntersecting; },
          { threshold: 0.01 }
        );
        io.observe(canvas);

        function tick(now) {
          if (visible && now - lastFrame > 160) {
            lastFrame = now;
            phase += 0.045;
            render(phase);
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }
    });
  }

  /* 2. Pixel-Dither Edge Waves (Mindcase 90px & Liquid Pay 168px Dissolve) */
  function initPixelWaves() {
    const canvases = document.querySelectorAll("canvas.pixel-wave-canvas");
    if (!canvases.length) return;

    canvases.forEach((canvas, idx) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const topColor = canvas.dataset.top || "#0b21e2";
      const bottomColor = canvas.dataset.bottom || "#ffffff";
      const seed = Number(canvas.dataset.seed || (idx * 19 + 7));
      const isDissolve = canvas.dataset.style === "dissolve";
      const cellDesktop = isDissolve ? 8 : 10;

      function render() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const cell = window.innerWidth < 640 ? 6 : cellDesktop;
        const cols = Math.max(16, Math.ceil(rect.width / cell));
        const rows = Math.max(6, Math.ceil(rect.height / cell));
        canvas.width = cols;
        canvas.height = rows;

        ctx.fillStyle = bottomColor;
        ctx.fillRect(0, 0, cols, rows);

        ctx.fillStyle = topColor;
        for (let y = 0; y < rows; y++) {
          const progress = (y + 0.5) / rows; // 0 at top -> 1 at bottom
          for (let x = 0; x < cols; x++) {
            const waveNoise = fbm(x * (isDissolve ? 0.14 : 0.18), y * 0.22, seed);
            const scatter = hash2D(x, y, seed + 41) * (isDissolve ? 0.52 : 0.44);
            const threshold = progress * 1.15 - 0.12;
            const value = waveNoise * 0.65 + scatter;

            // Keep top row mostly solid and bottom row cleanly open
            if (y === 0 && value > 0.14) {
              ctx.fillRect(x, y, 1, 1);
            } else if (y < rows - 1 && value > threshold) {
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      }

      render();
      const ro = new ResizeObserver(render);
      ro.observe(canvas);
    });
  }

  /* 3. Pixelated Cobalt Radar Sphere ("How It Works") */
  function initRadarSphere() {
    const canvas = document.querySelector("canvas.radar-sphere-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 28; // 28x28 crisp pixel grid
    canvas.width = size;
    canvas.height = size;
    const shades = ["#0b21e2", "#152bf0", "#223af7", "#364eff", "#5065ff"];
    let tickStep = 0;

    function draw(step) {
      ctx.clearRect(0, 0, size, size);
      const cx = (size - 1) / 2;
      const cy = (size - 1) / 2;
      const radius = 12.6;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist <= radius) {
            const n = fbm(x * 0.24 + step * 0.18, y * 0.24 - step * 0.12, 77);
            const rim = dist / radius;
            const idx = Math.min(
              shades.length - 1,
              Math.max(0, Math.floor((n * 0.8 + (1 - rim) * 0.35) * shades.length))
            );
            ctx.fillStyle = shades[idx];
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    draw(0);
    if (!prefersReducedMotion) {
      let last = 0;
      let visible = true;
      const io = new IntersectionObserver(
        (entries) => { visible = entries[0].isIntersecting; },
        { threshold: 0.05 }
      );
      io.observe(canvas);

      function loop(now) {
        if (visible && now - last > 200) {
          last = now;
          tickStep += 0.22;
          draw(tickStep);
        }
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initPixelClouds();
    initPixelWaves();
    initRadarSphere();
  });
})();
