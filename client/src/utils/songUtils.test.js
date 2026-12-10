// Run with: npm test (from client/) — uses Node's built-in test runner.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  defaultCoverUrl,
  formatDuration,
  getArtistName,
  getSongId,
  normalizeSong,
  normalizeSongs,
} from './songUtils.js'

test('getSongId prefers _id, then id, else empty string', () => {
  assert.equal(getSongId({ _id: 'a', id: 'b' }), 'a')
  assert.equal(getSongId({ id: 'b' }), 'b')
  assert.equal(getSongId(null), '')
})

test('getArtistName reads populated artist objects and plain strings', () => {
  assert.equal(getArtistName({ artistId: { name: 'IU' } }), 'IU')
  assert.equal(getArtistName({ artist: { name: 'BTS' } }), 'BTS')
  assert.equal(getArtistName({ artistName: 'Adele' }), 'Adele')
  assert.equal(getArtistName({ artist: 'Drake' }), 'Drake')
})

test('getArtistName never returns a non-string', () => {
  assert.equal(getArtistName({ artist: { id: 'x' } }), 'Unknown Artist')
  assert.equal(getArtistName({ artistId: '665f00000000000000000000' }), 'Unknown Artist')
  assert.equal(getArtistName(undefined), 'Unknown Artist')
})

test('formatDuration renders m:ss and guards bad input', () => {
  assert.equal(formatDuration(0), '0:00')
  assert.equal(formatDuration(65), '1:05')
  assert.equal(formatDuration('125.9'), '2:05')
  assert.equal(formatDuration(-3), '0:00')
  assert.equal(formatDuration('abc'), '0:00')
})

test('normalizeSong unwraps { song, playCount } and fills defaults', () => {
  const out = normalizeSong({ song: { id: 's1', title: 'T', artistName: 'A' }, playCount: 7 })
  assert.equal(out._id, 's1')
  assert.equal(out.artistName, 'A')
  assert.equal(out.coverUrl, defaultCoverUrl)
  assert.equal(out.playCount, 7)
  assert.equal(normalizeSong(null), null)
})

test('normalizeSongs drops empty entries', () => {
  assert.equal(normalizeSongs([null, { _id: 'x' }, undefined]).length, 1)
  assert.deepEqual(normalizeSongs(), [])
})
