/* ELM Design — interactions du site (template NEXUS + fonctions validées) */
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ------------------------------------------------------------------
     3. Menu mobile (Échap et toucher extérieur ferment le menu)
  ------------------------------------------------------------------ */
  const menuBtn = $('#mobile-menu-btn'), menu = $('#mobile-menu');
  if (menuBtn && menu) {
    const setMenu = (open) => {
      menu.classList.toggle('hidden', !open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      menuBtn.querySelector('i').className = open ? 'fa-solid fa-xmark text-lg' : 'fa-solid fa-bars text-lg';
    };
    menuBtn.addEventListener('click', () => setMenu(menu.classList.contains('hidden')));
    $$('.mobile-link').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    document.addEventListener('pointerdown', (e) => {
      if (!menu.classList.contains('hidden') && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------
     4. Machine à écrire (validée : briller / grandir / rayonner / décoller)
  ------------------------------------------------------------------ */
  const tw = $('#typewriter-text');
  if (tw && !reduceMotion) {
    const WORDS = ['briller', 'grandir', 'rayonner', 'décoller'];
    // Le mot s'écrit juste après « Des sites qui font » (titre animé lettre par lettre)
    const TYPE_MS = 45, DELETE_MS = 30, HOLD_MS = 2200, START_MS = 950; // même rythme que les titres (45 ms par lettre)
    let w = 0, c = 0, deleting = false;
    tw.textContent = '';
    const tick = () => {
      if (document.hidden) { setTimeout(tick, 500); return; }
      const word = WORDS[w];
      c += deleting ? -1 : 1;
      tw.textContent = word.slice(0, c);
      let delay = deleting ? DELETE_MS : TYPE_MS;
      if (!deleting && c === word.length) { delay = HOLD_MS; deleting = true; }
      else if (deleting && c === 0) { deleting = false; w = (w + 1) % WORDS.length; delay = 400; }
      setTimeout(tick, delay);
    };
    const begin = () => setTimeout(tick, START_MS);
    if (document.getElementById('elm-preloader') && !window.__elmOpened) document.addEventListener('elm:preloader-opening', begin, { once: true });
    else begin();
  }

  /* ------------------------------------------------------------------
     5. Inclinaison 3D + bordure lumineuse (souris uniquement)
  ------------------------------------------------------------------ */
  if (finePointer && !reduceMotion) {
    $$('.tilt-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty('--mouse-x', x + 'px');
        card.style.setProperty('--mouse-y', y + 'px');
        const rx = ((y - r.height / 2) / (r.height / 2)) * -6, ry = ((x - r.width / 2) / (r.width / 2)) * 6;
        card.style.transform = 'perspective(1000px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) scale3d(1.01, 1.01, 1.01)';
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  /* ------------------------------------------------------------------
     5 bis. Cartes de services : position de la souris pour le halo doré
  ------------------------------------------------------------------ */
  if (finePointer) {
    $$('.service-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--x', (e.clientX - r.left) + 'px');
        card.style.setProperty('--y', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ------------------------------------------------------------------
     6. Apparition au défilement + ligne de la méthode
  ------------------------------------------------------------------ */
  const line = $('#process-line-bar');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('active');
      if (line && en.target.closest('#process-container')) line.style.width = '100%';
      io.unobserve(en.target);
    });
  }, { threshold: 0.15 });
  $$('.reveal').forEach((el) => io.observe(el));
  // Méthode : sur grand écran la frise se joue d'un bloc, sur mobile chaque étape s'active en arrivant à l'écran
  const mp = $('#process-container');
  if (mp) {
    if (matchMedia('(min-width: 1024px)').matches) {
      const mpIo = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { mp.classList.add('is-on'); mpIo.disconnect(); } }, { threshold: 0.25 });
      mpIo.observe(mp);
    } else {
      const stIo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-on'); stIo.unobserve(e.target); } }), { rootMargin: '0px 0px -15% 0px' });
      $$('.mp-step', mp).forEach((st) => stIo.observe(st));
    }
  }

  /* ------------------------------------------------------------------
     7. Notification
  ------------------------------------------------------------------ */
  const toast = $('#toast-notification');
  let toastTimer;
  const showToast = (title, msg) => {
    $('#toast-title').textContent = title;
    $('#toast-message').textContent = msg;
    toast.classList.remove('translate-y-24', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('translate-y-24', 'opacity-0');
      toast.classList.remove('translate-y-0', 'opacity-100');
    }, 4500);
  };

  /* ------------------------------------------------------------------
     8. Simulateur avec estimation « à partir de » : préremplit la demande de devis
  ------------------------------------------------------------------ */
  const typeBtns = $$('.sim-type-btn');
  const features = $$('#sim-features input[type="checkbox"]');
  const slider = $('#sim-timeline');
  const SPEED = { 1: 'Rapidement (+15 %)', 2: 'Dans les prochains mois', 3: 'Pas pressé' };
  const SPEED_SHORT = { 1: 'Rapidement', 2: 'Prochains mois', 3: 'Pas pressé' };
  const URGENCE = 0.15;
  const euro = (v) => v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\u202f/g, '\u00a0') + '\u00a0€';
  // Prix « psychologique » : arrondi à la dizaine supérieure moins 10 centimes (1 199,60 → 1 199,90)
  const charm = (v) => Math.ceil((v + 0.1) / 10 - 1e-9) * 10 - 0.1;
  let selectedType = 'Site vitrine';
  let estimate = { total: 0, monthly: 0 };

  const refresh = () => {
    const shop = selectedType === 'E-commerce';
    const btn = typeBtns.find((b) => b.dataset.type === selectedType);
    let total = parseFloat(btn?.dataset.price) || 0, monthly = 0;
    features.forEach((f) => {
      const tag = f.closest('label')?.querySelector('.sim-price');
      if (f.dataset.monthly) {
        const m = parseFloat(shop ? f.dataset.monthlyShop || f.dataset.monthly : f.dataset.monthly);
        if (tag) tag.textContent = euro(m) + '/mois';
        if (f.checked) monthly += m;
        return;
      }
      const free = f.dataset.freeWith === selectedType;
      const p = free ? 0 : parseFloat(f.dataset.price) || 0;
      if (tag) tag.textContent = free ? 'Inclus' : '+' + euro(p);
      if (f.checked) total += p;
    });
    if (slider.value === '1') total *= 1 + URGENCE;
    estimate = { total: charm(total), monthly };
    const n = features.filter((f) => f.checked).length;
    $('#recap-type-big').textContent = selectedType;
    $('#recap-price').textContent = euro(estimate.total);
    const mo = $('#recap-monthly');
    if (mo) { mo.hidden = !monthly; mo.textContent = monthly ? '+ ' + euro(monthly) + ' HT / mois (maintenance, sans engagement)' : ''; }
    $('#recap-count').textContent = n === 0 ? 'Aucune' : n + ' option' + (n > 1 ? 's' : '');
    $('#sim-timeline-label').textContent = SPEED[slider.value];
    $('#recap-speed').textContent = SPEED_SHORT[slider.value];
  };
  typeBtns.forEach((btn) => btn.addEventListener('click', () => {
    typeBtns.forEach((b) => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-checked', String(b === btn)); });
    selectedType = btn.dataset.type;
    refresh();
  }));
  features.forEach((f) => f.addEventListener('change', refresh));
  slider && slider.addEventListener('input', refresh);
  refresh();

  const goTo = (target) => {
    if (window.lenis) window.lenis.scrollTo(target, { offset: -90 });
    else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  $('#apply-estimate-btn')?.addEventListener('click', () => {
    const chosen = features.filter((f) => f.checked).map((f) => f.dataset.name);
    const select = $('#type');
    if (select) select.value = selectedType;
    $('#message').value =
      'Bonjour ELM Design,\n\n' +
      'Je souhaite un projet de type « ' + selectedType + ' ».\n' +
      'Fonctionnalités envisagées : ' + (chosen.length ? chosen.join(', ') : 'à définir ensemble') + '.\n' +
      'Délai : ' + SPEED_SHORT[slider.value].toLowerCase() + '.\n' +
      'Estimation du simulateur : à partir de ' + euro(estimate.total) + ' HT' +
      (estimate.monthly ? ' + ' + euro(estimate.monthly) + ' HT/mois de maintenance' : '') + '.\n\n' +
      'Pouvez-vous me recontacter pour en parler ?';
    goTo($('#contact'));
    showToast('Demande préparée !', 'Ajoutez votre nom et votre e-mail pour l’envoyer.');
  });

  /* ------------------------------------------------------------------
     9. Formulaire de contact → Formspree (validé)
  ------------------------------------------------------------------ */
  const FORM_ENDPOINT = 'https://formspree.io/f/mgakdrod';
  const CONTACT_EMAIL = 'elmdesign74@gmail.com';
  const form = $('#contact-form'), status = $('#formStatus');
  if (form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    const showStatus = (text, ok) => {
      status.textContent = text;
      status.className = 'text-sm min-h-[1.25rem] ' + (ok ? 'text-emerald-400' : 'text-rose-400');
    };
    // Anti-spam, sans cookie ni service tiers :
    // 1) champ piège _gotcha (rempli = robot), 2) envoi trop rapide après l'arrivée sur la page,
    // 3) message bourré de liens, 4) un seul envoi toutes les 30 secondes.
    const loadedAt = Date.now();
    let lastSentAt = 0;
    const fakeSuccess = () => { showStatus('Merci ! Votre demande a bien été envoyée. Nous vous répondons rapidement.', true); form.reset(); };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        showStatus('Merci de remplir tous les champs correctement.', false);
        form.reportValidity();
        return;
      }
      const d = new FormData(form);
      if ((d.get('_gotcha') || '').trim() !== '' || Date.now() - loadedAt < 3000) { fakeSuccess(); return; } // robot : on ne dit rien, on n'envoie rien
      const links = ((d.get('message') || '').match(/https?:\/\/|www\./gi) || []).length;
      if (links > 2) { showStatus('Merci de limiter les liens dans votre message (2 maximum).', false); return; }
      if (Date.now() - lastSentAt < 30000) { showStatus('Votre demande vient d’être envoyée. Merci de patienter quelques secondes avant un nouvel envoi.', false); return; }
      d.append('_subject', 'Demande de devis — ' + d.get('type') + ' — ' + d.get('nom'));
      const label = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Envoi en cours…</span>';
      try {
        const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: d, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error('Formspree ' + res.status);
        lastSentAt = Date.now();
        showStatus('Merci ! Votre demande a bien été envoyée. Nous vous répondons rapidement.', true);
        showToast('Merci ' + (d.get('nom') || '') + ' !', 'Votre demande a bien été envoyée.');
        form.reset();
      } catch (err) {
        showStatus('L’envoi n’a pas abouti. Écrivez-nous directement à ' + CONTACT_EMAIL + '.', false);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = label;
      }
    });
  }

  /* ------------------------------------------------------------------
     10. Barre de navigation plus compacte en défilant + année
  ------------------------------------------------------------------ */
  const navbar = $('#navbar');
  const onScroll = () => { const s = scrollY > 40; navbar.classList.toggle('py-2', s); navbar.classList.toggle('py-4', !s); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
