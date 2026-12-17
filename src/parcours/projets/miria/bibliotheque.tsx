/** Flat colours of the books, darkest first; TITRE is the strip on some of the spines. */
const LIVRES = ['#132039', '#182745', '#1d2f52', '#22375f'], TITRE = '#31497a', PLANCHE = '#26395f';
const L = 900, PAS = 196, PLANCHES = [176, 372, 568, 764, 960];

/** Same draw at every render: the books never move between two builds. */
function tirage(graine: number) {
  let s = graine;
  return (min: number, max: number) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.round(min + (s / 4294967296) * (max - min));
  };
}

/** One shelf, as a path per colour: upright books, sometimes a pile lying flat or an empty space. */
function rangee(y: number, graine: number) {
  const des = tirage(graine), chemins = new Map<string, string>();
  const bloc = (couleur: string, x: number, haut: number, l: number, h: number) =>
    chemins.set(couleur, `${chemins.get(couleur) ?? ''}M${x} ${haut}h${l}v${h}h${-l}z`);
  let x = 18;
  while (x < L - 40) {
    const sort = des(0, 99);
    if (sort < 5) { x += des(22, 46); continue; }
    if (sort < 10) {
      const l = des(92, 120);
      for (let i = 0; i < 4; i++) bloc(LIVRES[(i * 2 + sort) % 4], x + (i % 2) * 5, y - 21 * (i + 1), l - i * 7, 20);
      x += l + 8;
      continue;
    }
    const l = des(17, 36), h = des(PAS * 0.54, PAS * 0.8);
    bloc(LIVRES[des(0, 3)], x, y - h, l, h);
    if (des(0, 9) < 4) bloc(TITRE, x, y - h + des(16, 34), l, 5);
    x += l + 2;
  }
  return [...chemins];
}

/** The only scenery of the presentation: a bookcase in flat night blues, behind the screens of scenes 1 to 3. */
export default function Bibliotheque() {
  return (
    <svg className="mi-biblio" viewBox={`0 0 ${L} 970`} preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      {PLANCHES.map((y, i) => (
        <g key={y}>
          {rangee(y, 41 + i * 97).map(([couleur, d]) => <path key={couleur} d={d} fill={couleur} />)}
          <path d={`M0 ${y}h${L}v10H0z`} fill={PLANCHE} />
        </g>
      ))}
      <path d="M0 0h12v970H0z" fill={PLANCHE} />
    </svg>
  );
}
