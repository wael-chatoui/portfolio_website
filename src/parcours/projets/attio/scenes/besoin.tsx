import { getTranslations } from 'next-intl/server';

type Entreprise = { sigle: string; nom: string; detail: string };

/** Scene 2: the need. Four companies are copied by hand from a browser list to the CRM; the last one is a duplicate. */
export default async function Besoin() {
  const t = await getTranslations('projet-attio');
  const e = t.raw('besoin.entreprises') as Entreprise[];
  const entetes = t.raw('besoin.entetes') as string[];
  return (
    <section id="besoin" className="pj-piste ab-s2" data-scene data-theme="sombre" aria-labelledby="ab-h2">
      <div className="pj-calque">
        <div className="ab-dbl" id="ab-dbl" aria-hidden="true">
          <div className="ab-fen ab-mon ab-mon-a">
            <div className="ab-barre"><i /><i /><i /><span>{t('besoin.ecranA.url')}</span></div>
            <ol className="ab-lst">
              {e.map((x, k) => (
                <li key={k} className="ab-r"><span className="ab-av">{x.sigle}</span><span className="ab-rn">{x.nom}</span><span className="ab-rd">{x.detail}</span></li>
              ))}
            </ol>
          </div>
          <div className="ab-fen ab-mon ab-mon-b">
            <div className="ab-barre"><i /><i /><i /><span>{t('besoin.ecranB.url')}</span></div>
            <div className="ab-tete"><span>{entetes[0]}</span><span>{entetes[1]}</span></div>
            <ol className="ab-lst ab-tab">
              {e.map((x, k) => (
                <li key={k} className={k === 3 ? 'ab-r ab-dup' : 'ab-r'}>
                  <span className="ab-rn">{x.nom}</span><span className="ab-rd">{k === 3 ? e[1].detail : x.detail}</span>
                  {k === 3 ? <em className="ab-note">{t('besoin.doublon')}</em> : null}
                </li>
              ))}
            </ol>
          </div>
          <span className="ab-jeton" id="ab-jeton">{e[1].nom}</span>
          <p className="pj-mention">{t('besoin.illustration')}</p>
        </div>
        <div className="ab-s2-txt">
          <h2 className="ab-titre2" id="ab-h2">{t('besoin.titre')}</h2>
          <p className="ab-phrase">{t('besoin.lede')}</p>
        </div>
      </div>
    </section>
  );
}
