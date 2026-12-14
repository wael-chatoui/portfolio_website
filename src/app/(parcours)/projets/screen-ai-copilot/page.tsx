import '@/parcours/projets/screen-ai-copilot/screen-ai-copilot.css';
import PageProjet from '@/parcours/projets/commun/page-projet';
import { metadonneesProjet, viewportProjet } from '@/parcours/projets/commun/metadata';
import Effets from '@/parcours/projets/screen-ai-copilot/effets';
import Fixe from '@/parcours/projets/screen-ai-copilot/scenes/fixe';
import Ouverture from '@/parcours/projets/screen-ai-copilot/scenes/ouverture';
import Besoin from '@/parcours/projets/screen-ai-copilot/scenes/besoin';
import Outil from '@/parcours/projets/screen-ai-copilot/scenes/outil';
import Livre from '@/parcours/projets/screen-ai-copilot/scenes/livre';
import Suite from '@/parcours/projets/screen-ai-copilot/scenes/suite';

export const generateMetadata = () => metadonneesProjet('screen-ai-copilot');
export const viewport = viewportProjet('#05080d');

export default function ScreenAiCopilot() {
  return (
    <PageProjet slug="screen-ai-copilot" besoin={2} Effets={Effets} attendre="bb-verre">
      {/* World: scenes 1 to 3 share one desk (the set and the screen stay pinned behind the texts). */}
      <div className="bb-monde" id="bb-monde">
        <Fixe />
        <Ouverture />
        <Besoin />
        <Outil />
      </div>
      <Livre />
      <Suite />
    </PageProjet>
  );
}
