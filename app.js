/* ═══════════════════════════════════════════════════════════
   Quantum Computing Exercise Set — Interactive Study Notes
   app.js — All interactive functionality
   ═══════════════════════════════════════════════════════════ */
(function() {
  'use strict';

  /* --- KaTeX Rendering --- */
  function renderMath(el) {
    if (!el || el.dataset.mathRendered) return;
    if (typeof renderMathInElement === 'function') {
      renderMathInElement(el, {
        delimiters: [
          {left: '$$', right: '$$', display: true},
          {left: '$', right: '$', display: false}
        ],
        throwOnError: false
      });
      el.dataset.mathRendered = 'true';
    }
  }

  var MathRender = {
    init: function() {
      var targets = Array.from(document.querySelectorAll('.concept-intro, .problem-card, .section-review'));
      if (!targets.length) return;

      if (!('IntersectionObserver' in window)) {
        targets.forEach(renderMath);
        return;
      }

      var observer = new IntersectionObserver(function(entries, obs) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            renderMath(entry.target);
            obs.unobserve(entry.target);
          }
        });
      }, { rootMargin: '800px 0px' });

      targets.forEach(function(target) {
        observer.observe(target);
      });

      // Prime above-the-fold content immediately.
      targets.forEach(function(target) {
        if (target.getBoundingClientRect().top < window.innerHeight * 1.2) {
          renderMath(target);
          observer.unobserve(target);
        }
      });
    }
  };

  /* Render math inside details elements when opened */
  document.addEventListener('toggle', function(e) {
    if (e.target.tagName === 'DETAILS' && e.target.open) {
      var body = e.target.querySelector('.detail-body, .quiz-a');
      if (body) renderMath(body);
    }
  }, true);

  /* --- Theme Manager --- */
  var Theme = {
    init: function() {
      var saved = localStorage.getItem('qc-theme');
      var pref = window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
      this.set(saved || pref);
      var btn = document.getElementById('theme-toggle');
      if (btn) btn.addEventListener('click', this.toggle.bind(this));
    },
    set: function(t) {
      document.documentElement.setAttribute('data-theme', t);
      localStorage.setItem('qc-theme', t);
      var btn = document.getElementById('theme-toggle');
      if (btn) btn.textContent = t === 'dark' ? 'Light' : 'Dark';
    },
    toggle: function() {
      this.set(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    }
  };

  /* --- Progress Tracker --- */
  var Progress = {
    KEY: 'qc-progress',
    data: {},
    sectionProblemIds: {},
    init: function() {
      var self = this;
      this.data = this.getData();
      this.cacheSections();

      document.querySelectorAll('.problem-check').forEach(function(cb) {
        var card = cb.closest('.problem-card');
        if (!card) return;
        var id = card.dataset.problemId;
        cb.checked = self.isDone(id);
        cb.addEventListener('change', function() {
          self.setDone(id, cb.checked);
          self.updateUI();
        });
      });

      this.updateUI();

      var resetBtn = document.getElementById('reset-progress');
      if (resetBtn) {
        resetBtn.addEventListener('click', function() {
          if (confirm('Reset all progress?')) {
            self.data = {};
            localStorage.removeItem(self.KEY);
            document.querySelectorAll('.problem-check').forEach(function(cb) {
              cb.checked = false;
            });
            self.updateUI();
          }
        });
      }
    },
    cacheSections: function() {
      var map = {};
      document.querySelectorAll('.subsection').forEach(function(sec) {
        var ids = Array.from(sec.querySelectorAll('.problem-card'))
          .map(function(card) { return card.dataset.problemId; })
          .filter(Boolean);
        map[sec.id] = ids;
      });
      this.sectionProblemIds = map;
    },
    getData: function() {
      try {
        return JSON.parse(localStorage.getItem(this.KEY) || '{}');
      } catch (e) {
        return {};
      }
    },
    saveData: function() {
      localStorage.setItem(this.KEY, JSON.stringify(this.data));
    },
    isDone: function(id) {
      return !!this.data[id];
    },
    setDone: function(id, done) {
      if (done) this.data[id] = 1;
      else delete this.data[id];
      this.saveData();
    },
    updateUI: function() {
      var total = document.querySelectorAll('.problem-card').length;
      var done = Object.keys(this.data).length;
      var pct = total > 0 ? Math.round(done / total * 100) : 0;
      var fill = document.getElementById('progress-fill');
      var text = document.getElementById('progress-text');

      if (fill) fill.style.width = pct + '%';
      if (text) text.textContent = done + ' / ' + total + ' (' + pct + '%)';

      var data = this.data;
      document.querySelectorAll('.nav-subsections li').forEach(function(li) {
        var ids = Progress.sectionProblemIds[li.dataset.target] || [];
        if (!ids.length) {
          li.classList.remove('completed');
          return;
        }
        var allDone = ids.every(function(id) { return !!data[id]; });
        li.classList.toggle('completed', allDone);
      });
    }
  };

  /* --- Solution Progressive Reveal --- */
  document.addEventListener('click', function(e) {
    // Start Solution
    if (e.target.closest('.solution-toggle')) {
      var sol = e.target.closest('.solution');
      sol.classList.add('started');
      sol.dataset.currentStep = '1';
      var step1 = sol.querySelector('.solution-step[data-step="1"]');
      if (step1) {
        step1.classList.add('visible');
        renderMath(step1);
      }
      updateSolControls(sol);
      return;
    }

    // Next Step
    if (e.target.closest('.next-step-btn')) {
      var sol = e.target.closest('.solution');
      var cur = parseInt(sol.dataset.currentStep, 10) || 0;
      var nxt = cur + 1;
      var nxtEl = sol.querySelector('.solution-step[data-step="' + nxt + '"]');
      if (nxtEl) {
        nxtEl.classList.add('visible');
        renderMath(nxtEl);
        sol.dataset.currentStep = '' + nxt;
        nxtEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      updateSolControls(sol);
      return;
    }

    // Show All
    if (e.target.closest('.show-all-btn')) {
      var sol = e.target.closest('.solution');
      sol.querySelectorAll('.solution-step').forEach(function(s) {
        s.classList.add('visible');
        renderMath(s);
      });
      var total = parseInt(sol.dataset.totalSteps, 10) || 0;
      sol.dataset.currentStep = '' + total;
      updateSolControls(sol);
      return;
    }
  });

  function updateSolControls(sol) {
    var cur = parseInt(sol.dataset.currentStep, 10) || 0;
    var total = parseInt(sol.dataset.totalSteps, 10) || 0;
    var counter = sol.querySelector('.step-counter');
    var nextBtn = sol.querySelector('.next-step-btn');
    var showBtn = sol.querySelector('.show-all-btn');

    if (counter) counter.textContent = 'Step ' + cur + ' / ' + total;
    if (nextBtn) nextBtn.disabled = (cur >= total);
    if (showBtn) showBtn.style.display = (cur >= total) ? 'none' : '';
  }

  /* --- Search / Filter --- */
  var Search = {
    cards: [],
    sections: [],
    chapters: [],
    init: function() {
      var input = document.getElementById('search-input');
      var count = document.getElementById('search-count');
      if (!input) return;

      this.cards = Array.from(document.querySelectorAll('.problem-card'));
      this.sections = Array.from(document.querySelectorAll('.subsection'));
      this.chapters = Array.from(document.querySelectorAll('.chapter'));

      this.buildIndexIdle();

      var debounce;
      input.addEventListener('input', function() {
        clearTimeout(debounce);
        debounce = setTimeout(function() {
          Search.run(input.value, count);
        }, 160);
      });

      // Ctrl+K / Cmd+K to focus
      document.addEventListener('keydown', function(e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
          e.preventDefault();
          input.focus();
          input.select();
        }
        if (e.key === 'Escape' && document.activeElement === input) {
          input.value = '';
          Search.run('', count);
          input.blur();
        }
      });
    },
    buildIndexIdle: function() {
      var self = this;
      var build = function() { self.buildIndex(); };
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(build, { timeout: 1500 });
      } else {
        setTimeout(build, 0);
      }
    },
    buildIndex: function() {
      this.cards.forEach(function(card) {
        if (card._searchIndex) return;
        var text = (card.textContent || '').replace(/\s+/g, ' ').toLowerCase();
        var id = (card.dataset.problemId || '').toLowerCase();
        card._searchIndex = id + ' ' + text;
      });
    },
    getCardIndex: function(card) {
      if (!card._searchIndex) {
        var text = (card.textContent || '').replace(/\s+/g, ' ').toLowerCase();
        var id = (card.dataset.problemId || '').toLowerCase();
        card._searchIndex = id + ' ' + text;
      }
      return card._searchIndex;
    },
    run: function(query, countEl) {
      var q = query.trim().toLowerCase();
      var shown = 0;
      var cards = this.cards;

      cards.forEach(function(card) {
        if (!q) {
          card.classList.remove('search-hidden');
          shown++;
          return;
        }
        var match = Search.getCardIndex(card).indexOf(q) !== -1;
        card.classList.toggle('search-hidden', !match);
        if (match) shown++;
      });

      this.sections.forEach(function(sec) {
        var hasVisibleCard = sec.querySelector('.problem-card:not(.search-hidden)');
        sec.classList.toggle('search-hidden-section', !!q && !hasVisibleCard);
      });

      this.chapters.forEach(function(ch) {
        var hasVisibleSection = ch.querySelector('.subsection:not(.search-hidden-section)');
        ch.classList.toggle('search-hidden-chapter', !!q && !hasVisibleSection);
      });

      if (!countEl) return;
      if (q) {
        countEl.textContent = shown + ' of ' + cards.length + ' problems match';
        countEl.classList.add('visible');
      } else {
        countEl.classList.remove('visible');
      }
    }
  };

  /* --- Reveal Animation --- */
  var Reveal = {
    init: function() {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      var targets = Array.from(
        document.querySelectorAll('.chapter > h2, .subsection > h3, .concept-intro, .problem-card, .section-review')
      );
      if (!targets.length) return;

      targets.forEach(function(el) {
        el.classList.add('reveal-ready');
      });

      if (!('IntersectionObserver' in window)) {
        targets.forEach(function(el) { el.classList.add('revealed'); });
        return;
      }

      var observer = new IntersectionObserver(function(entries, obs) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            obs.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.08,
        rootMargin: '0px 0px -10% 0px'
      });

      targets.forEach(function(el) {
        observer.observe(el);
      });
    }
  };

  /* --- Back To Top --- */
  var BackToTop = {
    btn: null,
    ticking: false,
    init: function() {
      this.btn = document.getElementById('back-to-top');
      if (!this.btn) return;

      this.btn.addEventListener('click', function() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      var self = this;
      window.addEventListener('scroll', function() { self.onScroll(); }, { passive: true });
      this.onScroll();
    },
    onScroll: function() {
      if (this.ticking || !this.btn) return;
      var self = this;
      this.ticking = true;
      requestAnimationFrame(function() {
        self.ticking = false;
        self.btn.classList.toggle('visible', window.scrollY > 700);
      });
    }
  };

  /* --- Sidebar Navigation --- */
  document.querySelectorAll('.section-title').forEach(function(title) {
    title.addEventListener('click', function() {
      title.closest('.nav-section').classList.toggle('open');
    });
  });

  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('overlay');

  document.querySelectorAll('.nav-subsections li').forEach(function(li) {
    li.addEventListener('click', function() {
      var target = document.getElementById(li.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (sidebar) sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('active');
    });
  });

  // Scroll spy with direct element mapping
  var navMap = {};
  document.querySelectorAll('.nav-subsections li').forEach(function(li) {
    navMap[li.dataset.target] = li;
  });
  var activeNavId = '';

  if ('IntersectionObserver' in window) {
    var spyObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        if (id === activeNavId) return;
        if (navMap[activeNavId]) navMap[activeNavId].classList.remove('active');
        if (navMap[id]) navMap[id].classList.add('active');
        activeNavId = id;
      });
    }, { rootMargin: '-10% 0px -65% 0px' });

    document.querySelectorAll('.subsection').forEach(function(s) {
      spyObserver.observe(s);
    });
  }

  // Mobile sidebar
  var menuBtn = document.getElementById('menu-toggle');
  if (menuBtn) {
    menuBtn.addEventListener('click', function() {
      if (sidebar) sidebar.classList.toggle('open');
      if (overlay) overlay.classList.toggle('active');
    });
  }
  if (overlay) {
    overlay.addEventListener('click', function() {
      if (sidebar) sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  }

  /* --- Keyboard Accessibility --- */
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      if (sidebar) sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('active');
    }
  });

  /* --- Init --- */
  document.addEventListener('DOMContentLoaded', function() {
    Theme.init();
    Progress.init();
    Search.init();
    Reveal.init();
    MathRender.init();
    BackToTop.init();

    // Open first nav section by default
    var first = document.querySelector('.nav-section');
    if (first) first.classList.add('open');
  });
})();
