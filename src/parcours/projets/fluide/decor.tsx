/**
 * The room of scenes 1 to 3: a training room at night, drawn in HTML, CSS and SVG. No text, no image.
 * Inside the pinned layer (.fl-fixe) and behind the card. main.ts only writes CSS variables on #fl-fixe:
 *   --lx (lamp x), --by (bench back edge y), --cam1 (bench sinking), --lo (lamp), --bo (board light),
 *   --r3 (rack and bar), --cx3 / --hw3 / --fy / --by3 / --pw / --bl (rack geometry), --on on each plate.
 * Pieces: wall and shelf (scene 1), pendant lamp and bench with its props (scene 1), rail light over the board
 * (scene 2), cool wall and strip lights (scene 3), rack, floor and barbell (scene 3).
 */
const PLAQUES = [
  { w: 26, h: 112 },
  { w: 24, h: 98 },
  { w: 21, h: 84 },
  { w: 18, h: 68 },
  { w: 15, h: 54 },
  { w: 15, h: 56 },
] as const;

function Plaques({ cote }: { cote: 'g' | 'd' }) {
  return (
    <div className={`fl-b-${cote}`}>
      {PLAQUES.map((p, i) => (
        <i key={i} className={`fl-pl${i === 5 ? ' fl-pl-neuve' : ''}`} data-i={i} style={{ '--w': p.w, '--h': p.h } as React.CSSProperties} />
      ))}
    </div>
  );
}

