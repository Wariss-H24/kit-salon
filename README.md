# Site de réservation du salon

## Voir le site sur cet ordinateur

1. Ouvrir un terminal dans ce dossier.
2. La première fois seulement : `npm install`
3. Lancer : `npm run dev`
4. Ouvrir http://localhost:3000 (italien) ou http://localhost:3000/fr (français).
5. Pour arrêter : `Ctrl + C` dans le terminal.

## Où modifier quoi

| Quoi | Où |
| --- | --- |
| Nom, WhatsApp, adresse, Instagram, partita IVA | `src/config/salon.ts` |
| Limite de 90 jours, retenue de 24 heures | `src/config/salon.ts` |
| Textes italiens / français | `src/i18n/it.ts` / `src/i18n/fr.ts` |
| Passages juridiques à compléter | `src/components/legal.tsx` |
| Données de démonstration | `src/demo/catalog.ts`, puis `npm run demo:installer` ou `npm run demo:effacer` |

## Vérifications

- `npm test` : règles de créneaux, dates et saisies.
- `npm run typecheck` : cohérence du code et des traductions.

## Avancement

- [x] Étape 1 : structure, style, pages publiques en démonstration
- [x] Étape 2 : base de données, connexion, espace du salon
- [x] Étape 3 : réservation complète
- [x] Étape 4 : réalisations (photos et vidéos), avis, horaires et congés
- [ ] Étape 5 : traductions, sécurité, tests, mise en ligne

Tant que `SITE_INDEXABLE` ne vaut pas `true`, le site demande à Google de ne pas l'afficher.
