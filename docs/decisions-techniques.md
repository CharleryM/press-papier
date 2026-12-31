# Décisions techniques — Press Papier

Ce document est la référence technique du projet Press Papier : contexte, décisions arrêtées,
fonctionnement prévu et plan de réalisation de l'extension GNOME Shell. Le fichier `AGENTS.md`
(racine du dépôt) sert uniquement à configurer les agents qui travaillent sur le projet.

## 1. Contexte technique

- **But** : un gestionnaire de presse-papiers pour Ubuntu / GNOME, façon `Win+V` de Windows.
- **Idée retenue** : ne PAS faire de pop-up séparée ni de raccourci maison. On ajoute une section
  « Presse-papiers » **dans le menu de l'horloge existant**, celui qui s'ouvre déjà avec `Super+V`.
- **Environnement cible** : Ubuntu 26.04 LTS, GNOME Shell 50.1, session Wayland.
  - Sur GNOME 50, `org.gnome.shell.keybindings` / `toggle-message-tray` vaut par défaut
    `['<Super>v', '<Super>m']` : `Super+V` ouvre le menu de l'horloge (notifications + calendrier).
  - L'extension **ne touche ni à ce raccourci ni à ce réglage système**. GNOME continue d'ouvrir son
    menu ; l'extension s'y insère.
- **Pourquoi une extension GNOME Shell** : sous Wayland, une application normale ne peut ni surveiller
  le presse-papiers en continu ni capter un raccourci global. Seule une extension (JavaScript/GJS)
  tourne dans le processus du compositeur (`gnome-shell`) et a accès à `St.Clipboard` et au menu de
  l'horloge.
- **Uuid proposé** : `press-papier@malcolm`.

## 2. Distribution prévue

- Dépôt GitHub = sources.
- Le paquet installable est un zip produit avec `gnome-extensions pack`, joint aux Releases GitHub
  (URL stable `https://github.com/<compte>/<repo>/releases/latest/download/<fichier>.shell-extension.zip`),
  et éventuellement uploadé sur extensions.gnome.org.

## 3. Décisions validées par l'utilisateur

1. **Emplacement dans le menu** : nouvelle section placée **à gauche de la colonne des notifications**
   (donc une nouvelle colonne à gauche dans la zone `calendarArea` du menu de l'horloge).
2. **Sélection d'une entrée** : clic → le texte est remis dans le presse-papiers, l'entrée remonte en
   tête d'historique, puis **tout le menu de l'horloge se ferme**. L'utilisateur fait `Ctrl+V`
   lui-même (pas de collage automatique en V1).
3. **Liste vide** : la liste est simplement vide, **sans message** du type « Historique vide ».
4. **Pas de pop-up séparée, pas de raccourci propre** : `Super+V` reste celui de GNOME.
5. **V1** : texte uniquement, presse-papiers `CLIPBOARD` uniquement (pas la sélection primaire souris).
6. **Raccourci `Super+V`** : c'est le raccourci de GNOME (`toggle-message-tray`) qui ouvre le menu de
   l'horloge contenant notre section ; l'extension ne le modifie pas et n'enregistre aucun autre
   raccourci. À mentionner dans le README comme moyen d'ouverture.

## 4. Valeurs par défaut proposées (à confirmer)

- 5 ou 6 lignes visibles avant défilement.
- 200 entrées maximum dans l'historique.
- En-tête « Presse-papiers » conservé même quand la liste est vide.

### À définir plus tard

- **Visualisation du texte copié** : format d'affichage des entrées dans la liste (aperçu sur une ou
  plusieurs lignes, troncature, date/heure, style…). Rien n'est arrêté pour l'instant.

## 5. Fonctionnement prévu

### a) Capture du presse-papiers

- Pas de signal « le presse-papiers a changé » sous GNOME/Wayland → **interrogation périodique** via
  `St.Clipboard` (~500 ms, asynchrone, sans chevauchement de requêtes).
- Comparaison avec le dernier texte connu ; texte non vide et nouveau → ajout en tête d'historique.
- Le texte remis par notre propre sélection est marqué comme « déjà connu » pour ne pas être recapturé.

### b) Historique (logique pure, testable sans GNOME)

- Du plus récent au plus ancien, **dédoublonné** : recopier un texte déjà présent le remonte en tête.
- Taille maximale (200 par défaut) ; au-delà, les plus anciennes entrées sont supprimées.
- Opérations : ajouter, promouvoir, tronquer, sérialiser. Textes vides / espaces ignorés.
- Le texte intégral est conservé ; seul l'affichage est tronqué.

### c) Persistance

- Fichier `~/.local/share/press-papier/history.json` (dossier créé au besoin, permissions 0700).
- Sauvegarde différée (~1 s après le dernier changement), vidage à la désactivation.
- Rechargé au démarrage ; fichier absent ou corrompu → historique vide, sans plantage.

### d) Insertion dans le menu de l'horloge

- Le menu s'ouvre par `Super+V` (raccourci GNOME `toggle-message-tray`, non modifié) ou par clic sur
  l'horloge.
- Au chargement : localiser `Main.panel.statusArea.dateMenu` ; la zone `calendarArea` (hbox) contient
  aujourd'hui la colonne notifications puis la colonne calendrier. **Insérer notre section en premier
  enfant** (à gauche des notifications).
