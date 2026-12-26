# Tinta Viva : réservation en ligne pour un salon de beauté

Site vitrine et prise de rendez-vous pour un salon tenu par une seule personne en Italie (cheveux, ongles, visage). Bilingue italien / français, pensé d'abord pour le téléphone.

**Démonstration :** https://kit-salon.vercel.app

> Les prestations, prix, horaires et rendez-vous affichés sont des exemples. Les photos d'exemple sont générées par ordinateur.

## Fonctionnalités

**Côté cliente**

- Prestations et prix, réalisations en photo et vidéo, avis validés par le salon
- Réservation en trois étapes : prestation, créneau, coordonnées, avec photo d'inspiration facultative
- Lien de suivi secret, sans compte : déplacer, annuler, accepter un autre horaire, effacer ses données
- Code court à saisir avec son numéro pour retrouver une réservation sur un autre téléphone
- Avis possible après le rendez-vous

**Côté salon** (`/salone`, avec connexion)

- Demandes à accepter, refuser ou replacer à un autre horaire
- Agenda, rendez-vous ajoutés à la main, pauses, horaires et congés
- Prestations, réalisations (publiées seulement avec l'accord de la cliente), avis à valider
- E-mail à chaque demande, et messages WhatsApp préparés que le salon envoie lui-même

Il n'y a pas de paiement en ligne.

## Technique

| Domaine | Choix |
| --- | --- |
| Application | Next.js 16 (App Router, Server Actions), React 19, TypeScript strict |
| Style | Tailwind CSS 4, animations CSS et Web Animations API, sans bibliothèque |
| Données | Supabase : PostgreSQL, authentification, stockage des fichiers |
| E-mails | Resend |
| Tests | Vitest, et PGlite pour tester le SQL sans serveur |
| Hébergement | Vercel, fonctions à Francfort (`fra1`) |

## Démarrer

Prérequis : Node.js 20.9 ou plus récent, et un projet [Supabase](https://supabase.com).

```bash
git clone https://github.com/Wariss-H24/kit-salon.git
cd kit-salon
npm install
cp .env.example .env.local
```

1. Remplir `.env.local` (voir le tableau ci-dessous).
2. Dans Supabase > SQL Editor, lancer une seule fois et dans l'ordre `supabase/01-base.sql`, `02-limites.sql`, `03-photos.sql`.
3. Dans Supabase > Authentication > Users, créer le compte du salon, puis lui ouvrir l'accès : `npm run salon:autoriser -- adresse@exemple.it`
4. Facultatif, ajouter les exemples : `npm run demo:installer`
5. Lancer `npm run dev`, puis ouvrir http://localhost:3000 (italien) ou http://localhost:3000/fr (français).

### Variables d'environnement

| Nom | Rôle | Secrète |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Adresse publique, utilisée dans les liens envoyés | non |
| `SITE_INDEXABLE` | `true` pour autoriser Google à afficher le site | non |
| `NEXT_PUBLIC_SUPABASE_URL` | Adresse du projet Supabase | non |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publique, limitée par les règles de la base | non |
| `SUPABASE_SECRET_KEY` | Accès complet à la base, côté serveur uniquement | **oui** |
| `RESEND_API_KEY` | Envoi des e-mails ; vide = aucun e-mail | **oui** |
| `SALON_EMAIL` | Adresse qui reçoit les demandes | à garder privée |
| `EMAIL_FROM` | Expéditeur des e-mails | non |

### Commandes

| Commande | Effet |
| --- | --- |
| `npm run dev` | Site en local |
| `npm run build` puis `npm start` | Version de production en local |
| `npm run typecheck` | Types et traductions : une clé absente en français est une erreur |
| `npm test` | Créneaux, dates, saisies et règles SQL |
| `npm run verifier -- URL` | Contrôle d'un site déployé, en lecture seule |
| `npm run demo:installer` / `demo:effacer` | Ajoute ou supprime les exemples dans la base de `.env.local` |
| `npm run salon:autoriser -- E-MAIL` | Donne l'accès à l'espace du salon |

## Organisation du code

```
src/
  app/[lang]/
    (site)/         pages publiques
    (focus)/        réservation et avis, sans menu sur téléphone
    (salon)/salone  espace du salon
  components/       interface ; salon/ pour l'espace du salon
  config/salon.ts   coordonnées et règles de réservation
  demo/             données d'exemple
  i18n/             textes italiens et français
  lib/              données, règles métier, actions serveur
  proxy.ts          langue dans l'adresse, session du salon
supabase/           schéma SQL, à lancer dans l'ordre
scripts/            démonstration, accès, contrôle du site en ligne
```

| À modifier | Fichier |
| --- | --- |
| Nom, WhatsApp, adresse, Instagram, partita IVA | `src/config/salon.ts` |
| Délai maximal, durée de retenue d'un créneau | `src/config/salon.ts` |
| Textes | `src/i18n/it.ts` et `src/i18n/fr.ts` |
| Passages juridiques à compléter | `src/components/legal.tsx` |

## Choix de conception

- **Pas de double réservation.** Une contrainte d'exclusion PostgreSQL refuse deux rendez-vous qui se chevauchent, même demandés au même instant. Une demande en attente retient son créneau 24 heures.
- **Heure du salon.** Tous les calculs se font en `Europe/Rome`, quel que soit le fuseau du visiteur ou du serveur.
- **Vitesse.** Les pages vitrines sont préparées à l'avance et renouvelées au plus toutes les 5 minutes, ou dès que le salon modifie ses données. Les disponibilités ne sont jamais mises en cache. Les fonctions tournent à Francfort, près de la base : si la base change de région, adapter `vercel.json`.
- **Changement de téléphone.** Le code de réservation est calculé à partir du lien secret (`src/lib/code.ts`) : il n'est pas enregistré. Le numéro seul n'ouvre rien, chaque code n'ouvre qu'une demande, et les essais sont limités.
- **Langues.** L'italien n'a pas de préfixe, le français vit sous `/fr`.

## Sécurité et vie privée

- Row Level Security sur les données : le public ne lit ni les noms, ni les numéros, ni les photos d'inspiration.
- Chaque page et chaque action du salon vérifie l'accès côté serveur.
- Photos d'inspiration et réalisations non publiées dans des espaces de stockage privés ; type réel des fichiers contrôlé.
- Nombre d'envois et de tentatives de connexion limité, sans enregistrer l'adresse IP.
- Content Security Policy et en-têtes de protection dans `next.config.ts`.
- Aucun suivi publicitaire ; polices servies par le site.

## Mise en ligne

1. Importer le dépôt dans Vercel et y recopier les variables d'environnement, avec l'adresse publique dans `NEXT_PUBLIC_SITE_URL`.
2. Déployer, puis lancer `npm run verifier -- https://adresse-du-site`.
3. Chaque envoi sur la branche `main` redéploie ensuite le site.

### Avant l'ouverture au public

- [ ] Coordonnées du salon dans `src/config/salon.ts`
- [ ] Textes juridiques validés par le salon
- [ ] Vraies prestations et photos, puis `npm run demo:effacer`
- [ ] Nom de domaine vérifié dans Resend, puis `EMAIL_FROM`
- [ ] Offres Vercel et Supabase adaptées à un usage commercial
- [ ] Contrôle sur Safari et Firefox
- [ ] `SITE_INDEXABLE=true`, puis redéployer
