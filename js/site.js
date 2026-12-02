(function () {
  'use strict';

  /* ========================================================================
     1. CSS 3D Parabolic Shard Stream
        Evolved from Juan's original main.js:
        rotateX(-25deg) rotateY(25deg) translate3d(tx, ty, tz) with tz ~ tx^2
     ======================================================================== */
  var stage = document.getElementById('shardStage');
  var heroStage = document.getElementById('heroShardStage');
  var motionBtn = document.getElementById('toggleMotionBtn');
  var motionLabel = document.getElementById('motionLabel');
  var reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  var palette = [
    '#0d193b',
    '#1e2856',
    '#173c80',
    '#12489c',
    '#0860d0',
    '#0b84de',
    '#38bdf8'
  ];

  var shards = [];
  var heroShards = [];
  var isPaused = reducedMotionQuery.matches;
  var rafId = null;
  var lastTs = 0;

  var targetTiltX = 0;
  var targetTiltY = 0;
  var currentTiltX = 0;
  var currentTiltY = 0;

  function seededRandom(seed) {
    var x = Math.sin(seed * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  }

  function createRibbonPool(container, count, seedOffset, alphaMin, alphaSpan, ySpread) {
    if (!container) return [];
    var frag = document.createDocumentFragment();
    container.innerHTML = '';
    var list = [];

    for (var i = 0; i < count; i++) {
      var s = i + seedOffset;
      var r1 = seededRandom(s + 1.1);
      var r2 = seededRandom(s + 2.3);
      var r3 = seededRandom(s + 3.7);
      var r4 = seededRandom(s + 5.1);
      var r5 = seededRandom(s + 7.9);
      var r6 = seededRandom(s + 11.3);

      var el = document.createElement('div');
      el.className = 'shard';

      var w = (14 + r1 * 22).toFixed(1);
      var h = (3 + r2 * 18).toFixed(1);
      var baseAlpha = alphaMin + r3 * alphaSpan;

      el.style.width = w + 'px';
      el.style.height = h + 'px';
      el.style.backgroundColor = palette[Math.floor(r4 * palette.length)];
      el.style.opacity = baseAlpha.toFixed(3);

      frag.appendChild(el);

      list.push({
        el: el,
        u: -1.3 + r5 * 2.6,
        speed: 0.035 + r6 * 0.085,
        yBand: (r2 - 0.5) * ySpread,
        waveAmp: 12 + r3 * 26,
        phase: r1 * Math.PI * 2,
        zBias: (r4 - 0.5) * 130,
        rx: -25 + (r5 - 0.5) * 12,
        ry: 25 + (r6 - 0.5) * 14,
        baseAlpha: baseAlpha
      });
    }

    container.appendChild(frag);
    return list;
  }

  function buildShards() {
    var isSmall = window.innerWidth < 640;
    shards = createRibbonPool(stage, isSmall ? 80 : 145, 0, 0.11, 0.20, 360);
    heroShards = createRibbonPool(heroStage, isSmall ? 36 : 68, 300, 0.12, 0.22, 240);
    renderFrame(0);
  }

  function updateShardList(list, dtSeconds, spanX, parabolaDepth) {
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (dtSeconds > 0) {
        s.u += s.speed * dtSeconds;
        if (s.u > 1.3) {
          s.u = -1.3;
        }
      }

      var tx = s.u * spanX;
      var tz = 120 - (s.u * s.u) * parabolaDepth + s.zBias;
      var ty = s.yBand + Math.sin(s.u * 2.4 + s.phase) * s.waveAmp;

      var edgeFade = 1 - Math.max(0, (Math.abs(s.u) - 0.95) / 0.35);
      s.el.style.opacity = (s.baseAlpha * Math.max(0, edgeFade)).toFixed(3);
      s.el.style.transform =
        'rotateX(' + s.rx.toFixed(1) + 'deg) rotateY(' + s.ry.toFixed(1) + 'deg) ' +
        'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,' + tz.toFixed(1) + 'px)';
    }
  }

  function renderFrame(dtSeconds) {
    var spanX = Math.max(window.innerWidth * 0.68, 520);

    currentTiltX += (targetTiltX - currentTiltX) * 0.06;
    currentTiltY += (targetTiltY - currentTiltY) * 0.06;
    var scrollShift = Math.min(window.scrollY * 0.12, 140);

    if (stage) {
      stage.style.transform =
        'translate3d(0px,' + (-scrollShift).toFixed(1) + 'px, 0px) ' +
        'rotateX(' + currentTiltX.toFixed(2) + 'deg) ' +
        'rotateY(' + currentTiltY.toFixed(2) + 'deg)';
      updateShardList(shards, dtSeconds, spanX, 310);
    }

    if (heroStage) {
      heroStage.style.transform =
        'rotateX(' + (currentTiltX * 1.15).toFixed(2) + 'deg) ' +
        'rotateY(' + (currentTiltY * 1.15).toFixed(2) + 'deg)';
      updateShardList(heroShards, dtSeconds, 540, 220);
    }
  }

  function tick(ts) {
    if (isPaused) {
      rafId = null;
      return;
    }
    if (!lastTs) lastTs = ts;
    var dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    renderFrame(dt);
    rafId = window.requestAnimationFrame(tick);
  }

  function updateMotionState(pause) {
    isPaused = pause;
    document.body.classList.toggle('motion-paused', isPaused);
    if (motionLabel) {
      motionLabel.textContent = isPaused ? 'Motion: Off' : 'Motion: On';
    }
    if (motionBtn) {
      motionBtn.setAttribute('aria-pressed', String(!isPaused));
    }
    if (!isPaused && !rafId) {
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  if (stage) {
    buildShards();
    updateMotionState(isPaused);

    window.addEventListener('mousemove', function (e) {
      if (isPaused) return;
      var nx = (e.clientX / window.innerWidth) - 0.5;
      var ny = (e.clientY / window.innerHeight) - 0.5;
      targetTiltY = nx * 6;
      targetTiltX = -ny * 4.5;
    }, { passive: true });

    window.addEventListener('scroll', function () {
      if (isPaused) renderFrame(0);
    }, { passive: true });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        buildShards();
      }, 180);
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !isPaused && !rafId) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    });
  }

  if (motionBtn) {
    motionBtn.addEventListener('click', function () {
      updateMotionState(!isPaused);
    });
  }

  /* ========================================================================
     2. Expandable Experience Cards + Detailed / Compact Toggle
     ======================================================================== */
  var roleCards = Array.prototype.slice.call(document.querySelectorAll('.role-card'));
  var btnDetailed = document.getElementById('viewDetailedBtn');
  var btnCompact = document.getElementById('viewCompactBtn');

  roleCards.forEach(function (card) {
    var head = card.querySelector('.role-head');
    if (!head) return;
    head.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var collapsed = card.classList.toggle('is-collapsed');
      head.setAttribute('aria-expanded', String(!collapsed));
    });
    head.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var collapsed = card.classList.toggle('is-collapsed');
        head.setAttribute('aria-expanded', String(!collapsed));
      }
    });
  });

  function setTimelineMode(compact) {
    roleCards.forEach(function (card) {
      card.classList.toggle('is-collapsed', compact);
      var head = card.querySelector('.role-head');
      if (head) head.setAttribute('aria-expanded', String(!compact));
    });
    if (btnDetailed && btnCompact) {
      btnDetailed.classList.toggle('active', !compact);
      btnCompact.classList.toggle('active', compact);
    }
  }

  if (btnDetailed && btnCompact) {
    btnDetailed.addEventListener('click', function () { setTimelineMode(false); });
    btnCompact.addEventListener('click', function () { setTimelineMode(true); });
  }

  /* ========================================================================
     3. Email Copy + Print CV + Active Nav Scroll-Spy
     ======================================================================== */
  var copyBtn = document.getElementById('copyEmailBtn');
  var copyBadge = document.getElementById('copyEmailBadge');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var addr = ['juan.liberato.luna', 'gmail.com'].join('@');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(addr).then(function () {
          if (copyBadge) {
            copyBadge.textContent = 'Copied!';
            setTimeout(function () { copyBadge.textContent = 'Copy'; }, 2000);
          }
        });
      } else {
        window.location.href = 'mailto:' + addr;
      }
    });
  }

  var printBtn = document.getElementById('printCvBtn');
  if (printBtn) {
    printBtn.addEventListener('click', function () {
      window.print();
    });
  }

  var sections = Array.prototype.slice.call(document.querySelectorAll('section[id]'));
  var navAnchors = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  if ('IntersectionObserver' in window && sections.length && navAnchors.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        navAnchors.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === id);
        });
      });
    }, { rootMargin: '-25% 0px -60% 0px' });

    sections.forEach(function (sec) { observer.observe(sec); });
  }
})();
