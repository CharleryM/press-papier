import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';

const PREVIEW_MAX_LENGTH = 160;

/**
 * Produit un aperçu court et lisible d'un texte copié. Le texte intégral reste
 * conservé dans l'historique ; seule cette représentation est tronquée.
 *
 * @param {string} text
 * @param {number} [maxLength]
 * @returns {string}
 */
export function makePreview(text, maxLength = PREVIEW_MAX_LENGTH) {
    const normalized = text.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength)
        return normalized;

    return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

/**
 * Section « Presse-papiers » ajoutée dans la zone calendarArea du menu de
 * l'horloge.
 */
export class ClipboardSection {
    /**
     * @param {object} options
     * @param {(text: string) => void} options.onSelect
     * @param {() => void} options.onClear
     */
    constructor({onSelect, onClear}) {
        this._onSelect = onSelect;
        this._onClear = onClear;

        this.actor = new St.BoxLayout({
            style_class: 'press-papier-section',
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: false,
            y_expand: false,
            y_align: Clutter.ActorAlign.START,
            visible: true,
        });

        this._header = new St.Label({
            style_class: 'press-papier-header',
            text: 'Presse-papiers',
            x_align: Clutter.ActorAlign.START,
        });
        this.actor.add_child(this._header);

        this._list = new St.BoxLayout({
            style_class: 'press-papier-list',
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
        });

        this._scrollView = new St.ScrollView({
            style_class: 'press-papier-scroll',
            hscrollbar_policy: St.PolicyType.NEVER,
            vscrollbar_policy: St.PolicyType.AUTOMATIC,
            overlay_scrollbars: true,
            x_expand: true,
            child: this._list,
        });
        this.actor.add_child(this._scrollView);

        this._clearButton = new St.Button({
            style_class: 'press-papier-clear-button button',
            label: 'Effacer',
            accessible_name: 'Effacer l\'historique',
            can_focus: true,
            x_expand: true,
            x_align: Clutter.ActorAlign.START,
        });
        this._clearButton.connect('clicked', () => this._onClear());
        this.actor.add_child(this._clearButton);
    }

    /**
     * Reconstruit entièrement la liste affichée.
     *
     * @param {string[]} entries Entrées de la plus récente à la plus ancienne.
     */
    rebuild(entries) {
        this._list.destroy_all_children();

        for (const text of entries) {
            const label = new St.Label({
                style_class: 'press-papier-entry-label',
                text: makePreview(text),
                x_expand: true,
                x_align: Clutter.ActorAlign.START,
            });
            label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
            label.clutter_text.single_line_mode = true;

            const button = new St.Button({
                style_class: 'press-papier-entry',
                can_focus: true,
                x_expand: true,
                reactive: true,
                child: label,
            });
            button.connect('clicked', () => this._onSelect(text));
            this._list.add_child(button);
        }

        // Liste vide : seul l'en-tête reste affiché, sans message particulier
        // ni bouton d'effacement.
        const hasEntries = entries.length > 0;
        this._scrollView.visible = hasEntries;
        this._clearButton.visible = hasEntries;
    }

    destroy() {
        this._onSelect = null;
        this._onClear = null;

        const parent = this.actor.get_parent();
        if (parent)
            parent.remove_child(this.actor);

        this.actor.destroy();
        this.actor = null;
        this._header = null;
        this._list = null;
        this._scrollView = null;
        this._clearButton = null;
    }
}
