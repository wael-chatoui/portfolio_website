import { getTranslations } from 'next-intl/server';
import Effets from './effets';
import type { Vehicule } from './main';

/** Server side of the effect starter: adds the name and price of each car (label under it) to the four need names given by PageProjet. */
export default async function EffetsNikolife({ besoins }: { besoins: string[] }) {
  const t = await getTranslations('projet-nikolife');
  return <Effets besoins={besoins} flotte={t.raw('outil.flotte') as Vehicule[]} />;
}
