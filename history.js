/**
 * Logique pure de l'historique du presse-papiers.
 *
 * Ce module ne dépend ni de GNOME Shell ni de GJS : il peut être testé
 * directement avec Node.js ou GJS.
 */

export const DEFAULT_MAX_ENTRIES = 200;

function normalizeMaxEntries(maxEntries) {
    return Number.isInteger(maxEntries) && maxEntries > 0
        ? maxEntries
        : DEFAULT_MAX_ENTRIES;
}

/**
 * Historique du presse-papiers, du plus récent au plus ancien.
 */
export class History {
    /**
     * @param {object} [options]
     * @param {number} [options.maxEntries] Taille maximale de l'historique.
     * @param {string[]} [options.entries] Entrées initiales, de la plus récente à la plus ancienne.
     */
    constructor({maxEntries = DEFAULT_MAX_ENTRIES, entries = []} = {}) {
        this._maxEntries = normalizeMaxEntries(maxEntries);
        this._entries = [];

        if (Array.isArray(entries)) {
            for (const entry of entries) {
                if (typeof entry !== 'string' || entry.trim() === '')
                    continue;
                if (this._entries.includes(entry))
                    continue;

                this._entries.push(entry);
                if (this._entries.length >= this._maxEntries)
                    break;
            }
        }
    }

    /** @returns {string[]} Copie des entrées, de la plus récente à la plus ancienne. */
    get entries() {
        return [...this._entries];
    }

    get length() {
        return this._entries.length;
    }

    get maxEntries() {
        return this._maxEntries;
    }

    get isEmpty() {
        return this._entries.length === 0;
    }

    /**
     * Ajoute un texte en tête d'historique. Si le texte est déjà présent, il est
     * déplacé en tête (dédoublonnage). Les textes vides ou composés uniquement
     * d'espaces sont ignorés.
     *
     * @param {string} text
     * @returns {boolean} Vrai si l'historique a changé.
     */
    add(text) {
        if (typeof text !== 'string' || text.trim() === '')
            return false;

        const index = this._entries.indexOf(text);
        if (index === 0)
            return false;

        if (index > 0)
            this._entries.splice(index, 1);

        this._entries.unshift(text);

        if (this._entries.length > this._maxEntries)
            this._entries.length = this._maxEntries;

        return true;
    }

    /**
     * Remonte une entrée existante en tête d'historique.
     *
     * @param {string} text
     * @returns {boolean} Vrai si l'historique a changé.
     */
    promote(text) {
        return this.add(text);
    }

    clear() {
        if (this._entries.length === 0)
            return false;

        this._entries = [];
        return true;
    }

    /** @returns {{version: number, entries: string[]}} */
    toJSON() {
        return {
            version: 1,
            entries: [...this._entries],
        };
    }

    /** @returns {string} */
    serialize() {
        return JSON.stringify(this.toJSON(), null, 2);
    }

    /**
     * Reconstruit un historique depuis le contenu JSON d'un fichier.
     * Un contenu absent, corrompu ou inattendu donne un historique vide.
     *
     * @param {string|Uint8Array|null|undefined} raw
     * @param {number} [maxEntries]
     * @returns {History}
     */
    static fromJSON(raw, maxEntries = DEFAULT_MAX_ENTRIES) {
        if (raw === null || raw === undefined)
            return new History({maxEntries});

        let data;
        try {
            const text = typeof raw === 'string'
                ? raw
                : new TextDecoder('utf-8').decode(raw);
            data = JSON.parse(text);
        } catch {
            return new History({maxEntries});
        }

        let entries;
        if (Array.isArray(data))
            entries = data;
        else if (data && typeof data === 'object' && Array.isArray(data.entries))
            entries = data.entries;

        return new History({maxEntries, entries});
    }
}
