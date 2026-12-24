# 🎒 Mon cartable — révisions de CP

Application de révision : **français, arabe, anglais, maths**, avec un profil par enfant
et le suivi des résultats dans le temps.

- **Back** : Laravel 13 (PHP 8.5) + SQLite — profils et résultats
- **Front** : React 19 + Inertia + TypeScript — exercices, voix, animations
- **Tout tourne dans Docker** (OrbStack) : rien à installer sur le Mac.

## Démarrer

```bash
docker compose up -d
```

Puis ouvrir http://localhost:8000.
Le premier démarrage installe les dépendances, ce qui prend une ou deux minutes.

| Commande | Rôle |
|---|---|
| `docker compose up -d` | démarrer |
| `docker compose down` | arrêter |
| `docker compose logs -f` | voir les journaux |
| `docker compose exec app php artisan test` | lancer les tests Laravel |
| `docker compose exec vite npm run types` | vérifier le TypeScript |

### Sur la tablette (même Wi-Fi)

Le serveur Vite de développement n'est joignable que depuis le Mac. Pour la tablette,
on compile le front une fois, puis on arrête Vite :

```bash
docker compose stop vite && docker compose run --rm vite npm run build
```

Ouvrir ensuite `http://<adresse-ip-du-mac>:8000` sur la tablette.
Sur iPad, « Partager › Sur l'écran d'accueil » permet de l'ouvrir comme une app.
Pour revenir en mode développement : `docker compose start vite`.

> 🔊 Pour entendre l'arabe, une voix arabe doit être installée sur l'appareil
> (iPad/Mac : Réglages › Accessibilité › Contenu énoncé › Voix › Arabe).

## Installer chez quelqu'un sous Windows (sans Docker)

Un paquet Windows prêt à l'emploi est fabriqué **automatiquement par GitHub** à chaque envoi
sur la branche `main` (PHP portable inclus, front déjà compilé, base de données vide).

- **Télécharger** : https://github.com/RedouanTayaa/mon-cartable/releases/latest → `mon-cartable-windows.zip`
- **Installer** : décompresser, puis double-cliquer sur **Demarrer** (le navigateur s'ouvre tout seul).
- **Mettre à jour** : fermer Mon cartable, puis double-cliquer sur **Mettre-a-jour**.
  Les profils et les résultats (dossier `donnees`) sont conservés.

Fichiers : `windows/` (scripts et notice `LISEZ-MOI.txt`), `.github/workflows/windows.yml` (fabrication,
essai automatique sur un Windows, publication).

Pour publier de nouveaux exercices chez votre ami : `git push` sur `main`, c'est tout.

## Organisation

```
compose.yaml, docker/           environnement Docker
routes/web.php                  les adresses
app/Http/Controllers/           profils, exercices, enregistrement des résultats, suivi
app/Models/                     Profile, Attempt (un exercice terminé)
database/database.sqlite        les données (à sauvegarder !)
resources/js/content/           ← LE CONTENU des exercices, par matière
resources/js/components/        moteur : Player (déroulé), questions (choix, ordre, dizaines)
resources/js/Pages/             écrans : Qui joue ?, Accueil, Matière, Exercice, Suivi
resources/css/app.css           apparence
```

## Ajouter du contenu

Tout se trouve dans de simples listes en haut des fichiers `resources/js/content/…` :

- **Français** (`francais.tsx`) : `MOTS` (syllabes), `NOMS` (déterminants), `SONS` / `IMAGES_SONS`, `DICTEE` (mots à écrire au clavier), `LECTURES`, `RIMES`, `PHRASES`, `PHRASES_ORDRE`
- **Arabe** (`arabe.tsx`) : `LETTRES`, `MOTS` (avec leurs syllabes `syl` et leur genre `g`), `CONSIGNES`, `THEMES_AR`, `LECTURES_AR`. Les formes des lettres (début, milieu, fin) sont calculées automatiquement par `resources/js/lib/arabic.ts`
- **Anglais** (`anglais.tsx`) : `THEMES` (un thème = un exercice), `COLOURED`, `DIALOGUES`, `SENTENCES`
- **Jours, mois, hier / aujourd'hui / demain** (`calendar.tsx`) : exercices communs aux 3 langues ; les mots et les phrases de chaque langue sont en bas de `francais.tsx`, `anglais.ts` et `arabe.tsx`
- **Maths** (`maths.tsx`) : les nombres sont tirés automatiquement (additions, soustractions, dizaines, décomposer, plusieurs additions, centaines). Les histoires des problèmes sont dans `MODELES`, les objets à acheter dans `ACHATS`. Billets et pièces : `resources/js/components/Money.tsx`

Chaque partie tire de nouvelles questions au hasard dans ces listes.
- **Coran** (`coran.ts`) : la liste `SOURATES` (nom en arabe, identifiant de la vidéo YouTube).
  Le lecteur verrouillé (pas de clic vers YouTube, pas de vidéo suivante) est dans `resources/js/components/LockedVideo.tsx`.
  Le quiz « Quelle sourate ? » fait écouter des versets (récitation de Mishary Al-Afasy, fichiers MP3 publics
  d'everyayah.com, quran.com en secours) : il suffit d'indiquer le nombre de versets (`versets`) de chaque sourate.

## Défi du jour

Bouton ⭐ sur l'accueil : 8 questions, 2 par matière, tirées de tous les exercices.
Il ramène en priorité ce qui est « à revoir » dans **toutes** les matières.
L'accueil affiche « ✅ Fait aujourd'hui » une fois le défi terminé. Code : `resources/js/content/index.ts` (`DEFI`).

## Badges et série de jours

Bouton 🏅 sur l'accueil : 16 badges à collectionner (exercices faits, 3 étoiles, défis plusieurs jours
de suite, sourates écoutées…). La liste est dans `resources/js/lib/badges.ts`, les chiffres sont
calculés par `app/Support/ProfileStats.php`. La série de défis du jour (« 🔥 3 jours de suite »)
s'affiche sur l'accueil.

## Révisions automatiques

Chaque réponse est enregistrée. Un élément raté (une lettre, une syllabe, un calcul…)
devient **« à revoir »** : il revient dans les parties suivantes (jusqu'à 4 questions sur 10,
avec l'étiquette « 🔁 On révise ») jusqu'à ce qu'il soit réussi **2 fois de suite du premier coup**.

- Règle côté serveur : `app/Support/ReviewQueue.php` (`MASTERY_STREAK = 2`)
- Mélange dans la partie : `resources/js/lib/review.ts` (`REVIEW_SHARE = 0.4`)
- Pour un nouvel exercice, ajoutez `makeFor(id)` qui recrée la question d'un élément précis.
