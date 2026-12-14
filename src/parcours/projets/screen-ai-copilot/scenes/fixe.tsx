import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { DECOR } from '../decor';
import Ecran from '../ecran';

const ETAT_BUREAU = { '--vl': '1', '--on': '1', '--q': '0', '--cap': '0', '--ask': '0', '--t': '0', '--dim': '0', '--bur': '0' };

function Decor({ nom }: { nom: string }): ReactNode {
  const d = DECOR[nom];
  return <svg className={`bb-${nom}`} viewBox={d.viewBox} focusable="false" dangerouslySetInnerHTML={{ __html: d.html }} />;
}

/**
 * Pinned layer of scenes 1 to 3 (inside .bb-monde, before the scenes): the wall, the desk with its objects and the
 * screen (framed and moved by main.ts), the night mask pierced by the lights, the glow. CSS shows it only under html.pj-pin.
 */
export default async function Fixe() {
  const t = await getTranslations('projet-screen-ai-copilot');
  return (
    <div className="bb-fixe" id="bb-fixe" aria-hidden="true">
      <div className="bb-mur" />
      <Decor nom="fenetre" />
      <Decor nom="etagere" />
      <div className="bb-bureau" id="bb-bureau">
        <div className="bb-plan" />
        <svg className="bb-ondes" id="bb-ondes" viewBox="-1500 -300 3000 1000" focusable="false">
          <g className="ro" id="bb-anneaux"><ellipse /><ellipse /><ellipse /><ellipse /></g>
          <path id="bb-barres" className="ba" d="" />
        </svg>
        <Decor nom="lampe" />
        <Decor nom="micro" />
        <Decor nom="hp" />
        <Decor nom="clavier" />
        <Decor nom="tasse" />
        <div className="bb-ecran-w" id="bb-ecran-w">
          <Ecran etat={ETAT_BUREAU} principal />
        </div>
      </div>
      <div className="bb-noir" id="bb-noir" />
      <div className="bb-lueur" aria-hidden="true"><i className="lu-e" /><i className="lu-v" /><i className="lu-l" /><i className="lu-w" /></div>
      <p className="bb-ill3 etiquette" id="bb-ill3"><i className="bb-led" />{t('outil.illustrationBureau')}</p>
    </div>
  );
}
