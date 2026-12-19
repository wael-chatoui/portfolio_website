// Pictures of the site made from its own pages. Run it on a running site (`pnpm build && pnpm start`) after changing the opening of a
// presentation, the CRM page or the arrival, then look at the result:  node scripts/images.mjs [http://localhost:3000]
//   public/parcours/projects/<slug>/apercu-<fr|en>.webp   list of the home, when the tool itself is the picture (donnees.ts)
//   public/parcours/partage/<page>.jpg                    link previews, 1200 x 630, in French (metadata.ts)
// Needs Google Chrome; CHROME=<path> when it is not at the usual place on a Mac.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const site = process.argv[2] ?? 'http://localhost:3000';
const publics = new URL('../public/parcours/', import.meta.url).pathname;
const textes = JSON.parse(readFileSync(new URL('../messages/fr/accueil.json', import.meta.url), 'utf8'));
const { texte: texteCrm } = JSON.parse(readFileSync(new URL('../messages/fr/prestation-crm.json', import.meta.url), 'utf8')).ouverture;
const OUTILS = ['miria', 'leads', 'attio', 'flashscore', 'screen-ai-copilot'];
const fiches = [
  ...Object.entries(textes.realisations.projets).map(([slug, p]) => ({ slug, page: `/projets/${slug}`, nom: p.nom, phrase: p.description })),
  ...['motapli', 'fluide'].map((slug) => ({ slug, page: `/projets/${slug}`, nom: textes.produits[slug].nom, phrase: textes.produits[slug].phrase })),
  { slug: 'outils-metier-crm', page: '/prestations/outils-metier-crm', nom: textes.besoins['01'].titre, phrase: texteCrm.split('. ')[0] + '.', couleurs: 'leads' },
];

const attendre = (ms) => new Promise((fini) => setTimeout(fini, ms));
const profil = mkdtempSync(join(tmpdir(), 'images-'));
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

/** DevTools protocol of the only tab: cdp(method, params). */
async function ouvrir() {
  for (let essai = 0; essai < 60; essai++) {
    const onglets = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json(), () => []);
    const page = onglets.find((o) => o.type === 'page');
    if (page) {
      const ws = new WebSocket(page.webSocketDebuggerUrl), attente = new Map();
      await new Promise((fini) => (ws.onopen = fini));
      ws.onmessage = (m) => { const { id, result, error } = JSON.parse(m.data); attente.get(id)?.(error ? Promise.reject(new Error(error.message)) : result); attente.delete(id); };
      let n = 0;
      return (method, params = {}) => new Promise((fini) => { attente.set(++n, fini); ws.send(JSON.stringify({ id: n, method, params })); });
    }
    await attendre(150);
  }
  throw new Error('Chrome did not start');
}

