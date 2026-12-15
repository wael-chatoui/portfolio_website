/* La liasse : main.js
   - Une seule propriété pilote la scène : --p (0 à 1), écrite sur .stage. Tout le reste dérive de --p en CSS.
   - Des seuils de p basculent des classes (tampons, texte « fatigué », étape courante).
   - Données de contenu rendues par JS : CHAINS (une seule source), le HTML porte la version CRM pour le cas sans JS. */
(() => {
  'use strict';
  document.documentElement.classList.add('js-ready');

  /* ---------- données : le flux métier (src/components/system-showcase.tsx) ---------- */
  const CHAINS = [
    { name: 'CRM', nodes: ['Une nouvelle demande', 'Un dossier partagé', 'Une prochaine action claire'],
      detail: 'Contacts, contexte et suivi au même endroit. Les droits et le parcours se définissent avec votre équipe.',
      proof: 'Voir mon CRM interne', href: '#projet-leads' },
    { name: 'Automatisation', nodes: ['Une source identifiée', 'Une transformation contrôlée', 'Une mise à jour dans votre outil'],
      detail: 'Relier vos outils existants en gardant la maîtrise des doublons, des erreurs et des informations transmises.',
      proof: 'Découvrir Attio Bridge', href: '#projet-attio' },
    { name: 'Produit', nodes: ['Un besoin utilisateur', 'Une interface qui fonctionne', 'Un parcours testé'],
      detail: 'Construire une fonctionnalité ciblée, avec ses états de chargement, vide, erreur et reprise pensés dès le départ.',
      proof: 'Voir mon travail sur Miria.ai', href: '#projet-miria' },
  ];
  /* seuils de p pour les classes (tampons à b = 0,55 et 0,62 de la phase 2) */
  const T = { st1: .30 + .34 * .55, st2: .30 + .34 * .62, st3: .915, tiredA: .58, tiredB: .72, final: .84 };
  const STEP_P = [0.15, 0.48, 0.94];
  const STEP_NAMES = ['Étape 1 : un appel de 30 minutes', 'Étape 2 : un périmètre chiffré, au forfait', 'Étape 3 : réalisation et mise en production'];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- liens hors prototype et bascule FR | EN (visuelle seulement) ---------- */
  $$('[data-local]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
  $$('.lang').forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('.lang__b');
    if (!b) return;
    $$('.lang__b').forEach((x) => x.setAttribute('aria-pressed', String(x.lang === b.lang)));
  }));

  /* ---------- fiche finale : flux CRM / Automatisation / Produit ---------- */
  const fiche = $('.desk--f3');
  const details = $$('[data-detail]');
  const proof = $('[data-proof]', fiche);
  const chips = $$('.chip', fiche);
  function setChain(i) {
    const c = CHAINS[i];
    chips.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    $$('.h[data-chain]', fiche).forEach((el) => { el.textContent = c.nodes[Number(el.dataset.chain)]; });
    details.forEach((d) => { d.textContent = c.detail; });
    if (proof) { proof.textContent = c.proof; proof.setAttribute('href', c.href); }
  }
  chips.forEach((b) => b.addEventListener('click', () => setChain(Number(b.dataset.flux))));
  const chipGroup = $('.chips', fiche);
  if (chipGroup) chipGroup.hidden = false;

  /* ---------- scène ---------- */
  const scene = $('#parcours');
  const stage = $('#stage');
  const rail = $$('.rail button', stage);
  const sceneRoot = document.documentElement;
  let pinned = false, top = 0, range = 1, p = -1, visible = true, ticking = false, step = -1, mbarOn = false;
  const live = $('#step-live');

  const supports = () => {
    try {
      return CSS.supports('width', 'calc(round(down, 1.5, 1) * 1ch)') && CSS.supports('width', 'calc(2 * hypot(3px, 4px))') &&
        CSS.supports('width', '1cqw') && CSS.supports('height', '1svh');
    } catch (_) { return false; }
  };
  const canPin = () => !reduce.matches && innerWidth >= 360 && supports();

  function measure() {
    if (!pinned) return;
    top = scene.getBoundingClientRect().top + scrollY;
    range = Math.max(1, scene.offsetHeight - stage.offsetHeight);
  }
  function setPinned(on) {
    if (on === pinned) return;
    pinned = on;
    scene.classList.toggle('is-pinned', on);
    if (!on) { stage.style.removeProperty('--p'); stage.classList.remove('is-final'); scene.classList.remove('bg-paper', 'is-armed'); fiche.classList.remove('st1', 'st2', 'st3', 'is-tired'); step = -1; }
    else requestAnimationFrame(() => requestAnimationFrame(() => { if (pinned) scene.classList.add('is-armed'); }));
    p = -1;
    measure();
    frame();
  }

  function frame() {
    ticking = false;
    updateBar();
    if (!pinned) return;
    const np = Math.round(clamp((scrollY - top) / range) * 10000) / 10000;
    if (np === p) return;
    p = np;
    stage.style.setProperty('--p', p);
    fiche.classList.toggle('st1', p >= T.st1);
    fiche.classList.toggle('st2', p >= T.st2);
    fiche.classList.toggle('st3', p >= T.st3);
    fiche.classList.toggle('is-tired', p >= T.tiredA && p < T.tiredB);
    stage.classList.toggle('is-final', p >= T.final);
    scene.classList.toggle('bg-paper', p >= .83);
    const ns = p < .30 ? 0 : p < .64 ? 1 : 2;
    if (ns !== step) {
      const first = step === -1;
      step = ns;
      rail.forEach((b, i) => { if (i === ns) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (live && !first) live.textContent = STEP_NAMES[ns];
    }
  }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  /* actif seulement si la scène est visible et l'onglet affiché */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; scene.classList.toggle('is-live', visible); if (visible) schedule(); }, { rootMargin: '10% 0px' }).observe(scene);
  }
  addEventListener('scroll', () => { if ((visible || mbarOn) && !document.hidden) schedule(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { measure(); schedule(); } });

  function relayout() {
    try { setPinned(canPin()); measure(); p = -1; schedule(); }
    catch (_) { try { setPinned(false); } catch (__) { scene.classList.remove('is-pinned'); } }
  }
  addEventListener('resize', relayout);
  reduce.addEventListener('change', relayout);
  addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  $$('img').forEach((im) => { if (!im.complete) im.addEventListener('load', () => { measure(); schedule(); }, { once: true }); });

  /* rail : 1, 2, 3 font défiler vers p 0,15 / 0,48 / 0,92 */
  rail.forEach((b, i) => b.addEventListener('click', () => {
    measure();
    scrollTo({ top: top + STEP_P[i] * range, behavior: reduce.matches ? 'instant' : 'smooth' });
  }));
  /* chemin clavier : le focus entre dans la fiche ou le lien de la scène, la page saute à p = 1 */
  stage.addEventListener('focusin', (e) => {
    if (!pinned || !e.target.closest('.act__h, .scene__head')) return;
    measure();
    if (p < .985) { scrollTo({ top: top + range, behavior: 'instant' }); p = -1; frame(); }
  });
  /* « Passer la scène » : saut instantané vers #besoins */
  $('.skip--scene').addEventListener('click', (e) => {
    const t = $('#besoins');
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: 'instant' });
    t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });

  /* ---------- barre mobile « Réserver un appel » ---------- */
  const bar = $('#mbar');
  const heroCta = $('.hero__cta .btn');
  const contact = $('#contact');
  const mq = matchMedia('(max-width: 767px)');
  mbarOn = mq.matches;
  mq.addEventListener('change', () => { mbarOn = mq.matches; schedule(); });
  function updateBar() {
    if (!bar || !mq.matches) return;
    const vh = innerHeight;
    const h = heroCta.getBoundingClientRect();
    const s = scene.getBoundingClientRect();
    const c = contact.getBoundingClientRect();
    let st = 'shown';
    /* le bouton du hero est à l'écran : la barre reste cachée, jamais deux boutons pleins identiques */
    if (h.bottom > 8) st = 'hidden';
    else if (pinned && s.top < vh * .6 && s.bottom > vh * .4) st = 'hidden';
    else if (c.top < vh * .85) st = 'hidden';
    if (bar.dataset.state !== st) bar.dataset.state = st;
  }

  setChain(0);
  relayout();
})();
