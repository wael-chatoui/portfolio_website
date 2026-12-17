import type { CSSProperties } from 'react';
import { MUR } from './donnees';

/** The row of books at the foot of the last scene: one <i> per spine, sized by --h and --w, lighter when --lit is set. */
export default function Rayon() {
  return (
    <div className="mi-mur" id="mi-mur" aria-hidden="true">
      {MUR.map(([h, w, lit], i) => (
        <i key={i} style={{ '--h': h, '--w': w, ...(lit ? { '--lit': 1 } : {}) } as CSSProperties} />
      ))}
    </div>
  );
}
