import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';

export default async function Besoin() {
  const t = await getTranslations('projet-phoenix');
  return (
    <section id="besoin" className="pj-piste ph-s2" data-scene data-theme="sombre" aria-labelledby="ph-h2">
      <div className="pj-calque">
        <p className="ph-num ph-num2 t-chiffre" aria-hidden="true">02</p>
        <div className="ph-lanternes" aria-hidden="true">
          <svg className="ph-defs" width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
              <radialGradient id="phLanC" cx=".5" cy=".62" r=".6">
                <stop offset="0" stopColor="#fff6c8" />
                <stop offset=".45" stopColor="#ffc247" />
                <stop offset="1" stopColor="#e2602a" />
              </radialGradient>
            </defs>
          </svg>
          <div className="ph-lan l1" style={{ '--i': 0 } as CSSProperties}>
            <svg viewBox="0 0 80 150" aria-hidden="true" focusable="false">
              <line x1="40" y1="0" x2="40" y2="34" stroke="#2a170d" strokeWidth="2" />
              <rect x="28" y="32" width="24" height="8" rx="3" fill="#2a170d" />
              <path d="M40 40C68 40 74 66 74 86C74 108 62 122 40 122C18 122 6 108 6 86C6 66 12 40 40 40Z" fill="url(#phLanC)" />
              <path d="M40 40C26 56 26 106 40 122M40 40C54 56 54 106 40 122M10 66Q40 76 70 66M7 92Q40 102 73 92" fill="none" stroke="#7a3a14" strokeOpacity=".5" strokeWidth="1.4" />
              <rect x="31" y="120" width="18" height="6" rx="2" fill="#2a170d" />
              <path d="M40 126V146M36 146h8" stroke="#ffcd02" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <span className="etiquette">{t('besoin.lan')}</span>
          </div>
          <div className="ph-lan l2" style={{ '--i': 1 } as CSSProperties}>
            <svg viewBox="0 0 80 150" aria-hidden="true" focusable="false">
              <line x1="40" y1="0" x2="40" y2="34" stroke="#2a170d" strokeWidth="2" />
              <rect x="28" y="32" width="24" height="8" rx="3" fill="#2a170d" />
              <path d="M40 40C68 40 74 66 74 86C74 108 62 122 40 122C18 122 6 108 6 86C6 66 12 40 40 40Z" fill="url(#phLanC)" />
              <path d="M40 40C26 56 26 106 40 122M40 40C54 56 54 106 40 122M10 66Q40 76 70 66M7 92Q40 102 73 92" fill="none" stroke="#7a3a14" strokeOpacity=".5" strokeWidth="1.4" />
              <rect x="31" y="120" width="18" height="6" rx="2" fill="#2a170d" />
              <path d="M40 126V146M36 146h8" stroke="#ffcd02" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <span className="etiquette">{t('besoin.lan_2')}</span>
          </div>
          <div className="ph-lan l3" style={{ '--i': 2 } as CSSProperties}>
            <svg viewBox="0 0 80 150" aria-hidden="true" focusable="false">
              <line x1="40" y1="0" x2="40" y2="34" stroke="#2a170d" strokeWidth="2" />
              <rect x="28" y="32" width="24" height="8" rx="3" fill="#2a170d" />
              <path d="M40 40C68 40 74 66 74 86C74 108 62 122 40 122C18 122 6 108 6 86C6 66 12 40 40 40Z" fill="url(#phLanC)" />
              <path d="M40 40C26 56 26 106 40 122M40 40C54 56 54 106 40 122M10 66Q40 76 70 66M7 92Q40 102 73 92" fill="none" stroke="#7a3a14" strokeOpacity=".5" strokeWidth="1.4" />
              <rect x="31" y="120" width="18" height="6" rx="2" fill="#2a170d" />
              <path d="M40 126V146M36 146h8" stroke="#ffcd02" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <span className="etiquette">{t('besoin.lan_3')}</span>
          </div>
        </div>
        <div className="ph-s2-txt">
          <p className="etiquette ph-k">{t('besoin.k')}</p>
          <h2 className="ph-titre2" id="ph-h2">{t('besoin.titre2')}</h2>
          <p className="ph-lede">{t('besoin.lede')}</p>
        </div>
      </div>
    </section>
  );
}
