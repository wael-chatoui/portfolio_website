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

Les produits présentés sont Motapli et Fluide. Les noms de technologies n’apparaissent que dans la section savoir-faire de l’accueil.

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

En haut de l’accueil, un geste de défilement trop fort s’arrête à la phrase ou au besoin suivant. La vitesse maximale est la constante `PLAFOND` de `src/parcours/accueil/effets/frein.ts`, en hauteurs d’écran par seconde ; `/?plafond=1.5` en essaie une autre.

Le fichier `.env.example` contient uniquement les noms et valeurs publiques. Le site n’a plus de formulaire de contact ni d’envoi d’e-mail : le contact passe par Calendly, un lien e-mail et un numéro de téléphone.

## Studio privé (`/studio`)

Le studio range ses fiches en fichiers Markdown dans Google Drive. Il n’y a plus de base de données ni de mot de passe : la seule entrée est la connexion Google du propriétaire.

```
<dossier racine>/
  Studio/
    LISEZ-MOI.md          description du format, pour un assistant IA
    Profil.md             profil de facturation et numérotation
    Projets/  Contacts/  Dépenses/  Suivi des factures/
  Factures/<client>/INV023.pdf
```

Une suppression envoie le fichier dans la corbeille de Drive. Drive garde aussi l’historique des versions d’un fichier ; aucune durée n’est promise ici. Un fichier modifié à la main dans Drive est relu au prochain chargement. Si l’on enregistre une fiche que Drive a changée entre-temps, le studio répond « Ce fichier a changé dans Drive depuis ta lecture » et n’écrit rien.

### Mise en place

1. **Google Cloud** : créer un projet, activer l’API Google Drive, puis créer un identifiant OAuth de type « Application Web ». Écran de consentement : **mode personnel**, réservé au compte Google qui crée l’application, sans vérification ni expiration à 7 jours ; ce choix est définitif et sa compatibilité avec la redirection Supabase reste à confirmer au premier essai. À défaut : type externe, **état « En production »** (une application « En test » voit ses jetons expirer après 7 jours), avec un écran d’avertissement. L’autorisation demandée est l’accès complet à Drive.
2. **Supabase** : créer un projet dédié. Authentication > Sign In / Providers : activer **Google** avec l’identifiant et le secret de l’étape 1, désactiver tous les autres fournisseurs et **désactiver l’inscription par e-mail** (« Allow new users to sign up » côté e-mail, « Confirm email » sans objet). Authentication > URL Configuration : ajouter aux URL de redirection `https://<domaine>/api/studio/auth/callback`, `http://localhost:3000/api/studio/auth/callback` et le motif des previews Vercel.
3. **Google Cloud, retour** : dans l’identifiant OAuth, ajouter l’URI de redirection autorisée `https://<ref>.supabase.co/auth/v1/callback` (`<ref>` : la référence du projet Supabase).
4. **Drive** : choisir le dossier racine (celui qui contient ou contiendra `Studio` et `Factures`) et copier son identifiant, la fin de son adresse.
5. **Variables d’environnement** (Vercel, jamais dans Git) : `STUDIO_EMAIL`, `STUDIO_SESSION_SECRET` (32 caractères au moins), `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `STUDIO_DRIVE_ROOT_ID`. Les noms sont dans `.env.example`. Supprimer `STUDIO_DATABASE_URL`, `STUDIO_DATABASE_DATABASE_URL` et `STUDIO_PASSWORD`.
6. **Premières données** : dans le studio, Sauvegardes > Importer une sauvegarde. Les fiches déjà présentes sont ignorées et un PDF déjà rangé dans `Factures` est relié sans être copié.

Un projet Supabase gratuit est mis en pause après une semaine sans activité : la connexion ne marche plus tant qu’il n’est pas relancé.

### Connexion et sécurité

- `/api/studio/auth/login` lance la connexion Google (PKCE) via Supabase. Au retour, `/api/studio/auth/callback` exige que l’adresse soit `STUDIO_EMAIL` et vérifiée, puis interroge Drive (`about.get`) et refuse si le compte Drive n’est pas le même.
- Le jeton de renouvellement Google est gardé dans le cookie `studio_drive` : chiffré (AES-256-GCM, clé dérivée de `STUDIO_SESSION_SECRET`), `HttpOnly`, `Secure`, `SameSite=Lax`, 12 heures au maximum. Il porte aussi l’expiration et l’identifiant Supabase, vérifiés à chaque requête. Le jeton d’accès Google reste en mémoire du serveur.
- `src/proxy.ts` renouvelle la session Supabase ; il n’impose rien. Chaque page et chaque route vérifie le propriétaire elle-même (`getOwner()` dans `src/lib/studio-auth.ts`).
- Le navigateur n’envoie jamais d’identifiant Drive. Le serveur remonte les dossiers parents de chaque fichier et refuse tout ce qui n’est pas dans `Studio/<dossier>` (fiches) ou dans `Factures` (PDF : type PDF, 5 Mo au plus). Raccourcis et fichiers de la corbeille sont refusés.
- La déconnexion (`DELETE /api/studio/session`) ferme la session Supabase, efface le cookie et révoque le jeton chez Google.
- Si Google refuse le renouvellement (`invalid_grant`), le studio demande de se reconnecter.
- Limites connues : Drive n’offre pas d’écriture conditionnelle. Une modification faite dans Drive entre la vérification et l’écriture (quelques centaines de millisecondes) serait écrasée.

### Mode local

Sans Google ni Supabase, les fichiers vont dans un dossier du disque, avec la même disposition :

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
