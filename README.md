# Wael Chatoui, freelance product engineer

Portfolio bilingue FR/EN consacré aux outils métier, CRM, SaaS et automatisations IA. L’offre est présentée au forfait après cadrage, sans TJM public.

Site actif : [wael-chatoui.vercel.app](https://wael-chatoui.vercel.app). La branche de production du dépôt est `master` et Vercel la déploie automatiquement.

## Parcours publics

- `/` : accueil « parcours » (arrivée en quatre affiches : portrait, temps, argent, IA ; puis quatre besoins, savoir-faire, réalisations, produits, déroulé, contact par Calendly, e-mail et téléphone).
- `/projets/<slug>` : une présentation par réalisation (notifai, phoenix, miria, leads, attio, nikolife, flashscore, screen-ai-copilot) et par produit (motapli, fluide).
- `/prestations/outils-metier-crm` : page de prestation, dans l’ancien style.
- `/produits` : redirection permanente vers `/#produits`.
- `/studio` : facturation, privée.
- `/robots.txt`, `/sitemap.xml`, `/opengraph-image` : découverte et partage.

Le site public vit dans `src/app/(parcours)/` et `src/parcours/` ; les anciennes pages et le studio dans `src/app/(outils)/`, avec leur propre layout racine. Les textes du site public sont dans `messages/<langue>/<espace>.json`, un fichier par page ; `messages/<langue>.json` ne sert plus qu’aux anciennes pages. Le choix de langue est conservé dans un cookie limité à `fr` et `en`. Le prototype statique d’origine reste dans `refonte/parcours/`, hors dépôt.

## Noms à ne jamais citer

Décision de Wael du 14 décembre 2026. Aucun texte, donnée, traduction ou métadonnée du site ne doit contenir :

- « La rédaction » : produit retiré.
- « PhraseLane » : ancien nom. Le produit s’appelle Motapli (motapli.com).
- « Rippletide » : jamais client ni référence.
- « Glint » : projet à ne pas reprendre.
- « AI Call / Blackbox » comme nom de projet : il s’appelle Screen AI Copilot. Son bouton GitHub mène au dépôt `AI-CALL-Blackbox`, qui contient le code.

Les produits présentés sont Motapli et Fluide. Les noms de technologies n’apparaissent que dans la section savoir-faire de l’accueil. Exception décidée par Wael le 17 décembre 2026 : l’écran du besoin 04 montre LinkedIn et Attio, comme la présentation d’Attio Bridge.

## Développer et vérifier

Node.js 22 et pnpm sont utilisés. Les deux lockfiles existants sont synchronisés.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm start -- --port 3195
```

Pour vérifier l’accueil : `/?flat` (version sans animation), `/?nogl` (sans WebGL), `/?porte` (écran « Encore mieux sur ordinateur », sinon affiché une seule fois, sur téléphone), `/?plafond=0` (sans la limite de défilement).

En haut de l’accueil, un geste de défilement trop fort s’arrête à l’étape suivante (phrase, besoin, savoir-faire ou titre de section), en descendant comme en remontant. Chaque module donne ses étapes à `relais.etapes`. La vitesse maximale est la constante `PLAFOND` de `src/parcours/accueil/effets/frein.ts`, en hauteurs d’écran par seconde ; `/?plafond=1.5` en essaie une autre.

Les écrans des besoins 01 et 04 sont des interfaces dessinées en HTML, avec des données fictives : `src/parcours/accueil/ecrans.tsx`, styles et durées dans `ecrans.css`, déclenchement dans `effets/ecrans.ts`. L’action se joue une seule fois, puis le résultat reste affiché ; recharger la page pour la revoir.

Le titre « Cinq savoir-faire » a sa propre page entre le besoin 04 et l’établi. Son plafonnier (`.sc-tube`, `src/parcours/styles/style.css`) s’allume en temps réel, pas au défilement : il ne peut pas rester à moitié allumé.

Le fichier `.env.example` contient uniquement les noms et valeurs publiques. Le site n’a plus de formulaire de contact ni d’envoi d’e-mail : le contact passe par Calendly, un lien e-mail et un numéro de téléphone.

## Indexation et domaine

`NEXT_PUBLIC_SITE_URL` définit l’origine canonique. Sa valeur par défaut est le domaine Vercel réellement configuré. Le domaine historique `.ovh` n’est pas déclaré comme canonique tant que son hébergement et son DNS ne sont pas rétablis.

Seul `VERCEL_ENV=production` autorise l’indexation. Les previews restent en `noindex`. Le site est bilingue à URL identique par cookie; il ne prétend pas disposer de routes anglaises séparées.

Les liens des produits comportent `utm_source=portfolio`, `utm_medium=referral`, `utm_campaign=produits` et un identifiant de produit. Ces paramètres permettent une attribution dans les outils qui les exploitent; aucun système de mesure ou traceur additionnel n’est installé par le portfolio.

## Publication

Avant un push sur `master` : tests, vérification TypeScript, lint, build et contrôle visuel mobile/desktop. La mise en production passe par le dépôt Git connecté à Vercel. L’administration du service s’effectue dans le navigateur utilisateur, conformément à la consigne du 22 octobre 2026.

Contexte graphique : `.ui-craft/brief.md` et `.ui-craft/tokens.md`.
