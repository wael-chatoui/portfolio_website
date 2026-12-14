import { getTranslations } from 'next-intl/server';
import Effets from './effets';

/** Server side of the effect starter: adds the vehicle names (label above the car) to the four need names given by PageProjet. */
export default async function EffetsNikolife({ besoins }: { besoins: string[] }) {
  const t = await getTranslations('projet-nikolife');
  return <Effets besoins={besoins} flotte={t.raw('outil.flotte') as string[]} />;
}
