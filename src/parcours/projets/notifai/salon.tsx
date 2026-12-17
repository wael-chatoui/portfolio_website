/** Things on the shelves, on a 800 x 600 drawing. Each one stands on y and starts at x. */
type Objet = readonly [type: 'vernis' | 'pot' | 'pompe' | 'flacon' | 'serviettes', x: number, couleur: string, bouchon?: string];

const CLAIR = '#8f86bd', MOYEN = '#5d548e', SOURD = '#453d72', ROSE = '#86607f', SABLE = '#a3937f';
// The phone stands in front of the middle (x 230 to 660 on most screens): only the two ends are filled.
const ETAGERES: readonly (readonly [y: number, objets: readonly Objet[]])[] = [
  [170, [['pompe', 18, MOYEN, CLAIR], ['vernis', 86, ROSE], ['vernis', 130, CLAIR], ['vernis', 174, SOURD], ['serviettes', 682, SOURD, MOYEN]]],
  [370, [['serviettes', 14, MOYEN, SOURD], ['flacon', 144, SABLE, SOURD], ['pot', 212, SOURD, CLAIR], ['vernis', 676, MOYEN], ['vernis', 720, ROSE], ['vernis', 764, CLAIR]]],
  [570, [['vernis', 12, SABLE], ['vernis', 56, MOYEN], ['vernis', 100, ROSE], ['pot', 146, CLAIR, MOYEN], ['pompe', 682, ROSE, CLAIR], ['pot', 736, MOYEN, SOURD]]],
];

function Dessin({ o, y }: { o: Objet; y: number }) {
  const [type, x, couleur, bouchon = '#2f2952'] = o;
  switch (type) {
    case 'vernis':
      return <><rect x={x + 10} y={y - 76} width="14" height="46" rx="4" fill={bouchon} /><rect x={x} y={y - 34} width="34" height="34" rx="7" fill={couleur} /></>;
    case 'pot':
      return <><rect x={x + 2} y={y - 38} width="60" height="38" rx="8" fill={couleur} /><rect x={x} y={y - 54} width="64" height="16" rx="4" fill={bouchon} /></>;
    case 'pompe':
      return <><rect x={x + 18} y={y - 112} width="10" height="22" fill={bouchon} /><rect x={x + 4} y={y - 120} width="34" height="10" rx="4" fill={bouchon} /><rect x={x} y={y - 92} width="46" height="92" rx="10" fill={couleur} /></>;
    case 'flacon':
      return <><rect x={x + 10} y={y - 126} width="18" height="24" rx="4" fill={bouchon} /><rect x={x} y={y - 104} width="38" height="104" rx="7" fill={couleur} /></>;
    default:
      return <>{[0, 1, 2].map((i) => <rect key={i} x={x + (i === 1 ? 3 : 0)} y={y - 24 * (i + 1)} width={i === 1 ? 104 : 110} height="22" rx="11" fill={i === 1 ? bouchon : couleur} />)}</>;
  }
}

/** The only scenery of the presentation: the shelves and the worktop of a beauty salon, in flat colours, behind the phone. */
export default function Salon() {
  return (
    <>
      <svg className="nf-etageres" viewBox="0 0 800 600" aria-hidden="true">
        {ETAGERES.map(([y, objets]) => (
          <g key={y}>
            {objets.map((o) => <Dessin key={o[1]} o={o} y={y} />)}
            <rect x="0" y={y} width="820" height="12" rx="2" fill="#39325f" />
          </g>
        ))}
      </svg>
      <div className="nf-plan" id="nf-plan" />
    </>
  );
}
