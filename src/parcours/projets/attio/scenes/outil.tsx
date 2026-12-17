import { getTranslations } from 'next-intl/server';

type Legende = { k: string; t: string; d: string };
type Ligne = { nom: string; domaine: string };
type Controle = { q: string; r: string };

/** Scene 3: the tool at work. A pinned 1100 x 350 stage (browser, bridge, CRM) scaled by main.ts, plus six legends and a ruler. */
export default async function Outil() {
  const t = await getTranslations('projet-attio');
  const legendes = t.raw('outil.legendes') as Legende[];
  const lignes = t.raw('outil.crm.lignes') as Ligne[];
  const controles = t.raw('outil.pont.controles') as Controle[];
  const entetes = t.raw('outil.crm.entetes') as string[];
  const champs = t.raw('outil.crm.champs') as string[];
  const nav = {
    nom: t('outil.navigateur.nom'), site: t('outil.navigateur.site'), sigle: t('outil.navigateur.sigle'),
  };
  return (
    <section id="outil" className="pj-piste ab-s3" data-scene data-theme="sombre" aria-labelledby="ab-h3" aria-describedby="ab-desc3">
      <p className="sr-only" id="ab-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <h2 className="ab-h3" id="ab-h3"><span className="ab-num t-chiffre" aria-hidden="true" data-besoin="4">{t('outil.numero')}</span><span className="etiquette ab-k">{t('outil.etiquette')}</span><span className="sr-only">{t('outil.suiteSr')}</span></h2>
        <p className="ab-ill3 etiquette"><i className="ab-led" /><span className="ab-ill3-l">{t('outil.illustrationLongue')}</span><span className="ab-ill3-c" data-label={t('outil.illustrationMobile')}>{t('outil.illustrationCourte')}</span></p>

        <div className="ab-stage-w" id="ab-stage-w" aria-hidden="true">
          <div className="ab-stage" id="ab-stage">
            <svg className="ab-fils" id="ab-fils" focusable="false">
              <g id="ab-ca" className="ab-cable"><path className="sh" /><path className="c1" /><path className="c2" /><path className="c3" /></g>
              <g id="ab-cb" className="ab-cable"><path className="sh" /><path className="c1" /><path className="c2" /><path className="c3" /></g>
            </svg>

            <div className="ab-st ab-win ab-nav" id="ab-nav">
              <div className="ab-chrome"><i /><i /><i /><span className="ab-url">{t('outil.navigateur.url')}</span></div>
              <div className="ab-page">
                <div className="ab-ban" />
                <div className="ab-id">
                  <span className="ab-av ab-av-g">{nav.sigle}</span>
                  <div className="ab-id-t"><p className="ab-co">{nav.nom}</p><p className="ab-sub">{t('outil.navigateur.sousTitre')}</p><p className="ab-web" id="ab-web"><span>{nav.site}</span></p></div>
                </div>
                <div className="ab-sk"><i /><i /><i /></div>
                <div className="ab-ext" id="ab-ext">
                  <div className="ab-ext-h">
                    <span className="ab-ext-t"><b className="s-a">{t('outil.navigateur.statutA')}</b><b className="s-c">{t('outil.navigateur.statutC')}</b></span>
                    <span className="ab-btn"><i className="s-a">{t('outil.navigateur.boutonA')}</i><i className="s-b">{t('outil.navigateur.boutonB')}</i></span>
                  </div>
                  <p className="ab-ext-p"><span className="s-a">{t('outil.navigateur.texteA')}</span><span className="s-c">{t('outil.navigateur.texteC')}</span></p>
                  <p className="ab-ext-l s-c">{t('outil.navigateur.lien')}</p>
                </div>
              </div>
              <i className="ab-prise" data-a="nav-out" />
            </div>

            <div className="ab-st ab-pont" id="ab-pont">
              <i className="ab-oreille l" aria-hidden="true"><b /><b /></i><i className="ab-oreille r" aria-hidden="true"><b /><b /></i>
              <div className="ab-face">
                <div className="ab-plq"><span className="ab-plq-t">{t('outil.pont.titre')}</span><span className="ab-plq-s">{t('outil.pont.sousTitre')}</span><i className="ab-led ab-plq-led" /></div>
                <ol className="ab-chk">
                  {controles.map((c, i) => (
                    <li key={i} className={`c${i + 1}`}><b>{i + 1}</b><span>{c.q}</span><em>{c.r}</em></li>
                  ))}
                </ol>
                <div className="ab-slot" id="ab-slot"><i className="g g1" data-a="g1" /><i className="g g2" data-a="g2" /><i className="g g3" data-a="g3" /></div>
                <div className="ab-bac" id="ab-bac"><span className="ab-bac-t">{t('outil.pont.bac')}</span><span className="ab-bac-s" id="ab-bac-s">{t('outil.pont.bacEtat')}</span><i className="ab-bac-f" data-a="bac" /></div>
              </div>
              <i className="ab-prise ab-in" data-a="br-in" /><i className="ab-prise ab-out" data-a="br-out" />
            </div>

            <div className="ab-st ab-win ab-crm" id="ab-crm">
              <div className="ab-chrome"><i /><i /><i /><span className="ab-url">{t('outil.crm.url')}</span></div>
              <div className="ab-crm-b">
                <div className="ab-tab-h"><span>{entetes[0]}</span><span>{entetes[1]}</span></div>
                <ol className="ab-lst ab-tab" id="ab-tab">
                  {lignes.map((l, i) => (
                    <li key={i} className={i === 1 ? 'ab-r ab-cible' : i > 2 ? 'ab-r ab-r-x' : 'ab-r'} id={i === 1 ? 'ab-cible' : undefined}>
                      <span className="ab-rn">{l.nom}</span><span className="ab-rd">{l.domaine}</span>
                      {i === 1 ? <em className="ab-flag ab-flag-up">{t('outil.crm.maj')}</em> : null}
                    </li>
                  ))}
                </ol>
                <div className="ab-fiche" id="ab-fiche">
                  <p className="ab-fiche-k etiquette">{t('outil.crm.fiche')}</p>
                  <div className="ab-fiche-h"><span className="ab-av ab-av-g">{nav.sigle}</span><p className="ab-co">{nav.nom}</p></div>
                  <dl className="ab-fiche-d"><div><dt>{champs[0]}</dt><dd>{nav.nom}</dd></div><div><dt>{champs[1]}</dt><dd>{nav.site}</dd></div></dl>
                  <p className="ab-fiche-u"><i className="ab-led" />{t('outil.crm.unique')}</p>
                </div>
              </div>
              <i className="ab-prise ab-in" data-a="crm-in" />
            </div>

            <svg className="ab-pkts" id="ab-pkts" focusable="false">
              <defs>
                <linearGradient id="ab-gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6b58a" /><stop offset=".55" stopColor="#c8794a" /><stop offset="1" stopColor="#93552f" /></linearGradient>
              </defs>
              <g id="ab-p1" className="ab-pkt"><rect x="-95" y="-22" width="190" height="44" rx="6" fill="url(#ab-gp)" stroke="#fbd9bf" strokeWidth="1" /><rect x="-95" y="-22" width="6" height="44" rx="3" fill="#3EE0C6" /><text x="-79" y="-4" className="t1">{nav.nom}</text><text x="-79" y="12" className="t2">{nav.site}</text></g>
              <g id="ab-p2" className="ab-pkt ab-twin"><rect x="-95" y="-22" width="190" height="44" rx="6" /><text x="-79" y="-4" className="t1">{nav.nom}</text><text x="-79" y="12" className="t2">{t('outil.jetons.doublon')}</text></g>
            </svg>
          </div>
        </div>

        <div className="ab-legs" id="ab-legs">
          {legendes.map((l, i) => (
            <article key={i} className="ab-leg" data-i={i}><p className="etiquette ab-leg-k">{l.k}</p><h3 className="ab-leg-t">{l.t}</h3><p className="ab-leg-d">{l.d}</p></article>
          ))}
        </div>
        <div className="pj-regle ab-regle" id="ab-regle" aria-hidden="true"><i className="ab-regle-c" /></div>
      </div>
    </section>
  );
}
