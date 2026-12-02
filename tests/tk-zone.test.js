// Run: node tests/tk-zone.test.js
const assert = require('node:assert');
const zone = require('../tk-zone.js');

assert.equal(zone('136 71'), 'city');    // Αχαρναί (CPS)
assert.equal(zone('10557'), 'city');     // Αθήνα
assert.equal(zone('18531'), 'city');     // Πειραιάς
assert.equal(zone('16673'), 'city');     // Βούλα
assert.equal(zone('18900'), 'attica');   // Σαλαμίνα
assert.equal(zone('19300'), 'attica');   // Ασπρόπυργος
assert.equal(zone('54624'), 'gr');       // Θεσσαλονίκη
assert.equal(zone('85100'), 'gr');       // Ρόδος
assert.equal(zone('1367'), null);        // too short
assert.equal(zone('99999'), null);       // not Greek
assert.equal(zone('abcde'), null);
console.log('tk-zone: ok');
