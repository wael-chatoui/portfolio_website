import { getTranslations } from 'next-intl/server';
import { Avatar, IconeCarte, IconeCoche, IconeMicro, Onde } from './icones';
import type { Ligne } from './plateau';

/**
 * The tool in one picture, for the opening and the home page: on the left the conversation with the expert, one can write
 * or speak; on the right the subscription of the person who is asking (left out on phones). Same texts as scene 3.
 */
export default async function Apercu() {
  const t = await getTranslations('projet-miria.outil.plateau');
  const [leo, ines] = t.raw('noms') as string[];
  const [, offre, statut] = t.raw('backoffice.colonnes') as string[];
  const [abonnement] = t.raw('backoffice.lignes') as Ligne[];
  return (
    <div className="mi-app">
      <div className="mi-app-conv">
        <div className="mi-ph"><Avatar /><strong>{ines}</strong><span className="mi-ongl"><i className="o-chat">{t('onglets.chat')}</i><i className="o-voix">{t('onglets.voix')}</i></span></div>
        <div className="mi-app-fil">
          <p className="mi-app-nom">{leo}</p>
          <p className="mi-msg">{t('question')}</p>
          <p className="mi-app-nom">{ines}</p>
          <div className="mi-app-rep"><p>{t('reponse')}</p><Onde /></div>
          <p className="mi-in">{t('saisie')}<span className="mi-mic"><IconeMicro /></span></p>
        </div>
      </div>
      <div className="mi-app-abo">
        <div className="mi-ph"><IconeCarte /><strong>{t('backoffice.titre')}</strong></div>
        <div className="mi-app-fiche">
          <p className="mi-app-t">{t('backoffice.fiche.titre')}</p>
          <p className="mi-app-l">{offre}<b>{abonnement.offre}</b></p>
          <p className="mi-app-l">{statut}<b className="mi-pill act">{abonnement.statut.at(-1)}</b></p>
          <ul>{(t.raw('backoffice.fiche.evenements') as string[]).map((e) => <li key={e}><IconeCoche />{e}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}
