# Press Papier

Extension GNOME Shell qui ajoute une section « Presse-papiers » dans le menu de l'horloge de GNOME.

Le menu s'ouvre avec `Super+V` (raccourci GNOME `toggle-message-tray`, non modifié) ou par un clic
sur l'horloge. La section se place à gauche des notifications ; un clic sur une entrée remet le texte
dans le presse-papiers, la remonte en tête d'historique puis ferme le menu. Il reste à faire
`Ctrl+V` soi-même dans l'application cible.

## Télécharger le module

[**Télécharger Press Papier**](https://github.com/CharleryM/press-papier/releases/latest/download/press-papier.shell-extension.zip)

Le lien télécharge le paquet `press-papier.shell-extension.zip` depuis la dernière version publiée.

## Installation

Environnement requis : Ubuntu 26.04 LTS, GNOME Shell 50.1, session Wayland.

1. Télécharger le paquet avec le lien ci-dessus (ou utiliser la commande Directe à l'étape 2).
2. Dans un terminal, installer le paquet :

   ```sh
   gnome-extensions install --force ~/Téléchargements/press-papier.shell-extension.zip
   ```

   Si le fichier a été téléchargé ailleurs, adapter le chemin. Commande tout-en-un qui télécharge
   et installe directement :

   ```sh
   curl -fL -o /tmp/press-papier.shell-extension.zip https://github.com/CharleryM/press-papier/releases/latest/download/press-papier.shell-extension.zip && gnome-extensions install --force /tmp/press-papier.shell-extension.zip
   ```

3. Redémarrer la machine (nécessaire sous Wayland pour que GNOME Shell découvre la nouvelle
   extension).
4. Après le redémarrage et la reconnexion, activer l'extension dans l'application **Extensions**
   de GNOME, ou avec la commande :

   ```sh
   gnome-extensions enable press-papier@malcolm
   ```

5. Appuyer sur `Super+V` pour ouvrir le menu de l'horloge et utiliser la section « Presse-papiers ».

Pour vérifier l'état de l'extension :

```sh
gnome-extensions info press-papier@malcolm
```

L'état affiché doit être `ACTIVE`.

Pour désactiver l'extension :

```sh
gnome-extensions disable press-papier@malcolm
```

## Fonctionnement

- Capture du presse-papiers (`CLIPBOARD` uniquement, texte uniquement) par interrogation toutes les
  500 ms environ.
- Historique dédoublonné de 200 entrées maximum, du plus récent au plus ancien.
- Sauvegarde dans `~/.local/share/press-papier/history.json` (dossier en 0700, fichier en 0600),
  différée d'environ 1 seconde et vidée à la désactivation.
- Liste reconstruite à chaque ouverture du menu ; aucun rafraîchissement en direct menu ouvert.
- Bouton « Effacer » pour vider l'historique (masqué quand la liste est vide).
- Liste vide : seul l'en-tête « Presse-papiers » est affiché, sans message particulier.

## Développement

Copier les sources de l'extension dans le dossier des extensions utilisateur :

```sh
mkdir -p ~/.local/share/gnome-shell/extensions/press-papier@malcolm
cp metadata.json extension.js history.js clipboardSection.js stylesheet.css \
  ~/.local/share/gnome-shell/extensions/press-papier@malcolm/
```

Puis redémarrer la machine et activer l'extension comme indiqué plus haut.

Pour construire le paquet localement :

```sh
npm run pack
```

Le paquet est créé dans `dist/`.

## Tests

Les tests de la logique d'historique se lancent sans GNOME :

```sh
npm test
```

## Contribuer

Les idées d'amélioration, rapports de bugs et *pull requests* sont bienvenus. Voir
[`CONTRIBUTING.md`](CONTRIBUTING.md) pour les étapes à suivre et les conventions du projet.

## Structure

- `metadata.json` : métadonnées de l'extension.
- `extension.js` : cycle de vie, capture du presse-papiers, persistance.
- `history.js` : logique pure de l'historique.
- `clipboardSection.js` : section visuelle insérée dans le menu de l'horloge.
- `stylesheet.css` : style de la section.
- `tests/` : tests de la logique d'historique.
- `CONTRIBUTING.md` : guide de contribution.
- `.github/` : modèles d'*issues* et de *pull requests*.
- `docs/decisions-techniques.md` : décisions et spécification technique.

## Licence

GPL-2.0-or-later. Voir `LICENSE`.
