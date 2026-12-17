// Runs while the page streams in, before first paint and before hydration: hides the opening texts (html.mi-attente)
// until main.ts plays the entrance, as the prototype's end-of-body script did. The timer is a failsafe if the effect never starts.
export const avantPeinture = `(function(){var r=document.documentElement;if(r.classList.contains('pj-pin')){r.classList.add('mi-attente');setTimeout(function(){r.classList.remove('mi-attente')},6000)}})()`;