export default function Decor() {
  return (
    <div className="fl-decor" aria-hidden="true">
      <div className="fl-mur" />
      <svg className="fl-etagere" viewBox="0 0 220 120" focusable="false">
        <defs>
          <linearGradient id="fl-k-fer" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a4e58" /><stop offset=".45" stopColor="#23252b" /><stop offset="1" stopColor="#0f1013" /></linearGradient>
          <linearGradient id="fl-k-bois" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a4636" /><stop offset="1" stopColor="#2c2018" /></linearGradient>
        </defs>
        <ellipse cx="62" cy="96" rx="34" ry="5" fill="#000" opacity=".5" />
        <path d="M44 34c0-16 36-16 36 0" fill="none" stroke="#17181c" strokeWidth="9" strokeLinecap="round" />
        <path d="M44 34c0-16 36-16 36 0" fill="none" stroke="#5c606b" strokeWidth="1.5" strokeLinecap="round" opacity=".7" transform="translate(0 -1)" />
        <circle cx="62" cy="62" r="31" fill="url(#fl-k-fer)" />
        <ellipse cx="52" cy="50" rx="9" ry="14" fill="#fff" opacity=".1" transform="rotate(25 52 50)" />
        <circle cx="62" cy="70" r="8" fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="1.5" />
        <ellipse cx="152" cy="96" rx="26" ry="4.5" fill="#000" opacity=".5" />
        <path d="M134 44c0-13 36-13 36 0" fill="none" stroke="#17181c" strokeWidth="8" strokeLinecap="round" />
        <circle cx="152" cy="70" r="25" fill="url(#fl-k-fer)" />
        <ellipse cx="144" cy="60" rx="7" ry="11" fill="#fff" opacity=".1" transform="rotate(25 144 60)" />
        <rect x="0" y="100" width="220" height="12" rx="2" fill="url(#fl-k-bois)" />
        <rect x="0" y="100" width="220" height="2" fill="#fff" opacity=".12" />
        <path d="M26 112v8M194 112v8" stroke="#1a1b1f" strokeWidth="4" />
      </svg>

      {/* scene 2: the rail light and its beam on the board */}
      <div className="fl-d-spot">
        <svg className="fl-rail" viewBox="0 0 520 70" focusable="false">
          <defs><linearGradient id="fl-k-rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b3e46" /><stop offset="1" stopColor="#15161a" /></linearGradient></defs>
          <rect x="0" y="0" width="520" height="9" rx="2" fill="url(#fl-k-rail)" />
          <path d="M120 9v16M400 9v16" stroke="#0c0d10" strokeWidth="4" />
          <path d="M96 24h48l8 24H88z" fill="url(#fl-k-rail)" />
          <path d="M376 24h48l8 24h-64z" fill="url(#fl-k-rail)" />
          <ellipse cx="120" cy="50" rx="30" ry="5" fill="#ffe7cc" />
          <ellipse cx="400" cy="50" rx="30" ry="5" fill="#ffe7cc" />
        </svg>
        <i className="fl-faisceau" />
      </div>

      {/* scene 1: the pendant lamp and its cone */}
      <div className="fl-d-lampe">
        <i className="fl-cone" />
        <svg className="fl-lampe" viewBox="0 0 160 124" focusable="false">
          <defs>
            <linearGradient id="fl-k-abat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1a1b20" /><stop offset=".35" stopColor="#4b4f59" /><stop offset=".55" stopColor="#2a2c33" /><stop offset="1" stopColor="#0d0e10" /></linearGradient>
            <radialGradient id="fl-k-amp" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff6e8" /><stop offset=".45" stopColor="#ffd9ad" /><stop offset="1" stopColor="#ffd9ad" stopOpacity="0" /></radialGradient>
          </defs>
          <path d="M80 0v34" stroke="#08090b" strokeWidth="2.5" />
          <rect x="72" y="30" width="16" height="10" rx="3" fill="#2b2d33" />
          <path d="M28 98C32 58 54 42 80 42s48 16 52 56z" fill="url(#fl-k-abat)" />
          <path d="M40 78C48 62 62 52 80 50" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="80" cy="98" rx="52" ry="8" fill="#ffd9ad" />
          <ellipse cx="80" cy="99" rx="40" ry="5" fill="#fff4e2" />
          <circle cx="80" cy="102" r="26" fill="url(#fl-k-amp)" />
        </svg>
      </div>

      {/* scene 1: the bench */}
      <div className="fl-d-banc">
        <div className="fl-banc-top"><i className="fl-banc-pool" /></div>
        <div className="fl-banc-bord" />
        <div className="fl-props">
          <svg className="fl-haltere" viewBox="0 0 190 70" focusable="false">
            <defs>
              <linearGradient id="fl-k-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#585c67" /><stop offset=".4" stopColor="#24262c" /><stop offset="1" stopColor="#0b0c0e" /></linearGradient>
              <linearGradient id="fl-k-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6e8ee" /><stop offset=".5" stopColor="#7f838d" /><stop offset="1" stopColor="#30323a" /></linearGradient>
            </defs>
            <ellipse cx="95" cy="62" rx="88" ry="6" fill="#000" opacity=".55" />
            <rect x="60" y="29" width="70" height="9" rx="3" fill="url(#fl-k-m)" />
            <path d="M14 14l22-6 18 6v36l-18 6-22-6z" fill="url(#fl-k-h)" />
            <path d="M176 14l-22-6-18 6v36l18 6 22-6z" fill="url(#fl-k-h)" />
            <path d="M14 14l22-6 18 6" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.2" />
            <path d="M176 14l-22-6-18 6" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.2" />
          </svg>
          <svg className="fl-gourde" viewBox="0 0 50 120" focusable="false">
            <defs><linearGradient id="fl-k-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#15161a" /><stop offset=".3" stopColor="#4a4e58" /><stop offset=".6" stopColor="#202228" /><stop offset="1" stopColor="#0b0c0e" /></linearGradient></defs>
            <ellipse cx="25" cy="114" rx="22" ry="5" fill="#000" opacity=".55" />
            <rect x="12" y="2" width="26" height="14" rx="4" fill="#ECAA7A" />
            <rect x="12" y="2" width="26" height="4" rx="2" fill="#fff" opacity=".35" />
            <path d="M14 16h22l4 14v76c0 6-4 8-8 8H18c-4 0-8-2-8-8V30z" fill="url(#fl-k-g)" />
            <rect x="10" y="52" width="30" height="3" fill="#ECAA7A" opacity=".75" />
          </svg>
          <svg className="fl-serviette" viewBox="0 0 150 56" focusable="false">
            <defs><linearGradient id="fl-k-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8b8f9a" /><stop offset="1" stopColor="#4c4f58" /></linearGradient></defs>
            <ellipse cx="75" cy="50" rx="72" ry="5" fill="#000" opacity=".5" />
            <rect x="4" y="26" width="142" height="22" rx="6" fill="url(#fl-k-s)" />
            <rect x="9" y="10" width="132" height="22" rx="6" fill="#a4a8b3" />
            <rect x="9" y="10" width="132" height="5" rx="2.5" fill="#fff" opacity=".25" />
            <rect x="9" y="21" width="132" height="3" fill="#ECAA7A" opacity=".8" />
          </svg>
        </div>
      </div>
      <i className="fl-ombre" />

      {/* scene 3: another room. Cool painted wall, a peach line along it, two strip lights over the rack */}
      <div className="fl-d-mur3">
        <i className="fl-mur3" />
        <i className="fl-mur3-fil" />
        <i className="fl-neon fl-neon-a" />
        <i className="fl-neon fl-neon-b" />
        <i className="fl-neon-cone" />
      </div>

      {/* scene 3: floor, rack and barbell */}
      <div className="fl-d-sol">
        <i className="fl-sol" />
        <i className="fl-montant fl-montant-g"><b className="fl-crochet" /></i>
        <i className="fl-montant fl-montant-d"><b className="fl-crochet" /></i>
      </div>
      <div className="fl-barre" id="fl-barre">
        <i className="fl-b-tige" />
        <i className="fl-b-bout fl-b-bout-g" />
        <i className="fl-b-bout fl-b-bout-d" />
        <Plaques cote="g" />
        <Plaques cote="d" />
      </div>
    </div>
  );
}

