import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const v = (o: Record<`--${string}`, string | number>): CSSProperties => o as Vars;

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
  /** Lock screen visible (1) or hidden (0). */
  lk: 0 | 1;
  /** Chat visible. */
  ch: 0 | 1;
  /** Calendar visible (also sets the appointment card and its tick). */
  ag: 0 | 1;
  /** Instagram banner shown on the lock screen. */
  bd: 0 | 1;
  /** Notification list shown on the lock screen. */
  nd: 0 | 1;
  /** Number of chat messages already written: 0 none, 1 client, 2 + Nora, 3 + client choice, 4 + confirmation. */
  messages: 0 | 1 | 2 | 3 | 4;
  /** The single phone driven by the effect module (class nf-tel-live): all texts present, hidden from assistive tech. */
  live?: boolean;
};

/** The phone of the Notifai story. Each instance is a frozen state, except the live one that main.ts animates. */
export default async function Telephone({ lk, ch, ag, bd, nd, messages, live }: Props) {
  const t = await getTranslations('projet-notifai');
  const tr = (k: string) => t(`telephone.${k}`);
  const notifs = t.raw('telephone.notifs') as { nom: string; app: string; temps: string; texte: string }[];
  const heures = t.raw('telephone.agenda.heures') as string[];
  const creneaux = t.raw('telephone.creneaux') as string[];
  const msg = (k: 'c1' | 'n1' | 'c2' | 'n2', cls: string, n: number) => {
    const texte = tr(`messages.${k}`);
    const on = messages >= n;
    return (
      <p className={`ms ${cls}`} data-k={k} style={on ? undefined : v({ '--sh': 0 })}>
        <span className="g">{texte}</span>
        <span className="t">{on ? texte : ''}</span>
      </p>
    );
  };
  return (
    <div
      className={live ? 'nf-tel nf-tel-live' : 'nf-tel'}
      style={v({ '--on': 1, '--lk': lk, '--ch': ch, '--ag': ag })}
      aria-hidden={live ? true : undefined}
    >
      <div className="nf-ec">
        <i className="nf-isl" />
        <div className="v v-lock">
          <p className="l-heure">{tr('heure')}</p>
          <p className="l-date">{tr('jour')}</p>
          <div className="l-ban" style={v({ '--bd': bd })}>
            <Ig />
            <div className="nt-c">
              <p className="nt-h"><strong>{tr('banniere.app')}</strong><time>{tr('banniere.temps')}</time></p>
              <p className="nt-t">{tr('banniere.texte')}</p>
            </div>
          </div>
          <ul className="l-nots">
            {notifs.map((n, i) => (
              <li key={n.nom} className="nt" style={v({ '--nd': nd })}>
                {i % 2 === 1 ? <Wa /> : <Ig />}
                <div className="nt-c">
                  <p className="nt-h"><strong>{n.nom}</strong> · {n.app}<time>{n.temps}</time></p>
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
            <span className="c-nom"><strong>{tr('contact.nom')}</strong><small>{tr('contact.app')}</small></span>
          </div>
          <div className="c-fil">
            {msg('c1', 'ms-c', 1)}
            <p className="ms-who" data-k="who" style={v({ '--sh': messages >= 2 ? 1 : 0 })}><i />{tr('nora')}</p>
            {msg('n1', 'ms-n', 2)}
            <div className="c-chips" data-k="chips" style={v({ '--sh': 0 })}>
              <span className="chip">{creneaux[0]}</span>
              <span className="chip chip-ok">{creneaux[1]}</span>
            </div>
            {msg('c2', 'ms-c', 3)}
            {msg('n2', 'ms-n', 4)}
          </div>
        </div>
        <div className="v v-ag">
          <div className="a-tete"><p className="a-j">{tr('agenda.jour')}</p><p className="a-s">{tr('agenda.titre')}</p></div>
          <ol className="a-heures">{heures.map((h) => <li key={h}><b>{h}</b></li>)}</ol>
          <div className="a-carte" style={v({ '--cd': ag })}>
            <p className="a-c-h">{tr('agenda.carte.nom')}</p>
            <p className="a-c-t">{tr('agenda.carte.soin')}</p>
            <span className="a-ok" style={v({ '--ck': ag })}>
              <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.4 6.4l2.3 2.3 4.9-5.2" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
              {tr('agenda.carte.ok')}
            </span>
          </div>
          <p className="a-sync">{tr('agenda.sync')}</p>
        </div>
      </div>
      <i className="nf-tel-btn" aria-hidden="true" />
    </div>
  );
}
