/**
 * The only piece of scenery: the rack and its barbell, drawn flat behind the card of scene 3. It carries the load typed in the card.
 * `plus`: a small plate joins the bar on each side (--t), the 2.5 kg that the third session adds. Hidden where there is no room beside the card.
 */
export default function Rack({ plus = false }: { plus?: boolean }) {
  return (
    <div className="fl-rack" aria-hidden="true">
      {(['g', 'd'] as const).map((c) => (
        <div key={c} className={`fl-cote fl-cote-${c}`}>
          <i className="fl-montant" />
          <i className="fl-tige" />
          <i className="fl-crochet" />
          <i className="fl-disque" />
          {plus ? <i className="fl-disque fl-disque-plus" /> : null}
        </div>
      ))}
    </div>
  );
}
