import Image from 'next/image';
import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import Langue from '@/parcours/langue';
import { calendlyUrl } from '@/lib/site';
import { CONTACT } from './donnees';

// Footer. Every ".scr" is scrambled by the footer effect (effets/fin.ts), which reads the text of ".scr-real".

function Scr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={className ? `${className} scr` : 'scr'}>
      <span className="scr-real">{children}</span>
      <span className="scr-fx" aria-hidden="true" />
    </span>
  );
}

const FLECHE = (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.5 9.5l7-7M3.5 2.5h6v6" fill="none" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

export default async function Contact() {
  const t = await getTranslations('accueil');
  const p = await getTranslations('parcours');
  const titre = t.raw('contact.titre') as string[];
  const locale = (await getLocale()) === 'en' ? 'en' : 'fr';
  const onglet = <span className="sr-only"> {p('nouvelOnglet')}</span>;
  const social = [
    ['instagram', CONTACT.instagram],
    ['github', CONTACT.github],
    ['linkedin', CONTACT.linkedin],
  ] as const;
  return (
    <footer id="contact" className="fn-pied m-piece" data-theme="sombre" aria-labelledby="contact-t">
      <i className="fn-pied-lueur" aria-hidden="true" />
      <i className="fn-balai fn-balai-t" aria-hidden="true" />
      <i className="fn-balai fn-balai-l" aria-hidden="true" />
      <div className="fn-grille">
        <div className="fn-gauche">
          <h2 id="contact-t" className="t-geant fn-titre">
            <span className="fn-ln"><span>{titre[0]}</span></span> <span className="fn-ln"><span>{titre[1]}</span></span>
          </h2>
          <div className="fn-moi">
            <figure className="fn-photo">
              <Image src={CONTACT.portrait} width={1200} height={1200} sizes="(max-width: 900px) 104px, 210px" alt={t('contact.portrait')} />
              <i className="fn-photo-c" aria-hidden="true" />
            </figure>
            <div className="fn-moi-t">
              <p className="etiquette fn-moi-r"><Scr>{t('contact.role')}</Scr></p>
              <p className="fn-moi-n">{p('marque')}</p>
              <a className="fn-card" href={`tel:${CONTACT.tel}`}><Scr className="fn-tel">{CONTACT.telAffiche}</Scr></a>
            </div>
          </div>
        </div>
        <div className="fn-droite">
          <p className="fn-texte">{t('contact.texte')}</p>
          <ul className="fn-btns">
            <li>
              <a className="fn-btn" href={calendlyUrl} target="_blank" rel="noopener noreferrer"><Scr>{t('contact.reserver')}</Scr>{FLECHE}{onglet}</a>
              <p className="fn-mail"><Scr>{p('appel')}</Scr></p>
            </li>
            <li>
              <a className="fn-btn" href={`mailto:${CONTACT.mail}`}><Scr>{t('contact.ecrire')}</Scr>{FLECHE}</a>
              <p className="fn-mail"><Scr>{CONTACT.mail}</Scr></p>
            </li>
          </ul>
        </div>
      </div>
      <div className="fn-bas" id="fn-bas">
        <i className="fn-filet" id="fn-filet" aria-hidden="true" />
        <i className="fn-pouls" aria-hidden="true" />
        <div className="fn-bas-a">
          <p><Scr>{t('contact.bas')}</Scr></p>
        </div>
        <div className="fn-bas-b">
          <Langue locale={locale} label={p('langue.groupe')} names={{ fr: p('langue.fr'), en: p('langue.en') }} />
          {social.map(([cle, href]) => (
            <a className="fn-fl" key={cle} href={href} target="_blank" rel="noopener noreferrer">
              <Scr>{t(`contact.liens.${cle}`)}</Scr>&nbsp;<span aria-hidden="true">+</span>{onglet}
            </a>
          ))}
          <p><Scr>{t('contact.copyright')}</Scr></p>
        </div>
      </div>
    </footer>
  );
}