/** Scene 4: the locker room behind the phone. Twelve steel doors with vents and handles, a bench below, the light of the room on the right. */
export function Casiers() {
  return (
    <div className="fl-casiers" aria-hidden="true">
      <div className="fl-casiers-r">
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} className={`fl-casier${i % 5 === 2 ? ' fl-casier-b' : ''}`} />
        ))}
      </div>
      <i className="fl-banc4" />
    </div>
  );
}

type Rapport = { n: string; p: string };

/**
 * Scene 5: the desk of the announced reports. Two printed sheets (names and prices come from the messages, the charts
 * are blank shapes), a paper clip and a pencil, lit from the top left. Pure decoration, labelled as an illustration.
 */
export function Bureau({ rapports, illustration }: { rapports: Rapport[]; illustration: string }) {
  const [a, b] = rapports;
  return (
    <div className="fl-bureau" aria-hidden="true">
      <div className="fl-feuille fl-feuille-a">
        <i className="fl-f-trou fl-f-trou-1" /><i className="fl-f-trou fl-f-trou-2" />
        <p className="fl-f-nom">{a.n}</p>
        <p className="fl-f-prix">{a.p}</p>
        <svg viewBox="0 0 200 96" focusable="false" className="fl-f-graph">
          <path d="M0 95h200" stroke="#2a2118" strokeOpacity=".35" />
          {[30, 52, 40, 68, 58, 84].map((h, i) => (
            <rect key={i} x={6 + i * 33} y={95 - h} width="22" height={h} rx="2" fill={i === 5 ? '#d9895a' : '#cfc4b4'} />
          ))}
        </svg>
        <i className="fl-f-ligne" /><i className="fl-f-ligne fl-f-ligne-c" /><i className="fl-f-ligne fl-f-ligne-d" />
      </div>
      <div className="fl-feuille fl-feuille-b">
        <p className="fl-f-nom">{b.n}</p>
        <p className="fl-f-prix">{b.p}</p>
        <svg viewBox="0 0 200 96" focusable="false" className="fl-f-graph">
          <path d="M0 95h200" stroke="#2a2118" strokeOpacity=".35" />
          <path d="M6 78L46 62 86 70 126 40 166 48 196 18" fill="none" stroke="#2a2118" strokeOpacity=".5" strokeWidth="2" strokeLinejoin="round" />
          {[[6, 78], [46, 62], [86, 70], [126, 40], [166, 48]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.4" fill="#cfc4b4" />)}
          <circle cx="196" cy="18" r="5" fill="#d9895a" />
        </svg>
        <i className="fl-f-ligne" /><i className="fl-f-ligne fl-f-ligne-c" />
        <svg className="fl-trombone" viewBox="0 0 30 80" focusable="false">
          <path d="M9 18v44a6 6 0 0 0 12 0V12a9 9 0 0 0-18 0v50a14 14 0 0 0 28 0V24" fill="none" stroke="#8a8f99" strokeWidth="2.4" strokeLinecap="round" transform="translate(-1 0)" />
        </svg>
      </div>
      <svg className="fl-crayon" viewBox="0 0 220 22" focusable="false">
        <ellipse cx="116" cy="19" rx="100" ry="3" fill="#7a3d12" opacity=".35" />
        <rect x="20" y="4" width="150" height="12" rx="2" fill="#1f2229" />
        <rect x="20" y="4" width="150" height="4" rx="2" fill="#fff" opacity=".18" />
        <rect x="150" y="4" width="14" height="12" fill="#ECAA7A" />
        <path d="M20 4L2 10l18 6z" fill="#e9c9a4" /><path d="M8 8.4L2 10l6 1.6z" fill="#2a2118" />
      </svg>
      <p className="fl-bureau-ill etiquette">{illustration}</p>
    </div>
  );
}