- Les sections natives ne sont pas modifiées ; le widget est retiré proprement à la désactivation.
- Si la structure interne attendue est absente (autre version de GNOME), échouer proprement avec un
  message clair plutôt que de casser le menu.

### e) La section « Presse-papiers »

- Carte dans le style GNOME (titre, fond, coins arrondis) : en-tête + liste défilante.
- Affichage des entrées : **à définir plus tard** (voir §4). Le texte intégral est conservé dans
  l'historique ; seul l'affichage sera tronqué.
- Liste vide → rien d'autre que l'en-tête (pas de placeholder).
- **Clic sur une ligne** : copie du texte complet dans le presse-papiers, entrée remontée en tête,
  sauvegarde programmée, puis fermeture complète du menu de l'horloge.
- Liste reconstruite à chaque ouverture du menu ; pas de rafraîchissement en direct menu ouvert.

### f) Cycle de vie

- `enable()` : charger réglages/historique → créer la section → l'insérer dans le menu → démarrer
  l'interrogation périodique.
- `disable()` : arrêter l'interrogation → sauvegarder → retirer la section → tout libérer.
- Tout doit être réversible ; sous Wayland, une mise à jour du code nécessite une reconnexion de
  session (ou un shell imbriqué pour tester).

## 6. Structure de fichiers prévue

```
press-papier/
├── AGENTS.md              # configuration des agents (ce fichier n'est pas la doc technique)
├── docs/
│   └── decisions-techniques.md  # ce document
├── metadata.json          # uuid, name, description, shell-version: ["50"], version, settings-schema
├── extension.js           # point d'entrée : cycle de vie, capture, persistance
├── history.js             # logique d'historique pure (testable hors GNOME)
├── clipboardSection.js    # section visuelle ajoutée au menu de l'horloge
├── stylesheet.css         # style de la section, aligné sur le thème GNOME
├── schemas/…gschema.xml   # (optionnel) taille max de l'historique
├── README.md, LICENSE     # licence conseillée : GPL-2.0-or-later ou GPL-3.0
└── tests/…                # tests de la logique d'historique
```

La logique d'historique ne dépend pas de GNOME ; l'interface et l'accès au Shell restent séparés.

## 7. Étapes de réalisation (non commencées)

1. **Squelette** : extension minimale qui se charge / se décharge.
2. **Historique + capture** : enregistrer les copies dans le JSON, sans interface.
3. **Section passive** : insérer la carte à gauche des notifications (titre + liste défilante).
4. **Interactions** : clic → copie, fermeture du menu, remontée en tête, rafraîchissement à
   l'ouverture.
5. **Finitions** : style, aperçus longs, textes vides, robustesse (structure du menu inattendue,
   fichier corrompu).
6. **Plus tard** : zip `gnome-extensions pack` + Release GitHub (+ éventuellement
   extensions.gnome.org), réglages, collage automatique, images, recherche.

## 8. Contraintes et pièges connus

- Les API internes de GNOME Shell (dont la structure du menu de l'horloge) ne sont pas stables :
  cibler `shell-version: ["50"]` et vérifier la structure au chargement.
- Ne pas modifier `org.gnome.shell.keybindings` (`toggle-message-tray`) : `Super+V` doit rester le
  raccourci de GNOME.
- Polling ~500 ms : pas de boucle bloquante, callback asynchrone unique à la fois.
- Wayland : pas de rechargement à chaud du code de l'extension dans la session ; tester dans un shell
  imbriqué ou après reconnexion.
- Ne pas laisser de résidus : section retirée, timers supprimés, sauvegarde vidée à la désactivation.

## 9. Hors périmètre V1

Collage automatique, images, recherche/filtre, épinglage/favoris, interface de préférences, support
d'autres versions de GNOME ou de X11, publication sur extensions.gnome.org.

## 10. Évolution envisageable — module macOS

Un **module macOS séparé** est envisageable plus tard (hors V1). Ce serait un projet distinct, pas une
variante du code de l'extension :

- **Pourquoi séparé** : sous GNOME/Wayland, la capture continue du presse-papiers et le raccourci
  `Super+V` ne sont possibles que dans une extension GNOME Shell. Un module macOS (appli Tauri/Rust
  ou native, barre de menus, `NSPasteboard`, raccourci global) est donc une autre implémentation.
- **Ce qui peut être partagé** : uniquement la **spécification** — format du fichier d'historique,
  règles de dédoublonnage / limite / textes vides, comportement au clic, valeurs par défaut — et la
  mécanique de dépôt (README avec liens par OS, un asset par plateforme dans les Releases).
- **Organisation** : dossier `macos/` dans le même dépôt ou dépôt dédié, à décider le moment venu.
  Une piste d'UX évoquée serait un bouton dans la barre du bas ouvrant un panneau (valable sur les
  deux OS), ce qui impliquerait côté Ubuntu une extension GNOME modifiée ; non retenue pour la V1,
  qui reste la section dans le menu de l'horloge.
- Rien n'est engagé : aucun dossier, fichier ou code macOS n'est créé tant que l'utilisateur ne le
  demande pas.
