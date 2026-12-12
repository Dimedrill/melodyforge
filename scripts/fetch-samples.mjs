#!/usr/bin/env node
// Скачивает сэмплы гитар из FluidR3_GM (CC BY 3.0) в папку samples/.
// Источник: https://github.com/gleitz/midi-js-soundfonts (пре-рендер SoundFont FluidR3_GM, автор — Frank Wen).
// Сэмплы уже лежат в репозитории; скрипт нужен, чтобы пересобрать набор или добавить инструмент.
//   node scripts/fetch-samples.mjs            — все инструменты из списка ниже
//   node scripts/fetch-samples.mjs nylon      — только один
import { mkdir, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE = 'https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM';
// папка в samples/  ->  имя инструмента General MIDI в FluidR3_GM
const INSTRUMENTS = {
  distortion: 'distortion_guitar',
  overdrive: 'overdriven_guitar',
  clean: 'electric_guitar_clean',
  steel: 'acoustic_guitar_steel',
  nylon: 'acoustic_guitar_nylon',
};
const LO = 36, HI = 93; // C2..A6 — с запасом покрывает всё, что генерирует MelodyForge
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const noteName = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples');
const only = process.argv.slice(2);
const exists = (p) => access(p).then(() => true, () => false);

for (const [dir, gm] of Object.entries(INSTRUMENTS)) {
  if (only.length && !only.includes(dir)) continue;
  await mkdir(path.join(root, dir), { recursive: true });
  let got = 0, skipped = 0;
  for (let m = LO; m <= HI; m++) {
    const file = path.join(root, dir, m + '.mp3');
    if (await exists(file)) { skipped++; continue; }
    const url = `${BASE}/${gm}-mp3/${noteName(m)}.mp3`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
    got++;
  }
  console.log(`${dir}: скачано ${got}, уже было ${skipped}`);
}
