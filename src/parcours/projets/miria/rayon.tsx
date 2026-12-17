import type { CSSProperties } from 'react';
import type { Dos } from './donnees';

/** A row of book spines (decoration of scenes 4 and 5): each spine is an <i> sized by --h and --w, lit by --lit. */
export default function Rayon({ id, className, dos }: { id: string; className: string; dos: readonly Dos[] }) {
  return (
    <div className={className} id={id} aria-hidden="true">
      {dos.map(([h, w, lit], i) => (
        <i key={i} style={{ '--h': h, '--w': w, ...(lit ? { '--lit': 1 } : {}) } as CSSProperties} />
      ))}
    </div>
  );
}
