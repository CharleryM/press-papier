import assert from 'node:assert/strict';
import test from 'node:test';

import {DEFAULT_MAX_ENTRIES, History} from '../history.js';

test('ajoute les textes du plus récent au plus ancien', () => {
    const history = new History();
    assert.equal(history.add('premier'), true);
    assert.equal(history.add('deuxieme'), true);
    assert.deepEqual(history.entries, ['deuxieme', 'premier']);
});

test('ignore les textes vides ou composés d\'espaces', () => {
    const history = new History();
    assert.equal(history.add(''), false);
    assert.equal(history.add('   '), false);
    assert.equal(history.add('\n\t '), false);
    assert.equal(history.length, 0);
});

test('dédoublonne et remonte une entrée existante', () => {
    const history = new History();
    history.add('a');
    history.add('b');
    history.add('c');
    assert.equal(history.add('a'), true);
    assert.deepEqual(history.entries, ['a', 'c', 'b']);
    assert.equal(history.add('a'), false);
    assert.deepEqual(history.entries, ['a', 'c', 'b']);
});

test('promouvoir une entrée existante la place en tête', () => {
    const history = new History({entries: ['un', 'deux', 'trois']});
    assert.equal(history.promote('deux'), true);
    assert.deepEqual(history.entries, ['deux', 'un', 'trois']);
});

test('tronque au-delà de la taille maximale', () => {
    const history = new History({maxEntries: 3});
    history.add('1');
    history.add('2');
    history.add('3');
    history.add('4');
    assert.deepEqual(history.entries, ['4', '3', '2']);
});

test('taille maximale par défaut', () => {
    const history = new History();
    for (let i = 0; i < DEFAULT_MAX_ENTRIES + 10; i++)
        history.add(`texte ${i}`);
    assert.equal(history.length, DEFAULT_MAX_ENTRIES);
    assert.equal(history.entries[0], `texte ${DEFAULT_MAX_ENTRIES + 9}`);
});

test('conserve le texte intégral, sans normalisation', () => {
    const history = new History();
    const text = '  ligne une\n\nligne deux  ';
    history.add(text);
    assert.equal(history.entries[0], text);
});

test('sérialise et recharge en conservant l\'ordre', () => {
    const history = new History({entries: ['récent', 'ancien']});
    const serialized = history.serialize();
    const reloaded = History.fromJSON(serialized);
    assert.deepEqual(reloaded.entries, ['récent', 'ancien']);
});

test('recharge un tableau JSON simple', () => {
    const reloaded = History.fromJSON(JSON.stringify(['a', 'b', 'a', '']));
    assert.deepEqual(reloaded.entries, ['a', 'b']);
});

test('fichier absent, corrompu ou inattendu : historique vide', () => {
    assert.equal(History.fromJSON(null).length, 0);
    assert.equal(History.fromJSON('{ce n\'est pas du json').length, 0);
    assert.equal(History.fromJSON('{"entries": "pas un tableau"}').length, 0);
    assert.equal(History.fromJSON('{"entries": [1, null, "", "  "]}').length, 0);
});

test('charge depuis un Uint8Array UTF-8', () => {
    const bytes = new TextEncoder().encode(JSON.stringify({entries: ['café']}));
    const reloaded = History.fromJSON(bytes);
    assert.deepEqual(reloaded.entries, ['café']);
});

test('efface l\'historique', () => {
    const history = new History({entries: ['a']});
    assert.equal(history.clear(), true);
    assert.equal(history.isEmpty, true);
    assert.equal(history.clear(), false);
});
