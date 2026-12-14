// Runs while the page streams in, before first paint and before hydration: hides the opening texts and darkens the LEDs
// (html.ab-attente) until main.ts plays the entrance, as the prototype's end-of-body script did. The timer is a failsafe.
const avantPeinture = `(function(){var r=document.documentElement;if(r.classList.contains('pj-pin')){r.classList.add('ab-attente');setTimeout(function(){r.classList.remove('ab-attente')},6000)}})()`;

/** Pinned layer of scenes 1 to 3 (inside .ab-monde, before the scenes): perforated wall with copper cable reels, lamp, workbench. */
export default function Fixe() {
  return (
    <>
      <div className="ab-fixe" id="ab-fixe" aria-hidden="true">
        <svg className="ab-mur-deco" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMin slice" focusable="false">
          <defs>
            <linearGradient id="ab-g-cu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0a77a" /><stop offset=".5" stopColor="#c8794a" /><stop offset="1" stopColor="#7a4325" /></linearGradient>
          </defs>
          <g className="ab-bob" transform="translate(452 30)">
            <path d="M0 0v22" stroke="#6b7a7a" strokeWidth="3" fill="none" />
            <circle cx="0" cy="64" r="44" fill="none" stroke="#7a4325" strokeWidth="12" />
            <circle cx="0" cy="64" r="44" fill="none" stroke="#c8794a" strokeWidth="8" />
            <circle cx="0" cy="64" r="44" fill="none" stroke="#f0a77a" strokeWidth="1.6" strokeDasharray="2 9" opacity=".8" />
            <circle cx="0" cy="64" r="30" fill="none" stroke="#7a4325" strokeWidth="10" />
            <circle cx="0" cy="64" r="30" fill="none" stroke="#c8794a" strokeWidth="6" />
            <circle cx="0" cy="64" r="17" fill="#0c1313" stroke="#3c4a47" strokeWidth="2" />
          </g>
          <g className="ab-bob" transform="translate(548 14)">
            <path d="M0 0v22" stroke="#6b7a7a" strokeWidth="3" fill="none" />
            <circle cx="0" cy="54" r="32" fill="none" stroke="#2f817a" strokeWidth="10" />
            <circle cx="0" cy="54" r="32" fill="none" stroke="#3EE0C6" strokeWidth="6" opacity=".9" />
            <circle cx="0" cy="54" r="19" fill="none" stroke="#2f817a" strokeWidth="8" />
            <circle cx="0" cy="54" r="19" fill="none" stroke="#3EE0C6" strokeWidth="4" opacity=".9" />
            <circle cx="0" cy="54" r="10" fill="#0c1313" stroke="#3c4a47" strokeWidth="2" />
          </g>
        </svg>
        <div className="ab-lampe" />
        <div className="ab-banc" />
      </div>
      <script dangerouslySetInnerHTML={{ __html: avantPeinture }} />
    </>
  );
}
