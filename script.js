/* Progressive enhancement: all content, links, and publications work without JavaScript. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* =========================================================================
   * 1. MOBILE NAVIGATION TOGGLE
   * ========================================================================= */
  const menu = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  const mobile = window.matchMedia('(max-width: 640px)');

  if (menu && nav) {
    const closeMenu = () => {
      nav.classList.remove('is-open');
      menu.setAttribute('aria-expanded', 'false');
      menu.innerHTML = 'Menu <span aria-hidden="true">+</span>';
    };
    const syncMenu = () => {
      menu.hidden = !mobile.matches;
      closeMenu();
    };
    syncMenu();
    mobile.addEventListener('change', syncMenu);
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      nav.classList.toggle('is-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.innerHTML = open
        ? 'Close <span aria-hidden="true">−</span>'
        : 'Menu <span aria-hidden="true">+</span>';
    });
    nav.addEventListener('click', event => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menu.focus();
      }
    });
  }

  /* =========================================================================
   * 2. SCROLL PROGRESS BAR & ACTIVE SECTION NAVIGATION
   * ========================================================================= */
  const progressBar = document.querySelector('.scroll-progress');
  if (progressBar) {
    let ticking = false;
    const updateProgress = () => {
      const scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, window.scrollY / scrollMax));
      progressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateProgress);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateProgress();
  }

  const navLinks = Array.from(document.querySelectorAll('#site-nav a[href^="#"]'));
  const observedSections = navLinks
    .map(link => {
      const id = link.getAttribute('href').slice(1);
      const el = document.getElementById(id);
      return el ? { id, el, link } : null;
    })
    .filter(Boolean);

  if (observedSections.length > 0 && 'IntersectionObserver' in window) {
    const visibleMap = new Map();
    const secObs = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          visibleMap.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });
        let bestId = null;
        let bestScore = 0;
        for (const item of observedSections) {
          const score = visibleMap.get(item.id) || 0;
          if (score > bestScore) {
            bestScore = score;
            bestId = item.id;
          }
        }
        if (bestId) {
          navLinks.forEach(l => l.classList.toggle('is-current', l.getAttribute('href') === `#${bestId}`));
        }
      },
      { rootMargin: '-18% 0px -55% 0px', threshold: [0, 0.15, 0.35, 0.6] }
    );
    observedSections.forEach(item => secObs.observe(item.el));
  }

  /* =========================================================================
   * 3. SCROLL REVEAL CHOREOGRAPHY & COUNT-UP METRICS
   * ========================================================================= */
  const revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));
  if (revealNodes.length > 0 && !prefersReducedMotion.matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('motion-ready');
    const revObs = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revObs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -40px 0px', threshold: 0.04 }
    );
    revealNodes.forEach(node => {
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        node.classList.add('is-visible');
      } else {
        revObs.observe(node);
      }
    });
  } else {
    revealNodes.forEach(node => node.classList.add('is-visible'));
  }

  // Animated numeric counters
  const countEls = Array.from(document.querySelectorAll('[data-count-to]'));
  if (countEls.length > 0 && !prefersReducedMotion.matches && 'IntersectionObserver' in window) {
    const animateCount = el => {
      const target = parseFloat(el.dataset.countTo);
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const suffix = el.dataset.suffix || '';
      const useComma = el.dataset.format === 'comma';
      const duration = 900;
      const start = performance.now();
      const formatVal = v => {
        const fixed = v.toFixed(decimals);
        if (useComma) {
          const parts = fixed.split('.');
          parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
          return parts.join('.') + suffix;
        }
        return fixed + suffix;
      };
      const tick = now => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = formatVal(target * eased);
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = formatVal(target);
      };
      requestAnimationFrame(tick);
    };
    const countObs = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            countObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );
    countEls.forEach(el => countObs.observe(el));
  }

  // Animate bars when entering view
  const animatedTracks = Array.from(document.querySelectorAll('.fp-bars, .op-widget'));
  if (animatedTracks.length > 0 && 'IntersectionObserver' in window) {
    const barObs = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('bars-active');
            barObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    animatedTracks.forEach(el => barObs.observe(el));
  } else {
    animatedTracks.forEach(el => el.classList.add('bars-active'));
  }

  /* =========================================================================
   * 4. TACTILE 3D MOUSE TILT & CURSOR RADIAL SPOTLIGHT
   * ========================================================================= */
  if (isFinePointer.matches && !prefersReducedMotion.matches) {
    const tiltEls = Array.from(document.querySelectorAll('[data-tilt]'));
    tiltEls.forEach(el => {
      const strength = el.dataset.tilt === 'subtle' ? 2.2 : 4.2;
      el.addEventListener('pointermove', e => {
        const rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * strength * 2;
        const ry = (px - 0.5) * strength * 2;
        el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        el.classList.add('is-tilting');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
        el.classList.remove('is-tilting');
      });
    });

    const glowEls = Array.from(document.querySelectorAll('[data-glow]'));
    glowEls.forEach(el => {
      el.addEventListener('pointermove', e => {
        const rect = el.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * 100;
        const py = ((e.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty('--gx', `${px.toFixed(1)}%`);
        el.style.setProperty('--gy', `${py.toFixed(1)}%`);
      });
    });
  }

  /* =========================================================================
   * 5. HERO INTERACTIVE MOLECULAR & QUANTUM LATTICE CANVAS
   * ========================================================================= */
  const heroCanvas = document.getElementById('hero-field-canvas');
  const heroStage = document.querySelector('.hero-stage');

  if (heroCanvas && heroStage) {
    const ctx = heroCanvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    let edges = [];
    let pulses = [];
    let ripples = [];
    let isVisible = true;
    let rafId = null;

    const pointer = { x: -9999, y: -9999, active: false, lastPulseAt: 0 };

    const buildLattice = () => {
      const rect = heroStage.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(420, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      heroCanvas.width = Math.round(width * dpr);
      heroCanvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      nodes = [];
      edges = [];
      const spacing = width < 640 ? 78 : 88;
      const rowH = spacing * 0.866;
      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / rowH) + 2;

      for (let r = -1; r < rows; r++) {
        for (let c = -1; c < cols; c++) {
          const offsetX = (r % 2 === 0 ? 0 : spacing * 0.5);
          // Subtle hexagonal honeycomb thinning (skip every 3rd site on alternating diagonals)
          if ((r + c * 2) % 5 === 0) continue;
          const jitterX = Math.sin(r * 12.989 + c * 78.233) * 10;
          const jitterY = Math.cos(r * 39.346 + c * 11.135) * 10;
          const ax = c * spacing + offsetX + jitterX;
          const ay = r * rowH + jitterY;
          nodes.push({
            ax,
            ay,
            x: ax,
            y: ay,
            vx: 0,
            vy: 0,
            phase: (r * 0.7 + c * 1.13) % (Math.PI * 2),
            energy: 0,
            kind: (r + c) % 7 === 0 ? 'accent' : 'base',
            neighbors: []
          });
        }
      }

      const maxDist = spacing * 1.24;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].ax - nodes[j].ax;
          const dy = nodes[i].ay - nodes[j].ay;
          const d = Math.hypot(dx, dy);
          if (d < maxDist) {
            edges.push([i, j, d]);
            nodes[i].neighbors.push(j);
            nodes[j].neighbors.push(i);
          }
        }
      }
    };

    const spawnPulse = (fromIdx, color = 'hot') => {
      const node = nodes[fromIdx];
      if (!node || node.neighbors.length === 0 || pulses.length > 26) return;
      const toIdx = node.neighbors[Math.floor(Math.random() * node.neighbors.length)];
      pulses.push({
        from: fromIdx,
        to: toIdx,
        t: 0,
        speed: 0.022 + Math.random() * 0.018,
        hopsLeft: 2 + Math.floor(Math.random() * 3),
        color
      });
    };

    const renderFrame = now => {
      ctx.clearRect(0, 0, width, height);
      const time = now * 0.0007;

      // Update expanding photochemical ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 5.5;
        rp.alpha *= 0.962;
        if (rp.alpha < 0.02 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
        }
      }

      // Update nodes (Hookean spring + smooth pointer displacement)
      const influenceR = 175;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const driftX = Math.sin(time + n.phase) * 3.2;
        const driftY = Math.cos(time * 0.85 + n.phase * 1.3) * 3.2;
        const tx = n.ax + driftX;
        const ty = n.ay + driftY;

        n.vx += (tx - n.x) * 0.045;
        n.vy += (ty - n.y) * 0.045;

        let localEnergy = 0;
        if (pointer.active) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < influenceR && dist > 0.1) {
            const falloff = 1 - dist / influenceR;
            const push = falloff * falloff * 2.4;
            n.vx += (dx / dist) * push;
            n.vy += (dy / dist) * push;
            localEnergy = Math.max(localEnergy, falloff);
          }
        }

        // Ripple excitation
        for (let k = 0; k < ripples.length; k++) {
          const rp = ripples[k];
          const d = Math.hypot(n.x - rp.x, n.y - rp.y);
          const band = Math.abs(d - rp.r);
          if (band < 28) {
            const boost = (1 - band / 28) * rp.alpha;
            localEnergy = Math.max(localEnergy, boost * 1.25);
          }
        }

        n.vx *= 0.84;
        n.vy *= 0.84;
        n.x += n.vx;
        n.y += n.vy;
        n.energy = Math.max(localEnergy, n.energy * 0.92);
      }

      // Subtle mouse spotlight halo on paper background
      if (pointer.active) {
        const grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 210);
        grad.addColorStop(0, 'rgba(182, 214, 70, 0.13)');
        grad.addColorStop(0.5, 'rgba(104, 175, 198, 0.06)');
        grad.addColorStop(1, 'rgba(247, 249, 247, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(pointer.x - 210, pointer.y - 210, 420, 420);
      }

      // Draw bonds
      for (let i = 0; i < edges.length; i++) {
        const [aIdx, bIdx] = edges[i];
        const a = nodes[aIdx];
        const b = nodes[bIdx];
        const e = Math.max(a.energy, b.energy);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        if (e > 0.12) {
          ctx.strokeStyle = `rgba(98, 134, 24, ${(0.08 + e * 0.34).toFixed(3)})`;
          ctx.lineWidth = 0.8 + e * 1.1;
        } else {
          ctx.strokeStyle = 'rgba(20, 42, 56, 0.065)';
          ctx.lineWidth = 0.75;
        }
        ctx.stroke();
      }

      // Draw ripples
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(110, 148, 22, ${(rp.alpha * 0.42).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Draw nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const baseR = n.kind === 'accent' ? 2.4 : 1.75;
        const r = baseR + n.energy * 2.5;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        if (n.energy > 0.2) {
          ctx.fillStyle = `rgba(118, 152, 18, ${(0.35 + n.energy * 0.65).toFixed(3)})`;
        } else if (n.kind === 'accent') {
          ctx.fillStyle = 'rgba(56, 114, 130, 0.24)';
        } else {
          ctx.fillStyle = 'rgba(20, 42, 56, 0.16)';
        }
        ctx.fill();
      }

      // Update & draw charge-hopping pulses
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.t += p.speed;
        const from = nodes[p.from];
        const to = nodes[p.to];
        if (!from || !to) {
          pulses.splice(i, 1);
          continue;
        }
        if (p.t >= 1) {
          to.energy = Math.min(1, to.energy + 0.75);
          if (p.hopsLeft > 0 && to.neighbors.length > 0) {
            const choices = to.neighbors.filter(idx => idx !== p.from);
            const nextIdx = choices.length > 0
              ? choices[Math.floor(Math.random() * choices.length)]
              : to.neighbors[0];
            p.from = p.to;
            p.to = nextIdx;
            p.t = 0;
            p.hopsLeft -= 1;
          } else {
            pulses.splice(i, 1);
            continue;
          }
        }
        const px = from.x + (to.x - from.x) * p.t;
        const py = from.y + (to.y - from.y) * p.t;
        const isHot = p.color === 'hot';
        const glowR = 11;
        const g = ctx.createRadialGradient(px, py, 0, px, py, glowR);
        if (isHot) {
          g.addColorStop(0, 'rgba(130, 174, 14, 0.95)');
          g.addColorStop(0.45, 'rgba(204, 232, 92, 0.55)');
          g.addColorStop(1, 'rgba(204, 232, 92, 0)');
        } else {
          g.addColorStop(0, 'rgba(42, 132, 168, 0.9)');
          g.addColorStop(0.45, 'rgba(132, 200, 228, 0.5)');
          g.addColorStop(1, 'rgba(132, 200, 228, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = isHot ? '#4f6608' : '#1b5f7a';
        ctx.fill();
      }

      // Gentle ambient pulse every so often so the field feels subtly alive
      if (pulses.length < 3 && Math.random() < 0.018 && nodes.length > 0) {
        spawnPulse(Math.floor(Math.random() * nodes.length), Math.random() < 0.55 ? 'hot' : 'cold');
      }

      if (isVisible && !prefersReducedMotion.matches) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
      }
    };

    const startLoop = () => {
      if (!rafId && isVisible && !prefersReducedMotion.matches) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    buildLattice();
    renderFrame(performance.now());

    if (!prefersReducedMotion.matches) {
      heroStage.addEventListener('pointermove', e => {
        const rect = heroStage.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;

        const now = performance.now();
        if (now - pointer.lastPulseAt > 180) {
          let closest = -1;
          let bestD = 90;
          for (let i = 0; i < nodes.length; i++) {
            const d = Math.hypot(nodes[i].x - pointer.x, nodes[i].y - pointer.y);
            if (d < bestD) {
              bestD = d;
              closest = i;
            }
          }
          if (closest >= 0) {
            spawnPulse(closest, Math.random() < 0.6 ? 'hot' : 'cold');
            pointer.lastPulseAt = now;
          }
        }
      });

      heroStage.addEventListener('pointerleave', () => {
        pointer.active = false;
      });

      heroStage.addEventListener('click', e => {
        if (e.target.closest('a, button, summary, input')) return;
        const rect = heroStage.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        ripples.push({ x: cx, y: cy, r: 8, maxR: 320, alpha: 0.95 });

        // Find up to 4 nearest nodes to launch paired chartreuse & cyan holes!
        const nearest = nodes
          .map((n, idx) => ({ idx, d: Math.hypot(n.x - cx, n.y - cy) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, 6);
        nearest.forEach((item, k) => {
          spawnPulse(item.idx, k % 2 === 0 ? 'hot' : 'cold');
        });
      });

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          buildLattice();
          if (prefersReducedMotion.matches) renderFrame(performance.now());
        }, 140);
      });

      if ('IntersectionObserver' in window) {
        const heroObs = new IntersectionObserver(
          entries => {
            isVisible = entries[0].isIntersecting;
            if (isVisible) startLoop();
          },
          { threshold: 0.01 }
        );
        heroObs.observe(heroStage);
      }
      startLoop();
    }
  }

  /* =========================================================================
   * 6. FRONTIERPHYSICS INTERACTIVE FAILURE-MODE INSPECTOR
   * ========================================================================= */
  const fpButtons = Array.from(document.querySelectorAll('.fp-bar-row'));
  const fpInspector = document.getElementById('fp-inspector');

  if (fpButtons.length > 0 && fpInspector) {
    const fpFindings = {
      verification: {
        tag: 'AUDIT FINDING · 48% OF AUDITED FAILURES',
        text: 'Agents frequently write self-referential or circular tests—validating a buggy solver against its own output instead of independent conservation laws, analytical limits, or reference benchmarks.'
      },
      intuition: {
        tag: 'AUDIT FINDING · 34% OF AUDITED FAILURES',
        text: 'Even when code executes cleanly, agents often miss order-of-magnitude sanity checks, physical symmetries, boundary conditions, or regime breakdown signs that domain physicists catch immediately.'
      },
      literature: {
        tag: 'AUDIT FINDING · 27% OF AUDITED FAILURES',
        text: 'Agents misalign sign/unit conventions across papers, adopt simplified approximations outside their domain of validity, or fail to synthesize subtle constraints from prior reference baselines.'
      },
      instruction: {
        tag: 'AUDIT FINDING · 26% OF AUDITED FAILURES',
        text: 'Over multi-hour trajectories, agents drift from required evaluation protocols—dropping edge-case sweeps, omitting mandatory uncertainty checks, or failing structured artifact specifications.'
      }
    };

    const setActiveFP = btn => {
      const key = btn.dataset.fpKey;
      const info = fpFindings[key];
      if (!info) return;
      fpButtons.forEach(b => b.classList.toggle('is-active', b === btn));
      fpInspector.innerHTML = `<span class="fp-inspector-tag">${info.tag}</span><p>${info.text}</p>`;
    };

    fpButtons.forEach(btn => {
      btn.addEventListener('mouseenter', () => setActiveFP(btn));
      btn.addEventListener('focus', () => setActiveFP(btn));
      btn.addEventListener('click', () => setActiveFP(btn));
    });
  }

  /* =========================================================================
   * 7. LIVE INTERACTIVE CTMC HOLE-BIFURCATION SIMULATOR (ACS CENT. SCI. '25)
   * ========================================================================= */
  const hbCanvas = document.getElementById('hb-sim-canvas');
  const hbTooltip = document.getElementById('hb-tooltip');
  const hbFireBtn = document.getElementById('hb-fire-btn');
  const hbUrepInput = document.getElementById('hb-urep');
  const hbRlInput = document.getElementById('hb-rl');
  const hbUrepOut = document.getElementById('hb-urep-out');
  const hbRlOut = document.getElementById('hb-rl-out');
  const hbYieldVal = document.getElementById('hb-yield-val');
  const hbLossVal = document.getElementById('hb-loss-val');
  const hbStatusNote = document.getElementById('hb-status-note');

  if (hbCanvas) {
    const ctx = hbCanvas.getContext('2d');
    let cw = 520;
    let ch = 240;
    let dpr = 1;

    // Physical parameters grounded in ACS Cent. Sci. 2025 Fig. 8 & Table 2
    let uRep = parseFloat(hbUrepInput ? hbUrepInput.value : '1.60');
    let rL = parseFloat(hbRlInput ? hbRlInput.value : '10.0');
    let hoveredSite = -1;
    let hbVisible = false;
    let hasAutoFired = false;
    let flashRings = [];
    let packets = [];
    let hbRaf = null;

    const sitesMeta = [
      { id: 'PMn', label: 'PMn(CF₃)₄', short: 'Mn-Por', baseEm: 1.60, branch: 'hot', role: 'Hot terminus · water-oxidation-strength acceptor' },
      { id: 'WH2', label: 'WH₂ (Trp)', short: 'WH₂', baseEm: 1.75, branch: 'hot', role: 'Hot-branch tryptophan relay (R = 5 Å)' },
      { id: 'WH1', label: 'WH₁ (Trp)', short: 'WH₁', baseEm: 1.90, branch: 'hot', role: 'First hot-branch acceptor (R_H = 5 Å from B)' },
      { id: 'B', label: 'W₁ / W₂ Dimer', short: 'W₁/W₂', baseEm: 1.10, branch: 'core', role: 'Photo-oxidized Trp dimer · Coulomb repulsion splits W₁ & W₂' },
      { id: 'WL1', label: 'WL₁ (Trp)', short: 'WL₁', baseEm: 1.10, branch: 'cold', role: 'Cold-branch kinetic gate (tunable distance R_L)' },
      { id: 'WL2', label: 'WL₂ (Trp)', short: 'WL₂', baseEm: 1.05, branch: 'cold', role: 'Cold-branch tryptophan relay (R = 5 Å)' },
      { id: 'TyrHis', label: 'Tyr•–HisH⁺', short: 'Tyr–His', baseEm: 1.00, branch: 'cold', role: 'Cold terminus · low-potential proton-coupled sink' }
    ];

    // Non-adiabatic Marcus–Jortner branching kinetics (ACS Cent. Sci. 2025 Table 2)
    const factorial = n => (n <= 1 ? 1 : n * factorial(n - 1));
    const computeKinetics = (rep, distL) => {
      const lamOut = 0.90; // outer-sphere reorganization energy (eV)
      const hw = 0.15; // high-frequency vibrational mode (eV)
      const S = 0.50; // Huang–Rhys factor (lambda_in = 0.075 eV)
      const kBT = 0.02585; // 300 K (eV)
      const beta = 0.60; // tunneling decay constant (Å^-1)
      const rH = 5.0; // fixed optimal hot-branch distance (Å)
      const emW1 = 1.10 + rep; // elevated oxidizing power of first departing hole

      const mjRate = (dG, R) => {
        let fcwd = 0;
        for (let n = 0; n <= 10; n++) {
          const w = (Math.exp(-S) * Math.pow(S, n)) / factorial(n);
          fcwd += w * Math.exp(-Math.pow(dG + lamOut + n * hw, 2) / (4 * lamOut * kBT));
        }
        return Math.exp(-beta * R) * fcwd;
      };

      // Hot hole leaves W1 -> WH1 (1.90 V) at R_H = 5 Å
      const kHot = mjRate(1.90 - emW1, rH);
      const kHotBack = mjRate(emW1 - 1.90, rH);
      const hotEffective = kHot * (kHot / (kHot + kHotBack + 1e-18));

      // Competing short-circuit channels via cold gate R_L:
      // 1) Direct W1 -> WL1 (1.10 V) + premature W2 -> WL1 (dG = 0)
      // 2) Secondary WH1 -> B -> WL1 short-circuit (dG = -0.80 eV) gated by R_L
      const kShortDirect = mjRate(1.10 - emW1, distL);
      const kPrematureCold = mjRate(0.0, distL);
      const kSecondarySC = mjRate(-0.80, distL) * 0.55;
      const kLoss = kShortDirect + kPrematureCold + kSecondarySC;

      const rawYield = hotEffective / (hotEffective + kLoss + 1e-18);
      const yieldPct = Math.max(1, Math.min(99.4, rawYield * 100));
      const lossPct = 100 - yieldPct;
      return { emW1, yieldPct, lossPct };
    };

    const getSitePositions = () => {
      // Map energy Em (0.85 V -> 3.20 V) vertically, and 7 sites horizontally with dynamic R_L gap
      const padLeft = 48;
      const padRight = 28;
      const padTop = 30;
      const padBot = 36;
      const plotW = cw - padLeft - padRight;
      const plotH = ch - padTop - padBot;

      const yFromEm = em => {
        const minEm = 0.82;
        const maxEm = 3.22;
        const norm = (em - minEm) / (maxEm - minEm);
        return padTop + plotH * (1 - Math.min(1, Math.max(0, norm)));
      };

      // Dynamic spacing around B <-> WL1 reflects R_L (5..12 Å)
      const extraGap = ((rL - 5.0) / 7.0) * 0.065; // 0 .. 0.065 of plotW
      const fracs = [
        0.00,
        0.155,
        0.31,
        0.475 - extraGap * 0.45,
        0.64 + extraGap * 0.55,
        0.82 + extraGap * 0.25,
        1.00
      ];

      return sitesMeta.map((s, idx) => {
        const x = padLeft + fracs[idx] * plotW;
        const em = idx === 3 ? 1.10 + uRep : s.baseEm;
        return {
          ...s,
          idx,
          x,
          y: yFromEm(em),
          yColdCore: idx === 3 ? yFromEm(1.10) : null,
          em
        };
      });
    };

    const updateReadouts = () => {
      const { emW1, yieldPct, lossPct } = computeKinetics(uRep, rL);
      if (hbUrepOut) hbUrepOut.textContent = `${uRep.toFixed(2)} eV`;
      if (hbRlOut) hbRlOut.textContent = `${rL.toFixed(1)} Å`;
      if (hbYieldVal) hbYieldVal.textContent = `${Math.round(yieldPct)}%`;
      if (hbLossVal) hbLossVal.textContent = `${Math.round(lossPct)}%`;

      if (hbStatusNote) {
        if (yieldPct >= 90) {
          hbStatusNote.innerHTML = `Optimal bifurcation regime (<em>W</em><sub>1</sub> = ${emW1.toFixed(2)} V, <em>R</em><sub>L</sub> = ${rL.toFixed(1)} Å): hot hole escapes first to PMn(CF<sub>3</sub>)<sub>4</sub>, then cold hole transfers to Tyr<sup>•</sup>–HisH<sup>+</sup>.`;
        } else if (uRep < 0.85) {
          hbStatusNote.innerHTML = `Insufficient Coulomb repulsion (<em>W</em><sub>1</sub> = ${emW1.toFixed(2)} V &lt; 1.90 V): hot pathway becomes thermally uphill, causing both holes to drain to the cold branch.`;
        } else {
          hbStatusNote.innerHTML = `Kinetic short-circuit regime (<em>R</em><sub>L</sub> = ${rL.toFixed(1)} Å too close to <em>R</em><sub>H</sub> = 5 Å): premature cold transfer competes with hot escape, cutting yield to ${Math.round(yieldPct)}%.`;
        }
      }
    };

    const fireFlashQuench = () => {
      const pts = getSitePositions();
      const core = pts[3];
      const { yieldPct } = computeKinetics(uRep, rL);
      const isShortCircuit = yieldPct < 70 && Math.random() * 100 > yieldPct;

      flashRings.push({ x: core.x, y: core.y, r: 6, alpha: 1.0, color: '#f6d67a' });
      flashRings.push({ x: core.x, y: core.yColdCore, r: 6, alpha: 0.9, color: '#f6d67a' });

      if (isShortCircuit) {
        // Both holes drain down the cold branch (short-circuit loss)
        packets.push({
          route: [3, 4, 5, 6],
          seg: 0,
          t: 0,
          speed: 0.036,
          delay: 0,
          type: 'loss',
          fromCoreHigh: true,
          trail: []
        });
        packets.push({
          route: [3, 4, 5, 6],
          seg: 0,
          t: 0,
          speed: 0.028,
          delay: 14,
          type: 'cold',
          fromCoreHigh: false,
          trail: []
        });
      } else {
        // Successful bifurcation: hot hole goes left fast (~10^-5 s), cold hole goes right slower (~10^-2 s)
        packets.push({
          route: [3, 2, 1, 0],
          seg: 0,
          t: 0,
          speed: 0.044,
          delay: 0,
          type: 'hot',
          fromCoreHigh: true,
          trail: []
        });
        packets.push({
          route: [3, 4, 5, 6],
          seg: 0,
          t: 0,
          speed: 0.025,
          delay: 28,
          type: 'cold',
          fromCoreHigh: false,
          trail: []
        });
      }
      startHbLoop();
    };

    const resizeHbCanvas = () => {
      const rect = hbCanvas.parentElement.getBoundingClientRect();
      cw = Math.max(280, Math.round(rect.width));
      ch = cw < 380 ? 225 : 246;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      hbCanvas.width = Math.round(cw * dpr);
      hbCanvas.height = Math.round(ch * dpr);
      hbCanvas.style.height = `${ch}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawHbScene = () => {
      ctx.clearRect(0, 0, cw, ch);
      const pts = getSitePositions();

      // Subtle voltage gridlines (1.0 V, 1.8 V, 2.6 V)
      const gridVs = [1.0, 1.8, 2.6];
      ctx.save();
      ctx.textAlign = 'left';
      ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(184, 205, 207, 0.65)';
      ctx.strokeStyle = 'rgba(168, 217, 239, 0.11)';
      ctx.lineWidth = 1;
      gridVs.forEach(v => {
        const norm = (v - 0.82) / (3.22 - 0.82);
        const y = 30 + (ch - 66) * (1 - norm);
        ctx.beginPath();
        ctx.setLineDash([3, 5]);
        ctx.moveTo(36, y);
        ctx.lineTo(cw - 12, y);
        ctx.stroke();
        ctx.fillText(`${v.toFixed(1)}V`, 6, y + 3);
      });
      ctx.restore();

      // Draw branch connections
      // Hot branch: 3 (high) -> 2 -> 1 -> 0
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(221, 242, 129, 0.55)';
      ctx.beginPath();
      ctx.moveTo(pts[3].x, pts[3].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[0].x, pts[0].y);
      ctx.stroke();

      // Cold branch: 3 (cold core) -> 4 (dashed tunneling gate R_L) -> 5 -> 6
      ctx.strokeStyle = 'rgba(168, 217, 239, 0.55)';
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(pts[3].x, pts[3].yColdCore);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(pts[4].x, pts[4].y);
      ctx.lineTo(pts[5].x, pts[5].y);
      ctx.lineTo(pts[6].x, pts[6].y);
      ctx.stroke();

      // Vertical repulsion bracket connecting W2 (1.10 V) to W1 (1.10 + U_rep V)
      const core = pts[3];
      ctx.strokeStyle = 'rgba(246, 214, 122, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(core.x, core.yColdCore - 7);
      ctx.lineTo(core.x, core.y + 7);
      ctx.stroke();
      ctx.setLineDash([]);

      // Distance annotations R_H and R_L
      ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(221, 242, 129, 0.8)';
      ctx.fillText('R_H = 5 Å', (pts[2].x + pts[3].x) * 0.5, Math.min(pts[2].y, pts[3].y) - 10);
      ctx.fillStyle = rL < 7.5 ? '#f59c7f' : 'rgba(168, 217, 239, 0.85)';
      ctx.fillText(`R_L = ${rL.toFixed(1)} Å`, (pts[3].x + pts[4].x) * 0.5, pts[4].y - 12);

      // Repulsion label next to bracket
      ctx.fillStyle = '#f6d67a';
      ctx.textAlign = 'left';
      ctx.fillText(`+${uRep.toFixed(2)}eV`, core.x + 11, (core.y + core.yColdCore) * 0.5 + 3);
      ctx.restore();

      // Draw flash rings
      for (let i = flashRings.length - 1; i >= 0; i--) {
        const ring = flashRings[i];
        ring.r += 1.65;
        ring.alpha *= 0.93;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(246, 214, 122, ${ring.alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (ring.alpha < 0.03) flashRings.splice(i, 1);
      }

      // Draw 7 redox sites
      pts.forEach((s, idx) => {
        const isHov = hoveredSite === idx;
        const isHot = s.branch === 'hot';
        const isCore = s.branch === 'core';

        const drawNode = (nx, ny, strokeCol, fillCol, radius) => {
          if (isHov) {
            ctx.beginPath();
            ctx.arc(nx, ny, radius + 7, 0, Math.PI * 2);
            ctx.fillStyle = isHot || isCore ? 'rgba(221, 242, 129, 0.18)' : 'rgba(168, 217, 239, 0.2)';
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(nx, ny, radius, 0, Math.PI * 2);
          ctx.fillStyle = fillCol;
          ctx.fill();
          ctx.lineWidth = isHov ? 2.6 : 1.8;
          ctx.strokeStyle = strokeCol;
          ctx.stroke();
        };

        if (isCore) {
          // Draw both W1 (elevated) and W2 (baseline)
          drawNode(s.x, s.y, '#ddf281', '#1b3544', 8.5);
          drawNode(s.x, s.yColdCore, '#a8d9ef', '#1b3544', 7.5);
          ctx.fillStyle = '#ddf281';
          ctx.font = '700 10px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('+', s.x, s.y + 3.5);
          ctx.fillStyle = '#a8d9ef';
          ctx.fillText('+', s.x, s.yColdCore + 3.5);
        } else {
          const isTerm = idx === 0 || idx === 6;
          const col = isHot ? '#ddf281' : '#a8d9ef';
          const fill = isTerm ? col : '#152d3c';
          drawNode(s.x, s.y, col, fill, isTerm ? 8 : 6.2);
        }

        // Bottom site short label
        ctx.font = isHov ? '600 10.5px Inter, sans-serif' : '500 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isHov ? '#ffffff' : '#c6d8dc';
        ctx.fillText(s.short, s.x, ch - 12);
      });

      // Animate hole wavepackets
      for (let i = packets.length - 1; i >= 0; i--) {
        const pk = packets[i];
        if (pk.delay > 0) {
          pk.delay -= 1;
          continue;
        }
        pk.t += pk.speed;
        if (pk.t >= 1) {
          pk.t = 0;
          pk.seg += 1;
          if (pk.seg >= pk.route.length - 1) {
            const endPt = pts[pk.route[pk.route.length - 1]];
            flashRings.push({
              x: endPt.x,
              y: endPt.y,
              r: 6,
              alpha: 0.95,
              color: pk.type === 'hot' ? '#ddf281' : pk.type === 'loss' ? '#f59c7f' : '#a8d9ef'
            });
            packets.splice(i, 1);
            continue;
          }
        }
        const aIdx = pk.route[pk.seg];
        const bIdx = pk.route[pk.seg + 1];
        const aPt = pts[aIdx];
        const bPt = pts[bIdx];
        const ax = aPt.x;
        const ay = (aIdx === 3 && !pk.fromCoreHigh) ? aPt.yColdCore : aPt.y;
        const bx = bPt.x;
        const by = bPt.y;

        // Smooth cubic arc along hop
        const ease = pk.t < 0.5 ? 2 * pk.t * pk.t : 1 - Math.pow(-2 * pk.t + 2, 2) / 2;
        const px = ax + (bx - ax) * ease;
        const arch = -Math.sin(ease * Math.PI) * 14;
        const py = ay + (by - ay) * ease + arch;

        pk.trail.push({ x: px, y: py });
        if (pk.trail.length > 14) pk.trail.shift();

        const rgb = pk.type === 'hot' ? '221, 242, 129' : pk.type === 'loss' ? '245, 142, 114' : '168, 217, 239';
        // Draw luminous trail
        for (let k = 1; k < pk.trail.length; k++) {
          const alpha = (k / pk.trail.length) * 0.7;
          ctx.beginPath();
          ctx.moveTo(pk.trail[k - 1].x, pk.trail[k - 1].y);
          ctx.lineTo(pk.trail[k].x, pk.trail[k].y);
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 2.6 * (k / pk.trail.length);
          ctx.stroke();
        }
        // Core glowing hole particle
        const g = ctx.createRadialGradient(px, py, 0, px, py, 13);
        g.addColorStop(0, `rgba(${rgb}, 1)`);
        g.addColorStop(0.5, `rgba(${rgb}, 0.45)`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 13, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
    };

    const tickHb = () => {
      drawHbScene();
      if (hbVisible && (packets.length > 0 || flashRings.length > 0) && !prefersReducedMotion.matches) {
        hbRaf = requestAnimationFrame(tickHb);
      } else {
        hbRaf = null;
      }
    };

    const startHbLoop = () => {
      if (!hbRaf) {
        hbRaf = requestAnimationFrame(tickHb);
      }
    };

    resizeHbCanvas();
    updateReadouts();
    drawHbScene();

    if (hbUrepInput) {
      hbUrepInput.addEventListener('input', () => {
        uRep = parseFloat(hbUrepInput.value);
        updateReadouts();
        drawHbScene();
      });
    }
    if (hbRlInput) {
      hbRlInput.addEventListener('input', () => {
        rL = parseFloat(hbRlInput.value);
        updateReadouts();
        drawHbScene();
      });
    }
    if (hbFireBtn) {
      hbFireBtn.addEventListener('click', fireFlashQuench);
    }

    // Hover & click interactivity on the 7 redox sites
    hbCanvas.addEventListener('pointermove', e => {
      const rect = hbCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const pts = getSitePositions();
      let found = -1;
      for (let i = 0; i < pts.length; i++) {
        const d1 = Math.hypot(mx - pts[i].x, my - pts[i].y);
        const d2 = pts[i].yColdCore !== null ? Math.hypot(mx - pts[i].x, my - pts[i].yColdCore) : 999;
        if (Math.min(d1, d2) < 22) {
          found = i;
          break;
        }
      }
      if (found !== hoveredSite) {
        hoveredSite = found;
        hbCanvas.style.cursor = found >= 0 ? 'pointer' : 'default';
        if (hbTooltip) {
          if (found >= 0) {
            const s = pts[found];
            const potText = found === 3
              ? `W₁ = ${(1.10 + uRep).toFixed(2)} V · W₂ = 1.10 V`
              : `Eₘ = ${s.em.toFixed(2)} V vs NHE`;
            hbTooltip.innerHTML = `<strong>${s.label}</strong> <span>${potText}</span><br><small>${s.role}</small>`;
            hbTooltip.hidden = false;
            const leftPct = Math.min(72, Math.max(28, (s.x / cw) * 100));
            hbTooltip.style.left = `${leftPct}%`;
          } else {
            hbTooltip.hidden = true;
          }
        }
        drawHbScene();
      }
    });

    hbCanvas.addEventListener('pointerleave', () => {
      hoveredSite = -1;
      if (hbTooltip) hbTooltip.hidden = true;
      drawHbScene();
    });

    hbCanvas.addEventListener('click', () => {
      fireFlashQuench();
    });

    window.addEventListener('resize', () => {
      resizeHbCanvas();
      drawHbScene();
    });

    if ('IntersectionObserver' in window) {
      const hbObs = new IntersectionObserver(
        entries => {
          hbVisible = entries[0].isIntersecting;
          if (hbVisible && !hasAutoFired && !prefersReducedMotion.matches) {
            hasAutoFired = true;
            setTimeout(fireFlashQuench, 350);
          } else if (hbVisible && (packets.length > 0 || flashRings.length > 0)) {
            startHbLoop();
          }
        },
        { threshold: 0.25 }
      );
      hbObs.observe(hbCanvas);
    }
  }

  /* =========================================================================
   * 8. MOUSE-SCRUBBABLE EGFR 100K-STEP RL REWARD CURVE (JCAMD '26)
   * ========================================================================= */
  const rlCanvas = document.getElementById('egfr-rl-canvas');
  const rlStepBadge = document.getElementById('rl-step-badge');
  const rlRewardVal = document.getElementById('rl-reward-val');
  const rlGainVal = document.getElementById('rl-gain-val');
  const rlVinaVal = document.getElementById('rl-vina-val');

  if (rlCanvas) {
    const ctx = rlCanvas.getContext('2d');
    // Grounded JCAMD 2026 Fig. 2 curve: ChemBERTa Base=0.28, MLM Prior=0.34, RL policy 0 -> 100k steps
    const curvePts = [
      { step: 0, r: 0.343, band: 0.014 },
      { step: 5, r: 0.405, band: 0.018 },
      { step: 10, r: 0.442, band: 0.020 },
      { step: 15, r: 0.462, band: 0.018 },
      { step: 20, r: 0.471, band: 0.016 },
      { step: 30, r: 0.481, band: 0.015 },
      { step: 40, r: 0.487, band: 0.014 },
      { step: 50, r: 0.491, band: 0.014 },
      { step: 65, r: 0.495, band: 0.013 },
      { step: 80, r: 0.498, band: 0.012 },
      { step: 100, r: 0.500, band: 0.012 }
    ];

    let scrubStep = 100; // default shows final 100k step converged state
    let rw = 460;
    let rh = 148;

    const sampleCurve = stepK => {
      if (stepK <= 0) return curvePts[0].r;
      if (stepK >= 100) return curvePts[curvePts.length - 1].r;
      for (let i = 0; i < curvePts.length - 1; i++) {
        const a = curvePts[i];
        const b = curvePts[i + 1];
        if (stepK >= a.step && stepK <= b.step) {
          const u = (stepK - a.step) / (b.step - a.step);
          return a.r + (b.r - a.r) * u;
        }
      }
      return 0.500;
    };

    const drawRL = () => {
      const rect = rlCanvas.parentElement.getBoundingClientRect();
      rw = Math.max(260, Math.round(rect.width - 28));
      rh = 146;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      rlCanvas.width = Math.round(rw * dpr);
      rlCanvas.height = Math.round(rh * dpr);
      rlCanvas.style.width = `${rw}px`;
      rlCanvas.style.height = `${rh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const padL = 34;
      const padR = 14;
      const padT = 16;
      const padB = 24;
      const pw = rw - padL - padR;
      const ph = rh - padT - padB;

      const xOf = s => padL + (s / 100) * pw;
      const yOf = r => padT + ph * (1 - (r - 0.24) / (0.55 - 0.24));

      ctx.clearRect(0, 0, rw, rh);

      // Reference dashed lines: ChemBERTa Base (0.28) and MLM Prior (0.343)
      const drawRef = (val, label, col, dy) => {
        const y = yOf(val);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(rw - padR, y);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.textAlign = 'right';
        ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(label, rw - padR - 4, y + dy);
        ctx.restore();
      };

      drawRef(0.28, 'ChemBERTa Base 0.28', 'rgba(184, 205, 207, 0.62)', -4);
      drawRef(0.343, 'MLM Prior 0.34', 'rgba(168, 217, 239, 0.84)', -4);

      // Shaded confidence band
      ctx.beginPath();
      curvePts.forEach((p, idx) => {
        const x = xOf(p.step);
        const y = yOf(p.r + p.band);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      for (let i = curvePts.length - 1; i >= 0; i--) {
        const p = curvePts[i];
        ctx.lineTo(xOf(p.step), yOf(p.r - p.band));
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(221, 242, 129, 0.14)';
      ctx.fill();

      // Main RL reward curve
      ctx.beginPath();
      curvePts.forEach((p, idx) => {
        const x = xOf(p.step);
        const y = yOf(p.r);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = '#ddf281';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Axes labels
      ctx.fillStyle = 'rgba(184, 205, 207, 0.65)';
      ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('0.50', 2, yOf(0.50) + 3);
      ctx.fillText('0.35', 2, yOf(0.35) + 3);
      ctx.fillText('0', padL, rh - 6);
      ctx.textAlign = 'center';
      ctx.fillText('50k steps', xOf(50), rh - 6);
      ctx.textAlign = 'right';
      ctx.fillText('100k', xOf(100), rh - 6);
      ctx.textAlign = 'left';

      // Interactive scrub crosshair
      const sx = xOf(scrubStep);
      const sr = sampleCurve(scrubStep);
      const sy = yOf(sr);

      ctx.save();
      ctx.strokeStyle = 'rgba(221, 242, 129, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, padT);
      ctx.lineTo(sx, rh - padB);
      ctx.stroke();
      ctx.restore();

      // Glowing marker dot
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 12);
      g.addColorStop(0, 'rgba(221, 242, 129, 0.95)');
      g.addColorStop(1, 'rgba(221, 242, 129, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#142a38';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Update live readout badges
      const gain = ((sr - 0.343) / 0.343) * 100;
      const frac = Math.min(1, Math.max(0, (sr - 0.343) / (0.500 - 0.343)));
      const vina = -8.38 + frac * (-9.20 - -8.38);

      if (rlStepBadge) rlStepBadge.textContent = scrubStep === 0 ? 'Step 0 (Prior)' : `Step ${Math.round(scrubStep)}k`;
      if (rlRewardVal) rlRewardVal.textContent = sr.toFixed(2);
      if (rlGainVal) rlGainVal.textContent = `${gain >= 0 ? '+' : ''}${gain.toFixed(1)}%`;
      if (rlVinaVal) rlVinaVal.textContent = `−${Math.abs(vina).toFixed(2)} kcal/mol`;
    };

    const handleScrub = clientX => {
      const rect = rlCanvas.getBoundingClientRect();
      const padL = 34;
      const padR = 14;
      const rel = (clientX - rect.left - padL) / Math.max(1, rect.width - padL - padR);
      scrubStep = Math.min(100, Math.max(0, rel * 100));
      drawRL();
    };

    rlCanvas.addEventListener('pointermove', e => handleScrub(e.clientX));
    rlCanvas.addEventListener('pointerdown', e => handleScrub(e.clientX));
    window.addEventListener('resize', drawRL);
    drawRL();
  }

  /* =========================================================================
   * 9. BATTERY MATERIALS INTERACTIVE 5-DEFECT FAMILY EXPLORER (CMS '27)
   * ========================================================================= */
  const defectPills = Array.from(document.querySelectorAll('.defect-pill'));
  const defectBarBase = document.getElementById('defect-bar-base');
  const defectBarFt = document.getElementById('defect-bar-ft');
  const defectValBase = document.getElementById('defect-val-base');
  const defectValFt = document.getElementById('defect-val-ft');
  const defectDelta = document.getElementById('defect-delta');
  const defectEads = document.getElementById('defect-eads');
  const defectNote = document.getElementById('defect-note');

  if (defectPills.length > 0 && defectBarBase && defectBarFt) {
    // Exact Table 2 & Table 5 metrics from Comput. Mater. Sci. 276 (2027) 115133
    const defectData = {
      pristine: {
        base: 484.7,
        ft: 275.4,
        delta: '−43.2%',
        eads: '−0.918 eV/Li',
        note: 'Hollow-site baseline · weakest Li binding across defect families'
      },
      monovacancy: {
        base: 449.7,
        ft: 256.3,
        delta: '−43.0%',
        eads: '−2.967 eV/Li',
        note: 'Strongest Li trap · 400 K MD flags strained 1.20 Å C–C contacts'
      },
      divacancy: {
        base: 381.3,
        ft: 246.3,
        delta: '−35.4%',
        eads: '−2.301 eV/Li',
        note: 'Lowest post-FT perturbation RMSE across all 5 structural families'
      },
      stonewales: {
        base: 496.3,
        ft: 297.5,
        delta: '−40.1%',
        eads: '−1.587 eV/Li',
        note: '5–7 topological ring bond rotation · moderate Li binding boost'
      },
      si4: {
        base: 427.5,
        ft: 258.5,
        delta: '−39.5%',
        eads: '−2.465 eV/Li',
        note: '400 K LAMMPS MD: 310 → 113 meV/Å (−63% error reduction)'
      }
    };

    const selectDefect = key => {
      const d = defectData[key];
      if (!d) return;
      const maxScale = 520;
      defectPills.forEach(p => {
        const active = p.dataset.defect === key;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-selected', String(active));
      });
      defectBarBase.style.width = `${Math.round((d.base / maxScale) * 100)}%`;
      defectBarFt.style.width = `${Math.round((d.ft / maxScale) * 100)}%`;
      defectValBase.textContent = `${d.base.toFixed(1)} meV/Å`;
      defectValFt.textContent = `${d.ft.toFixed(1)} meV/Å`;
      if (defectDelta) defectDelta.textContent = `${d.delta} RMSE`;
      if (defectEads) defectEads.textContent = d.eads;
      if (defectNote) defectNote.textContent = d.note;
    };

    defectPills.forEach(pill => {
      pill.addEventListener('click', () => selectDefect(pill.dataset.defect));
      pill.addEventListener('mouseenter', () => selectDefect(pill.dataset.defect));
    });
    selectDefect('si4');
  }

  /* =========================================================================
   * 10. AGENTIC MEKINETICS INTERACTIVE PIPELINE SELECTOR
   * ========================================================================= */
  const flowButtons = Array.from(document.querySelectorAll('.flow-step'));
  const flowCaption = document.getElementById('flow-caption');
  if (flowButtons.length > 0 && flowCaption) {
    const flowCopy = {
      ask: 'Natural-language hypothesis compiles into a typed CTMC JSON graph spec (sites, potentials, edge distances).',
      validate: 'Physical schema gate verifies conservation of probability, detailed balance, and Marcus distance bounds before execution.',
      simulate: 'Sparse Python master-equation engine runs P(t) = exp(Kt)P(0) with deterministic seeds and reproducible artifact bundles.'
    };
    const setFlow = btn => {
      flowButtons.forEach(b => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      flowCaption.textContent = flowCopy[btn.dataset.flow] || '';
    };
    flowButtons.forEach(btn => {
      btn.addEventListener('click', () => setFlow(btn));
      btn.addEventListener('mouseenter', () => setFlow(btn));
    });
  }

  /* =========================================================================
   * 11. INTERACTIVE PUBLICATION CATEGORY FILTERING
   * ========================================================================= */
  const filterBar = document.querySelector('.pub-filters');
  const pubItems = Array.from(document.querySelectorAll('#publication-list .publication'));
  if (filterBar && pubItems.length > 0) {
    filterBar.hidden = false;
    const pills = Array.from(filterBar.querySelectorAll('.filter-pill'));
    filterBar.addEventListener('click', event => {
      const btn = event.target.closest('.filter-pill');
      if (!btn) return;
      const filter = btn.dataset.filter;
      pills.forEach(p => {
        const active = p === btn;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-pressed', String(active));
      });
      pubItems.forEach(item => {
        const tags = (item.dataset.tags || '').split(/\s+/);
        const show = filter === 'all' || tags.includes(filter);
        item.classList.toggle('is-hidden', !show);
      });
    });
  }

  /* =========================================================================
   * 12. COPY PRIMARY EMAIL BUTTON
   * ========================================================================= */
  const copyButton = document.querySelector('.copy-email');
  const status = document.getElementById('copy-status');
  if (copyButton && status) {
    copyButton.hidden = false;
    copyButton.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard || !window.isSecureContext) {
          throw new Error('Clipboard unavailable');
        }
        await navigator.clipboard.writeText(copyButton.dataset.email);
        status.textContent = 'Email address copied.';
      } catch {
        status.textContent = 'Select the email address above to copy it, or click it to open your mail app.';
      }
    });
  }
})();
