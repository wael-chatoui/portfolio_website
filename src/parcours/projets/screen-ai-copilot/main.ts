// @ts-nocheck -- imperative DOM code, same shape as the other presentations
/* SCREEN AI COPILOT : ce que le défilement fait avancer
   --------------------------------------------------------------------------
   Rien ne tourne sans PROJET.pinned : en mouvement réduit, avec ?flat ou sans JavaScript, la page reste dans son
   état final (scène 3 en quatre images). Une seule boucle, celle du socle ; chaque scène n'écrit que si elle est à l'écran.
   1 Ouverture, 4 et 5 : rien ici, elles sont à plat.
   2 Le besoin : les quatre questions arrivent l'une après l'autre (la première est déjà là).
   3 L'outil   : la question (0-0,26), la capture (0,26-0,5), l'envoi à l'IA (0,5-0,74), la réponse (0,74-1). */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document;
  if (!P || !PJ || !PJ.pinned) return undefined;
  var seg = PJ.seg, sm = PJ.sm, put = PJ.put;
  var tous = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };
  var s2 = doc.getElementById('besoin'), voix = tous('#bb-voix li');
  var s3 = doc.getElementById('outil'), poste = s3.querySelector('.bb-poste3'), legs = tous('.bb-leg', s3);
  var ecran = poste.querySelector('.bb-ecran'), vous = poste.querySelector('.bb-onde-vous'), assistant = poste.querySelector('.bb-onde-assistant');
  var B = [0, .26, .5, .74];

  function scene2() {
    var p = P.prog(s2);
    voix.forEach(function (li, i) { put(li, '--v', (i ? sm(i * .22 - .16, i * .22 + .04, p) : 1).toFixed(3)); });
  }

  function scene3(s) {
    var p = P.prog(s3), course = s3.offsetHeight - s.vh;
    /* le terminal : deux lignes au départ, puis la question, la capture, l'envoi et la réponse */
    put(ecran, '--t', (2 + seg(.1, .13, p) + seg(.14, .22, p) + seg(.27, .3, p) + seg(.51, .54, p) + seg(.77, .89, p)).toFixed(3));
    put(ecran, '--cap', seg(.31, .47, p).toFixed(3));
    put(ecran, '--ask', (sm(.54, .59, p) * (1 - sm(.71, .76, p))).toFixed(3));
    /* les voix : la vôtre pendant la question, celle de l'assistant pendant la réponse */
    put(vous, '--e', (1 - sm(.2, .27, p)).toFixed(3));
    put(assistant, '--e', sm(.75, .82, p).toFixed(3));
    /* les étapes : un creux de 24 px de défilement entre deux textes, pour ne jamais en lire deux à la fois */
    var m = 12 / course, f = 18 / course;
    legs.forEach(function (li, k) {
      var ent = k ? sm(B[k] + m - f / 2, B[k] + m + f / 2, p) : 1;
      var sor = k < 3 ? sm(B[k + 1] - m - f / 2, B[k + 1] - m + f / 2, p) : 0;
      put(li, '--lo', (ent * (1 - sor)).toFixed(3));
    });
  }

  function visible(el, s) { var r = el.getBoundingClientRect(); return r.bottom > -40 && r.top < s.vh + 40; }
  var off = P.on(function (s) {
    if (visible(s2, s)) scene2();
    if (visible(s3, s)) scene3(s);
  });
  return function arreter() { if (off) off(); };
}
