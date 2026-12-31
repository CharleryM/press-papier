# Press Papier

Extension GNOME Shell qui ajoute un historique du presse-papiers dans le menu de l'horloge de
GNOME, à la manière de `Win+V` sous Windows.

L'extension s'intègre au menu existant sans créer de fenêtre séparée ni de raccourci supplémentaire.
Le menu s'ouvre avec `Super+V`, raccourci natif de GNOME (`toggle-message-tray`), ou par un clic sur
l'horloge. Une nouvelle section « Presse-papiers » apparaît à gauche des notifications.

## Télécharger le module

[**Télécharger Press Papier**](https://github.com/CharleryM/press-papier/releases/latest/download/press-papier.shell-extension.zip)

Le lien télécharge le bundle `press-papier.shell-extension.zip` depuis la dernière version publiée.
Les sources sont disponibles dans le dépôt [CharleryM/press-papier](https://github.com/CharleryM/press-papier).

## Installation

Environnement cible : Ubuntu 26.04 LTS, GNOME Shell 50.1, session Wayland.

1. Télécharger le bundle avec le lien ci-dessus.
2. Dans un terminal, installer le bundle :

   ```sh
   gnome-extensions install --force ~/Téléchargements/press-papier.shell-extension.zip
   ```

   Si le fichier a été téléchargé ailleurs, adapter le chemin. Commande tout-en-un qui télécharge et
   installe directement le bundle :

   ```sh
   curl -fL -o /tmp/press-papier.shell-extension.zip https://github.com/CharleryM/press-papier/releases/latest/download/press-papier.shell-extension.zip && gnome-extensions install --force /tmp/press-papier.shell-extension.zip
   ```

3. Redémarrer la machine : sous Wayland, GNOME Shell doit redémarrer pour découvrir une nouvelle
   extension.
4. Après le redémarrage et la reconnexion, activer l'extension dans l'application **Extensions** de
   GNOME, ou avec la commande :

   ```sh
   gnome-extensions enable press-papier@malcolm
   ```

5. Appuyer sur `Super+V` pour ouvrir le menu de l'horloge et utiliser la section « Presse-papiers ».

Vérifier l'état de l'extension :

```sh
gnome-extensions info press-papier@malcolm
```

L'état affiché doit être `ACTIVE`.

Désactiver l'extension :

```sh
gnome-extensions disable press-papier@malcolm
```

## Utilisation et fonctionnement

### Choix d'intégration

- Le menu reste celui de GNOME : l'extension ne crée ni pop-up séparée ni raccourci supplémentaire.
- L'extension ne modifie ni `Super+V` ni le réglage `org.gnome.shell.keybindings` ; GNOME continue
  d'ouvrir son menu et l'extension s'y insère.
- La section est placée à gauche de la colonne des notifications, dans la zone `calendarArea` du
  menu de l'horloge.
- Un clic sur une entrée remet le texte complet dans le presse-papiers, remonte l'entrée en tête
  d'historique, programme la sauvegarde puis ferme tout le menu de l'horloge. L'utilisateur fait
  ensuite `Ctrl+V` lui-même dans l'application cible.
- La version actuelle gère uniquement le texte et le presse-papiers `CLIPBOARD` (pas la sélection
  primaire de la souris).
- Une liste vide affiche seulement l'en-tête « Presse-papiers », sans message particulier.
- Un bouton « Effacer » vide l'historique ; il est masqué quand la liste est vide et le menu reste
  ouvert après l'effacement.

### Contexte technique

- **Environnement cible** : Ubuntu 26.04 LTS, GNOME Shell 50.1, session Wayland.
- **Pourquoi une extension GNOME Shell** : sous Wayland, une application normale ne peut ni
  surveiller le presse-papiers en continu ni capter un raccourci global. Seule une extension en
  JavaScript/GJS, exécutée dans le processus du compositeur `gnome-shell`, a accès à `St.Clipboard`
  et au menu de l'horloge.
- **Identifiant de l'extension** : `press-papier@malcolm`.

### Capture du presse-papiers

- Sous GNOME/Wayland, il n'existe pas de signal fiable de changement du presse-papiers :
  l'extension interroge donc `St.Clipboard` toutes les 500 ms environ, de façon asynchrone et sans
  chevauchement de requêtes.
- Le texte lu est comparé au dernier texte connu. Un texte non vide et nouveau est ajouté en tête
  d'historique.
- Le texte remis par la sélection d'une entrée est marqué comme déjà connu pour ne pas être
  recapturé.

### Historique

- Les entrées vont de la plus récente à la plus ancienne et sont dédoublonnées : recopier un texte
  déjà présent le remonte en tête.
- L'historique est limité à 200 entrées ; au-delà, les plus anciennes sont supprimées.
- Les textes vides ou composés uniquement d'espaces sont ignorés.
- Le texte intégral est conservé ; seul son affichage est tronqué.
- La logique d'historique est pure et testable sans GNOME ; elle est séparée de l'interface et de
  l'accès au Shell.

### Persistance

- L'historique est enregistré dans `~/.local/share/press-papier/history.json`.
- Le dossier est créé au besoin avec les permissions `0700` et le fichier est écrit avec les
  permissions `0600`.
- La sauvegarde est différée d'environ 1 seconde après le dernier changement et vidée à la
  désactivation de l'extension.
- L'historique est rechargé au démarrage. Si le fichier est absent ou corrompu, l'historique est
  simplement vide, sans plantage.

### Section « Presse-papiers »

- La section est une carte dans le style GNOME : en-tête et liste défilante.
- Chaque entrée affiche un aperçu sur une seule ligne, avec les espaces normalisés et le texte
  tronqué si nécessaire ; le texte intégral reste conservé dans l'historique.
- La liste est reconstruite à chaque ouverture du menu ; il n'y a pas de rafraîchissement en direct
  pendant que le menu est ouvert.
- À la désactivation, la section est retirée proprement et les signaux, minuteurs et widgets sont
  libérés.
- Si la structure attendue du menu de l'horloge est absente sur une autre version de GNOME,
  l'extension échoue proprement avec un message clair dans les journaux plutôt que de casser le menu.

## Distribution

- Le dépôt GitHub contient les sources de l'extension.
- Le bundle installable est un zip produit avec `gnome-extensions pack` et joint aux releases GitHub.
- Un workflow GitHub Actions publie automatiquement une release et son bundle lorsqu'un tag `v*` est
  poussé : les tests sont lancés, le bundle est construit puis attaché à la release.
- Le lien de téléchargement stable est :
  `https://github.com/CharleryM/press-papier/releases/latest/download/press-papier.shell-extension.zip`.
- L'extension pourra éventuellement être proposée sur extensions.gnome.org.

## Structure du projet

```
press-papier/
├── .github/                    # workflow de release et modèles GitHub
├── clipboardSection.js         # section visuelle ajoutée au menu de l'horloge
├── CONTRIBUTING.md             # guide de contribution
├── extension.js                # cycle de vie, capture du presse-papiers, persistance
├── history.js                  # logique pure de l'historique (testable hors GNOME)
├── LICENSE                     # licence GPL-2.0-or-later
├── metadata.json               # métadonnées de l'extension
├── package.json                # scripts de test et de construction du bundle
├── README.md                   # cette documentation
├── stylesheet.css              # style de la section, aligné sur le thème GNOME
└── tests/
    └── history.test.mjs        # tests de la logique d'historique
```

La logique d'historique ne dépend pas de GNOME ; l'interface et l'accès au Shell restent séparés.
Le dossier `dist/`, généré lors de la construction du bundle, n'est pas versionné.

## Développement et tests

Pour travailler directement sur les sources, copier les fichiers de l'extension dans le dossier des
extensions utilisateur :

```sh
mkdir -p ~/.local/share/gnome-shell/extensions/press-papier@malcolm
cp metadata.json extension.js history.js clipboardSection.js stylesheet.css \
  ~/.local/share/gnome-shell/extensions/press-papier@malcolm/
```

Redémarrer ensuite la machine et activer l'extension comme indiqué dans la section Installation.

Lancer les tests de la logique d'historique, sans GNOME :

```sh
npm test
```

Construire le bundle localement :

```sh
npm run pack
```

Le bundle est créé dans `dist/`.

## Contribuer

Les idées d'amélioration, rapports de bugs et *pull requests* sont bienvenus. Voir
[`CONTRIBUTING.md`](CONTRIBUTING.md) pour les étapes à suivre et les conventions du projet.

## Évolution envisageable : module macOS

Un module macOS séparé est envisageable plus tard. Ce serait un projet distinct, pas une variante
du code de l'extension GNOME :

- **Pourquoi un projet séparé** : sous GNOME/Wayland, la capture continue du presse-papiers et le
  raccourci `Super+V` ne sont possibles que dans une extension GNOME Shell. Un module macOS (par
  exemple une application Tauri/Rust ou native, avec barre de menus, `NSPasteboard` et raccourci
  global) serait donc une autre implémentation.
- **Ce qui pourrait être partagé** : uniquement la spécification — format du fichier d'historique,
  règles de dédoublonnage, limite et textes vides, comportement au clic et valeurs par défaut — ainsi
  que la mécanique de dépôt (README avec liens par système d'exploitation, un fichier par plateforme
  dans les releases).
- **Organisation** : dossier `macos/` dans le même dépôt ou dépôt dédié, à décider le moment venu.
  Une piste évoquée serait un bouton dans la barre du bas ouvrant un panneau commun aux deux
  systèmes ; elle impliquerait de modifier l'extension GNOME et n'est pas retenue pour la version
  actuelle, qui reste une section dans le menu de l'horloge.
- Aucun dossier, fichier ou code macOS n'est créé tant que l'utilisateur ne le demande pas.

## Licence

GPL-2.0-or-later. Voir [`LICENSE`](LICENSE).
