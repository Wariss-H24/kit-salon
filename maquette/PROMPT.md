# Site de réservation d'un salon de coiffure et d'esthétique

Tu es développeur full-stack senior. Construis un site complet, prêt à mettre en ligne, à partir de la maquette jointe. Respecte fidèlement les captures du dossier `captures/`. Le dossier `ecrans/` contient le code de chaque écran : sers-t'en pour les tailles, les couleurs et les textes, mais réécris un code propre, car il dépend de l'outil de maquette.

## Le projet

- Salon tenu par une seule personne, en Italie : coiffure, ongles, soins du visage et maquillage.
- Nom provisoire : Tinta Viva. Le nom, le numéro WhatsApp, l'adresse, l'Instagram et la partita IVA doivent se modifier à un seul endroit.
- Langues : italien par défaut, français avec un bouton IT / FR. Aucun texte ne doit rester non traduit.
- Fuseau horaire : Europe/Rome. Prix en euros.
- Les clientes utilisent surtout leur téléphone. Le site doit être parfait à 360 px de large, puis sur ordinateur.

## Technique

- Next.js (App Router), TypeScript, Tailwind CSS.
- Supabase : base de données, connexion du salon, stockage des photos.
- Hébergement sur Vercel.
- Clés secrètes dans des variables d'environnement, jamais dans le code. Fournis un fichier `.env.example`.

## Style

- Fond `#fdf9f5`, cartes blanches, texte `#26161a`, texte secondaire `#6d5a5c`, lignes `#eaded8`.
- Couleur d'accent `#8c1d43` pour les actions principales. Rose clair `#f7e0e1` pour les éléments actifs. Pied de page `#2b181d`.
- Titres en Bodoni Moda, textes en Figtree.
- Boutons en forme de pilule, 52 px de haut. Cartes arrondies de 18 à 24 px.
- Réalisations en grandes photos verticales. Pas d'emoji à la place des icônes.

## Pages publiques

1. **Accueil** : présentation, réalisations, « Comment ça marche », prix, « Bon à savoir », contact et horaires.
2. **Prestations** : filtres Coiffure, Ongles, Visage ; durée et prix.
3. **Réalisations** : photos et vidéos courtes, filtres. Toucher une réalisation ouvre la réservation avec la prestation déjà choisie.
4. **Réserver** : prestation, jour, heure, prénom, numéro WhatsApp, précision et photo d'inspiration facultatives, puis récapitulatif.
5. **Suivre ma demande** : page ouverte par un lien secret propre à chaque réservation, sans compte. La cliente y voit le statut et peut déplacer ou annuler.
6. **Laisser un avis** : note de 1 à 5, commentaire et photo facultative. Accessible seulement avec le lien d'un rendez-vous terminé.
7. **Conditions de réservation**, **Confidentialité** et **Mentions légales** : prépare les pages avec les passages à compléter bien signalés. N'invente aucune information juridique.

## Espace du salon (connexion obligatoire)

1. **Tableau de bord** : prochain rendez-vous, demandes à traiter, journée en cours.
2. **Demande** : accepter, refuser ou proposer une autre heure.
3. **Agenda** : voir les rendez-vous, en ajouter un à la main, bloquer un créneau.
4. **Réalisations** : ajouter depuis l'appareil photo ou la galerie, modifier, supprimer. Titre, catégorie et case « La cliente accepte que sa photo soit visible », non cochée au départ et obligatoire pour publier.
5. **Prestations et prix** : ajouter, modifier, masquer, supprimer. Nom en italien et en français, durée, prix.
6. **Avis** : afficher, masquer, répondre. Aucun avis n'est public avant validation.
7. **Horaires et congés** : jours ouverts, heures, périodes de fermeture.

## Règles de réservation

- Une demande a un statut : en attente, acceptée, refusée, autre heure proposée, annulée ou terminée.
- Le salon valide chaque demande. Il n'y a ni paiement en ligne ni acompte dans cette version.
- Une seule cliente à la fois. Un créneau proposé doit être assez long pour la prestation, dans les horaires, hors congés et créneaux bloqués.
- Une demande en attente retient le créneau pendant 24 heures, puis le libère. Cette durée doit être réglable.
- Empêche les doubles réservations dans la base de données elle-même, pas seulement à l'écran.
- Réservation possible jusqu'à 90 jours à l'avance. Pas de réservation dans le passé.

## Messages

- Première version : boutons qui ouvrent WhatsApp (`https://wa.me/`) avec un message déjà écrit, et e-mail automatique au salon à chaque nouvelle demande.
- N'affiche jamais « message envoyé » si le site a seulement ouvert WhatsApp.
- Prépare le code pour brancher plus tard l'API WhatsApp Business : confirmations et rappels automatiques la veille.

## Sécurité et données personnelles

- Active les règles d'accès Supabase (RLS) sur toutes les tables. Le public ne peut jamais lire les noms, numéros, précisions ou photos d'inspiration des clientes.
- Vérifie les données côté serveur, limite les envois répétés, contrôle le type et la taille des photos.
- Photos d'inspiration dans un espace privé.
- Le site s'adresse à des personnes en Europe : ne demande que les données utiles, permets de les supprimer, n'ajoute pas de suivi publicitaire.

## Contenu

- Les prix, durées, horaires et prénoms de la maquette sont des exemples. Mets-les comme données de démonstration faciles à supprimer.
- Les images du dossier `images/` sont provisoires, créées par ordinateur. Ne les présente pas comme de vraies réalisations.
- N'invente ni avis, ni chiffres, ni témoignages.

## Façon de travailler

Avance dans cet ordre et arrête-toi après chaque étape pour que je teste :

1. Structure, style, pages publiques avec données de démonstration.
2. Base de données, connexion et espace du salon.
3. Réservation complète, du choix du créneau à l'acceptation.
4. Réalisations, avis, horaires et congés.
5. Traductions, sécurité, tests, puis mise en ligne.

À la fin de chaque étape, dis-moi ce qui fonctionne, ce qui reste à faire et comment le tester. Je ne suis pas développeur : explique simplement ce que je dois faire moi-même, comme créer un compte ou copier une clé.

Teste au minimum : deux demandes sur le même créneau, une prestation trop longue avant la fermeture, un jour de congé, une annulation, et l'accès à l'espace du salon sans connexion.

Avant de commencer, pose-moi seulement les questions vraiment bloquantes, puis démarre l'étape 1.
