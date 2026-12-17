'use client';

import { useEffect, useRef, useState } from 'react';
import { setUserLocale } from '@/i18n/locale';

const CLE_FOCUS = 'parcours-langue-focus';

type Props = {
  locale: 'fr' | 'en';
  /** Accessible name of the group, from messages (e.g. "Langue"). */
  label: string;
  /** Accessible names of the two buttons, from messages (e.g. "Français", "English"). */
  names: { fr: string; en: string };
};

/** FR / EN switch for the top bar (class "barre"). Sets the NEXT_LOCALE cookie, then reloads the document. */
export default function Langue({ locale, label, names }: Props) {
  const [attente, setAttente] = useState(false);
  const groupe = useRef<HTMLDivElement>(null);

  /* Après un changement de langue au clavier, la page a rechargé : le focus est tombé sur <body>, on le rend au sélecteur. */
  useEffect(() => {
    let drapeau: string | null = null;
    try {
      drapeau = sessionStorage.getItem(CLE_FOCUS);
      sessionStorage.removeItem(CLE_FOCUS);
    } catch {}
    if (drapeau) groupe.current?.querySelector<HTMLButtonElement>(`button[lang="${locale}"]`)?.focus();
  }, [locale]);

  async function choisir(next: 'fr' | 'en', auClavier: boolean) {
    if (next === locale || attente) return;
    setAttente(true);
    if (auClavier) {
      try {
        sessionStorage.setItem(CLE_FOCUS, '1');
      } catch {}
    }
    try {
      await setUserLocale(next);
    } finally {
      location.reload();
    }
  }

  return (
    <div ref={groupe} className="barre-langue" role="group" aria-label={label} data-attente={attente || undefined}>
      {(['fr', 'en'] as const).map((l, i) => (
        <span key={l} className="barre-langue-i">
          {i > 0 && <span className="barre-langue-sep" aria-hidden="true">/</span>}
          <button
            type="button"
            lang={l}
            className="barre-langue-b"
            aria-pressed={l === locale}
            aria-label={names[l]}
            onClick={(e) => choisir(l, e.detail === 0)}
          >
            {l.toUpperCase()}
          </button>
        </span>
      ))}
    </div>
  );
}
