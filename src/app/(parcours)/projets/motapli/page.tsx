import '@/parcours/projets/motapli/motapli.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import { getTranslations } from 'next-intl/server';
import Effets from '@/parcours/projets/motapli/effets';
import Ouverture from '@/parcours/projets/motapli/scenes/ouverture';
import Besoin from '@/parcours/projets/motapli/scenes/besoin';
import Outil from '@/parcours/projets/motapli/scenes/outil';
import Livre from '@/parcours/projets/motapli/scenes/livre';
import Suite from '@/parcours/projets/motapli/scenes/suite';

export const generateMetadata = () => metadonneesProjet('motapli');
export const viewport = viewportProjet('#f4f5fa');

export default async function Motapli() {
  const t = await getTranslations('projet-motapli');
  return (
    <PageProjet slug="motapli" besoin={2} Effets={Effets} attendre="mp-feuille" retour={t('retour')} scenes={{ livre: t('barre.livre'), suite: t('barre.suite') }}>
      {/* Five places in a row: the desk, the wall, the teacher's evening desk, the café table, then the notebook page. */}
      <div className="mp-cahier" id="mp-cahier">
        <Ouverture />
        <Besoin />
        <Outil />
        <Livre />
        <Suite />
      </div>
    </PageProjet>
  );
}
