import '@/parcours/projets/screen-ai-copilot/screen-ai-copilot.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import Resultats from '@/parcours/projets/commun/resultats';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/screen-ai-copilot/effets';
import Ouverture from '@/parcours/projets/screen-ai-copilot/scenes/ouverture';
import Besoin from '@/parcours/projets/screen-ai-copilot/scenes/besoin';
import Outil from '@/parcours/projets/screen-ai-copilot/scenes/outil';
import Livre from '@/parcours/projets/screen-ai-copilot/scenes/livre';
import Suite from '@/parcours/projets/screen-ai-copilot/scenes/suite';

export const generateMetadata = () => metadonneesProjet('screen-ai-copilot');
export const viewport = viewportProjet('#0c1726');

export default function ScreenAiCopilot() {
  return (
    <PageProjet slug="screen-ai-copilot" besoin={2} Effets={Effets} attendre="bb-verre">
      <Ouverture />
      <Besoin />
      <Outil />
      <Livre />
      <Resultats slug="screen-ai-copilot" />
      <Suite />
    </PageProjet>
  );
}
