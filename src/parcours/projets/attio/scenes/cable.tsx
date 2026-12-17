/** Copper cable: a shadow path and three strands. Paths get their `d` from main.ts, or from `d` when fixed (scene 5). */
export default function Cable({ d }: { d?: string }) {
  return (
    <g className="ab-cable">
      <path className="sh" d={d} /><path className="c1" d={d} /><path className="c2" d={d} /><path className="c3" d={d} />
    </g>
  );
}
