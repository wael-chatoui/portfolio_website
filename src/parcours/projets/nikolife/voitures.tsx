/** Drawn cars of the garage: four flat side views, painted with the `color` of the <svg> that uses them. */

type Forme = {
  caisse: string; vitres: string; montant: string; portes: string[]; poignees: [number, number][];
  retro: string; phare: string; feu: string; calandre: string; bas: string; roues: [number, number];
};

const FORMES: Record<string, Forme> = {
  peugeot208: {
    caisse: 'M98 352 L90 310 C88 270 92 236 104 218 C130 190 190 118 252 80 C268 70 290 64 320 62 L520 58 C620 56 690 70 738 104 L800 152 C826 170 848 174 884 178 L1016 190 C1086 198 1116 222 1122 266 L1128 326 Q1128 352 1102 352 Z',
    vitres: 'M232 162 L276 104 C288 92 304 86 324 85 L520 80 C612 78 664 92 706 120 L774 162 Z',
    montant: 'M470 80 L472 162', portes: ['M250 166 L244 336', 'M470 166 L464 336', 'M736 166 L730 336'], poignees: [[408, 186], [650, 186]],
    retro: 'M782 154 L828 148 L832 172 L786 176 Z', phare: 'M1030 192 C1076 196 1104 204 1118 220 C1124 228 1122 236 1112 238 L1050 222 Z',
    feu: 'M86 190 L108 186 C112 200 112 216 106 232 L88 234 Z', calandre: 'M1082 300 L1130 304 L1126 334 L1072 340Z', bas: 'M376 346 L820 346', roues: [290, 906],
  },
  clio5: {
    caisse: 'M94 352 L82 306 C80 268 86 240 98 222 C130 198 206 126 292 86 C312 74 340 66 372 64 L560 62 C660 60 720 74 768 108 L834 156 C860 174 882 178 916 182 L1034 194 C1094 202 1120 226 1126 272 L1132 328 Q1132 352 1106 352 Z',
    vitres: 'M254 164 L306 112 C320 98 342 90 372 88 L558 84 C650 82 700 94 742 122 L810 164 Z',
    montant: 'M500 85 L502 164', portes: ['M270 168 L264 336', 'M500 168 L494 336', 'M756 168 L750 336'], poignees: [[438, 188], [670, 188]],
    retro: 'M814 156 L860 150 L864 174 L818 178 Z', phare: 'M1040 196 C1084 200 1110 208 1122 222 C1128 230 1124 238 1114 240 L1056 226 Z',
    feu: 'M80 192 L104 188 C108 202 108 218 102 234 L82 236 Z', calandre: 'M1086 300 L1134 304 L1130 334 L1076 340Z', bas: 'M386 346 L838 346', roues: [300, 924],
  },
  peugeot308: {
    caisse: 'M90 352 L76 308 C74 270 80 244 94 226 C130 204 220 132 322 90 C344 78 372 68 410 66 L592 60 C686 58 748 70 798 102 L868 154 C894 172 918 176 952 180 L1050 192 C1102 200 1126 226 1132 270 L1136 328 Q1136 352 1110 352 Z',
    vitres: 'M280 166 L334 114 C350 100 376 90 410 88 L588 84 C676 82 728 94 770 122 L842 166 Z',
    montant: 'M550 85 L552 166', portes: ['M296 170 L290 336', 'M550 170 L544 336', 'M786 170 L780 336'], poignees: [[488, 190], [700, 190]],
    retro: 'M846 158 L892 152 L896 176 L850 180 Z', phare: 'M1052 194 C1090 198 1114 208 1126 222 C1130 230 1126 238 1116 240 L1064 226 Z',
    feu: 'M74 194 L102 190 C106 204 106 220 100 236 L76 238 Z', calandre: 'M1088 300 L1136 304 L1132 334 L1078 340Z', bas: 'M394 346 L862 346', roues: [308, 948],
  },
  peugeot408: {
    caisse: 'M92 352 L72 306 C70 268 74 240 92 222 L124 206 C190 198 248 188 300 156 C348 124 380 90 430 70 C452 64 480 62 510 62 L630 60 C720 58 782 70 830 104 L892 154 C918 172 942 176 976 180 L1056 192 C1106 200 1128 226 1134 270 L1138 328 Q1138 352 1112 352 Z',
    vitres: 'M330 166 L412 100 C432 90 454 86 484 86 L626 82 C706 80 756 92 800 122 L866 166 Z',
    montant: 'M580 83 L582 166', portes: ['M340 170 L334 336', 'M580 170 L574 336', 'M820 170 L814 336'], poignees: [[518, 190], [734, 190]],
    retro: 'M872 158 L918 152 L922 176 L876 180 Z', phare: 'M1058 194 C1094 198 1116 208 1128 222 C1132 230 1128 238 1118 240 L1070 226 Z',
    feu: 'M72 200 L98 196 C102 210 102 224 98 238 L74 240 Z', calandre: 'M1090 300 L1138 304 L1134 334 L1080 340Z', bas: 'M388 346 L880 346', roues: [302, 966],
  },
};

