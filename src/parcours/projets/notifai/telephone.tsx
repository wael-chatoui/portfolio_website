import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';

const v = (o: Record<`--${string}`, number>): CSSProperties => o as CSSProperties;

function Ig() {
  return (
    <span className="nt-i ig">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="5" width="14" height="14" rx="4.5" fill="none" stroke="#fff" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="3.2" fill="none" stroke="#fff" strokeWidth="1.7" />
        <circle cx="16.4" cy="7.6" r="1" fill="#fff" />
      </svg>
    </span>
  );
}

function Wa() {
  return (
    <span className="nt-i wa">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5.5 18.5l1-3.4a6.6 6.6 0 1 1 2.4 2.3z" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M9.6 9.4c.3 2 2.2 4 4.4 4.6l1-1.1-1.5-.9-.8.6c-.9-.4-1.6-1.1-2-2l.6-.8-.9-1.5z" fill="#fff" />
      </svg>
    </span>
  );
}

type Props = {
  /** Screen shown: lock screen, conversation or calendar. */
  ecran: 'verrou' | 'fil' | 'agenda';
  /** Lock screen only: the one message of the evening (class l-ban), or the messages that pile up during the day. */
  alerte?: 'soir' | 'liste';
  /** Conversation only, messages already written: 1 client, 2 Nora and her two slots, 3 client choice, 4 Nora's confirmation. */
  messages?: 1 | 2 | 3 | 4;
  /** The one phone main.ts drives (class nf-tel-vivant). Hidden from assistive tech: scene 3 has the transcript. */
  vivant?: boolean;
};

/** The phone of the Notifai story, drawn on 250 x 520 units (--k, see notifai.css). Each instance is a frozen state, except the live one. */
export default async function Telephone({ ecran, alerte, messages = 4, vivant }: Props) {
  const t = await getTranslations('projet-notifai');
  const tr = (k: string) => t(`telephone.${k}`);
  const notifs = t.raw('telephone.notifs') as { nom: string; texte: string }[];
  const heures = t.raw('telephone.agenda.heures') as string[];
  const creneaux = t.raw('telephone.creneaux') as string[];
  const vu = (oui: boolean) => (oui ? 1 : 0);
  const msg = (k: 'c1' | 'n1' | 'c2' | 'n2', cls: string, n: number) => {
    const texte = tr(`messages.${k}`);
    const ecrit = messages >= n;
    return (
      <p className={`ms ${cls}`} data-k={k} style={v({ '--sh': vu(ecrit) })}>
        <span className="g">{texte}</span>
        <span className="t">{ecrit ? texte : ''}</span>
      </p>
    );
  };
  return (
    <div
      className={vivant ? 'nf-tel nf-tel-vivant' : 'nf-tel'}
      style={v({ '--ch': vu(ecran !== 'verrou'), '--ag': vu(ecran === 'agenda') })}
      aria-hidden={vivant ? true : undefined}
    >
      <div className="nf-ec">
        <i className="nf-isl" />
        <div className="v v-lock">
          <p className="l-heure" data-jour={tr('heureJour')} data-soir={tr('heure')}>{alerte === 'liste' ? tr('heureJour') : tr('heure')}</p>
          <p className="l-date">{tr('jour')}</p>
          <ul className="l-nots">
            <li className="nt l-ban" style={v({ '--nd': vu(alerte === 'soir') })}>
              <Ig />
              <div className="nt-c">
                <p className="nt-h">{tr('banniere.app')}</p>
                <p className="nt-t">{tr('banniere.texte')}</p>
              </div>
            </li>
            {notifs.map((n, i) => (
              <li key={n.nom} className="nt" style={v({ '--nd': vu(alerte === 'liste') })}>
                {i % 2 === 1 ? <Wa /> : <Ig />}
                <div className="nt-c">
                  <p className="nt-h">{n.nom}</p>
                  <p className="nt-t">{n.texte}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="v v-chat">
          <div className="c-tete">
            <i className="c-ret" />
            <span className="c-av">{tr('contact.initiale')}</span>
            <span className="c-nom">{tr('contact.nom')}</span>
          </div>
          <div className="c-fil">
            {msg('c1', 'ms-c', 1)}
            <p className="ms-who" data-k="who" style={v({ '--sh': vu(messages >= 2) })}>{tr('nora')}</p>
            {msg('n1', 'ms-n', 2)}
            <div className="c-chips" data-k="chips" style={v({ '--sh': vu(messages >= 2) })}>
              <span className="chip">{creneaux[0]}</span>
              <span className={messages >= 3 ? 'chip chip-ok is-choisi' : 'chip chip-ok'}>{creneaux[1]}</span>
            </div>
            {msg('c2', 'ms-c', 3)}
            {msg('n2', 'ms-n', 4)}
          </div>
        </div>
        <div className="v v-ag">
          <p className="a-tete">{tr('agenda.jour')}</p>
          <div className="a-corps">
            <ol className="a-heures">{heures.map((h, i) => <li key={i}>{h}</li>)}</ol>
            <div className="a-carte" style={v({ '--cd': 1 })}>
              <p className="a-c-h">{tr('agenda.carte.nom')}</p>
              <p className="a-c-t">{tr('agenda.carte.soin')}</p>
              <span className="a-ok" style={v({ '--ck': 1 })}>
                <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
                {tr('agenda.carte.ok')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
