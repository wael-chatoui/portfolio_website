# Wael Chatoui, freelance product engineer

Portfolio bilingue FR/EN consacré aux outils métier, CRM, SaaS et automatisations IA. L’offre est présentée au forfait après cadrage, sans TJM public.

Site actif : [wael-chatoui.vercel.app](https://wael-chatoui.vercel.app). La branche de production du dépôt est `master` et Vercel la déploie automatiquement.

## Parcours publics

- `/` : accueil « parcours » (arrivée en quatre affiches : portrait, temps, argent, IA ; puis quatre besoins, savoir-faire, réalisations, produits, déroulé, contact par Calendly, e-mail et téléphone).
- `/projets/<slug>` : une présentation par réalisation (notifai, phoenix, miria, leads, attio, nikolife, flashscore, screen-ai-copilot) et par produit (motapli, fluide).
- `/prestations/outils-metier-crm` : page de prestation, pour qui arrive d’un moteur de recherche.
- `/produits` : redirection permanente vers `/#produits`.
- `/studio` : facturation, privée.
- `/robots.txt`, `/sitemap.xml` : découverte.

Le site public vit dans `src/app/(parcours)/` et `src/parcours/` ; le studio dans `src/app/(outils)/`, avec son propre layout racine. Les textes du site public sont dans `messages/<langue>/<espace>.json`, un fichier par page ; `messages/<langue>.json` ne sert plus qu’au layout du studio. Le choix de langue est conservé dans un cookie limité à `fr` et `en`. Le prototype statique d’origine reste dans `refonte/parcours/`, hors dépôt.

## Noms à ne jamais citer

Décision de Wael du 14 décembre 2026 : certains noms ne doivent apparaître dans aucun texte, donnée, traduction ou métadonnée du site. Ce dépôt est public, donc leur liste n’y figure pas : elle est dans `noms-interdits.local.md`, un fichier local que git ignore. Le lire avant d’écrire un texte du site ; s’il manque, demander la liste à Wael.

Le projet autrefois appelé « AI Call / Blackbox » s’appelle Screen AI Copilot. Son bouton GitHub mène au dépôt `AI-CALL-Blackbox`, qui contient le code.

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

En haut de l’accueil, de l’arrivée à la fin du savoir-faire, la page ne défile jamais plus vite que la constante `PLAFOND` (en hauteurs d’écran par seconde, `src/parcours/accueil/effets/frein.ts`) : molette, pavé tactile, doigt et clavier, en descendant comme en remontant, sans point d’arrêt. La barre de défilement et les liens ne sont pas limités. `/?plafond=1` essaie une autre vitesse, `/?plafond=0` retire la limite.

Les écrans des besoins 01 et 04 sont des interfaces dessinées en HTML, avec des données fictives : `src/parcours/accueil/ecrans.tsx`, styles et durées dans `ecrans.css`, déclenchement dans `effets/ecrans.ts`. L’action se joue une seule fois, puis le résultat reste affiché ; recharger la page pour la revoir.

Le titre « Cinq savoir-faire » a sa propre page entre le besoin 04 et l’établi. Son plafonnier (`.sc-tube`, `src/parcours/styles/style.css`) s’allume en temps réel, pas au défilement : il ne peut pas rester à moitié allumé.

Deux séries d’images sont fabriquées à partir du site lui-même : l’image affichée quand on partage un lien (`public/parcours/partage/`, une par page) et les vignettes des outils sans site public (`public/parcours/projects/<slug>/apercu-<langue>.webp`). Après une retouche de l’arrivée, de la page de prestation ou de l’ouverture d’une présentation, les refaire avec `node scripts/images.mjs http://localhost:3195`, le site étant lancé.

Le fichier `.env.example` contient uniquement les noms et valeurs publiques. Le site n’a plus de formulaire de contact ni d’envoi d’e-mail : le contact passe par Calendly, un lien e-mail et un numéro de téléphone.

## Studio privé (`/studio`)

Le studio range ses fiches en fichiers Markdown dans Google Drive. Il n’y a plus de base de données ni de mot de passe : la seule entrée est la connexion Google du propriétaire.

```
<dossier racine>/
  Studio/
    LISEZ-MOI.md          description du format, pour un assistant IA
    Profil.md             profil de facturation et numérotation
    Projets/  Gains/  Contacts/  Dépenses/  Suivi des factures/
  Factures/<client>/INV023.pdf
```

Une suppression envoie le fichier dans la corbeille de Drive. Drive garde aussi l’historique des versions d’un fichier ; aucune durée n’est promise ici. Un fichier modifié à la main dans Drive est relu au prochain chargement. Si l’on enregistre une fiche que Drive a changée entre-temps, le studio répond « Ce fichier a changé dans Drive depuis ta lecture » et n’écrit rien.

### La page d’une facture

Ouvrir une facture remplace la liste par sa page, dans le même composant (affichage conditionnel, pas de route Next). À gauche le document ; à droite, au-dessus sur téléphone, où elle en est et ce qu’il reste à faire : télécharger, marquer comme envoyée ou payée, relancer, corriger. Les projets, contacts, dépenses et gains gardent leur fenêtre.

- **Adresse** : `#facturation/facture/<id>`, `#facturation/nouvelle` (suivi de l’id d’un contact pour partir de lui), `#facturation/importer`, `#facturation/rectifier/<id>`, `#facturation/avoir/<id>`. L’adresse porte l’id et non le numéro : deux factures d’origine peuvent avoir le même. Une page se recharge, et le bouton retour du navigateur ramène à la liste, avec son filtre, sa recherche et sa position.
- **Rien n’est copié à l’ouverture** : `invoiceView` (`src/lib/studio-invoice-page.ts`) recalcule la page depuis les fiches à chaque affichage, et ce qui est tapé est un calque par-dessus. Un enregistrement, un refus ou une relecture de Drive ne laisse donc ni ancien montant à l’écran, ni saisie effacée. Quitter une saisie non enregistrée pose toujours la question.
- **Suivi enregistré au clic** : envoi, paiement, déclaration et relance partent tout de suite. Le formulaire ne s’enregistre qu’avec son bouton ; tant qu’il est modifié, le suivi attend. L’envoi et le paiement attendent aussi, ici comme dans la liste, que le nouveau contenu soit bien dans Drive : si Drive le refuse, la facture n’est pas verrouillée avec l’ancien.
- **Création** : la page garde le même id si l’on clique deux fois ou si la réponse se perd, donc une seule facture est créée. Si elle existait déjà avec d’autres valeurs, les corrections restent dans le formulaire, à enregistrer (sauf pour un import, verrouillé dès sa création).
- **PDF d’une facture envoyée** : le fichier archivé dans Drive, à l’octet près. Une copie est refaite si la langue a été changée depuis, ou si Drive ne répond pas.

### Numéros et chiffres

Deux règles : les numéros se suivent, et chaque euro est compté une fois.

- **Numéro** : une facture neuve prend toujours le numéro suivant ; il ne se tape pas, et le serveur ignore celui qu’un ancien brouillon enverrait. Seul un import porte le numéro écrit sur son PDF. « Dernier numéro » n’est qu’un point de départ : dès qu’une facture existe, le serveur refuse de l’augmenter.
- **Numéro sans facture** : il est importé avec son PDF, ou expliqué une fois pour toutes au-dessus de la liste (`numberNotes` dans `Profil.md`).
- **Même travail facturé deux fois** : `sameWork` (`src/lib/studio-same-work.ts`) reconnaît deux factures comptées qui ont le même client, la même date de prestation et la même première ligne. Le studio prévient pendant la saisie, sur la page de la facture et dans « À faire », et demande avant de compter un second paiement. Une rectificative liée à son originale n’est pas concernée, puisque l’originale ne compte plus. Un import sans date de prestation n’est pas reconnu.
- **Une seule question à la fois** : `trackingQuestion` (`src/lib/studio-tracking-question.ts`) décide quoi demander avant un changement de paiement ou de déclaration, depuis la liste comme depuis la page.
- **« À déclarer »** : la case est sur la page de la facture seulement. Décochée, la facture est fictive : ni comptée, ni relancée. Un paiement reçu se déclare toujours.
- **Paiement à confirmer** : une facture importée sans réponse apparaît dans « À faire », même hors déclaration, et sa date d’encaissement est à saisir : le studio n’en propose pas.
- **Déclaration à l’Urssaf** : le montant déclaré pour le dernier mois ou le dernier trimestre se note dans la vue d’ensemble (`urssafDeclarations` dans `Profil.md`). Si une facture ou une date change ensuite et que le total bouge d’au moins 1 €, l’écart passe en tête de « À faire ».
- Une note de `Profil.md` abîmée à la main est ignorée ; elle ne bloque ni le profil ni les factures.

### Avoirs

Une facture payée ne se modifie ni ne se remplace : sa correction passe par un avoir (fiche F23208 d’entreprendre.service-public.gouv.fr). Le studio en fait un sur une facture payée et cochée « À déclarer », pour tout ou partie de l’argent reçu.

- **Contenu** : la page dit seulement quelle facture et combien ; `newCredit` (`src/lib/studio-credit.ts`) fait le reste depuis les fiches, côté serveur. Numéros `AV001`, `AV002`…, une série à part, continue elle aussi. Un avoir ne se modifie pas : jamais envoyé et dernier de sa série, il se supprime et se refait.
- **Usage** : il est déduit d’une seule facture non envoyée du même client, ou l’argent est rendu. La facture garde son prix ; son PDF ajoute la ligne de l’avoir et le reste à payer. La marquer comme envoyée marque aussi l’avoir.
- **Argent** : l’argent déjà reçu reste compté à son jour. Une facture vaut son prix moins l’avoir déduit (`dueCents`), partout où un montant est réclamé ou additionné. Un remboursement diminue la période de l’encaissement d’origine, comme le demande l’Urssaf (« Déterminer mon chiffre d’affaires », étape 5), et prend sa propre ligne, à son jour, dans le livre des recettes.
- **Verrous** : une facture qui a un avoir reste payée et « À déclarer » ; une facture qui en déduit un reste « À déclarer ». Une rectificative ne se supprime plus quand l’avoir déduit par la facture d’origine a servi ailleurs. Tant qu’un fichier d’avoir est illisible, aucun avoir n’est créé et aucun paiement n’est annulé.
- **Empreintes** : les champs des avoirs n’entrent dans `invoiceDigest` que lorsqu’ils sont remplis, pour que les factures envoyées avant gardent la leur.
- **Hors sujet pour l’instant** : paiement en plusieurs fois, acompte, avoir sur une facture non payée (faire une rectificative), avoir plus grand que la facture qui le déduit, import d’un ancien avoir.
- **Retour arrière** : une fois un avoir créé, ne pas revenir à une version qui ne sait pas les lire. Le premier des deux commits qui les ajoutent les lit et les compte sans pouvoir en créer.

### Réglages des factures

Dans le studio, Réglages > « Réglages des factures » : délai d’échéance (0 à 60 jours, plafond de l’article L441-10 du Code de commerce), mode de facturation, langue, ligne de paiement, remerciement, escompte, pénalités de retard et indemnité de recouvrement. Ils sont gardés dans `Profil.md` (`invoiceDueDays`, `invoiceBillingMode`, `invoiceLanguage`, `invoicePaymentLine`, `invoiceThanks`, `invoiceDiscountTerms`, `invoiceLatePenalty`, `invoiceRecoveryTerms`). Sans réglage : 30 jours, au jour, en français, textes d’origine. Une échéance saisie à la main dans l’éditeur est refusée au-delà du même plafond, sauf celle qu’une rectificative reprend de sa facture d’origine.

- Ils ne servent qu’aux nouvelles factures et aux brouillons pas encore créés : une facture créée porte sa propre copie, et son PDF ne les lit jamais.
- Les mentions obligatoires ne peuvent pas être vidées : un champ vide reprend le texte d’origine.
- Un texte modifié est imprimé tel quel, aussi sur une facture en anglais ; seuls les textes d’origine sont traduits.
- **Aperçu** : sur la page de la facture, le bouton « Aperçu » fabrique le PDF avec la même fonction que la facture (`createInvoicePdf`), avec la mention « APERÇU » en travers. Rien n’est créé, numéroté ni envoyé vers Drive.

### Valeur apportée à un client

Le studio compare, sur les douze prochains mois, ce qu’un client gagne grâce à une mission et ce qu’elle lui coûte.

- **Gains** : un fichier par gain dans `Studio/Gains/` (argent économisé, argent gagné ou temps gagné). Seul un gain complet, mesuré et en service entre dans les totaux ; une estimation s’affiche à part. Un gain compris dans un autre n’est jamais compté deux fois.
- **Hors mission** : un gain de type `Hors mission` garde un fait daté et son temps passé (déplacement, service client), sans aucun montant. L’argumentaire le cite ; les totaux et l’alerte l’ignorent.
- **Coût** : les tarifs datés du projet (section `## Mes tarifs`), multipliés par les jours et les semaines prévus. Un tarif « visé » sert seulement à l’argumentaire.
- **Alerte** : dans la vue d’ensemble et sur la fiche du projet, selon ce que le client récupère pour 1 € payé. Elle attend qu’une part suffisante des jours travaillés ait un gain mesuré. Seuils, jours, semaines et prix du marché se règlent dans la vue d’ensemble et sont gardés dans `Profil.md`.
- **Code** : `src/lib/studio-gains.ts` (un gain), `src/lib/studio-value.ts` (coût, alerte, argumentaire). Fonctions pures, sans accès aux fichiers.
- Un fichier créé à la main ou par un assistant dans `Studio/Gains/` est lu au prochain chargement ; le format est décrit dans `Studio/LISEZ-MOI.md`, que le studio réécrit quand son texte change.

Le site public ne lit jamais Google Drive. Un résultat s’y affiche seulement s’il est écrit dans `messages/<langue>/resultats.json`, une entrée par projet et par langue :

```json
{ "<slug>": { "gains": [{ "texte": "Ce qui a changé", "mesure": "Comment c’est mesuré" }], "avis": { "texte": "Phrase du client", "auteur": "Nom" } } }
```

Vide, le bloc n’existe pas dans la page. N’y écrire qu’un gain coché « affichable » dans le studio, donc avec l’accord du client. Ce dépôt est public : aucun tarif, montant ou accord n’y est noté ailleurs.

### Mise en place

1. **Google** : avec le compte du propriétaire, ouvrir https://console.cloud.google.com/auth/overview/personal et créer une application en **mode personnel**, type « Application Web ». Ce mode n’accepte que le compte qui crée l’application, sans vérification ni expiration à 7 jours ; le choix est définitif. À défaut : type externe, **état « En production »** (une application « En test » voit ses autorisations expirer après 7 jours), avec un écran d’avertissement.
2. **URI de redirection autorisés** : `https://<domaine>/api/studio/auth/callback`, au caractère près, pour le domaine public, pour l’adresse fixe de la branche d’aperçu si l’on s’en sert, et `http://localhost:3000/api/studio/auth/callback`.
3. **API Google Drive** : l’activer dans le même projet Google.
4. **Drive** : choisir le dossier racine (celui qui contient ou contiendra `Studio` et `Factures`) et copier son identifiant, la fin de son adresse.
5. **Variables d’environnement** (Vercel, jamais dans Git) : `STUDIO_EMAIL`, `STUDIO_SESSION_SECRET` (32 caractères au moins), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `STUDIO_DRIVE_ROOT_ID`. Les noms sont dans `.env.example`. Supprimer `STUDIO_DATABASE_URL`, `STUDIO_DATABASE_DATABASE_URL` et `STUDIO_PASSWORD`.
6. **Premières données** : dans le studio, Réglages > Importer une sauvegarde. Les fiches déjà présentes sont ignorées et un PDF déjà rangé dans `Factures` est relié sans être copié.

### Connexion et sécurité

- `/api/studio/auth/login` lance la connexion Google (OpenID Connect, code avec PKCE, `state` et `nonce`, gardés 10 minutes dans le cookie chiffré `studio_login`). Au retour, `/api/studio/auth/callback` exige que l’adresse soit `STUDIO_EMAIL` et vérifiée, que l’accès à Drive ait été accepté, puis interroge Drive (`about.get`) et refuse si le compte Drive n’est pas le même. Un compte refusé voit son jeton révoqué.
- Le jeton de renouvellement Google est gardé dans le cookie `studio_drive` : chiffré (AES-256-GCM, clé dérivée de `STUDIO_SESSION_SECRET`), `HttpOnly`, `Secure`, `SameSite=Lax`, 12 heures au maximum. Il porte aussi l’expiration et l’adresse du propriétaire, vérifiées à chaque requête. Le jeton d’accès Google reste en mémoire du serveur.
- Chaque page et chaque route vérifie le propriétaire elle-même (`getOwner()` dans `src/lib/studio-auth.ts`).
- Le navigateur n’envoie jamais d’identifiant Drive. Le serveur remonte les dossiers parents de chaque fichier et refuse tout ce qui n’est pas dans `Studio/<dossier>` (fiches) ou dans `Factures` (PDF : type PDF, 5 Mo au plus). Raccourcis et fichiers de la corbeille sont refusés.
- La déconnexion (`DELETE /api/studio/session`) efface le cookie et révoque le jeton chez Google, ce qui déconnecte aussi les autres appareils.
- Si Google refuse le renouvellement (`invalid_grant`), le studio demande de se reconnecter.
- Limites connues : Drive n’offre pas d’écriture conditionnelle. Une modification faite dans Drive entre la vérification et l’écriture (quelques centaines de millisecondes) serait écrasée.

### Mode local

Sans Google, les fichiers vont dans un dossier du disque, avec la même disposition :

```sh
STUDIO_STORE=folder STUDIO_LOCAL_DIR=./.studio-local STUDIO_DEV_AUTH=1 STUDIO_SESSION_SECRET=<32 caractères ou plus> STUDIO_EMAIL=<adresse> pnpm dev
```

La page de connexion propose alors un seul bouton, « Ouvrir en local ». Ce mode est refusé en production et quand `VERCEL` est défini.

### Ce qui a été retiré

- Le mot de passe, la base de données et le verrou de tentatives de connexion.
- Le panneau de trafic maison et `/api/visits` : `@vercel/analytics` continue de mesurer le site public, et le studio renvoie vers le tableau de bord Vercel. Le cookie d’exclusion (`portfolio_analytics_excluded`) est conservé.

## Indexation et domaine

`NEXT_PUBLIC_SITE_URL` définit l’origine canonique. Sa valeur par défaut est le domaine Vercel réellement configuré. Le domaine historique `.ovh` n’est pas déclaré comme canonique tant que son hébergement et son DNS ne sont pas rétablis.

Seul `VERCEL_ENV=production` autorise l’indexation. Les previews restent en `noindex`. Le site est bilingue à URL identique par cookie; il ne prétend pas disposer de routes anglaises séparées.

Les liens des produits comportent `utm_source=portfolio`, `utm_medium=referral`, `utm_campaign=produits` et un identifiant de produit. Ces paramètres permettent une attribution dans les outils qui les exploitent; aucun système de mesure ou traceur additionnel n’est installé par le portfolio.

## Publication

Avant un push sur `master` : tests, vérification TypeScript, lint, build et contrôle visuel mobile/desktop. La mise en production passe par le dépôt Git connecté à Vercel. L’administration du service s’effectue dans le navigateur utilisateur, conformément à la consigne du 22 octobre 2026.

Contexte graphique : `.ui-craft/brief.md` et `.ui-craft/tokens.md`.