/** Index of each car: 0 to 5 drive past in scene 3 (same order as outil.flotte in the messages, 5 is the chosen one), 6 crosses scene 2. */
const VOITURES: { forme: string; peinture: string }[] = [
  { forme: 'peugeot208', peinture: '#8d95a3' },
  { forme: 'peugeot208', peinture: '#f0b41e' },
  { forme: 'clio5', peinture: '#e4e9f1' },
  { forme: 'clio5', peinture: '#2f62e6' },
  { forme: 'peugeot308', peinture: '#0b0d12' },
  { forme: 'peugeot308', peinture: '#2db553' },
  { forme: 'peugeot408', peinture: '#727a88' },
];

const Roue = ({ x }: { x: number }) => (
  <g className="nk-roue">
    <circle cx={x} cy="318" r="84" fill="#05070b" />
    <circle cx={x} cy="318" r="64" fill="#c9d0dc" />
    {[0, 72, 144, 216, 288].map((a) => <path key={a} d={`M${x} 318 L${x - 17} 257 A64 64 0 0 1 ${x + 17} 257 Z`} transform={`rotate(${a} ${x} 318)`} fill="#1a2130" />)}
    <circle cx={x} cy="318" r="13" fill="#05070b" />
  </g>
);

/** The four shapes, once per page. */
export function Formes() {
  return (
    <svg className="nk-formes" width="0" height="0" aria-hidden="true" focusable="false">
      {Object.entries(FORMES).map(([id, f]) => (
        <symbol id={`nk-${id}`} viewBox="0 0 1200 440" key={id}>
          <clipPath id={`nk-${id}-c`}><path d={f.caisse} /></clipPath>
          <ellipse cx="600" cy="400" rx="560" ry="10" fill="#04060b" />
          <path d={f.caisse} fill="currentColor" />
          <rect clipPath={`url(#nk-${id}-c)`} x="40" y="296" width="1140" height="64" fill="#05070b" opacity=".22" />
          {f.roues.map((x) => <path key={x} d={`M${x - 94} 353 L${x - 94} 322 A94 94 0 0 1 ${x + 94} 322 L${x + 94} 353 Z`} fill="#05070b" />)}
          {f.roues.map((x) => <Roue key={x} x={x} />)}
          <path d={f.vitres} fill="#122039" />
          <path d={f.montant} stroke="#05070b" strokeWidth="15" />
          <g fill="none" stroke="#05070b" strokeOpacity=".5" strokeWidth="3">{f.portes.map((d) => <path key={d} d={d} />)}</g>
          {f.poignees.map(([x, y]) => <rect key={x} x={x} y={y} width="46" height="8" rx="4" fill="#05070b" opacity=".5" />)}
          <path d={f.retro} fill="#05070b" />
          <path d={f.phare} fill="#f3f6fb" />
          <path d={f.feu} fill="#d02036" />
          <path d={f.calandre} fill="#05070b" />
          <path d={f.bas} stroke="#05070b" strokeWidth="9" />
        </symbol>
      ))}
    </svg>
  );
}

export function Voiture({ n, className }: { n: number; className?: string }) {
  const v = VOITURES[n];
  return (
    <svg className={className ? `nk-voit ${className}` : 'nk-voit'} style={{ color: v.peinture }} viewBox="0 0 1200 440" aria-hidden="true" focusable="false">
      <use href={`#nk-${v.forme}`} />
    </svg>
  );
}
