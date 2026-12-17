import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { VEILLE } from './decor';

const LIGNES = ['62%', '84%', '48%', '76%', '30%', '70%', '58%', '80%'];

type Props = {
  /** Frozen state of the screen, as the CSS custom properties the effect module writes while pinned (--vl --on --q --cap --ask --t --dim --bur). */
  etat: Record<string, string>;
  /** The opening screen: carries the id and the data-ecran the slide transition looks for. */
  principal?: boolean;
};

/**
 * The desk screen: fake editor with an error window, standby logo, capture sweep, terminal, API request.
 * Its text is a fictional program output, kept in messages (ecran.*), the same in both languages.
 * Drawn once on the pinned desk, once for the flat opening, and once per vignette of the storyboard.
 */
export default async function Ecran({ etat, principal = false }: Props) {
  const t = await getTranslations('projet-screen-ai-copilot');
  const terminal = t.raw('ecran.terminal') as string[];
  return (
    <div className="bb-ecran" style={etat as CSSProperties}>
      <div className="bb-cadre">
        <div className="bb-verre" {...(principal ? { id: 'bb-verre', 'data-ecran': true } : {})} suppressHydrationWarning={principal || undefined}>
          <div className="bb-bur">
            <div className="bb-bar"><i /><i /><i /><span>{t('ecran.editeur')}</span><span className="bb-bar-h">{t('ecran.heure')}</span></div>
            <div className="bb-fen bb-ed">
              <p className="bb-fen-t">{t('ecran.fichier')}</p>
              <div className="bb-lignes">{LIGNES.map((w) => <i key={w} style={{ '--w': w } as CSSProperties} />)}</div>
            </div>
            <div className="bb-fen bb-err">
              <p className="bb-fen-t">{t('ecran.erreurTitre')}</p>
              <p className="bb-err-m"><b aria-hidden="true">!</b>{t('ecran.erreurMessage')}</p>
              <span className="bb-ok">{t('ecran.ok')}</span>
            </div>
          </div>
          <div className="bb-veille"><svg viewBox={VEILLE.viewBox} focusable="false" dangerouslySetInnerHTML={{ __html: VEILLE.html }} /></div>
          <div className="bb-cap"><i className="c1" /><i className="c2" /><i className="c3" /><i className="c4" /><b className="bb-flash" /><b className="bb-scan" /><span className="bb-cap-t">{t('ecran.capture')}</span></div>
          <div className="bb-term">
            <p className="bb-term-t"><i />{t('ecran.commande')}</p>
            {terminal.map((l, i) => (
              <p key={i} className={`tl${i === 3 ? ' tl-q' : i >= 6 ? ' tl-r' : ''}`} style={{ '--s': i } as CSSProperties}>{l}</p>
            ))}
          </div>
          <div className="bb-ask">
            <p className="bb-ask-u">{t('ecran.requete.url')}</p>
            <p className="bb-ask-l"><span className="k">{t('ecran.requete.cleImage')}</span> <span className="s">{t('ecran.requete.valeurImage')}</span></p>
            <p className="bb-ask-l"><span className="k">{t('ecran.requete.cleTexte')}</span> <span className="s">{t('ecran.requete.valeurTexte')}</span></p>
          </div>
        </div>
      </div>
      <div className="bb-pied"><i className="bb-cou" /><i className="bb-soc" /></div>
    </div>
  );
}
