import { getTranslations } from 'next-intl/server';

/** Scene 1: the name, one sentence and the facts. The image, the phone with the conversation, follows in fixe.tsx. */
export default async function Ouverture() {
  const t = await getTranslations('projet-notifai');
  return (
    <section id="ouverture" className="nf-s1" data-scene data-theme="sombre" aria-labelledby="nf-h1">
      <div className="nf-s1-txt">
        <h1 className="nf-titre" id="nf-h1">{t('ouverture.titre')}</h1>
        <p className="nf-lede">{t('ouverture.lede')}</p>
        <p className="pj-infos">{(t.raw('ouverture.infos') as string[]).map((l) => <span key={l}>{l}</span>)}</p>
      </div>
      <p className="etiquette nf-cue" aria-hidden="true">{t('ouverture.defiler')}</p>
    </section>
  );
}
