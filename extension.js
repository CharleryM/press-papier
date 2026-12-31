import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import St from 'gi://St';

import * as BoxPointer from 'resource:///org/gnome/shell/ui/boxpointer.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {ClipboardSection} from './clipboardSection.js';
import {DEFAULT_MAX_ENTRIES, History} from './history.js';

const POLL_INTERVAL_MS = 500;
const SAVE_DELAY_MS = 1000;
const DATA_DIR_NAME = 'press-papier';
const HISTORY_FILE_NAME = 'history.json';

/**
 * Cherche récursivement un acteur par son nom.
 *
 * @param {Clutter.Actor|null} actor
 * @param {string} name
 * @returns {Clutter.Actor|null}
 */
function findActorByName(actor, name) {
    if (!actor)
        return null;

    if (actor.get_name?.() === name)
        return actor;

    for (const child of actor.get_children?.() ?? []) {
        const found = findActorByName(child, name);
        if (found)
            return found;
    }

    return null;
}

export default class PressPapierExtension extends Extension {
    enable() {
        this._enabled = true;
        this._clipboard = St.Clipboard.get_default();
        this._clipboardGeneration = (this._clipboardGeneration ?? 0) + 1;
        this._pollPending = false;
        this._lastClipboardText = null;
        this._pollId = 0;
        this._saveId = 0;
        this._menuOpenId = 0;
        this._dateMenu = null;
        this._section = null;

        this._dataDir = GLib.build_filenamev([
            GLib.get_user_data_dir(),
            DATA_DIR_NAME,
        ]);
        this._historyFile = GLib.build_filenamev([
            this._dataDir,
            HISTORY_FILE_NAME,
        ]);

        this._history = this._loadHistory();

        if (!this._insertSection()) {
            // La capture et la sauvegarde restent actives même si l'interface
            // n'a pas pu être insérée.
            this._section = null;
        }

        this._startPolling();
    }

    disable() {
        this._enabled = false;
        this._clipboardGeneration = (this._clipboardGeneration ?? 0) + 1;

        if (this._pollId) {
            GLib.source_remove(this._pollId);
            this._pollId = 0;
        }

        if (this._saveId) {
            GLib.source_remove(this._saveId);
            this._saveId = 0;
        }

        this._saveNow();

        if (this._menuOpenId && this._dateMenu) {
            this._dateMenu.menu.disconnect(this._menuOpenId);
            this._menuOpenId = 0;
        }

        if (this._section) {
            this._section.destroy();
            this._section = null;
        }

        this._dateMenu = null;
        this._history = null;
        this._clipboard = null;
        this._pollPending = false;
    }

    _loadHistory() {
        try {
            const [ok, contents] = Gio.File
                .new_for_path(this._historyFile)
                .load_contents(null);
            if (!ok)
                return new History({maxEntries: DEFAULT_MAX_ENTRIES});

            return History.fromJSON(contents, DEFAULT_MAX_ENTRIES);
        } catch {
            return new History({maxEntries: DEFAULT_MAX_ENTRIES});
        }
    }

    _saveNow() {
        if (!this._history || !this._historyFile)
            return;

        try {
            GLib.mkdir_with_parents(this._dataDir, 0o700);
            GLib.chmod(this._dataDir, 0o700);
            GLib.file_set_contents_full(
                this._historyFile,
                this._history.serialize(),
                GLib.FileSetContentsFlags.CONSISTENT,
                0o600
            );
            GLib.chmod(this._historyFile, 0o600);
        } catch (error) {
            console.error(`[press-papier] Échec de sauvegarde : ${error}`);
        }
    }

    _scheduleSave() {
        if (!this._enabled)
            return;

        if (this._saveId)
            GLib.source_remove(this._saveId);

        this._saveId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, SAVE_DELAY_MS, () => {
            this._saveId = 0;
            this._saveNow();
            return GLib.SOURCE_REMOVE;
        });
    }

    _insertSection() {
        const dateMenu = Main.panel.statusArea.dateMenu;
        if (!dateMenu?.menu?.box) {
            console.error(
                '[press-papier] Menu de l\'horloge introuvable : section non insérée.'
            );
            return false;
        }

        const calendarArea = findActorByName(dateMenu.menu.box, 'calendarArea');
        if (!calendarArea) {
            console.error(
                '[press-papier] Zone calendarArea introuvable dans le menu de l\'horloge : section non insérée.'
            );
            return false;
        }

        const section = new ClipboardSection({
            onSelect: text => this._onSelectEntry(text),
            onClear: () => this._onClearHistory(),
        });
        section.rebuild(this._history.entries);
        calendarArea.insert_child_at_index(section.actor, 0);

        this._section = section;
        this._dateMenu = dateMenu;
        this._menuOpenId = dateMenu.menu.connect(
            'open-state-changed',
            (_menu, isOpen) => {
                if (isOpen && this._section)
                    this._section.rebuild(this._history.entries);
            }
        );

        return true;
    }

    _startPolling() {
        this._pollId = GLib.timeout_add(
            GLib.PRIORITY_DEFAULT,
            POLL_INTERVAL_MS,
            () => {
                this._pollClipboard();
                return GLib.SOURCE_CONTINUE;
            }
        );
        this._pollClipboard();
    }

    _pollClipboard() {
        if (!this._enabled || this._pollPending || !this._clipboard)
            return;

        this._pollPending = true;
        const generation = this._clipboardGeneration;

        this._clipboard.get_text(St.ClipboardType.CLIPBOARD, (_clipboard, text) => {
            if (generation !== this._clipboardGeneration)
                return;

            this._pollPending = false;
            if (this._enabled)
                this._onClipboardText(text);
        });
    }

    _onClipboardText(text) {
        if (typeof text !== 'string')
            return;

        if (text === this._lastClipboardText)
            return;

        this._lastClipboardText = text;

        if (text.trim() === '')
            return;

        if (this._history.add(text))
            this._scheduleSave();
    }

    _onSelectEntry(text) {
        if (!this._enabled || !this._history || !this._clipboard)
            return;

        this._clipboard.set_text(St.ClipboardType.CLIPBOARD, text);
        this._lastClipboardText = text;

        if (this._history.promote(text))
            this._scheduleSave();

        const menu = this._dateMenu?.menu;
        if (menu?.isOpen)
            menu.close(BoxPointer.PopupAnimation.FULL);
    }

    _onClearHistory() {
        if (!this._enabled || !this._history)
            return;

        if (this._history.clear())
            this._scheduleSave();

        if (this._section)
            this._section.rebuild(this._history.entries);
    }
}
