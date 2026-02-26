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

  /* Render math inside details elements when opened */
  document.addEventListener('toggle', function(e) {
    if (e.target.tagName === 'DETAILS' && e.target.open) {
      var body = e.target.querySelector('.detail-body');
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
    init: function() {
      var self = this;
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
            localStorage.removeItem(self.KEY);
            document.querySelectorAll('.problem-check').forEach(function(cb) { cb.checked = false; });
            self.updateUI();
          }
        });
      }
    },
    getData: function() {
      try { return JSON.parse(localStorage.getItem(this.KEY) || '{}'); } catch(e) { return {}; }
    },
    isDone: function(id) { return !!this.getData()[id]; },
    setDone: function(id, done) {
      var d = this.getData();
      if (done) d[id] = 1; else delete d[id];
      localStorage.setItem(this.KEY, JSON.stringify(d));
    },
    updateUI: function() {
      var total = document.querySelectorAll('.problem-card').length;
      var done = Object.keys(this.getData()).length;
      var pct = total > 0 ? Math.round(done / total * 100) : 0;
      var fill = document.getElementById('progress-fill');
      var text = document.getElementById('progress-text');
      if (fill) fill.style.width = pct + '%';
      if (text) text.textContent = done + ' / ' + total + ' (' + pct + '%)';
      document.querySelectorAll('.nav-subsections li').forEach(function(li) {
        var target = li.dataset.target;
        var sec = document.getElementById(target);
        if (!sec) return;
        var cards = sec.querySelectorAll('.problem-card');
        if (cards.length === 0) return;
        var allDone = Array.from(cards).every(function(c) {
          return !!Progress.getData()[c.dataset.problemId];
        });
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
      if (step1) { step1.classList.add('visible'); renderMath(step1); }
      updateSolControls(sol);
      return;
    }
    // Next Step
    if (e.target.closest('.next-step-btn')) {
      var sol = e.target.closest('.solution');
      var cur = parseInt(sol.dataset.currentStep) || 0;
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
      var total = parseInt(sol.dataset.totalSteps) || 0;
      sol.dataset.currentStep = '' + total;
      updateSolControls(sol);
      return;
    }
  });

  function updateSolControls(sol) {
    var cur = parseInt(sol.dataset.currentStep) || 0;
    var total = parseInt(sol.dataset.totalSteps) || 0;
    var counter = sol.querySelector('.step-counter');
    var nextBtn = sol.querySelector('.next-step-btn');
    var showBtn = sol.querySelector('.show-all-btn');
    if (counter) counter.textContent = 'Step ' + cur + ' / ' + total;
    if (nextBtn) nextBtn.disabled = (cur >= total);
    if (showBtn) showBtn.style.display = (cur >= total) ? 'none' : '';
  }

  /* --- Search / Filter --- */
  var Search = {
    init: function() {
      var input = document.getElementById('search-input');
      var count = document.getElementById('search-count');
      if (!input) return;
      var debounce;
      input.addEventListener('input', function() {
        clearTimeout(debounce);
        debounce = setTimeout(function() { Search.run(input.value, count); }, 200);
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
    run: function(query, countEl) {
      var q = query.trim().toLowerCase();
      var cards = document.querySelectorAll('.problem-card');
      var shown = 0;
      cards.forEach(function(card) {
        if (!q) {
          card.classList.remove('search-hidden');
          shown++;
          return;
        }
        var text = card.textContent.toLowerCase();
        var id = (card.dataset.problemId || '').toLowerCase();
        var match = text.indexOf(q) !== -1 || id.indexOf(q) !== -1;
        card.classList.toggle('search-hidden', !match);
        if (match) shown++;
      });
      // Also show/hide subsection headers
      document.querySelectorAll('.subsection').forEach(function(sec) {
        var visCards = sec.querySelectorAll('.problem-card:not(.search-hidden)');
        sec.style.display = (q && visCards.length === 0) ? 'none' : '';
      });
      document.querySelectorAll('.chapter').forEach(function(ch) {
        var visSubs = ch.querySelectorAll('.subsection');
        var anyVis = Array.from(visSubs).some(function(s) { return s.style.display !== 'none'; });
        ch.style.display = (q && !anyVis) ? 'none' : '';
      });
      if (countEl) {
        if (q) {
          countEl.textContent = shown + ' of ' + cards.length + ' problems match';
          countEl.classList.add('visible');
        } else {
          countEl.classList.remove('visible');
        }
      }
    }
  };

  /* --- Sidebar Navigation --- */
  // Section expand/collapse
  document.querySelectorAll('.section-title').forEach(function(title) {
    title.addEventListener('click', function() {
      title.closest('.nav-section').classList.toggle('open');
    });
  });

  // Subsection navigation
  document.querySelectorAll('.nav-subsections li').forEach(function(li) {
    li.addEventListener('click', function() {
      var target = document.getElementById(li.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('overlay').classList.remove('active');
    });
  });

  // Scroll spy
  var spyObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        document.querySelectorAll('.nav-subsections li').forEach(function(l) {
          l.classList.toggle('active', l.dataset.target === entry.target.id);
        });
      }
    });
  }, { rootMargin: '-10% 0px -65% 0px' });
  document.querySelectorAll('.subsection').forEach(function(s) { spyObserver.observe(s); });

  // Mobile sidebar
  var menuBtn = document.getElementById('menu-toggle');
  var overlay = document.getElementById('overlay');
  if (menuBtn) {
    menuBtn.addEventListener('click', function() {
      document.getElementById('sidebar').classList.toggle('open');
      overlay.classList.toggle('active');
    });
  }
  if (overlay) {
    overlay.addEventListener('click', function() {
      document.getElementById('sidebar').classList.remove('open');
      overlay.classList.remove('active');
    });
  }

  /* --- Keyboard Accessibility --- */
  document.addEventListener('keydown', function(e) {
    // Escape closes mobile sidebar
    if (e.key === 'Escape') {
      document.getElementById('sidebar').classList.remove('open');
      if (overlay) overlay.classList.remove('active');
    }
  });

  /* --- Init --- */
  document.addEventListener('DOMContentLoaded', function() {
    Theme.init();
    Progress.init();
    Search.init();
    // Open first nav section by default
    var first = document.querySelector('.nav-section');
    if (first) first.classList.add('open');
    // Render visible math
    renderMath(document.body);
  });
})();
