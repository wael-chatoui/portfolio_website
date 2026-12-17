import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';

const LIGNES = ['62%', '84%', '48%', '76%', '30%', '70%', '58%', '80%'];

/** Frozen states of the screen: the CSS custom properties main.ts writes while scene 3 is pinned. */
export const ETATS = {
  question: { '--t': 4, '--cap': 0, '--ask': 0 },
  capture: { '--t': 5, '--cap': 0.5, '--ask': 0 },
  envoi: { '--t': 6, '--cap': 0, '--ask': 1 },
  reponse: { '--t': 7, '--cap': 0, '--ask': 0 },
};

type Props = {
  /** --t: lines shown in the terminal. --cap: progress of the capture. --ask: message to the AI. */
  etat: (typeof ETATS)[keyof typeof ETATS];
  /** The screen of the opening: carries the id and the data-ecran the page transition looks for. */
  principal?: boolean;
};

/**
 * The monitor and what the tool does on it: an error window, and the terminal with the question and the answer.
 * Its text is a fictional program output, kept in messages (ecran.*), the same in both languages.
 * Drawn once in the opening, once in scene 3, and once per step of the flat storyboard. Sized in container units.
 */
export default async function Ecran({ etat, principal = false }: Props) {
  const t = await getTranslations('projet-screen-ai-copilot');
  const terminal = t.raw('ecran.terminal') as string[];
  return (
    <div className="bb-ecran" style={etat as CSSProperties}>
      <div className="bb-cadre">
        {/* transition.js names the opening screen before hydration (view-transition-name) */}
        <div className="bb-verre" {...(principal ? { id: 'bb-verre', 'data-ecran': true } : {})} suppressHydrationWarning={principal || undefined}>
          <div className="bb-fen bb-ed">
            <p className="bb-fen-t">{t('ecran.fichier')}</p>
            <div className="bb-lignes">{LIGNES.map((w) => <i key={w} style={{ width: w }} />)}</div>
          </div>
          <div className="bb-fen bb-err">
            <p className="bb-fen-t">{t('ecran.erreurTitre')}</p>
            <p className="bb-err-m"><b>!</b>{t('ecran.erreurMessage')}</p>
            <span className="bb-ok">{t('ecran.ok')}</span>
          </div>
          <div className="bb-fen bb-term">
            <p className="bb-fen-t">{t('ecran.commande')}</p>
            <div className="bb-tls">
              {terminal.map((l, i) => (
                <p key={l} className={i === 3 ? 'tl tl-q' : i === terminal.length - 1 ? 'tl tl-r' : 'tl'} style={{ '--s': i } as CSSProperties}>{l}</p>
              ))}
            </div>
          </div>
          <div className="bb-cap"><i /><span>{t('ecran.capture')}</span></div>
          <div className="bb-ask">
            <p className="bb-ask-t">{t('ecran.requete.titre')}</p>
            <p><span>{t('ecran.requete.cleImage')}</span>{t('ecran.requete.valeurImage')}</p>
            <p><span>{t('ecran.requete.cleTexte')}</span>{t('ecran.requete.valeurTexte')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
