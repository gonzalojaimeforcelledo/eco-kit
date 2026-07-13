  // Mobile nav toggle
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));

  // Scroll reveal
  const revealEls = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(el => io.observe(el));

  // Compost visual: fills up and reveals bits as the user scrolls through the timeline
  const compostTimeline = document.getElementById('compostTimeline');
  const compostSticky = document.getElementById('compostVisualSticky');
  const compostFillRect = document.getElementById('compostFillRect');
  const compostCaption = document.getElementById('compostCaption');
  const compostBits = document.querySelectorAll('.compost-bit, .compost-worm');
  const stepLabels = {
    1:'comenzando el compost',
    2:'alternando capas',
    3:'aireando la mezcla',
    4:'controlando la humedad',
    5:'¡listo el abono!'
  };

  if (compostTimeline && compostFillRect) {
    const FULL_HEIGHT = 200; // matches rect height in the SVG
    const TOP_Y = 94;

    function updateCompostFill() {
      const rect = compostTimeline.getBoundingClientRect();
      const vh = window.innerHeight;
      // progress: 0 when the timeline top hits bottom of viewport, 1 when its bottom reaches top third of viewport
      const total = rect.height + vh * 0.5;
      const scrolled = vh - rect.top;
      let progress = scrolled / total;
      progress = Math.max(0, Math.min(1, progress));

      const fillH = FULL_HEIGHT * progress;
      compostFillRect.setAttribute('height', fillH);
      compostFillRect.setAttribute('y', TOP_Y + (FULL_HEIGHT - fillH));

      const activeStep = Math.max(1, Math.min(5, Math.ceil(progress * 5)));
      compostBits.forEach(bit => {
        const n = parseInt(bit.getAttribute('data-bit'), 10);
        bit.classList.toggle('is-in', n <= activeStep);
      });
      if (compostCaption) compostCaption.textContent = `Paso ${activeStep} de 5 · ${stepLabels[activeStep]}`;
      if (compostSticky) compostSticky.classList.toggle('is-active', progress > 0.02 && progress < 0.99);
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => { updateCompostFill(); ticking = false; });
        ticking = true;
      }
    }, { passive: true });
    window.addEventListener('resize', updateCompostFill);
    updateCompostFill();
  }

  // Compost FAQ accordion (¿qué hago si algo falla?)
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      // close the others so only one answer is open at a time
      document.querySelectorAll('.faq-question').forEach(b => b.setAttribute('aria-expanded', 'false'));
      btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    });
  });

  // Growing commitment tree
  const items = document.querySelectorAll('.check-item');
  const leaves = document.querySelectorAll('.leaf-node');
  const progressLabel = document.getElementById('progressLabel');
  const CHALLENGE_KEY = 'ecokitChallenge';
  let checkedCount = 0;

  function growLeaf(index, grow) {
    const leaf = document.querySelector(`.leaf-node[data-i="${index}"]`);
    if (leaf) leaf.setAttribute('r', grow ? 18 : 0);
    // small extra leaf also toggles alongside the 5th commitment for a fuller crown
    if (index === '4') {
      const extra = document.querySelector('.leaf-node[data-i="4b"]');
      if (extra) extra.setAttribute('r', grow ? 22 : 0);
    }
  }

  function saveChallengeState() {
    const state = {};
    items.forEach(item => { state[item.getAttribute('data-i')] = item.classList.contains('checked'); });
    try { localStorage.setItem(CHALLENGE_KEY, JSON.stringify(state)); } catch (e) { /* localStorage no disponible */ }
  }

  function loadChallengeState() {
    let state = {};
    try { state = JSON.parse(localStorage.getItem(CHALLENGE_KEY)) || {}; } catch (e) { state = {}; }
    items.forEach(item => {
      const i = item.getAttribute('data-i');
      if (state[i]) {
        item.classList.add('checked');
        growLeaf(i, true);
        checkedCount++;
      }
    });
    progressLabel.innerHTML = `Tu árbol de compromisos: <b>${checkedCount} de 5</b> hojas creciendo.`;
  }

  loadChallengeState();

  items.forEach(item => {
    item.addEventListener('click', () => {
      const i = item.getAttribute('data-i');
      const isChecked = item.classList.toggle('checked');
      growLeaf(i, isChecked);
      checkedCount += isChecked ? 1 : -1;
      progressLabel.innerHTML = `Tu árbol de compromisos: <b>${checkedCount} de 5</b> hojas creciendo.`;
      saveChallengeState();
    });
  });

  // Weekly challenge reminder toast — shown on every visit
  const retoToast = document.getElementById('retoToast');
  const retoToastClose = document.getElementById('retoToastClose');
  const retoToastTitle = document.getElementById('retoToastTitle');
  const retoToastText = document.getElementById('retoToastText');
  const retoToastLink = document.getElementById('retoToastLink');

  if (retoToast) {
    const total = items.length || 5;
    const pending = total - checkedCount;

    if (checkedCount === 0) {
      retoToastTitle.textContent = 'Tu reto de esta semana';
      retoToastText.textContent = 'Todavía no marcaste ningún compromiso. ¡Elige al menos uno hoy!';
    } else if (pending > 0) {
      retoToastTitle.textContent = 'No te olvides de tu reto';
      retoToastText.textContent = `Vas ${checkedCount} de ${total}. Te faltan ${pending} compromiso${pending === 1 ? '' : 's'} por marcar.`;
    } else {
      retoToastTitle.textContent = '¡Reto completo! 🌳';
      retoToastText.textContent = 'Marcaste los 5 compromisos de esta semana. Tu árbol ya está en su máximo esplendor.';
      retoToastLink.textContent = 'Ver mi árbol';
    }

    const showTimer = setTimeout(() => retoToast.classList.add('is-visible'), 900);

    retoToastClose.addEventListener('click', () => {
      retoToast.classList.remove('is-visible');
    });
    retoToastLink.addEventListener('click', () => {
      retoToast.classList.remove('is-visible');
    });
  }
