/* Progressive enhancement: all content, links, and publications work without JavaScript. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* =========================================================================
   * SHARED UTILITY: BUG-PROOF RESPONSIVE CANVAS SIZER
   * Observes the wrapper box via ResizeObserver and ONLY updates the backing
   * store when wrapper dimensions or DPR genuinely change. Never mutates
   * canvas.style.width/height, preventing Retina CSS-Grid blow-out loops.
   * ========================================================================= */
  const bindResponsiveCanvas = (canvas, onSizeChange) => {
    const wrap = canvas.parentElement;
    if (!wrap) return { width: 300, height: 150, dpr: 1 };

    const state = { width: 0, height: 0, dpr: 1 };

    const sync = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(100, Math.round(rect.width));
      const h = Math.max(70, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w === state.width && h === state.height && dpr === state.dpr) return;
      state.width = w;
      state.height = h;
      state.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (onSizeChange) onSizeChange(w, h, dpr);
    };

    sync();

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => sync());
      ro.observe(wrap);
    } else {
      window.addEventListener('resize', sync, { passive: true });
    }
    return state;
  };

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
      { rootMargin: '80px 0px 80px 0px', threshold: 0.01 }
    );
    const sweepVisibleReveals = () => {
      const vh = window.innerHeight || 900;
      revealNodes.forEach(node => {
        if (node.classList.contains('is-visible')) return;
        const rect = node.getBoundingClientRect();
        if (rect.top < vh * 1.05 && rect.bottom > -80) {
          node.classList.add('is-visible');
          revObs.unobserve(node);
        }
      });
    };
    revealNodes.forEach(node => revObs.observe(node));
    sweepVisibleReveals();
    window.addEventListener('scroll', sweepVisibleReveals, { passive: true });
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
      const duration = 920;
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

  // Animate progress bars when entering view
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
   * 4. TACTILE 3D MOUSE TILT, RADIAL SPOTLIGHT & MAGNETIC BUTTONS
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

    const magneticEls = Array.from(document.querySelectorAll('[data-magnetic]'));
    magneticEls.forEach(el => {
      el.addEventListener('pointermove', e => {
        const rect = el.getBoundingClientRect();
        const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 9;
        const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 7;
        el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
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
    let width = 320;
    let height = 420;
    let nodes = [];
    let edges = [];
    let pulses = [];
    let ripples = [];
    let isVisible = true;
    let rafId = null;

    const pointer = {
      rawX: -9999,
      rawY: -9999,
      x: -9999,
      y: -9999,
      active: false,
      lastPulseAt: 0
    };

    const buildLattice = (w, h) => {
      width = w;
      height = h;
      nodes = [];
      edges = [];
      const spacing = width < 640 ? 78 : 86;
      const rowH = spacing * 0.866;
      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / rowH) + 2;

      for (let r = -1; r < rows; r++) {
        for (let c = -1; c < cols; c++) {
          const offsetX = r % 2 === 0 ? 0 : spacing * 0.5;
          if ((r + c * 2) % 5 === 0) continue;
          const jitterX = Math.sin(r * 12.989 + c * 78.233) * 9;
          const jitterY = Math.cos(r * 39.346 + c * 11.135) * 9;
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
          const d = Math.hypot(nodes[i].ax - nodes[j].ax, nodes[i].ay - nodes[j].ay);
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
      if (!node || node.neighbors.length === 0 || pulses.length > 28) return;
      const toIdx = node.neighbors[Math.floor(Math.random() * node.neighbors.length)];
      pulses.push({
        from: fromIdx,
        to: toIdx,
        t: 0,
        speed: 0.022 + Math.random() * 0.017,
        hopsLeft: 2 + Math.floor(Math.random() * 3),
        color,
        curveSign: Math.random() < 0.5 ? 1 : -1,
        trail: []
      });
    };

    const renderFrame = now => {
      ctx.clearRect(0, 0, width, height);
      const time = now * 0.00072;

      // Smooth pointer inertia
      if (pointer.active) {
        if (pointer.x < -1000) {
          pointer.x = pointer.rawX;
          pointer.y = pointer.rawY;
        } else {
          pointer.x += (pointer.rawX - pointer.x) * 0.22;
          pointer.y += (pointer.rawY - pointer.y) * 0.22;
        }
      }

      // Multi-ring harmonic ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        if (rp.delay > 0) {
          rp.delay -= 1;
          continue;
        }
        rp.r += rp.speed;
        rp.alpha *= 0.964;
        if (rp.alpha < 0.02 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
        }
      }

      const influenceR = 185;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const driftX = Math.sin(time + n.phase) * 3.4;
        const driftY = Math.cos(time * 0.85 + n.phase * 1.3) * 3.4;
        n.vx += (n.ax + driftX - n.x) * 0.044;
        n.vy += (n.ay + driftY - n.y) * 0.044;

        let localEnergy = 0;
        if (pointer.active) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < influenceR && dist > 0.1) {
            const falloff = 1 - dist / influenceR;
            const push = falloff * falloff * 2.5;
            n.vx += (dx / dist) * push;
            n.vy += (dy / dist) * push;
            localEnergy = Math.max(localEnergy, falloff);
          }
        }

        for (let k = 0; k < ripples.length; k++) {
          const rp = ripples[k];
          if (rp.delay > 0) continue;
          const d = Math.hypot(n.x - rp.x, n.y - rp.y);
          const band = Math.abs(d - rp.r);
          if (band < 30) {
            const boost = (1 - band / 30) * rp.alpha;
            localEnergy = Math.max(localEnergy, boost * 1.3);
          }
        }

        n.vx *= 0.84;
        n.vy *= 0.84;
        n.x += n.vx;
        n.y += n.vy;
        n.energy = Math.max(localEnergy, n.energy * 0.925);
      }

      // Soft optical halo following cursor
      if (pointer.active) {
        const grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 220);
        grad.addColorStop(0, 'rgba(182, 214, 70, 0.14)');
        grad.addColorStop(0.5, 'rgba(104, 175, 198, 0.065)');
        grad.addColorStop(1, 'rgba(247, 249, 247, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(pointer.x - 220, pointer.y - 220, 440, 440);
      }

      // Draw molecular/lattice bonds
      for (let i = 0; i < edges.length; i++) {
        const [aIdx, bIdx] = edges[i];
        const a = nodes[aIdx];
        const b = nodes[bIdx];
        const e = Math.max(a.energy, b.energy);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        if (e > 0.12) {
          ctx.strokeStyle = `rgba(98, 136, 22, ${(0.08 + e * 0.36).toFixed(3)})`;
          ctx.lineWidth = 0.8 + e * 1.15;
        } else {
          ctx.strokeStyle = 'rgba(20, 42, 56, 0.068)';
          ctx.lineWidth = 0.75;
        }
        ctx.stroke();
      }

      // Draw harmonic excitation ripples
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        if (rp.delay > 0) continue;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = rp.tint === 'cold'
          ? `rgba(42, 132, 168, ${(rp.alpha * 0.36).toFixed(3)})`
          : `rgba(110, 148, 22, ${(rp.alpha * 0.44).toFixed(3)})`;
        ctx.lineWidth = rp.tint === 'cold' ? 1.2 : 1.65;
        ctx.stroke();
      }

      // Draw nodes with subtle phase halos when excited
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const baseR = n.kind === 'accent' ? 2.45 : 1.75;
        const r = baseR + n.energy * 2.5;
        if (n.energy > 0.36) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, r + 4.5 * n.energy, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(118, 152, 18, ${(n.energy * 0.24).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        if (n.energy > 0.2) {
          ctx.fillStyle = `rgba(118, 152, 18, ${(0.35 + n.energy * 0.65).toFixed(3)})`;
        } else if (n.kind === 'accent') {
          ctx.fillStyle = 'rgba(56, 114, 130, 0.25)';
        } else {
          ctx.fillStyle = 'rgba(20, 42, 56, 0.165)';
        }
        ctx.fill();
      }

      // Curved luminous charge-hopping pulses with comet tails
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
          to.energy = Math.min(1, to.energy + 0.78);
          if (p.hopsLeft > 0 && to.neighbors.length > 0) {
            const choices = to.neighbors.filter(idx => idx !== p.from);
            const nextIdx = choices.length > 0
              ? choices[Math.floor(Math.random() * choices.length)]
              : to.neighbors[0];
            p.from = p.to;
            p.to = nextIdx;
            p.t = 0;
            p.hopsLeft -= 1;
            p.curveSign = -p.curveSign;
          } else {
            pulses.splice(i, 1);
            continue;
          }
        }

        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const midX = (from.x + to.x) * 0.5 - dy * 0.12 * p.curveSign;
        const midY = (from.y + to.y) * 0.5 + dx * 0.12 * p.curveSign;
        const u = 1 - p.t;
        const px = u * u * from.x + 2 * u * p.t * midX + p.t * p.t * to.x;
        const py = u * u * from.y + 2 * u * p.t * midY + p.t * p.t * to.y;

        p.trail.push({ x: px, y: py });
        if (p.trail.length > 9) p.trail.shift();

        const isHot = p.color === 'hot';
        const trailRgb = isHot ? '130, 174, 14' : '42, 132, 168';
        for (let k = 1; k < p.trail.length; k++) {
          const frac = k / p.trail.length;
          ctx.beginPath();
          ctx.moveTo(p.trail[k - 1].x, p.trail[k - 1].y);
          ctx.lineTo(p.trail[k].x, p.trail[k].y);
          ctx.strokeStyle = `rgba(${trailRgb}, ${(frac * 0.55).toFixed(3)})`;
          ctx.lineWidth = 2.1 * frac;
          ctx.stroke();
        }

        const glowR = 11.5;
        const g = ctx.createRadialGradient(px, py, 0, px, py, glowR);
        if (isHot) {
          g.addColorStop(0, 'rgba(130, 174, 14, 0.95)');
          g.addColorStop(0.45, 'rgba(204, 232, 92, 0.55)');
          g.addColorStop(1, 'rgba(204, 232, 92, 0)');
        } else {
          g.addColorStop(0, 'rgba(42, 132, 168, 0.92)');
          g.addColorStop(0.45, 'rgba(132, 200, 228, 0.5)');
          g.addColorStop(1, 'rgba(132, 200, 228, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = isHot ? '#4f6608' : '#1b5f7a';
        ctx.fill();
      }

      if (pulses.length < 4 && Math.random() < 0.02 && nodes.length > 0) {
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

    bindResponsiveCanvas(heroCanvas, (w, h) => {
      buildLattice(w, h);
      if (prefersReducedMotion.matches) renderFrame(performance.now());
    });
    renderFrame(performance.now());

    if (!prefersReducedMotion.matches) {
      heroStage.addEventListener('pointermove', e => {
        const rect = heroStage.getBoundingClientRect();
        pointer.rawX = e.clientX - rect.left;
        pointer.rawY = e.clientY - rect.top;
        pointer.active = true;

        const now = performance.now();
        if (now - pointer.lastPulseAt > 170) {
          let closest = -1;
          let bestD = 92;
          for (let i = 0; i < nodes.length; i++) {
            const d = Math.hypot(nodes[i].x - pointer.rawX, nodes[i].y - pointer.rawY);
            if (d < bestD) {
              bestD = d;
              closest = i;
            }
          }
          if (closest >= 0) {
            spawnPulse(closest, Math.random() < 0.58 ? 'hot' : 'cold');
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
        ripples.push({ x: cx, y: cy, r: 8, maxR: 330, alpha: 0.96, speed: 5.4, delay: 0, tint: 'hot' });
        ripples.push({ x: cx, y: cy, r: 6, maxR: 270, alpha: 0.84, speed: 4.3, delay: 7, tint: 'cold' });

        const nearest = nodes
          .map((n, idx) => ({ idx, d: Math.hypot(n.x - cx, n.y - cy) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, 6);
        nearest.forEach((item, k) => {
          spawnPulse(item.idx, k % 2 === 0 ? 'hot' : 'cold');
        });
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
   * 6. GOOGLE CLOUD SIMPLIFIED ARCHITECTURE & ANOMALY FLOWCHART CANVAS
   * NDA-safe public conceptual pipeline:
   *   5 PB Raw Logs --[50,000x]--> 100 GB Fingerprints --> Unsupervised BSTS --> <5 min Triage
   * Designed so CS engineers, chemists, and general STEM readers all grasp it.
   * ========================================================================= */
  const gcpCanvas = document.getElementById('gcp-flow-canvas');
  const gcpModePills = Array.from(document.querySelectorAll('.gcp-mode-pill'));
  const gcpFlowNote = document.getElementById('gcp-flow-note');

  if (gcpCanvas) {
    const ctx = gcpCanvas.getContext('2d');
    let gw = 800;
    let gh = 236;
    let gcpVisible = true;
    let gcpRaf = null;
    let mode = 'spike'; // 'spike' | 'drift' | 'shift'
    let hoveredStage = -1;
    let modeStartMs = performance.now();

    const modeCopy = {
      spike: '<strong>Point Spike:</strong> Unsupervised BSTS catches a sudden abnormal burst above the learned client rhythm—pinpointing <em>who</em>, <em>where</em>, and <em>what</em> changed in &lt;5 min instead of hours of manual log scanning.',
      drift: '<strong>Trend Drift:</strong> Even when total traffic volume looks normal, the model detects a slow creeping degradation in transaction behavior before it cascades into a regional outage.',
      shift: '<strong>Level Shift:</strong> Flags a sustained step-change right after a regression rollout—comparable to spotting a sudden phase transition or baseline shift in an experimental spectroscopy trace.'
    };

    const stageCopy = [
      '<strong>Stage 01 · Massive Raw Telemetry (5 PB):</strong> Millions of cloud actions generate petabytes of noisy logs—far too vast to scan manually during an active incident.',
      '<strong>Stage 02 · 50,000× SQL Compression (100 GB):</strong> Distributed aggregation distills raw rows into compact per-client behavioral fingerprints (like compressing MD frames into key collective variables).',
      '<strong>Stage 03 · Unsupervised BSTS Anomaly Model:</strong> Learns each service’s normal seasonal rhythm directly inside SQL—automatically flagging spikes, drift, and shifts without labeled failure data.',
      '<strong>Stage 04 · Accelerated On-Call Triage (Hours → &lt;5 min):</strong> Interactive dashboard &amp; agent protocols pinpoint <em>Who · Where · What</em> in under 5 minutes (~24×+ faster debugging).'
    ];

    // Streaming raw particles + compressed packets
    const rawParticles = Array.from({ length: 34 }, (_, i) => ({
      u: Math.random(),
      lane: (i % 7) / 6,
      speed: 0.0055 + Math.random() * 0.0045,
      size: 1.4 + Math.random() * 1.4,
      hue: i % 5 === 0 ? '#ddf281' : i % 3 === 0 ? '#a8d9ef' : '#6c95a3'
    }));

    const fpPackets = Array.from({ length: 9 }, (_, i) => ({
      u: i / 9,
      row: i % 3,
      speed: 0.0062
    }));

    const getStageLayout = (w, h) => {
      if (w < 540) {
        // Mobile vertical 4-stage stack with downward arrows — zero text collision!
        const padX = 10;
        const padY = 10;
        const gapY = 22;
        const bw = w - padX * 2;
        const bh = (h - padY * 2 - gapY * 3) / 4;
        return {
          mode: 'vertical',
          boxes: [0, 1, 2, 3].map(i => ({
            x: padX,
            y: padY + i * (bh + gapY),
            w: bw,
            h: bh
          }))
        };
      }
      if (w < 780) {
        // Tablet 2x2 layout
        const pad = 12;
        const gap = 14;
        const bw = (w - pad * 2 - gap) / 2;
        const bh = (h - pad * 2 - gap) / 2;
        return {
          mode: 'grid2x2',
          boxes: [
            { x: pad, y: pad, w: bw, h: bh },
            { x: pad + bw + gap, y: pad, w: bw, h: bh },
            { x: pad, y: pad + bh + gap, w: bw, h: bh },
            { x: pad + bw + gap, y: pad + bh + gap, w: bw, h: bh }
          ]
        };
      }
      // Desktop 4-column horizontal flow with spacious connector gaps
      const padX = 14;
      const padY = 14;
      const gap = 46;
      const usableW = w - padX * 2 - gap * 3;
      const weights = [0.21, 0.21, 0.34, 0.24];
      const boxes = [];
      let curX = padX;
      for (let i = 0; i < 4; i++) {
        const bw = usableW * weights[i];
        boxes.push({ x: curX, y: padY, w: bw, h: h - padY * 2 });
        curX += bw + gap;
      }
      return { mode: 'horizontal', boxes };
    };

    const roundRectPath = (c, x, y, w, h, r) => {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y);
      c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r);
      c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    };

    const drawGcpFlow = now => {
      ctx.clearRect(0, 0, gw, gh);
      const t = (now - modeStartMs) * 0.001;
      const scanPhase = prefersReducedMotion.matches ? 0.72 : ((t * 0.22) % 1);
      const layout = getStageLayout(gw, gh);
      const boxes = layout.boxes;
      const isVertical = layout.mode === 'vertical';

      // Draw inter-stage connectors
      const connectorLabels = ['50,000×', 'SQL TVF', 'ALERT'];
      if (layout.mode === 'horizontal') {
        for (let i = 0; i < 3; i++) {
          const a = boxes[i];
          const b = boxes[i + 1];
          const x1 = a.x + a.w + 3;
          const x2 = b.x - 3;
          const midX = (x1 + x2) * 0.5;
          const cy = a.y + a.h * 0.54;

          if (i === 0) {
            ctx.beginPath();
            ctx.moveTo(x1, a.y + a.h * 0.30);
            ctx.lineTo(x2, b.y + b.h * 0.46);
            ctx.lineTo(x2, b.y + b.h * 0.62);
            ctx.lineTo(x1, a.y + a.h * 0.78);
            ctx.closePath();
            ctx.fillStyle = 'rgba(221, 242, 129, 0.14)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(221, 242, 129, 0.45)';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(x1, cy);
            ctx.lineTo(x2 - 5, cy);
            ctx.strokeStyle = i === 2 ? 'rgba(221, 242, 129, 0.72)' : 'rgba(168, 217, 239, 0.58)';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x2 - 1, cy);
            ctx.lineTo(x2 - 7, cy - 4);
            ctx.lineTo(x2 - 7, cy + 4);
            ctx.closePath();
            ctx.fillStyle = i === 2 ? '#ddf281' : '#a8d9ef';
            ctx.fill();
          }

          ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = i === 0 || i === 2 ? '#ddf281' : '#a8d9ef';
          ctx.fillText(connectorLabels[i], midX, i === 0 ? a.y + a.h * 0.24 : cy - 10);
        }
      } else if (isVertical) {
        for (let i = 0; i < 3; i++) {
          const a = boxes[i];
          const b = boxes[i + 1];
          const cx = a.x + a.w * 0.5;
          const y1 = a.y + a.h + 2;
          const y2 = b.y - 2;
          ctx.beginPath();
          ctx.moveTo(cx, y1);
          ctx.lineTo(cx, y2 - 4);
          ctx.strokeStyle = i === 0 || i === 2 ? 'rgba(221, 242, 129, 0.72)' : 'rgba(168, 217, 239, 0.58)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, y2 - 1);
          ctx.lineTo(cx - 4, y2 - 6);
          ctx.lineTo(cx + 4, y2 - 6);
          ctx.closePath();
          ctx.fillStyle = i === 0 || i === 2 ? '#ddf281' : '#a8d9ef';
          ctx.fill();

          ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = i === 0 || i === 2 ? '#ddf281' : '#a8d9ef';
          ctx.fillText(connectorLabels[i], cx + 9, (y1 + y2) * 0.5 + 3);
        }
      }

      // Draw each stage card container
      const stageHeaders = [
        { num: '01', title: 'RAW LOGS', badge: '5 PB' },
        { num: '02', title: 'FINGERPRINTS', badge: '100 GB' },
        { num: '03', title: 'UNSUPERVISED BSTS', badge: mode === 'spike' ? 'SPIKE' : mode === 'drift' ? 'DRIFT' : 'SHIFT' },
        { num: '04', title: 'ON-CALL TRIAGE', badge: '<5 MIN' }
      ];

      boxes.forEach((b, idx) => {
        const isHov = hoveredStage === idx;
        roundRectPath(ctx, b.x, b.y, b.w, b.h, 3);
        ctx.fillStyle = isHov ? 'rgba(24, 52, 66, 0.88)' : 'rgba(14, 33, 44, 0.82)';
        ctx.fill();
        ctx.lineWidth = isHov ? 1.5 : 1;
        ctx.strokeStyle = isHov
          ? 'rgba(221, 242, 129, 0.72)'
          : idx === 2 || idx === 3
            ? 'rgba(221, 242, 129, 0.28)'
            : 'rgba(168, 217, 239, 0.22)';
        ctx.stroke();

        // Top header line inside card
        ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#9bb5bc';
        ctx.fillText(`${stageHeaders[idx].num} · ${stageHeaders[idx].title}`, b.x + 10, b.y + 18);

        // Right pill badge
        ctx.textAlign = 'right';
        ctx.fillStyle = idx === 0 ? '#a8d9ef' : '#ddf281';
        ctx.fillText(stageHeaders[idx].badge, b.x + b.w - 10, b.y + 18);

        ctx.beginPath();
        ctx.moveTo(b.x + 8, b.y + 25);
        ctx.lineTo(b.x + b.w - 8, b.y + 25);
        ctx.strokeStyle = 'rgba(168, 217, 239, 0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // --- STAGE 01: MASSIVE RAW LOG STREAM COMPRESSING INTO FUNNEL ---
      {
        const b = boxes[0];
        const innerX = b.x + 10;
        const innerY = b.y + 34;
        const innerW = b.w - 20;
        const innerH = b.h - 62;

        // Subtle funnel guide lines
        ctx.beginPath();
        ctx.moveTo(innerX, innerY + 4);
        ctx.lineTo(innerX + innerW, innerY + innerH * 0.36);
        ctx.moveTo(innerX, innerY + innerH - 4);
        ctx.lineTo(innerX + innerW, innerY + innerH * 0.64);
        ctx.strokeStyle = 'rgba(168, 217, 239, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        rawParticles.forEach(p => {
          if (!prefersReducedMotion.matches) {
            p.u += p.speed;
            if (p.u > 1) p.u -= 1;
          }
          const px = innerX + p.u * innerW;
          const spread = (1 - p.u * 0.76);
          const centerOffset = (p.lane - 0.5) * innerH * 0.88 * spread;
          const py = innerY + innerH * 0.5 + centerOffset + Math.sin(p.u * 10 + p.lane * 8) * 2.2 * spread;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.hue;
          ctx.globalAlpha = 0.45 + 0.5 * (1 - p.u * 0.4);
          ctx.fill();
        });
        ctx.globalAlpha = 1;

        ctx.font = '500 9.5px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#c5d7dc';
        ctx.fillText('Billions of raw txns', b.x + 10, b.y + b.h - 11);
      }

      // --- STAGE 02: COMPACT BEHAVIORAL FINGERPRINT TRACKS ---
      {
        const b = boxes[1];
        const innerX = b.x + 10;
        const innerY = b.y + 32;
        const innerW = b.w - 20;
        const innerH = b.h - 54;
        const rowCount = b.h < 120 ? 2 : 3;
        const rowLabels = ['Client A', 'Client B', 'Client C'];

        for (let r = 0; r < rowCount; r++) {
          const ry = innerY + (r + 0.5) * (innerH / rowCount);
          const rowH = Math.min(18, (innerH / rowCount) - 5);
          ctx.fillStyle = 'rgba(168, 217, 239, 0.08)';
          roundRectPath(ctx, innerX, ry - rowH / 2, innerW, rowH, 2);
          ctx.fill();
          ctx.strokeStyle = r === 1 ? 'rgba(221, 242, 129, 0.35)' : 'rgba(168, 217, 239, 0.16)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.font = '600 8px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = r === 1 ? '#ddf281' : '#a8c3ca';
          ctx.fillText(rowLabels[r], innerX + 5, ry + 3);

          // Tiny sparkline inside each fingerprint row
          ctx.beginPath();
          const spStart = innerX + Math.min(54, innerW * 0.34);
          const spW = Math.max(24, innerX + innerW - spStart - 6);
          for (let s = 0; s <= 12; s++) {
            const sx = spStart + (s / 12) * spW;
            const wave = Math.sin(s * 0.9 + r * 2.1 + t * 1.4) * 2.8;
            const anomalyBump = r === 1 && s === 9 ? -4.5 : 0;
            const sy = ry + wave + anomalyBump;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = r === 1 ? '#ddf281' : '#7cb9cf';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }

        // Gliding compressed digest pulse dots (confined strictly to sparkline track)
        const fpSpStart = innerX + Math.min(54, innerW * 0.34);
        const fpSpW = Math.max(24, innerX + innerW - fpSpStart - 6);
        fpPackets.forEach(pk => {
          if (!prefersReducedMotion.matches) {
            pk.u += pk.speed;
            if (pk.u > 1) pk.u -= 1;
          }
          const rIdx = pk.row % rowCount;
          const ry = innerY + (rIdx + 0.5) * (innerH / rowCount);
          const px = fpSpStart + pk.u * fpSpW;
          ctx.beginPath();
          ctx.arc(px, ry, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = rIdx === 1 ? '#ddf281' : '#a8d9ef';
          ctx.fill();
        });

        ctx.font = '500 9px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#c5d7dc';
        ctx.fillText('50,000× smaller · QPS-free', b.x + 10, b.y + b.h - 9);
      }

      // --- STAGE 03: LIVE UNSUPERVISED BSTS BASELINE + ANOMALY DETECTOR ---
      let anomalyDetected = false;
      {
        const b = boxes[2];
        const padL = 12;
        const padR = 12;
        const padT = 36;
        const padB = 30;
        const px0 = b.x + padL;
        const py0 = b.y + padT;
        const pw = b.w - padL - padR;
        const ph = b.h - padT - padB;

        const samples = 56;
        const baseY = u => py0 + ph * 0.68 - Math.sin(u * Math.PI * 3.5) * (ph * 0.08);
        const signalY = u => {
          const base = baseY(u);
          const noise = Math.sin(u * 42 + 1.1) * 1.8;
          if (mode === 'spike') {
            const spike = Math.exp(-Math.pow((u - 0.64) / 0.032, 2)) * (ph * 0.58);
            return base - spike + noise;
          }
          if (mode === 'drift') {
            const ramp = u > 0.35 ? Math.min(1, (u - 0.35) / 0.45) * (ph * 0.44) : 0;
            return base - ramp + noise;
          }
          // level shift
          const plateau = (u > 0.42 && u < 0.84) ? ph * 0.40 : 0;
          return base - plateau + noise;
        };

        const bandH = ph * 0.14;
        // Bayesian learned confidence envelope
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const x = px0 + u * pw;
          const y = baseY(u) - bandH;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = samples; i >= 0; i--) {
          const u = i / samples;
          const x = px0 + u * pw;
          const y = baseY(u) + bandH;
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(168, 217, 239, 0.14)';
        ctx.fill();

        // Learned baseline dashed line
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const x = px0 + u * pw;
          const y = baseY(u);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(168, 217, 239, 0.62)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.setLineDash([]);

        // Observed behavioral signal curve
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const x = px0 + u * pw;
          const y = signalY(u);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#ddf281';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Moving BSTS scanline
        const scanX = px0 + scanPhase * pw;
        const scanY = signalY(scanPhase);
        ctx.beginPath();
        ctx.moveTo(scanX, py0);
        ctx.lineTo(scanX, py0 + ph);
        ctx.strokeStyle = 'rgba(221, 242, 129, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Anomaly highlight marker point
        const anomU = mode === 'spike' ? 0.64 : mode === 'drift' ? 0.72 : 0.56;
        const ax = px0 + anomU * pw;
        const ay = signalY(anomU);
        anomalyDetected = scanPhase >= anomU - 0.04;

        const pulseScale = anomalyDetected ? 1 + Math.sin(now * 0.01) * 0.22 : 0.7;
        const glow = ctx.createRadialGradient(ax, ay, 0, ax, ay, 14 * pulseScale);
        glow.addColorStop(0, anomalyDetected ? 'rgba(245, 142, 114, 0.95)' : 'rgba(221, 242, 129, 0.45)');
        glow.addColorStop(1, 'rgba(245, 142, 114, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ax, ay, 14 * pulseScale, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(ax, ay, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = anomalyDetected ? '#ff9f84' : '#ddf281';
        ctx.fill();

        if (anomalyDetected) {
          ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffaa90';
          ctx.fillText('ANOMALY CAUGHT', Math.min(px0 + pw - 42, Math.max(px0 + 42, ax)), Math.max(py0 + 10, ay - 10));
        }

        // Tiny legend inside plot
        ctx.font = '500 9px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#a8d9ef';
        ctx.fillText('--- Learned baseline', b.x + 10, b.y + b.h - 11);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ddf281';
        ctx.fillText('Observed signal', b.x + b.w - 10, b.y + b.h - 11);
      }

      // --- STAGE 04: ON-CALL TRIAGE SPEEDUP (HOURS -> <5 MIN) ---
      {
        const b = boxes[3];
        const ix = b.x + 11;
        const iw = b.w - 22;
        const compactRow = b.h < 120;
        const barY1 = b.y + (compactRow ? 39 : 42);
        const barY2 = b.y + (compactRow ? 66 : 74);

        // Before bar (Manual log scan: Hours)
        ctx.font = '500 8px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#9bb5bc';
        ctx.fillText('MANUAL SCAN', ix, barY1 - 4);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#e5a38d';
        ctx.fillText('Hours', ix + iw, barY1 - 4);

        roundRectPath(ctx, ix, barY1, iw, 8, 2);
        ctx.fillStyle = 'rgba(245, 142, 114, 0.25)';
        ctx.fill();
        roundRectPath(ctx, ix, barY1, iw * 0.94, 8, 2);
        ctx.fillStyle = 'rgba(245, 142, 114, 0.72)';
        ctx.fill();

        // After bar (BSTS + Dashboard: <5 min)
        ctx.textAlign = 'left';
        ctx.fillStyle = '#d2e2e5';
        ctx.fillText('ML + DASHBOARD', ix, barY2 - 4);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ddf281';
        ctx.fillText('<5 min', ix + iw, barY2 - 4);

        roundRectPath(ctx, ix, barY2, iw, 8, 2);
        ctx.fillStyle = 'rgba(221, 242, 129, 0.14)';
        ctx.fill();
        roundRectPath(ctx, ix, barY2, Math.max(12, iw * 0.14), 8, 2);
        ctx.fillStyle = '#ddf281';
        ctx.fill();

        if (!compactRow) {
          // WHO / WHERE / WHAT diagnostic checklist (desktop tall card)
          const items = ['WHO · Culprit service', 'WHERE · Affected region', 'WHAT · Metric shift'];
          const listStart = b.y + 104;
          const stepH = Math.min(23, (b.h - 126) / 3);
          items.forEach((txt, idx) => {
            const y = listStart + idx * stepH;
            if (y > b.y + b.h - 24) return;
            const lit = anomalyDetected || idx === 0;
            ctx.beginPath();
            ctx.arc(ix + 5, y - 3, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = lit ? '#ddf281' : 'rgba(168, 217, 239, 0.35)';
            ctx.fill();
            ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.textAlign = 'left';
            ctx.fillStyle = lit ? '#eef5f2' : '#8aa5ad';
            ctx.fillText(txt, ix + 13, y);
          });

          // Bottom highlight speedup note
          ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#ddf281';
          ctx.fillText('~24×+ FASTER ROOT-CAUSE', b.x + 10, b.y + b.h - 9);
        } else {
          // Single crisp non-overlapping summary line for compact vertical mobile cards
          ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#ddf281';
          ctx.fillText('~24×+ FASTER · WHO / WHERE / WHAT', ix, b.y + b.h - 9);
        }
      }

      if (gcpVisible && !prefersReducedMotion.matches) {
        gcpRaf = requestAnimationFrame(drawGcpFlow);
      } else {
        gcpRaf = null;
      }
    };

    const startGcpLoop = () => {
      if (!gcpRaf && gcpVisible && !prefersReducedMotion.matches) {
        gcpRaf = requestAnimationFrame(drawGcpFlow);
      }
    };

    bindResponsiveCanvas(gcpCanvas, (w, h) => {
      gw = w;
      gh = h;
      drawGcpFlow(performance.now());
    });

    const setMode = newMode => {
      mode = newMode;
      modeStartMs = performance.now();
      gcpModePills.forEach(p => {
        const active = p.dataset.gcpMode === newMode;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-selected', String(active));
      });
      if (gcpFlowNote && hoveredStage < 0) {
        gcpFlowNote.innerHTML = modeCopy[newMode] || '';
      }
      if (prefersReducedMotion.matches) drawGcpFlow(performance.now());
    };

    gcpModePills.forEach(pill => {
      pill.addEventListener('click', () => setMode(pill.dataset.gcpMode));
    });

    gcpCanvas.addEventListener('pointermove', e => {
      const rect = gcpCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const boxes = getStageLayout(gw, gh).boxes;
      let found = -1;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
          found = i;
          break;
        }
      }
      if (found !== hoveredStage) {
        hoveredStage = found;
        gcpCanvas.style.cursor = found >= 0 ? 'pointer' : 'default';
        if (gcpFlowNote) {
          gcpFlowNote.innerHTML = found >= 0 ? stageCopy[found] : modeCopy[mode];
        }
        if (prefersReducedMotion.matches) drawGcpFlow(performance.now());
      }
    });

    gcpCanvas.addEventListener('pointerleave', () => {
      hoveredStage = -1;
      if (gcpFlowNote) gcpFlowNote.innerHTML = modeCopy[mode];
      if (prefersReducedMotion.matches) drawGcpFlow(performance.now());
    });

    if ('IntersectionObserver' in window) {
      const gcpObs = new IntersectionObserver(
        entries => {
          gcpVisible = entries[0].isIntersecting;
          if (gcpVisible) startGcpLoop();
        },
        { threshold: 0.05 }
      );
      gcpObs.observe(gcpCanvas);
    }
    startGcpLoop();
  }

  /* =========================================================================
   * 7. FRONTIERPHYSICS FAILURE-MODE INSPECTOR + 2-STAGE VERIFICATION CANVAS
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
      fpInspector.classList.remove('is-switching');
      void fpInspector.offsetWidth;
      fpInspector.innerHTML = `<span class="fp-inspector-tag">${info.tag}</span><p>${info.text}</p>`;
      fpInspector.classList.add('is-switching');
    };

    fpButtons.forEach(btn => {
      btn.addEventListener('mouseenter', () => setActiveFP(btn));
      btn.addEventListener('focus', () => setActiveFP(btn));
      btn.addEventListener('click', () => setActiveFP(btn));
    });
  }

  // Animated 2-stage verification filter canvas (#fp-sim-canvas)
  const fpSimCanvas = document.getElementById('fp-sim-canvas');
  if (fpSimCanvas) {
    const ctx = fpSimCanvas.getContext('2d');
    let fw = 420;
    let fh = 122;
    let fpVisible = true;
    let fpRaf = null;
    let lastSpawn = 0;
    const rollouts = [];
    const sparks = [];
    let spawnCount = 0;

    const spawnRollout = () => {
      // Cycle outcomes realistically: ~27% verified pass, ~45% blocked at Stage 1, ~28% rejected at Stage 2
      const kinds = ['block1', 'pass', 'block2', 'block1'];
      const kind = kinds[spawnCount % kinds.length];
      spawnCount += 1;
      rollouts.push({
        kind,
        x: 0.08,
        y: 0.5 + (Math.random() - 0.5) * 0.14,
        vx: 0.0055,
        vy: 0,
        state: 'active',
        alpha: 1
      });
    };

    const drawFpSim = now => {
      ctx.clearRect(0, 0, fw, fh);

      if (!prefersReducedMotion.matches && now - lastSpawn > 1350 && rollouts.length < 7) {
        spawnRollout();
        lastSpawn = now;
      }

      const nodesX = [fw * 0.14, fw * 0.43, fw * 0.71, fw * 0.90];
      const cy = fh * 0.46;

      // Connecting baseline rails
      ctx.strokeStyle = 'rgba(168, 217, 239, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(nodesX[0], cy);
      ctx.lineTo(nodesX[3], cy);
      ctx.stroke();

      // Deflection dotted paths downward from Stage 1 and Stage 2
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgba(245, 142, 114, 0.35)';
      ctx.beginPath();
      ctx.moveTo(nodesX[1], cy + 12);
      ctx.lineTo(nodesX[1] + 18, fh - 16);
      ctx.moveTo(nodesX[2], cy + 12);
      ctx.lineTo(nodesX[2] + 18, fh - 16);
      ctx.stroke();
      ctx.restore();

      // Draw 4 verification nodes
      const labels = [
        { top: 'SANDBOX', bot: 'AI Agent', col: '#a8d9ef' },
        { top: 'STAGE 01', bot: 'Code Verifier', col: '#ddf281' },
        { top: 'STAGE 02', bot: 'Rubric + Blocker', col: '#ddf281' },
        { top: 'PASS', bot: 'Verified', col: '#ddf281' }
      ];

      labels.forEach((lb, i) => {
        const nx = nodesX[i];
        const w = i === 3 ? 52 : Math.min(82, fw * 0.20);
        const h = 36;
        ctx.fillStyle = i === 3 ? 'rgba(221, 242, 129, 0.14)' : 'rgba(15, 34, 46, 0.92)';
        ctx.strokeStyle = i === 0 ? 'rgba(168, 217, 239, 0.45)' : 'rgba(221, 242, 129, 0.48)';
        ctx.lineWidth = 1.2;
        ctx.fillRect(nx - w / 2, cy - h / 2, w, h);
        ctx.strokeRect(nx - w / 2, cy - h / 2, w, h);

        ctx.textAlign = 'center';
        ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = lb.col;
        ctx.fillText(lb.top, nx, cy - 3);
        ctx.font = '500 8.5px Inter, sans-serif';
        ctx.fillStyle = '#e4eeec';
        ctx.fillText(lb.bot, nx, cy + 10);
      });

      // Bottom labels for blocked paths
      ctx.font = '600 8px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(245, 142, 114, 0.85)';
      ctx.fillText('× Shortcut / Self-Test', nodesX[1] + 10, fh - 7);
      ctx.fillText('× Physics Flaw', nodesX[2] + 10, fh - 7);

      // Update & draw rollouts
      for (let i = rollouts.length - 1; i >= 0; i--) {
        const r = rollouts[i];
        if (!prefersReducedMotion.matches) {
          r.x += r.vx;
          r.y += r.vy;
          if (r.state === 'active') {
            if (r.kind === 'block1' && r.x >= 0.42) {
              r.state = 'blocked';
              r.vx = 0.0014;
              r.vy = 0.011;
              sparks.push({ x: nodesX[1], y: cy, r: 4, alpha: 0.9, col: '245, 142, 114' });
            } else if (r.kind === 'block2' && r.x >= 0.70) {
              r.state = 'blocked';
              r.vx = 0.0014;
              r.vy = 0.011;
              sparks.push({ x: nodesX[2], y: cy, r: 4, alpha: 0.9, col: '246, 200, 110' });
            } else if (r.x >= 0.90) {
              r.state = 'passed';
              sparks.push({ x: nodesX[3], y: cy, r: 5, alpha: 1.0, col: '221, 242, 129' });
              rollouts.splice(i, 1);
              continue;
            }
          } else if (r.state === 'blocked') {
            r.alpha -= 0.032;
            if (r.alpha <= 0.04) {
              rollouts.splice(i, 1);
              continue;
            }
          }
        }

        const rx = r.x * fw;
        const ry = r.y * fh;
        const rgb = r.state === 'blocked'
          ? (r.kind === 'block1' ? '245, 142, 114' : '246, 200, 110')
          : (r.kind === 'pass' ? '221, 242, 129' : '168, 217, 239');

        const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, 9);
        g.addColorStop(0, `rgba(${rgb}, ${(0.95 * r.alpha).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(rx, ry, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${r.alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Draw sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.r += 0.95;
        sp.alpha *= 0.91;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${sp.col}, ${sp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        if (sp.alpha < 0.04) sparks.splice(i, 1);
      }

      if (fpVisible && !prefersReducedMotion.matches) {
        fpRaf = requestAnimationFrame(drawFpSim);
      } else {
        fpRaf = null;
      }
    };

    const startFpLoop = () => {
      if (!fpRaf && fpVisible && !prefersReducedMotion.matches) {
        fpRaf = requestAnimationFrame(drawFpSim);
      }
    };

    bindResponsiveCanvas(fpSimCanvas, (w, h) => {
      fw = w;
      fh = h;
      if (rollouts.length === 0) spawnRollout();
      drawFpSim(performance.now());
    });

    if ('IntersectionObserver' in window) {
      const fpObs = new IntersectionObserver(
        entries => {
          fpVisible = entries[0].isIntersecting;
          if (fpVisible) startFpLoop();
        },
        { threshold: 0.05 }
      );
      fpObs.observe(fpSimCanvas);
    }
    startFpLoop();
  }

  /* =========================================================================
   * 8. LIVE INTERACTIVE CTMC HOLE-BIFURCATION SIMULATOR (ACS CENT. SCI. '25)
   * Smoothly interpolated redox landscape, dual golden flash-quench laser
   * excitation, flowing probability-flux cues, and 3 one-click regime presets.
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
  const hbPresetBtns = Array.from(document.querySelectorAll('.hb-preset-btn'));

  if (hbCanvas) {
    const ctx = hbCanvas.getContext('2d');
    let cw = 520;
    let ch = 256;

    let uRep = parseFloat(hbUrepInput ? hbUrepInput.value : '1.60');
    let rL = parseFloat(hbRlInput ? hbRlInput.value : '10.0');
    let dispUrep = uRep;
    let dispRL = rL;
    let hoveredSite = -1;
    let hbVisible = false;
    let lastAutoPulseMs = 0;
    let flashRings = [];
    let laserBeams = [];
    let packets = [];
    let hbRaf = null;

    const sitesMeta = [
      { id: 'PMn', label: 'PMn(CF₃)₄', short: 'Mn-Por', baseEm: 1.60, branch: 'hot', role: 'Hot terminus · water-oxidation-strength acceptor' },
      { id: 'WH2', label: 'WH₂ (Trp)', short: 'WH₂', baseEm: 1.75, branch: 'hot', role: 'Hot-branch tryptophan relay (R = 5 Å)' },
      { id: 'WH1', label: 'WH₁ (Trp)', short: 'WH₁', baseEm: 1.90, branch: 'hot', role: 'First hot-branch acceptor (R_H = 5 Å from dimer)' },
      { id: 'B', label: 'W₁ / W₂ Dimer', short: 'W₁/W₂', baseEm: 1.10, branch: 'core', role: 'Photo-oxidized Trp dimer · Coulomb repulsion lifts W₁ upward' },
      { id: 'WL1', label: 'WL₁ (Trp)', short: 'WL₁', baseEm: 1.10, branch: 'cold', role: 'Cold-branch kinetic gate (tunable distance R_L)' },
      { id: 'WL2', label: 'WL₂ (Trp)', short: 'WL₂', baseEm: 1.05, branch: 'cold', role: 'Cold-branch tryptophan relay (R = 5 Å)' },
      { id: 'TyrHis', label: 'Tyr•–HisH⁺', short: 'Tyr–His', baseEm: 1.00, branch: 'cold', role: 'Cold terminus · low-potential proton-coupled sink' }
    ];

    const factorial = n => (n <= 1 ? 1 : n * factorial(n - 1));
    const computeKinetics = (rep, distL) => {
      const lamOut = 0.90;
      const hw = 0.15;
      const S = 0.50;
      const kBT = 0.02585;
      const beta = 0.60;
      const rH = 5.0;
      const emW1 = 1.10 + rep;

      const mjRate = (dG, R) => {
        let fcwd = 0;
        for (let n = 0; n <= 10; n++) {
          const w = (Math.exp(-S) * Math.pow(S, n)) / factorial(n);
          fcwd += w * Math.exp(-Math.pow(dG + lamOut + n * hw, 2) / (4 * lamOut * kBT));
        }
        return Math.exp(-beta * R) * fcwd;
      };

      const kHot = mjRate(1.90 - emW1, rH);
      const kHotBack = mjRate(emW1 - 1.90, rH);
      const hotEffective = kHot * (kHot / (kHot + kHotBack + 1e-18));

      const kShortDirect = mjRate(1.10 - emW1, distL);
      const kPrematureCold = mjRate(0.0, distL);
      const kSecondarySC = mjRate(-0.80, distL) * 0.55;
      const kLoss = kShortDirect + kPrematureCold + kSecondarySC;

      const rawYield = hotEffective / (hotEffective + kLoss + 1e-18);
      const yieldPct = Math.max(1, Math.min(99.4, rawYield * 100));
      return { emW1, yieldPct, lossPct: 100 - yieldPct };
    };

    const getSitePositions = (repVal, rlVal) => {
      const padLeft = 48;
      const padRight = 24;
      const padTop = 34;
      const padBot = 36;
      const plotW = cw - padLeft - padRight;
      const plotH = ch - padTop - padBot;

      const yFromEm = em => {
        const minEm = 0.82;
        const maxEm = 3.22;
        const norm = (em - minEm) / (maxEm - minEm);
        return padTop + plotH * (1 - Math.min(1, Math.max(0, norm)));
      };

      const extraGap = ((rlVal - 5.0) / 7.0) * 0.068;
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
        const em = idx === 3 ? 1.10 + repVal : s.baseEm;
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

    const syncPresetHighlights = () => {
      hbPresetBtns.forEach(btn => {
        const match = Math.abs(parseFloat(btn.dataset.urep) - uRep) < 0.03 &&
                      Math.abs(parseFloat(btn.dataset.rl) - rL) < 0.2;
        btn.classList.toggle('is-active', match);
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
          hbStatusNote.innerHTML = `<strong>Molecular voltage doubler (Optimal):</strong> Repulsion lifts <em>W</em><sub>1</sub> to ${emW1.toFixed(2)} V so the hot hole escapes fast to PMn(CF<sub>3</sub>)<sub>4</sub> (~10⁻⁵ s), then the cold hole exits to Tyr<sup>•</sup>–HisH<sup>+</sup> (~10⁻² s).`;
        } else if (uRep < 0.85) {
          hbStatusNote.innerHTML = `<strong>Fails without repulsion:</strong> <em>W</em><sub>1</sub> (${emW1.toFixed(2)} V &lt; 1.90 V) cannot reach the hot branch uphill, so both charges wastefully drain down the low-energy cold path.`;
        } else {
          hbStatusNote.innerHTML = `<strong>Kinetic short-circuit:</strong> Cold gate <em>R</em><sub>L</sub> = ${rL.toFixed(1)} Å is too close to <em>R</em><sub>H</sub> = 5 Å—premature cold transfer steals energy and cuts yield to ${Math.round(yieldPct)}%.`;
        }
      }
      syncPresetHighlights();
    };

    const fireFlashQuench = () => {
      const pts = getSitePositions(dispUrep, dispRL);
      const core = pts[3];
      const { yieldPct } = computeKinetics(uRep, rL);
      const isShortCircuit = yieldPct < 70 && Math.random() * 100 > yieldPct;

      lastAutoPulseMs = performance.now();
      laserBeams.push({ alpha: 1.0 });
      flashRings.push({ x: core.x, y: core.y, r: 5, alpha: 1.0, rgb: '246, 214, 122' });
      flashRings.push({ x: core.x, y: core.yColdCore, r: 5, alpha: 0.92, rgb: '246, 214, 122' });

      if (isShortCircuit) {
        packets.push({ route: [3, 4, 5, 6], seg: 0, t: 0, speed: 0.036, delay: 4, type: 'loss', fromCoreHigh: true, trail: [] });
        packets.push({ route: [3, 4, 5, 6], seg: 0, t: 0, speed: 0.026, delay: 18, type: 'cold', fromCoreHigh: false, trail: [] });
      } else {
        packets.push({ route: [3, 2, 1, 0], seg: 0, t: 0, speed: 0.044, delay: 4, type: 'hot', fromCoreHigh: true, trail: [] });
        packets.push({ route: [3, 4, 5, 6], seg: 0, t: 0, speed: 0.025, delay: 30, type: 'cold', fromCoreHigh: false, trail: [] });
      }
      startHbLoop();
    };

    const drawHbScene = now => {
      ctx.clearRect(0, 0, cw, ch);

      // Smooth parameter interpolation
      dispUrep += (uRep - dispUrep) * 0.16;
      dispRL += (rL - dispRL) * 0.16;
      if (Math.abs(uRep - dispUrep) < 0.002) dispUrep = uRep;
      if (Math.abs(rL - dispRL) < 0.01) dispRL = rL;

      const pts = getSitePositions(dispUrep, dispRL);
      const { yieldPct } = computeKinetics(dispUrep, dispRL);
      const dashOffset = prefersReducedMotion.matches ? 0 : (now * 0.022);

      // Top plain-language branch headers
      ctx.save();
      ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(221, 242, 129, 0.85)';
      ctx.fillText('← HOT BRANCH (HIGH OXIDIZING POWER)', 48, 15);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(168, 217, 239, 0.85)';
      ctx.fillText('COLD SINK →', cw - 14, 15);

      // Voltage gridlines (1.0 V, 1.8 V, 2.6 V)
      const gridVs = [1.0, 1.8, 2.6];
      ctx.textAlign = 'left';
      ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(184, 205, 207, 0.65)';
      ctx.strokeStyle = 'rgba(168, 217, 239, 0.10)';
      ctx.lineWidth = 1;
      gridVs.forEach(v => {
        const norm = (v - 0.82) / (3.22 - 0.82);
        const y = 34 + (ch - 70) * (1 - norm);
        ctx.beginPath();
        ctx.setLineDash([3, 5]);
        ctx.moveTo(40, y);
        ctx.lineTo(cw - 12, y);
        ctx.stroke();
        ctx.fillText(`${v.toFixed(1)}V`, 6, y + 3);
      });
      ctx.restore();

      const core = pts[3];

      // Dual golden photon excitation beams (2 hν) when firing
      for (let i = laserBeams.length - 1; i >= 0; i--) {
        const bm = laserBeams[i];
        bm.alpha *= 0.91;
        ctx.save();
        const gradTop = ctx.createLinearGradient(core.x, 18, core.x, core.y);
        gradTop.addColorStop(0, `rgba(246, 214, 122, 0)`);
        gradTop.addColorStop(1, `rgba(246, 214, 122, ${(bm.alpha * 0.85).toFixed(3)})`);
        ctx.strokeStyle = gradTop;
        ctx.lineWidth = 4 * bm.alpha + 1;
        ctx.beginPath();
        ctx.moveTo(core.x, 18);
        ctx.lineTo(core.x, core.y - 6);
        ctx.stroke();

        ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(246, 214, 122, ${bm.alpha.toFixed(3)})`;
        ctx.fillText('2 hν', core.x, 28);
        ctx.restore();
        if (bm.alpha < 0.04) laserBeams.splice(i, 1);
      }

      // Draw branch conduits + flowing kinetic flux dashes
      ctx.save();
      // Hot branch solid base
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = yieldPct >= 65 ? 'rgba(221, 242, 129, 0.45)' : 'rgba(221, 242, 129, 0.18)';
      ctx.beginPath();
      ctx.moveTo(pts[3].x, pts[3].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[0].x, pts[0].y);
      ctx.stroke();

      // Animated hot flux shimmer moving right->left (3 -> 0)
      if (yieldPct > 15) {
        ctx.setLineDash([5, 11]);
        ctx.lineDashOffset = -dashOffset * 1.4;
        ctx.strokeStyle = `rgba(221, 242, 129, ${(0.25 + (yieldPct / 100) * 0.65).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pts[3].x, pts[3].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[0].x, pts[0].y);
        ctx.stroke();
      }

      // Short-circuit leakage arc (visible when yield < 75%)
      if (yieldPct < 75) {
        ctx.setLineDash([3, 5]);
        ctx.lineDashOffset = -dashOffset * 1.1;
        ctx.strokeStyle = `rgba(245, 142, 114, ${((1 - yieldPct / 100) * 0.78).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pts[3].x, pts[3].y);
        ctx.quadraticCurveTo((pts[3].x + pts[4].x) * 0.5, (pts[3].y + pts[4].y) * 0.5 - 12, pts[4].x, pts[4].y);
        ctx.stroke();
      }

      // Cold branch kinetic gate (dashed) + relay
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = -dashOffset * 0.6;
      ctx.strokeStyle = 'rgba(168, 217, 239, 0.62)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(pts[3].x, pts[3].yColdCore);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(168, 217, 239, 0.52)';
      ctx.beginPath();
      ctx.moveTo(pts[4].x, pts[4].y);
      ctx.lineTo(pts[5].x, pts[5].y);
      ctx.lineTo(pts[6].x, pts[6].y);
      ctx.stroke();

      // Coulomb repulsion vertical lift bracket
      ctx.strokeStyle = 'rgba(246, 214, 122, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(core.x, core.yColdCore - 7);
      ctx.lineTo(core.x, core.y + 7);
      ctx.stroke();
      ctx.setLineDash([]);

      // Distance & repulsion annotations
      ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(221, 242, 129, 0.88)';
      ctx.fillText('R_H = 5 Å', pts[2].x * 0.56 + pts[3].x * 0.44, (pts[2].y + pts[3].y) * 0.5 - 15);
      ctx.fillStyle = dispRL < 7.5 ? '#ff9f84' : 'rgba(168, 217, 239, 0.9)';
      ctx.fillText(`R_L = ${dispRL.toFixed(1)} Å`, (pts[3].x + pts[4].x) * 0.5, pts[4].y + 18);

      ctx.fillStyle = '#f6d67a';
      ctx.textAlign = 'left';
      ctx.fillText(`+${dispUrep.toFixed(2)}eV`, core.x + 11, (core.y + core.yColdCore) * 0.5 + 3);
      ctx.restore();

      // Expanding flash & arrival rings
      for (let i = flashRings.length - 1; i >= 0; i--) {
        const ring = flashRings[i];
        ring.r += 1.6;
        ring.alpha *= 0.93;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${ring.rgb}, ${ring.alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (ring.alpha < 0.03) flashRings.splice(i, 1);
      }

      // Subtle ambient breathing aura around central Trp dimer
      const breathe = 0.5 + 0.5 * Math.sin(now * 0.003);
      const aura = ctx.createRadialGradient(core.x, core.y, 2, core.x, core.y, 18 + breathe * 6);
      aura.addColorStop(0, `rgba(221, 242, 129, ${(0.18 + breathe * 0.1).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(221, 242, 129, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(core.x, core.y, 24, 0, Math.PI * 2);
      ctx.fill();

      // Draw 7 redox sites
      pts.forEach((s, idx) => {
        const isHov = hoveredSite === idx;
        const isHot = s.branch === 'hot';
        const isCore = s.branch === 'core';

        const drawNode = (nx, ny, strokeCol, fillCol, radius) => {
          if (isHov) {
            ctx.beginPath();
            ctx.arc(nx, ny, radius + 7, 0, Math.PI * 2);
            ctx.fillStyle = isHot || isCore ? 'rgba(221, 242, 129, 0.2)' : 'rgba(168, 217, 239, 0.22)';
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
            const rgb = pk.type === 'hot' ? '221, 242, 129' : pk.type === 'loss' ? '245, 142, 114' : '168, 217, 239';
            flashRings.push({ x: endPt.x, y: endPt.y, r: 6, alpha: 0.98, rgb });
            flashRings.push({ x: endPt.x, y: endPt.y, r: 2, alpha: 0.72, rgb });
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

        const ease = pk.t < 0.5 ? 2 * pk.t * pk.t : 1 - Math.pow(-2 * pk.t + 2, 2) / 2;
        const px = ax + (bx - ax) * ease;
        const arch = -Math.sin(ease * Math.PI) * 15;
        const py = ay + (by - ay) * ease + arch;

        pk.trail.push({ x: px, y: py });
        if (pk.trail.length > 15) pk.trail.shift();

        const rgb = pk.type === 'hot' ? '221, 242, 129' : pk.type === 'loss' ? '245, 142, 114' : '168, 217, 239';
        for (let k = 1; k < pk.trail.length; k++) {
          const alpha = (k / pk.trail.length) * 0.75;
          ctx.beginPath();
          ctx.moveTo(pk.trail[k - 1].x, pk.trail[k - 1].y);
          ctx.lineTo(pk.trail[k].x, pk.trail[k].y);
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 2.8 * (k / pk.trail.length);
          ctx.stroke();
        }
        const g = ctx.createRadialGradient(px, py, 0, px, py, 14);
        g.addColorStop(0, `rgba(${rgb}, 1)`);
        g.addColorStop(0.48, `rgba(${rgb}, 0.45)`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      // Gentle periodic auto-pulse while in view so the physics stay alive
      if (hbVisible && !prefersReducedMotion.matches && packets.length === 0 && now - lastAutoPulseMs > 5600) {
        fireFlashQuench();
      }

      if (hbVisible && !prefersReducedMotion.matches) {
        hbRaf = requestAnimationFrame(drawHbScene);
      } else {
        hbRaf = null;
      }
    };

    const startHbLoop = () => {
      if (!hbRaf && hbVisible && !prefersReducedMotion.matches) {
        hbRaf = requestAnimationFrame(drawHbScene);
      }
    };

    bindResponsiveCanvas(hbCanvas, (w, h) => {
      cw = w;
      ch = h;
      drawHbScene(performance.now());
    });
    updateReadouts();
    drawHbScene(performance.now());

    if (hbUrepInput) {
      hbUrepInput.addEventListener('input', () => {
        uRep = parseFloat(hbUrepInput.value);
        updateReadouts();
        if (prefersReducedMotion.matches) drawHbScene(performance.now());
      });
    }
    if (hbRlInput) {
      hbRlInput.addEventListener('input', () => {
        rL = parseFloat(hbRlInput.value);
        updateReadouts();
        if (prefersReducedMotion.matches) drawHbScene(performance.now());
      });
    }
    hbPresetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        uRep = parseFloat(btn.dataset.urep);
        rL = parseFloat(btn.dataset.rl);
        if (hbUrepInput) hbUrepInput.value = String(uRep);
        if (hbRlInput) hbRlInput.value = String(rL);
        updateReadouts();
        fireFlashQuench();
      });
    });
    if (hbFireBtn) {
      hbFireBtn.addEventListener('click', fireFlashQuench);
    }

    hbCanvas.addEventListener('pointermove', e => {
      const rect = hbCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const pts = getSitePositions(dispUrep, dispRL);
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
        if (prefersReducedMotion.matches) drawHbScene(performance.now());
      }
    });

    hbCanvas.addEventListener('pointerleave', () => {
      hoveredSite = -1;
      if (hbTooltip) hbTooltip.hidden = true;
      if (prefersReducedMotion.matches) drawHbScene(performance.now());
    });

    hbCanvas.addEventListener('click', fireFlashQuench);

    if ('IntersectionObserver' in window) {
      const hbObs = new IntersectionObserver(
        entries => {
          hbVisible = entries[0].isIntersecting;
          if (hbVisible) {
            if (lastAutoPulseMs === 0 && !prefersReducedMotion.matches) {
              lastAutoPulseMs = performance.now() - 4800;
            }
            startHbLoop();
          }
        },
        { threshold: 0.12 }
      );
      hbObs.observe(hbCanvas);
    }
  }

  /* =========================================================================
   * 9. MOUSE-SCRUBBABLE EGFR 100K-STEP RL REWARD CURVE (JCAMD '26)
   * Strictly decoupled from CSS layout via bindResponsiveCanvas (ZERO layout
   * mutation on pointermove!). Features spring-damped glide, area gradient,
   * ambient traveling spark, and 4-objective drug balance readouts.
   * ========================================================================= */
  const rlCanvas = document.getElementById('egfr-rl-canvas');
  const rlStepBadge = document.getElementById('rl-step-badge');
  const rlRewardVal = document.getElementById('rl-reward-val');
  const rlGainVal = document.getElementById('rl-gain-val');
  const rlVinaVal = document.getElementById('rl-vina-val');
  const rlObjPot = document.getElementById('rl-obj-pot');
  const rlObjQed = document.getElementById('rl-obj-qed');
  const rlObjSa = document.getElementById('rl-obj-sa');
  const rlObjNov = document.getElementById('rl-obj-nov');

  if (rlCanvas) {
    const ctx = rlCanvas.getContext('2d');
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

    let targetStep = 100;
    let displayStep = 100;
    let rw = 440;
    let rh = 158;
    let rlVisible = false;
    let rlRaf = null;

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

    const syncRLReadouts = stepVal => {
      const sr = sampleCurve(stepVal);
      const gain = ((sr - 0.343) / 0.343) * 100;
      const frac = Math.min(1, Math.max(0, (sr - 0.343) / (0.500 - 0.343)));
      const vina = -8.38 + frac * (-9.20 - -8.38);

      if (rlStepBadge) rlStepBadge.textContent = stepVal < 1 ? 'Step 0 (Prior)' : `Step ${Math.round(stepVal)}k`;
      if (rlRewardVal) rlRewardVal.textContent = sr.toFixed(2);
      if (rlGainVal) rlGainVal.textContent = `${gain >= 0 ? '+' : ''}${gain.toFixed(1)}%`;
      if (rlVinaVal) rlVinaVal.textContent = `−${Math.abs(vina).toFixed(2)} kcal/mol`;

      // Reflect JCAMD 2026 multi-objective trade-off (potency & novelty rise sharply; SA trades off modestly)
      if (rlObjPot) rlObjPot.style.width = `${Math.round(48 + frac * 38)}%`;
      if (rlObjQed) rlObjQed.style.width = `${Math.round(58 + frac * 16)}%`;
      if (rlObjSa) rlObjSa.style.width = `${Math.round(78 - frac * 12)}%`;
      if (rlObjNov) rlObjNov.style.width = `${Math.round(42 + frac * 38)}%`;
    };

    const drawRL = now => {
      displayStep += (targetStep - displayStep) * 0.22;
      if (Math.abs(targetStep - displayStep) < 0.08) displayStep = targetStep;

      const padL = 36;
      const padR = 14;
      const padT = 18;
      const padB = 26;
      const pw = Math.max(80, rw - padL - padR);
      const ph = Math.max(50, rh - padT - padB);

      const xOf = s => padL + (s / 100) * pw;
      const yOf = r => padT + ph * (1 - (r - 0.24) / (0.55 - 0.24));

      ctx.clearRect(0, 0, rw, rh);

      // Reference dashed baselines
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

      drawRef(0.28, 'ChemBERTa Base 0.28', 'rgba(184, 205, 207, 0.58)', -4);
      drawRef(0.343, 'MLM Prior 0.34', 'rgba(168, 217, 239, 0.84)', -4);

      // Vertical translucent gradient fill beneath RL curve
      const areaGrad = ctx.createLinearGradient(0, yOf(0.51), 0, rh - padB);
      areaGrad.addColorStop(0, 'rgba(221, 242, 129, 0.18)');
      areaGrad.addColorStop(1, 'rgba(221, 242, 129, 0.01)');
      ctx.beginPath();
      curvePts.forEach((p, idx) => {
        const x = xOf(p.step);
        const y = yOf(p.r);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(xOf(100), rh - padB);
      ctx.lineTo(xOf(0), rh - padB);
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Confidence band
      ctx.beginPath();
      curvePts.forEach((p, idx) => {
        const x = xOf(p.step);
        const y = yOf(p.r + p.band);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      for (let i = curvePts.length - 1; i >= 0; i--) {
        ctx.lineTo(xOf(curvePts[i].step), yOf(curvePts[i].r - curvePts[i].band));
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(221, 242, 129, 0.12)';
      ctx.fill();

      // Full curve (dimmed past scrub point)
      ctx.beginPath();
      curvePts.forEach((p, idx) => {
        const x = xOf(p.step);
        const y = yOf(p.r);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = 'rgba(221, 242, 129, 0.42)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Highlighted trajectory from 0 -> displayStep
      ctx.beginPath();
      const segs = 40;
      for (let i = 0; i <= segs; i++) {
        const st = (i / segs) * displayStep;
        const x = xOf(st);
        const y = yOf(sampleCurve(st));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#ddf281';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Ambient traveling training spark along trajectory
      if (!prefersReducedMotion.matches && displayStep > 5) {
        const sparkStep = ((now * 0.018) % Math.max(10, displayStep));
        const spX = xOf(sparkStep);
        const spY = yOf(sampleCurve(sparkStep));
        const sg = ctx.createRadialGradient(spX, spY, 0, spX, spY, 7);
        sg.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        sg.addColorStop(0.5, 'rgba(221, 242, 129, 0.5)');
        sg.addColorStop(1, 'rgba(221, 242, 129, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(spX, spY, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Axes labels
      ctx.fillStyle = 'rgba(184, 205, 207, 0.72)';
      ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('0.50', 4, yOf(0.50) + 3);
      ctx.fillText('0.35', 4, yOf(0.35) + 3);
      ctx.fillText('0', padL, rh - 7);
      ctx.textAlign = 'center';
      ctx.fillText('50k steps', xOf(50), rh - 7);
      ctx.textAlign = 'right';
      ctx.fillText('100k', xOf(100), rh - 7);
      ctx.textAlign = 'left';

      // Interactive scrub crosshair & glowing dot
      const sx = xOf(displayStep);
      const sr = sampleCurve(displayStep);
      const sy = yOf(sr);

      ctx.save();
      ctx.strokeStyle = 'rgba(221, 242, 129, 0.62)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, padT);
      ctx.lineTo(sx, rh - padB);
      ctx.stroke();
      ctx.restore();

      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 13);
      g.addColorStop(0, 'rgba(221, 242, 129, 0.96)');
      g.addColorStop(1, 'rgba(221, 242, 129, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sx, sy, 4.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#142a38';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      syncRLReadouts(displayStep);

      if (rlVisible && !prefersReducedMotion.matches) {
        rlRaf = requestAnimationFrame(drawRL);
      } else {
        rlRaf = null;
      }
    };

    const startRlLoop = () => {
      if (!rlRaf && rlVisible && !prefersReducedMotion.matches) {
        rlRaf = requestAnimationFrame(drawRL);
      }
    };

    const handleScrub = clientX => {
      const rect = rlCanvas.getBoundingClientRect();
      const padL = 36;
      const padR = 14;
      const rel = (clientX - rect.left - padL) / Math.max(1, rect.width - padL - padR);
      targetStep = Math.min(100, Math.max(0, rel * 100));
      if (prefersReducedMotion.matches) {
        displayStep = targetStep;
        drawRL(performance.now());
      } else {
        startRlLoop();
      }
    };

    bindResponsiveCanvas(rlCanvas, (w, h) => {
      rw = w;
      rh = h;
      drawRL(performance.now());
    });

    rlCanvas.addEventListener('pointermove', e => handleScrub(e.clientX));
    rlCanvas.addEventListener('pointerdown', e => handleScrub(e.clientX));

    if ('IntersectionObserver' in window) {
      const rlObs = new IntersectionObserver(
        entries => {
          rlVisible = entries[0].isIntersecting;
          if (rlVisible) startRlLoop();
        },
        { threshold: 0.05 }
      );
      rlObs.observe(rlCanvas);
    }
    drawRL(performance.now());
  }

  /* =========================================================================
   * 10. BATTERY MATERIALS 5-DEFECT FAMILY EXPLORER + INTERACTIVE 3D MOTIF
   * True 3D perspective atomic viewer (hover to rotate) showing exact defect
   * motifs (Pristine, Monovacancy, Divacancy, Stone-Wales, Si4-Graphene).
   * ========================================================================= */
  const defectPills = Array.from(document.querySelectorAll('.defect-pill'));
  const defectBarBase = document.getElementById('defect-bar-base');
  const defectBarFt = document.getElementById('defect-bar-ft');
  const defectValBase = document.getElementById('defect-val-base');
  const defectValFt = document.getElementById('defect-val-ft');
  const defectDelta = document.getElementById('defect-delta');
  const defectEads = document.getElementById('defect-eads');
  const defectNote = document.getElementById('defect-note');
  const motifCanvas = document.getElementById('defect-motif-canvas');

  if (defectPills.length > 0 && defectBarBase && defectBarFt) {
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

    let activeDefectKey = 'si4';

    // Build stylized crystallographic 3D motifs for each of the 5 families
    const buildHexPatch = () => {
      const atoms = [];
      const a = 0.85;
      for (let q = -2; q <= 2; q++) {
        for (let r = -2; r <= 2; r++) {
          const cx = a * Math.sqrt(3) * (q + r / 2);
          const cy = a * 1.5 * r;
          const pts = [
            [cx, cy - a * 0.5],
            [cx, cy + a * 0.5]
          ];
          pts.forEach(([x, y]) => {
            if (Math.hypot(x, y) < 2.25) {
              const dup = atoms.some(at => Math.hypot(at.x - x, at.y - y) < 0.25);
              if (!dup) atoms.push({ x, y, z: 0, el: 'C' });
            }
          });
        }
      }
      return atoms;
    };

    const buildMotif = key => {
      let atoms = buildHexPatch();
      const bonds = [];
      const linkNearby = (maxD, filterFn) => {
        for (let i = 0; i < atoms.length; i++) {
          for (let j = i + 1; j < atoms.length; j++) {
            if (filterFn && !filterFn(atoms[i], atoms[j])) continue;
            const d = Math.hypot(atoms[i].x - atoms[j].x, atoms[i].y - atoms[j].y, atoms[i].z - atoms[j].z);
            if (d < maxD) bonds.push([i, j, 'C']);
          }
        }
      };

      if (key === 'pristine') {
        linkNearby(1.05);
        atoms.push({ x: 0.0, y: 0.0, z: 1.05, el: 'Li' });
      } else if (key === 'monovacancy') {
        // Remove atom closest to origin; highlight 3 dangling carbons
        let best = 0;
        let bestD = 99;
        atoms.forEach((at, i) => {
          const d = Math.hypot(at.x, at.y);
          if (d < bestD) { bestD = d; best = i; }
        });
        const removed = atoms.splice(best, 1)[0];
        const dang = [];
        atoms.forEach((at, i) => {
          if (Math.hypot(at.x - removed.x, at.y - removed.y) < 1.1) {
            at.el = 'Def';
            at.z = 0.16;
            dang.push(i);
          }
        });
        linkNearby(1.05);
        if (dang.length >= 2) bonds.push([dang[0], dang[1], 'strain']);
        atoms.push({ x: removed.x, y: removed.y, z: 0.68, el: 'Li' });
      } else if (key === 'divacancy') {
        // Remove central pair -> 5-8-5 void
        const byDist = atoms.map((at, i) => ({ i, d: Math.hypot(at.x, at.y) })).sort((a, b) => a.d - b.d);
        const rmIdx = new Set([byDist[0].i, byDist[1].i]);
        const c0 = atoms[byDist[0].i];
        const c1 = atoms[byDist[1].i];
        const mx = (c0.x + c1.x) * 0.5;
        const my = (c0.y + c1.y) * 0.5;
        atoms = atoms.filter((_, i) => !rmIdx.has(i));
        atoms.forEach(at => {
          if (Math.hypot(at.x - mx, at.y - my) < 1.48) {
            at.el = 'Def';
            at.z = 0.14;
          }
        });
        linkNearby(1.08);
        atoms.push({ x: mx, y: my, z: 0.65, el: 'Li' });
      } else if (key === 'stonewales') {
        // Rotate central C-C dimer by 90 deg -> 5-7-7-5 Stone-Wales motif
        const byDist = atoms.map((at, i) => ({ i, d: Math.hypot(at.x, at.y) })).sort((a, b) => a.d - b.d);
        const a0 = atoms[byDist[0].i];
        const a1 = atoms[byDist[1].i];
        const mx = (a0.x + a1.x) * 0.5;
        const my = (a0.y + a1.y) * 0.5;
        const dx = a0.x - mx;
        const dy = a0.y - my;
        a0.x = mx - dy; a0.y = my + dx; a0.z = 0.2; a0.el = 'Def';
        a1.x = mx + dy; a1.y = my - dx; a1.z = 0.2; a1.el = 'Def';
        linkNearby(1.12);
        bonds.push([byDist[0].i, byDist[1].i, 'sw']);
        atoms.push({ x: mx + 0.35, y: my - 0.1, z: 0.98, el: 'Li' });
      } else {
        // Si4 tetrahedral cluster anchored over graphene + elevated Li+
        linkNearby(1.05);
        const baseIdx = atoms.length;
        atoms.push({ x: -0.58, y: -0.34, z: 0.62, el: 'Si' });
        atoms.push({ x: 0.58, y: -0.34, z: 0.62, el: 'Si' });
        atoms.push({ x: 0.0, y: 0.64, z: 0.62, el: 'Si' });
        atoms.push({ x: 0.0, y: 0.0, z: 1.42, el: 'Si' });
        const siPairs = [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]];
        siPairs.forEach(([u, v]) => bonds.push([baseIdx + u, baseIdx + v, 'Si']));
        atoms.push({ x: 0.72, y: 0.52, z: 1.56, el: 'Li' });
      }

      return { atoms, bonds };
    };

    const motifCache = {
      pristine: buildMotif('pristine'),
      monovacancy: buildMotif('monovacancy'),
      divacancy: buildMotif('divacancy'),
      stonewales: buildMotif('stonewales'),
      si4: buildMotif('si4')
    };

    let mw = 140;
    let mh = 112;
    let motifVisible = false;
    let motifRaf = null;
    let userYaw = 0;
    let userPitch = 0;
    let targetYaw = 0;
    let targetPitch = 0;

    const drawMotif = now => {
      if (!motifCanvas) return;
      const ctx = motifCanvas.getContext('2d');
      ctx.clearRect(0, 0, mw, mh);

      userYaw += (targetYaw - userYaw) * 0.12;
      userPitch += (targetPitch - userPitch) * 0.12;

      const idleYaw = prefersReducedMotion.matches ? 0.35 : Math.sin(now * 0.00085) * 0.55;
      const yaw = idleYaw + userYaw;
      const pitch = 0.88 + userPitch;

      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);

      const motif = motifCache[activeDefectKey] || motifCache.si4;
      const scale = Math.min(mw, mh) * 0.24;
      const cx = mw * 0.5;
      const cyCenter = mh * 0.48;

      const projected = motif.atoms.map((at, idx) => {
        const x1 = at.x * cy - at.y * sy;
        const y1 = at.x * sy + at.y * cy;
        const y2 = y1 * cp - at.z * sp;
        const z2 = y1 * sp + at.z * cp;
        const persp = 6.2 / (6.2 - z2);
        return {
          idx,
          el: at.el,
          sx: cx + x1 * scale * persp,
          sy: cyCenter - y2 * scale * persp,
          z: z2,
          persp
        };
      });

      // Draw bonds first
      motif.bonds.forEach(([i, j, kind]) => {
        const a = projected[i];
        const b = projected[j];
        if (!a || !b) return;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        if (kind === 'Si') {
          ctx.strokeStyle = 'rgba(125, 210, 239, 0.85)';
          ctx.lineWidth = 1.9;
        } else if (kind === 'strain') {
          ctx.strokeStyle = 'rgba(245, 142, 114, 0.92)';
          ctx.lineWidth = 2.1;
        } else if (kind === 'sw') {
          ctx.strokeStyle = 'rgba(246, 214, 122, 0.95)';
          ctx.lineWidth = 2.2;
        } else {
          ctx.strokeStyle = 'rgba(130, 165, 178, 0.36)';
          ctx.lineWidth = 1.1;
        }
        ctx.stroke();
      });

      // Sort atoms back-to-front by z depth
      const sorted = projected.slice().sort((a, b) => a.z - b.z);
      sorted.forEach(p => {
        const baseR = p.el === 'Li' ? 6.4 : p.el === 'Si' ? 5.6 : p.el === 'Def' ? 4.3 : 3.2;
        const r = baseR * (0.85 + 0.18 * p.persp);

        // Equivariant MACE message-passing shell ring around Li+
        if (p.el === 'Li') {
          const pulse = prefersReducedMotion.matches ? 1 : (1 + Math.sin(now * 0.004) * 0.14);
          const g = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r * 2.8);
          g.addColorStop(0, 'rgba(221, 242, 129, 0.55)');
          g.addColorStop(1, 'rgba(221, 242, 129, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r * 2.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.setLineDash([2.5, 3]);
          ctx.strokeStyle = 'rgba(221, 242, 129, 0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r * 2.1 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 3D shaded sphere
        const grad = ctx.createRadialGradient(p.sx - r * 0.32, p.sy - r * 0.32, r * 0.1, p.sx, p.sy, r);
        if (p.el === 'Li') {
          grad.addColorStop(0, '#f5ffbf');
          grad.addColorStop(0.55, '#ddf281');
          grad.addColorStop(1, '#6d8a12');
        } else if (p.el === 'Si' || p.el === 'Def') {
          grad.addColorStop(0, '#d7f4ff');
          grad.addColorStop(0.55, '#7dd2ef');
          grad.addColorStop(1, '#266b85');
        } else {
          grad.addColorStop(0, '#9fb6be');
          grad.addColorStop(0.6, '#5b7680');
          grad.addColorStop(1, '#223640');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (motifVisible && !prefersReducedMotion.matches) {
        motifRaf = requestAnimationFrame(drawMotif);
      } else {
        motifRaf = null;
      }
    };

    const startMotifLoop = () => {
      if (!motifRaf && motifVisible && !prefersReducedMotion.matches) {
        motifRaf = requestAnimationFrame(drawMotif);
      }
    };

    if (motifCanvas) {
      bindResponsiveCanvas(motifCanvas, (w, h) => {
        mw = w;
        mh = h;
        drawMotif(performance.now());
      });

      const wrap = motifCanvas.parentElement;
      if (wrap) {
        wrap.addEventListener('pointermove', e => {
          const rect = wrap.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          targetYaw = nx * 1.9;
          targetPitch = ny * 0.75;
        });
        wrap.addEventListener('pointerleave', () => {
          targetYaw = 0;
          targetPitch = 0;
        });
      }

      if ('IntersectionObserver' in window) {
        const mObs = new IntersectionObserver(
          entries => {
            motifVisible = entries[0].isIntersecting;
            if (motifVisible) startMotifLoop();
          },
          { threshold: 0.05 }
        );
        mObs.observe(motifCanvas);
      }
    }

    const selectDefect = key => {
      const d = defectData[key];
      if (!d) return;
      activeDefectKey = key;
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
      if (prefersReducedMotion.matches && motifCanvas) drawMotif(performance.now());
    };

    defectPills.forEach(pill => {
      pill.addEventListener('click', () => selectDefect(pill.dataset.defect));
      pill.addEventListener('mouseenter', () => selectDefect(pill.dataset.defect));
    });
    selectDefect('si4');
  }

  /* =========================================================================
   * 11. AGENTIC MEKINETICS INTERACTIVE PIPELINE SELECTOR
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
      flowCaption.classList.remove('is-switching');
      void flowCaption.offsetWidth;
      flowCaption.textContent = flowCopy[btn.dataset.flow] || '';
      flowCaption.classList.add('is-switching');
    };
    flowButtons.forEach(btn => {
      btn.addEventListener('click', () => setFlow(btn));
      btn.addEventListener('mouseenter', () => setFlow(btn));
    });
  }

  /* =========================================================================
   * 12. GRADUATION RECITAL POSTER LIGHTBOX
   * ========================================================================= */
  const openPosterBtn = document.getElementById('open-poster-btn');
  const closePosterBtn = document.getElementById('close-poster-btn');
  const posterLightbox = document.getElementById('poster-lightbox');

  if (openPosterBtn && posterLightbox && typeof posterLightbox.showModal === 'function') {
    openPosterBtn.addEventListener('click', () => {
      posterLightbox.showModal();
    });
    if (closePosterBtn) {
      closePosterBtn.addEventListener('click', () => posterLightbox.close());
    }
    posterLightbox.addEventListener('click', e => {
      if (e.target === posterLightbox) posterLightbox.close();
    });
  }

  /* =========================================================================
   * 13. INTERACTIVE PUBLICATION CATEGORY FILTERING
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
   * 14. COPY PRIMARY EMAIL BUTTON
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
