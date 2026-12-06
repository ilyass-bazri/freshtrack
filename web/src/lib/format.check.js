// Self-check for the date helpers: run with `npm run check`.
import assert from 'node:assert/strict'
import { depuisSaisie, formatDuree, formatEcheance, formatQuantite, pluriel, versSaisie } from './format.js'

const t0 = Date.parse('2026-12-06T12:00:00Z')
assert.equal(formatEcheance('2026-12-06T15:00:00Z', t0), 'dans 3 h')
assert.equal(formatEcheance('2026-12-06T11:15:00Z', t0), 'expiré depuis 45 min')
assert.equal(formatEcheance('2026-12-09T12:00:00Z', t0), 'dans 3 jours')
assert.equal(formatEcheance('2026-12-05T10:00:00Z', t0), 'expiré depuis 26 h')
assert.equal(formatDuree(72), '3 jours')
assert.equal(formatDuree(24), '24 h')
assert.equal(depuisSaisie(versSaisie('2026-12-06T08:30:00.000Z')), '2026-12-06T08:30:00.000Z') // round trip keeps the instant
assert.equal(pluriel(0, 'lot'), '0 lot')
assert.equal(pluriel(1, 'lot vérifié', 'lots vérifiés'), '1 lot vérifié')
assert.equal(pluriel(3, 'lot vérifié', 'lots vérifiés'), '3 lots vérifiés')
assert.equal(formatQuantite(1.5, 'bac'), '1,5 bac')
assert.equal(formatQuantite(8, 'piece'), '8 pièces')
assert.equal(formatQuantite(2.5, 'kg'), '2,5 kg')
console.log('format.js: all checks passed')
