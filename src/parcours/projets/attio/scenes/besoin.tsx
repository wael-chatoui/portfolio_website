import { getTranslations } from 'next-intl/server';

type Entreprise = { sigle: string; nom: string; detail: string };

/** Scene 2: the need. Four companies are copied by hand from a browser list to a CRM table; the last one is a duplicate. */
export default async function Besoin() {
  const t = await getTranslations('projet-attio');
  const e = t.raw('besoin.entreprises') as Entreprise[];
  const entetes = t.raw('besoin.entetes') as string[];
  return (
    <section id="besoin" className="pj-piste ab-s2" data-scene data-theme="sombre" aria-labelledby="ab-h2">
      <div className="pj-calque">
        <div className="ab-dbl" id="ab-dbl" aria-hidden="true">
          <div className="ab-mon ab-mon-a">
            <div className="ab-chrome"><i /><i /><i /><span className="ab-url">{t('besoin.ecranA.url')}</span></div>
            <ol className="ab-lst">
              {e.map((x, k) => (
                <li key={k} className="ab-r" data-k={k}><span className="ab-av">{x.sigle}</span><span className="ab-rn">{x.nom}</span><span className="ab-rd">{x.detail}</span></li>
              ))}
            </ol>
          </div>
          <div className="ab-mon ab-mon-b">
            <div className="ab-chrome"><i /><i /><i /><span className="ab-url">{t('besoin.ecranB.url')}</span></div>
            <div className="ab-tab-h"><span>{entetes[0]}</span><span>{entetes[1]}</span></div>
            <ol className="ab-lst ab-tab">
              {e.map((x, k) => (
                <li key={k} className={k === 3 ? 'ab-r ab-dup' : 'ab-r'} data-k={k}>
                  <span className="ab-rn">{x.nom}</span><span className="ab-rd">{k === 3 ? e[1].detail : x.detail}</span>
                  {k === 3 ? <em className="ab-flag">{t('besoin.doublon')}</em> : null}
                </li>
              ))}
            </ol>
          </div>
          <span className="ab-jeton" id="ab-jeton">{e[1].nom}</span>
          <p className="ab-ill2 etiquette"><i className="ab-led" />{t('besoin.illustration')}</p>
        </div>
        <p className="ab-num ab-num2 t-chiffre" id="ab-num2" aria-hidden="true" data-besoin="4">{t('besoin.numero')}</p>
        <div className="ab-s2-txt" id="ab-s2-txt">
          <p className="etiquette ab-k">{t('besoin.kicker')}</p>
          <h2 className="ab-titre2" id="ab-h2">{t('besoin.titre')}</h2>
          <p className="ab-lede">{t('besoin.lede')}</p>
        </div>
      </div>
    </section>
  );
}
