import { getTranslations } from 'next-intl/server';

type Legende = { t: string; d: string };
type Ligne = { nom: string; domaine: string };
type Controle = { q: string; r: string };

/**
 * Scene 3: the tool at work. One copper cable goes from the LinkedIn page, through the bridge, to the Attio list; the company travels along it.
 * The pinned stage is drawn at 1100 x 400 (360 x 518 when narrow) and scaled by main.ts. Six legends, one per step.
 */
export default async function Outil() {
  const t = await getTranslations('projet-attio');
  const legendes = t.raw('outil.legendes') as Legende[];
  const lignes = t.raw('outil.crm.lignes') as Ligne[];
  const controles = t.raw('outil.pont.controles') as Controle[];
  const entetes = t.raw('outil.crm.entetes') as string[];
  const champs = t.raw('outil.crm.champs') as string[];
  const nom = t('outil.navigateur.nom'), site = t('outil.navigateur.site'), sigle = t('outil.navigateur.sigle');
  return (
    <section id="outil" className="pj-piste ab-s3" data-scene data-theme="sombre" aria-labelledby="ab-h3" aria-describedby="ab-desc3">
      <p className="sr-only" id="ab-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <h2 className="ab-h3" id="ab-h3">{t('outil.titre')}</h2>

        <div className="ab-stage-w" id="ab-stage-w" aria-hidden="true">
          <div className="ab-stage" id="ab-stage">
            <svg className="ab-fils" focusable="false"><path className="ab-cable" id="ab-ca" /><path className="ab-cable" id="ab-cb" /></svg>

            <div className="ab-st ab-fen ab-nav">
              <div className="ab-barre"><i /><i /><i /><span>{t('outil.navigateur.url')}</span></div>
              <div className="ab-page">
                <div className="ab-ban" />
                <div className="ab-id">
                  <span className="ab-av ab-av-g">{sigle}</span>
                  <div className="ab-id-t"><p className="ab-co">{nom}</p><p className="ab-sub">{t('outil.navigateur.sousTitre')}</p><p className="ab-web"><span>{site}</span></p></div>
                </div>
                <div className="ab-sk"><i /><i /><i /></div>
                <div className="ab-ext">
                  <p className="ab-ext-t"><b className="s-a">{t('outil.navigateur.statutA')}</b><b className="s-c">{t('outil.navigateur.statutC')}</b><span className="s-c">{t('outil.navigateur.texteC')}</span></p>
                  <span className="ab-btn"><i className="s-a">{t('outil.navigateur.boutonA')}</i><i className="s-b">{t('outil.navigateur.boutonB')}</i><i className="s-c">{t('outil.navigateur.lien')}</i></span>
                </div>
              </div>
              <i className="ab-prise" data-a="nav-out" />
            </div>

            <div className="ab-st ab-pont">
              <p className="ab-pont-t"><b>{t('outil.pont.titre')}</b><span>{t('outil.pont.sousTitre')}</span></p>
              <ul className="ab-chk">
                {controles.map((c, i) => <li key={i} className={`c${i + 1}`}><span>{c.q}</span><em>{c.r}</em></li>)}
              </ul>
              <div className="ab-slot" />
              <div className="ab-bac"><span>{t('outil.pont.bac')}</span><b>{t('outil.pont.bacEtat')}</b><i className="ab-bac-f" data-a="bac" /></div>
              <i className="ab-prise ab-in" data-a="br-in" /><i className="ab-prise ab-out" data-a="br-out" />
            </div>

            <div className="ab-st ab-fen ab-crm">
              <div className="ab-barre"><i /><i /><i /><span>{t('outil.crm.url')}</span></div>
              <div className="ab-crm-b">
                <div className="ab-tete"><span>{entetes[0]}</span><span>{entetes[1]}</span></div>
                <ol className="ab-lst ab-tab">
                  {lignes.map((l, i) => (
                    <li key={i} className={i === 1 ? 'ab-r ab-cible' : i > 2 ? 'ab-r ab-r-x' : 'ab-r'}>
                      <span className="ab-rn">{l.nom}</span><span className="ab-rd">{l.domaine}</span>
                      {i === 1 ? <em className="ab-note ab-note-maj">{t('outil.crm.maj')}</em> : null}
                    </li>
                  ))}
                </ol>
                <div className="ab-fiche">
                  <p className="ab-fiche-k">{t('outil.crm.fiche')}</p>
                  <div className="ab-fiche-h"><span className="ab-av ab-av-g">{sigle}</span><p className="ab-co">{nom}</p></div>
                  <dl className="ab-fiche-d"><div><dt>{champs[0]}</dt><dd>{nom}</dd></div><div><dt>{champs[1]}</dt><dd>{site}</dd></div></dl>
                  <p className="ab-fiche-u">{t('outil.crm.unique')}</p>
                </div>
              </div>
              <i className="ab-prise ab-in" data-a="crm-in" />
            </div>

            <svg className="ab-pkts" id="ab-pkts" focusable="false">
              <g id="ab-p1" className="ab-pkt"><rect x="-95" y="-22" width="190" height="44" rx="6" /><text x="-79" y="-4" className="t1">{nom}</text><text x="-79" y="12" className="t2">{site}</text></g>
              <g id="ab-p2" className="ab-pkt ab-twin"><rect x="-95" y="-22" width="190" height="44" rx="6" /><text x="-79" y="-4" className="t1">{nom}</text><text x="-79" y="12" className="t2">{t('outil.jetons.doublon')}</text></g>
            </svg>
          </div>
        </div>

        <div className="ab-legs">
          {legendes.map((l, i) => (
            <article key={i} className="ab-leg"><h3 className="ab-leg-t">{l.t}</h3><p className="ab-leg-d">{l.d}</p></article>
          ))}
        </div>
        <p className="pj-mention ab-ill3">{t('outil.illustrationLongue')}</p>
      </div>
    </section>
  );
}
