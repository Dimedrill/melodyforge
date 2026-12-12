# Сэмплы гитар — происхождение и лицензия / Guitar samples — attribution

Файлы в этой папке (`distortion/`, `overdrive/`, `clean/`, `steel/`, `nylon/`) — записи отдельных нот
из набора **midi-js-soundfonts** (раздел `FluidR3_GM`):

- источник: <https://github.com/gleitz/midi-js-soundfonts> (Benjamin Gleitzman);
- исходный SoundFont: **FluidR3_GM.sf2**, автор — Frank Wen;
- лицензия: **Creative Commons Attribution 3.0** — <https://creativecommons.org/licenses/by/3.0/>.

| Папка | Инструмент в FluidR3_GM |
|---|---|
| `distortion/` | `distortion_guitar` |
| `overdrive/` | `overdriven_guitar` |
| `clean/` | `electric_guitar_clean` |
| `steel/` | `acoustic_guitar_steel` |
| `nylon/` | `acoustic_guitar_nylon` |

Изменения относительно источника: файлы не перекодировались, только переименованы — вместо названия ноты
(`A3.mp3`) используется номер MIDI (`57.mp3`); взят диапазон MIDI 36–93.
Набор можно скачать заново командой `npm run fetch-samples`.

---

The audio files in this directory are individual notes from the **midi-js-soundfonts** collection
(`FluidR3_GM`), <https://github.com/gleitz/midi-js-soundfonts>, generated from the **FluidR3_GM**
SoundFont by Frank Wen, and are licensed under the
[Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/) licence.
Changes: files were renamed from note names to MIDI note numbers; no re-encoding was done.
