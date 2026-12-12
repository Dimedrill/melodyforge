// Тесты генераторов (без браузера): `npm test`.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

import {setRandom} from '../js/util.js';
import {SCALES, GENRES, MOODS, STYLES, INST, CHORD_INST, DR, DFAM} from '../js/data.js';
import {resolveParams, generate} from '../js/melody.js';
import {resolveDrumParams, genDrums} from '../js/drums.js';
import {LO, HI} from '../js/sampler.js';

// воспроизводимый генератор случайных чисел (mulberry32)
function seeded(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const AUTO = {genre: '', mood: '', style: '', inst: '', root: '', scale: '', bars: '', bpm: ''};
const song = (u) => generate(resolveParams({...AUTO, ...u}));

test('справочники согласованы между собой', () => {
  for (const [g, G] of Object.entries(GENRES)) {
    for (const k of Object.keys(G.inst)) assert.ok(INST[k], `жанр ${g}: неизвестный инструмент ${k}`);
    for (const k of Object.keys(G.moods)) assert.ok(MOODS[k], `жанр ${g}: неизвестное настроение ${k}`);
    for (const k of Object.keys(G.styles)) assert.ok(STYLES[k], `жанр ${g}: неизвестный стиль ${k}`);
    assert.ok(DFAM[g], `жанр ${g}: нет семейства барабанов`);
  }
  for (const [m, M] of Object.entries(MOODS)) {
    for (const k of Object.keys(M.scales)) assert.ok(SCALES[k], `настроение ${m}: неизвестный лад ${k}`);
  }
  for (const k of Object.keys(INST)) {
    assert.ok(INST[CHORD_INST[k]], `для ${k} не задан инструмент аккомпанемента`);
  }
});

test('у каждой гитары есть записанные сэмплы на весь диапазон', () => {
  const guitars = Object.entries(INST).filter(([, I]) => I.sample);
  assert.equal(guitars.length, 5);
  for (const [k, I] of guitars) {
    assert.ok(I.osc && I.peak, `${k}: нет синтезаторной замены`);
    for (let m = LO; m <= HI; m++) {
      const f = fileURLToPath(new URL(`../samples/${I.sample.dir}/${m}.mp3`, import.meta.url));
      assert.ok(existsSync(f), `нет файла samples/${I.sample.dir}/${m}.mp3`);
    }
  }
});

test('resolveParams: уважает выбор пользователя и помечает автоподбор', () => {
  setRandom(seeded(7));
  const P = resolveParams({...AUTO, genre: 'rock', inst: 'acoustic', root: '9', bars: '4', bpm: '999'});
  assert.equal(P.genre, 'rock');
  assert.equal(P.inst, 'acoustic');
  assert.equal(P.root, 9);
  assert.equal(P.bars, 4);
  assert.equal(P.bpm, 220, 'BPM ограничивается сверху');
  assert.deepEqual(Object.keys(P.auto).sort(), ['mood', 'scale', 'style']);

  const A = resolveParams(AUTO);
  assert.ok(GENRES[A.genre] && MOODS[A.mood] && SCALES[A.scale] && STYLES[A.style] && INST[A.inst]);
  assert.ok(A.bpm >= GENRES[A.genre].bpm[0] && A.bpm <= GENRES[A.genre].bpm[1]);
  assert.ok(A.bars === 4 || A.bars === 8);
});

test('generate: корректные ноты для каждого жанра, инструмента и стиля', () => {
  setRandom(seeded(42));
  for (const genre of Object.keys(GENRES)) {
    for (const inst of Object.keys(INST)) {
      for (const style of Object.keys(STYLES)) {
        const s = song({genre, inst, style});
        const where = `${genre}/${inst}/${style}`;
        assert.ok(s.notes.length > 0, `${where}: пустая мелодия`);
        assert.ok(INST[s.chordInst], `${where}: инструмент аккордов`);
        assert.equal(s.chordNames.length, 4, `${where}: аккорды`);
        for (const n of s.notes) {
          assert.ok(Number.isInteger(n.start) && n.start >= 0 && n.start < s.bars * 16, `${where}: start ${n.start}`);
          assert.ok(n.len > 0, `${where}: len ${n.len}`);
          assert.ok(Number.isInteger(n.pitch) && n.pitch >= LO && n.pitch <= HI, `${where}: pitch ${n.pitch}`);
          assert.ok(n.vel >= 30 && n.vel <= 127, `${where}: vel ${n.vel}`);
          assert.ok(n.layer === 'mel' || n.layer === 'ch', `${where}: layer ${n.layer}`);
        }
      }
    }
  }
});

test('generate: одинаковое зерно — одинаковая мелодия, разное — разная', () => {
  setRandom(seeded(123)); const a = song({genre: 'rock', inst: 'guitar'});
  setRandom(seeded(123)); const b = song({genre: 'rock', inst: 'guitar'});
  setRandom(seeded(124)); const c = song({genre: 'rock', inst: 'guitar'});
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.notes, c.notes);
});

test('genDrums: корректная партия для каждого жанра и уровня сложности', () => {
  setRandom(seeded(2024));
  for (const genre of Object.keys(GENRES)) {
    for (const level of ['1', '2', '3']) {
      for (const bars of ['4', '8']) {
        for (let i = 0; i < 5; i++) {
          const b = genDrums(resolveDrumParams({genre, level, bars, bpm: ''}, null));
          const where = `${genre}/L${level}/${bars}`;
          assert.equal(b.bars, Number(bars));
          assert.ok(b.bpm >= GENRES[genre].bpm[0] && b.bpm <= GENRES[genre].bpm[1], `${where}: bpm ${b.bpm}`);
          assert.ok(b.hits.length > 0 && b.used.kick, `${where}: нет бочки`);
          for (const h of b.hits) {
            assert.ok(DR[h.inst], `${where}: неизвестный барабан ${h.inst}`);
            // дробные позиции допустимы: триольные дроби хэтов
            assert.ok(Number.isFinite(h.start) && h.start >= 0 && h.start < b.bars * 16, `${where}: start ${h.start}`);
            assert.ok(h.vel >= 20 && h.vel <= 127, `${where}: vel ${h.vel}`);
          }
        }
      }
    }
  }
});

test('resolveDrumParams: «Авто» подстраивается под мелодию', () => {
  setRandom(seeded(5));
  const s = song({genre: 'trap'});
  const P = resolveDrumParams({genre: '', level: '', bars: '', bpm: ''}, s);
  assert.equal(P.genre, 'trap');
  assert.equal(P.bpm, s.bpm);
  assert.equal(P.bars, s.bars);
  const Q = resolveDrumParams({genre: 'house', level: '2', bars: '8', bpm: '10'}, s);
  assert.deepEqual({genre: Q.genre, level: Q.level, bars: Q.bars, bpm: Q.bpm}, {genre: 'house', level: 2, bars: 8, bpm: 50});
});
