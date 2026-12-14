import type { ReactElement } from 'react';

// Inline SVG of the schematic icons and of the tool thumbnails (copied from the prototype markup).

export const icones: Record<string, ReactElement> = {
  leads1: (
    <svg className="sc-ico" viewBox="0 0 120 56" aria-hidden="true" focusable="false"><path d="M60 4c-10 0-18 8-18 18 0 14 18 30 18 30s18-16 18-30C78 12 70 4 60 4z"/><circle cx="60" cy="22" r="6"/><path d="M36 52h48"/></svg>
  ),
  leads2: (
    <svg className="sc-ico" viewBox="0 0 120 56" aria-hidden="true" focusable="false"><path d="M30 12h24l6 8h32v32H30z"/><path d="M30 26h62"/><rect className="hi" x="40" y="34" width="22" height="6"/></svg>
  ),
  leads3: (
    <svg className="sc-ico" viewBox="0 0 120 56" aria-hidden="true" focusable="false"><path d="M34 14l5 5 9-10"/><path d="M56 14h34"/><path d="M34 30l5 5 9-10"/><path d="M56 30h34"/><rect className="hi" x="34" y="42" width="10" height="9"/><path d="M56 47h26"/></svg>
  ),
  attio1: (
    <svg className="sc-ico" viewBox="0 0 120 56" aria-hidden="true" focusable="false"><rect x="22" y="6" width="76" height="44" rx="3"/><path d="M22 17h76"/><circle className="hi" cx="40" cy="33" r="7"/><path d="M54 28h30M54 38h20"/></svg>
  ),
  attio2: (
    <svg className="sc-ico" viewBox="0 0 120 56" aria-hidden="true" focusable="false"><rect x="44" y="14" width="32" height="28" rx="2"/><path d="M52 14V6M60 14V6M68 14V6M52 42v8M60 42v8M68 42v8M44 22h-8M44 34h-8M76 22h8M76 34h8"/><rect className="hi" x="54" y="24" width="12" height="8"/></svg>
  ),
  attio3: (
    <svg className="sc-ico" viewBox="0 0 120 56" aria-hidden="true" focusable="false"><rect x="22" y="8" width="76" height="40" rx="3"/><path d="M22 20h76M22 32h76M52 8v40"/><rect className="hi" x="55" y="22" width="40" height="9"/></svg>
  ),
};

export const apercus: Record<string, ReactElement> = {
  leads: (
    <svg viewBox="0 0 150 94" focusable="false"><rect className="tf" x="6" y="12" width="138" height="62"/><rect className="an" x="3" y="9" width="6" height="6"/><rect className="an" x="141" y="9" width="6" height="6"/><rect className="an" x="3" y="71" width="6" height="6"/><rect className="an" x="141" y="71" width="6" height="6"/><path className="cote" d="M6 84h138M6 81v6M144 81v6M6 84h52M92 84h52"/><rect className="bx" x="12" y="22" width="36" height="42"/><rect className="bx" x="57" y="22" width="36" height="42"/><rect className="bx" x="102" y="22" width="36" height="42"/><path d="M48 43h9M95 43h9M54 40l3 3-3 3M101 40l3 3-3 3"/><path d="M30 30c-4 0-7 3-7 7 0 5 7 11 7 11s7-6 7-11c0-4-3-7-7-7z"/><circle cx="30" cy="37" r="2"/><path d="M65 32h10l3 4h8v18H65zM65 40h22"/><path d="M110 33l4 4 7-8M110 46l4 4 7-8M125 33h8M125 46h8"/></svg>
  ),
  attio: (
    <svg viewBox="0 0 150 94" focusable="false"><rect className="tf" x="6" y="12" width="138" height="62"/><rect className="an" x="3" y="9" width="6" height="6"/><rect className="an" x="141" y="9" width="6" height="6"/><rect className="an" x="3" y="71" width="6" height="6"/><rect className="an" x="141" y="71" width="6" height="6"/><path className="cote" d="M6 84h138M6 81v6M144 81v6M6 84h52M92 84h52"/><rect className="bx" x="12" y="22" width="36" height="42"/><rect className="bx" x="57" y="22" width="36" height="42"/><rect className="bx" x="102" y="22" width="36" height="42"/><path d="M48 43h9M95 43h9M54 40l3 3-3 3M101 40l3 3-3 3"/><path d="M12 31h36"/><circle cx="22" cy="43" r="4"/><path d="M30 41h13M30 48h9"/><rect x="68" y="34" width="14" height="18"/><path d="M72 34v-4M78 34v-4M72 52v4M78 52v4M68 40h-4M68 46h-4M82 40h4M82 46h4"/><path d="M102 34h36M102 46h36M118 22v42"/><rect className="an" x="121" y="36" width="14" height="7"/></svg>
  ),
  flashscore: (
    <svg viewBox="0 0 150 94" focusable="false"><rect className="tf" x="6" y="12" width="138" height="62"/><rect className="an" x="3" y="9" width="6" height="6"/><rect className="an" x="141" y="9" width="6" height="6"/><rect className="an" x="3" y="71" width="6" height="6"/><rect className="an" x="141" y="71" width="6" height="6"/><path className="cote" d="M6 84h138M6 81v6M144 81v6M6 84h52M92 84h52"/><path className="cote" d="M16 66V20M16 66h122"/><rect className="bx" x="24" y="46" width="12" height="20"/><rect className="bx" x="42" y="36" width="12" height="30"/><rect className="bx" x="60" y="42" width="12" height="24"/><rect className="bx" x="78" y="28" width="12" height="38"/><rect className="bx" x="96" y="38" width="12" height="28"/><rect className="bx" x="114" y="32" width="12" height="34"/><path className="ln" d="M30 38l18-10 18 6 18-14 18 8 18-6"/><circle className="an" cx="48" cy="28" r="2.5"/><circle className="an" cx="84" cy="20" r="2.5"/></svg>
  ),
  'screen-ai-copilot': (
    <svg viewBox="0 0 150 94" focusable="false"><rect className="tf" x="6" y="12" width="138" height="62"/><rect className="an" x="3" y="9" width="6" height="6"/><rect className="an" x="141" y="9" width="6" height="6"/><rect className="an" x="3" y="71" width="6" height="6"/><rect className="an" x="141" y="71" width="6" height="6"/><path className="cote" d="M6 84h138M6 81v6M144 81v6M6 84h52M92 84h52"/><rect className="bx" x="12" y="22" width="36" height="42"/><rect className="bx" x="57" y="22" width="36" height="42"/><rect className="bx" x="102" y="22" width="36" height="42"/><path d="M48 43h9M95 43h9M54 40l3 3-3 3M101 40l3 3-3 3"/><rect x="26" y="29" width="8" height="15" rx="4"/><path d="M22 40c0 6 3 9 8 9s8-3 8-9M30 49v8M24 57h12"/><rect x="63" y="30" width="24" height="16"/><path d="M69 52h12M75 46v6"/><rect className="an" x="66" y="33" width="18" height="2"/><path d="M110 36c3 2 3 8 0 10M115 32c5 4 5 14 0 18M120 28c7 6 7 20 0 26"/><path d="M107 38v6h4l5 4V34l-5 4z"/></svg>
  ),
};