try {
  const cdp = await ouvrir();
  const lire = async (expression) => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const photo = async (format, clip, quality) => Buffer.from((await cdp('Page.captureScreenshot', { format, quality, clip })).data, 'base64');
  const fenetre = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const aller = async (page, langue, pause) => {
    await cdp('Network.setCookie', { name: 'NEXT_LOCALE', value: langue, url: site });
    await cdp('Page.navigate', { url: site + page });
    for (let i = 0; i < 80 && !(await lire("document.readyState === 'complete' && location.href !== 'about:blank'")); i++) await attendre(100);
    await lire("document.fonts.ready.then(() => document.querySelectorAll('nextjs-portal').forEach((e) => e.remove()))");
    await attendre(pause);
  };
  const cadre = () => lire("(() => { const b = document.querySelector('[data-ecran]').getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; })()");
  /** Picture of the tool alone, without the page around it: transparent corners. */
  const outilSeul = async (format, clip, quality) => {
    await lire(`(() => {
      const s = document.createElement('style');
      s.id = 'detourage';
      s.textContent = 'html, body { background: none !important } body * { visibility: hidden !important } [data-ecran], [data-ecran] * { visibility: visible !important }';
      document.head.append(s);
    })()`);
    await cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    const image = await photo(format, clip, quality);
    await cdp('Emulation.setDefaultBackgroundColorOverride');
    return image;
  };

  await fenetre(1440, 900);
  for (const slug of OUTILS) {
    mkdirSync(`${publics}projects/${slug}`, { recursive: true });
    for (const langue of ['fr', 'en']) {
      await aller(`/projets/${slug}`, langue, 2600);
      const b = await cadre(), hauteur = Math.min(b.height, b.width / 1.6);
      writeFileSync(`${publics}projects/${slug}/apercu-${langue}.webp`, await outilSeul('webp', { ...b, height: hauteur, scale: 704 / b.width }, 84));
    }
  }

  mkdirSync(`${publics}partage`, { recursive: true });
  for (const { slug, page, nom, phrase, couleurs = slug } of fiches) {
    await fenetre(1440, 900);
    await aller(page, 'fr', 2600);
    const b = await cadre(), outil = (await outilSeul('png', { ...b, scale: 2 })).toString('base64');
    await fenetre(1200, 630);
    await lire(`(async () => {
      const debout = ${b.height > b.width}, nomCapitales = ${JSON.stringify(nom.toUpperCase())};
      document.querySelector('#detourage').remove();
      document.body.innerHTML = '<div id="project-${couleurs}" style="position:fixed;inset:0;overflow:hidden;background:rgb(var(--pj));color:#0b0c0e">'
        + '<div style="position:absolute;left:60px;top:56px;width:' + (debout ? 640 : 490) + 'px"><p id="nom" style="font:900 124px/' + (/[À-Ý]/.test(nomCapitales) ? 1 : .86) + ' var(--disp);letter-spacing:-.006em;text-transform:uppercase;text-wrap:balance"></p>'
        + '<p id="phrase" style="margin-top:26px;font:500 29px/1.36 var(--sans);text-wrap:pretty"></p></div>'
        + '<p style="position:absolute;left:60px;bottom:50px;font:700 25px/1 var(--sans)">Wael Chatoui, développeur freelance</p>'
        + '<img alt="" style="position:absolute;' + (debout ? 'right:90px;top:56px;width:340px' : 'right:44px;top:50%;width:576px;transform:translateY(-50%);border:10px solid #0b0c0e;background:#0b0c0e') + '"></div>';
      document.querySelector('#nom').textContent = ${JSON.stringify(nom)};
      document.querySelector('#phrase').textContent = ${JSON.stringify(phrase)};
      const nom = document.querySelector('#nom'), phrase = document.querySelector('#phrase');
      for (let t = 124; (nom.scrollWidth > nom.clientWidth || phrase.getBoundingClientRect().bottom > 520) && t > 60; t -= 4) nom.style.fontSize = t + 'px';
      const image = document.querySelector('img');
      image.src = 'data:image/png;base64,${outil}';
      await image.decode();
    })()`);
    await attendre(200);
    writeFileSync(`${publics}partage/${slug}.jpg`, await photo('jpeg', undefined, 88));
  }

  // the home: its own page « Je vous fais gagner du temps. », without the bar, signed
  await fenetre(1200, 630);
  await aller('/', 'fr', 2500);
  await lire("document.querySelector('#barre').remove(); window.__arrivee.va(.76)");
  await attendre(1500);
  await lire(`(() => {
    const nom = document.createElement('p');
    nom.textContent = 'Wael Chatoui, développeur freelance';
    nom.style.cssText = 'position:fixed;z-index:99;bottom:46px;color:#0b0c0e;font:700 25px/1 var(--sans)';
    const titre = [...document.querySelectorAll('.arr-temps .arr-gros span')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    nom.style.left = Math.min(...titre.map((r) => r.left)) + 'px';
    document.body.append(nom);
  })()`);
  await attendre(200);
  writeFileSync(`${publics}partage/accueil.jpg`, await photo('jpeg', undefined, 88));
} finally {
  chrome.kill();
  await attendre(400);
  rmSync(profil, { recursive: true, force: true });
}
