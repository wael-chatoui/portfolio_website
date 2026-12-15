# Plan d'inspiration : portfolio de Wael Chatoui

Ce document rassemble des références, des impressions et des intentions. Il ne dit pas comment construire. Il décrit l'effet recherché, d'où il vient, et ce qui a déjà été essayé.

## L'intention

Un dirigeant de PME arrive sur le site. En quelques secondes, il doit sentir qu'il a affaire à quelqu'un qui livre des outils réels, en production, avec le niveau de soin d'un studio primé. Le site lui-même sert de démonstration du savoir-faire.

L'ambition est celle des « Sites du mois » d'Awwwards en 2026. La cible réaliste est une mention ou un Site du jour.

## Les références

Les captures (1440 px, en haut puis après deux défilements) sont dans ce dossier.

### Terminal Industries (Site du mois, septembre 2025, REJOUICE)
https://terminal-industries.com — capture `terminal.jpg`

Un logiciel B2B, donc proche du métier de Wael. L'ouverture est une pièce noire où des filaments lumineux bougent en WebGL, avec une seule phrase en grand : « into one connected, automated system. » Puis la page bascule d'un coup sur un fond clair, avec trois entrées numérotées (« 01 Fast start », « 02 Single site & growing », « 03 Enterprise network »). Chacune est écrite du point de vue du client et de sa situation.

Ce qui frappe : le contraste entre l'ouverture spectaculaire et la sobriété de ce qui suit. Le spectacle attire, la clarté fait vendre. Les trois entrées font écho aux quatre besoins de Wael.

### Lama Lama (Site du mois, juillet 2026)
https://lamalama.com/ — capture `lamalama.jpg`

Une agence. Écran de chargement noir avec un pourcentage, puis une image organique plein cadre sous un titre énorme en capitales serrées : « A creative digital agency that goes all in or not at all. » Les projets défilent ensuite en lignes : nom à gauche, étiquettes minuscules au centre, vignettes en bande à droite.

Ce qui frappe : l'assurance du ton, et le contraste entre la typographie géante et les libellés en monospace de 9 px. La liste de projets se lit comme un registre, pas comme une galerie de cartes.

### Oryzo AI (Site du mois, avril 2026, Lusion)
https://oryzo.ai — capture `oryzo.jpg`

Le produit est posé comme un objet sur un tapis de découpe, avec des traits de construction, des cotes et des points d'ancrage orange. On le voit d'abord comme une épure technique, puis comme un objet réel.

Ce qui frappe : la sensation d'atelier, de chose fabriquée avec précision. Les captures de sites de Wael pourraient être montrées comme des pièces sur un établi, de l'épure au réel.

### ERA Residence (Site du mois, août 2026, The First The Last)
https://www.era-residence.com/ — capture `era.jpg`

Moins proche du métier, retenu pour l'audace typographique : un titre composé serré associé à une cursive, du texte posé en arc (« Three reasons to choose ERA »), une transition où un grand disque clair recouvre la photo.

Ce qui frappe : les transitions entre sections sont des événements, pas des enchaînements.

### Teenage Engineering
https://teenage.engineering

Une marque d'appareils électroniques. Panneaux numérotés, couleurs franches, typographie technique, sensation d'objet qu'on pourrait toucher. Référence pour des interrupteurs ou des commandes qui ont l'air d'appareils réels, sans tomber dans le skeuomorphisme brillant.

## Ce que ces sites ont en commun

- Une seule idée forte à l'ouverture, plein écran, avec très peu de mots.
- Deux échelles typographiques extrêmes : un titre géant et des libellés minuscules en monospace (numéros, étiquettes, coordonnées).
- Deux ou trois couleurs, avec des bascules franches du sombre au clair entre les sections.
- Du mouvement continu dans l'ouverture (WebGL, vidéo), et des transitions liées au défilement.
- Une finition irréprochable : survols, curseurs, états, ouverture d'un projet.

## Ce qui existe déjà dans `refonte/`

Trois prototypes, plus une fusion.

- **Lumière d'ambiance** (`lumiere-d-ambiance/`) : une pièce sombre où les quatre sites en production sont les seules sources de lumière. Au défilement, un shader passe d'une capture à l'autre et la page prend les couleurs du site. C'est l'idée la plus forte à ce jour, et la plus proche des références.
- **Brassage** (`brassage/`) : le visiteur choisit son besoin et la page se réorganise autour.
- **La liasse** (`liasse/`) : liasse autocopiante, défilement en trois étapes.
- **Fusion** (`fusion/`) : Lumière + Brassage, où l'on branche un cordon sur un besoin pour allumer la réalisation.

## Ce que Wael a dit

- Le cordon à brancher ne lui plaît pas.
- Pour choisir un besoin, il préfère des interrupteurs : un geste simple qui allume la réalisation correspondante.
- Il veut un site dans le style des Sites du mois d'Awwwards.

## Ce que l'audit de la fusion a appris

Ce sont des pièges rencontrés, pas des consignes.

- Le défilement qui change tout seul le besoin choisi par le visiteur a dérouté. Le choix du visiteur paraissait ne pas compter.
- La fusion était forte sur le premier écran, puis les sections suivantes redevenaient classiques.
- Sur mobile, le résultat d'un choix restait hors de l'écran, sous la barre « Réserver un appel ».
- Un écran éteint au repos donnait une première impression terne.
- Des détails ont cassé l'ensemble : un calque invisible empêchait de cliquer sur « Voir le site », et l'animation tournait en continu même quand rien ne bougeait.

## Le contenu réel

Tout le contenu existe déjà dans les prototypes : textes, quatre besoins, quatre sites en production (Notifai, Miria, Nikolife, Phoenix Oasis, captures dans `assets/projects/`), Attio Bridge, liens Calendly. Aucun chiffre, client ou témoignage n'est à inventer.

## Les questions ouvertes

- Quelle est la phrase d'ouverture ? Les références ont toutes une phrase courte et affirmée.
- Quel objet incarne le site ? Lumière, établi, panneau de commande… Les meilleurs sites en ont un seul, poussé jusqu'au bout.
- Comment les sections suivantes gardent-elles le niveau de l'ouverture ?
- Quel est l'équivalent mobile du moment fort, plutôt qu'un simple repli ?
