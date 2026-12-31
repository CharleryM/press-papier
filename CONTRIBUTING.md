# Contribuer à Press Papier

Merci de l'intérêt porté au projet ! Les propositions d'amélioration, rapports de bugs et
contributions au code sont bienvenus.

## Signaler une idée ou un bug

Ouvrir une *issue* sur GitHub :

- **Demande de fonctionnalité** : décrire le besoin, le comportement attendu et, si possible, une
  proposition d'interface ou de fonctionnement. Préciser que la demande concerne la version GNOME 50
  / Ubuntu 26.04 / Wayland si c'est lié.
- **Bug** : indiquer la version d'Ubuntu, de GNOME Shell, de l'extension, la manipulation effectuée,
  le comportement observé et le comportement attendu. Ajouter les journaux utiles si possible :

  ```sh
  journalctl --user -b /usr/bin/gnome-shell
  ```

Avant d'ouvrir une *issue*, vérifier qu'une demande identique n'existe pas déjà.

## Proposer une modification

1. Créer une *fork* du dépôt.
2. Créer une branche dédiée depuis `main` :

   ```sh
   git switch -c ma-modification
   ```

3. Modifier le code ou la documentation.
4. Lancer les tests :

   ```sh
   npm test
   ```

5. Vérifier que le paquet se construit :

   ```sh
   npm run pack
   ```

6. Tester l'extension dans un GNOME Shell imbriqué ou après redémarrage de la machine (Wayland ne
   recharge pas le code à chaud).
7. Ouvrir une *pull request* vers `main` en expliquant le problème résolu et les changements
   effectués.

## Conventions de code

- Langue du projet : français pour la documentation, les commentaires et les messages destinés à
  l'utilisateur.
- Code en JavaScript/GJS, en modules ES, sans étape de compilation.
- Garder la logique d'historique pure dans `history.js` et l'interface dans `clipboardSection.js`.
- Ne pas modifier le raccourci `Super+V` ni le réglage `org.gnome.shell.keybindings`.
- Ne pas laisser de ressources non libérées à la désactivation de l'extension (timers, signaux,
  widgets).
- Ajouter ou adapter les tests dans `tests/` pour toute modification de la logique d'historique.
- Respecter le style existant et rester courtois dans les échanges.

## Licence des contributions

Les contributions sont intégrées au projet sous la licence GPL-2.0-or-later, c'est-à-dire la même
licence que le reste du dépôt. En proposant une *pull request*, la personne contributrice accepte que
sa contribution soit publiée sous cette licence.
