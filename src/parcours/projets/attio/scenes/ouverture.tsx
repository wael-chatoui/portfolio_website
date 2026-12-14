import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import Cable from './cable';

const COINS = ['c1', 'c2', 'c3', 'c4'];

/** Scene 1: title on a rack panel, block diagram plate, three copper cables from the plate to the rack ports. */
export default async function Ouverture() {
  const t = await getTranslations('projet-attio');
  const titre = t.raw('ouverture.titre') as string[];
  return (
    <section id="ouverture" className="pj-piste ab-s1" data-scene data-theme="sombre" aria-labelledby="ab-h1">
      <div className="pj-calque" id="ab-c1">
        <div className="ab-s1-txt">
          <p className="etiquette ab-k">{t('ouverture.kicker')}</p>
          <p className="ab-lede">{t('ouverture.lede')}</p>
          <ul className="ab-puces">
            <li className="ab-puce"><i className="ab-led" aria-hidden="true" />{t('ouverture.enLigne')}</li>
            <li className="ab-ill">{t('ouverture.illustration')}</li>
          </ul>
        </div>

        {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
        <figure className="ab-plaque" id="ab-plaque" data-ecran role="img" aria-label={t('ouverture.plaque.alt')} suppressHydrationWarning>
          <svg viewBox="0 0 150 94" focusable="false" aria-hidden="true">
            <rect className="tf" x="6" y="12" width="138" height="62" />
            <rect className="an" x="3" y="9" width="6" height="6" /><rect className="an" x="141" y="9" width="6" height="6" /><rect className="an" x="3" y="71" width="6" height="6" /><rect className="an" x="141" y="71" width="6" height="6" />
            <path className="cote" d="M6 84h138M6 81v6M144 81v6M6 84h52M92 84h52" />
            <rect className="bx" x="12" y="22" width="36" height="42" /><rect className="bx" x="57" y="22" width="36" height="42" /><rect className="bx" x="102" y="22" width="36" height="42" />
            <path d="M48 43h9M95 43h9M54 40l3 3-3 3M101 40l3 3-3 3" />
            <path d="M12 31h36" /><circle cx="22" cy="43" r="4" /><path d="M30 41h13M30 48h9" />
            <rect x="68" y="34" width="14" height="18" /><path d="M72 34v-4M78 34v-4M72 52v4M78 52v4M68 40h-4M68 46h-4M82 40h4M82 46h4" />
            <path d="M102 34h36M102 46h36M118 22v42" /><rect className="an" x="121" y="36" width="14" height="7" />
            <text className="lb" x="30" y="70.5">{t('ouverture.plaque.navigateur')}</text><text className="lb" x="75" y="70.5">{t('ouverture.plaque.pont')}</text><text className="lb" x="120" y="70.5">{t('ouverture.plaque.crm')}</text>
            <text className="lb cote-t" x="75" y="88.4">{t('ouverture.plaque.schema')}</text>
          </svg>
          {COINS.map((c) => <i key={c} className={`pj-coin ${c}`} aria-hidden="true" />)}
        </figure>

        <svg className="ab-cord" id="ab-cord" aria-hidden="true" focusable="false"><Cable /><Cable /><Cable /></svg>

        <div className="ab-rack" id="ab-rack">
          <i className="ab-oreille l" aria-hidden="true"><b /><b /></i><i className="ab-oreille r" aria-hidden="true"><b /><b /></i>
          <div className="ab-rack-in">
            <h1 className="ab-titre" id="ab-h1"><span>{titre[0]}</span> <span>{titre[1]}</span></h1>
            <div className="ab-ports" aria-hidden="true">
              <div className="ab-ports-g">
                {Array.from({ length: 12 }, (_, i) => (
                  <i key={i} className="ab-pt"><u className="ab-led" style={{ '--i': i } as CSSProperties} /></i>
                ))}
              </div>
              <span className="ab-gr-t">{t('ouverture.portsLegende')}</span>
            </div>
          </div>
        </div>
        <p className="ab-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
      </div>
    </section>
  );
}
