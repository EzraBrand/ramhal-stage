# *Ma'aseh Shimshon* on the stage

The end of Moses Ḥayyim Luzzatto's (Ramḥal's) Hebrew play on Samson, Act 3, scenes 6–7, on a paper theatre in the
browser: the prison, the feast of the Philistines and the pillars. The Hebrew and the English appear line by line.

**[Watch it: ezrabrand.github.io/ramhal-stage](https://ezrabrand.github.io/ramhal-stage/)** (about 6½ minutes)

The whole play, in Hebrew and English with notes, is on Open Seforim:
[openseforim.org/maaseh-shimshon](https://openseforim.org/maaseh-shimshon/).

## What is Ramḥal's, and what is ours

Ramḥal's: the 77 lines, the half-line "I beg you, let me feel them" (the edition prints it in the row of a direction), the
names of the speakers and the stage directions.

Ours: all that is seen and heard. The fall of the house is Judges 16:30, not Ramḥal; the page says so when it begins. The
shadows of Desire and Delilah, the cloth over Samson's eyes, the guests and what they do, and the boy's leaving are also
ours. The page lists these under "About this staging".

## How it is made

`index.html` is one file and needs no network. All the art is drawn in code, on a canvas; there are no image files and no
generated images. The sound is synthesized in the browser and is off at the start. The picture depends only on the time,
so a jump to any line gives the right picture, and `index.html#line-31` opens the page at a line. The marks of the current
word follow the number of letters, not a recorded voice.

| File | Content |
|---|---|
| `build.py` | makes `index.html` and `script.json` from the text and from `src\` |
| `src\samson.js`, `src\poses.js` | the figure of Samson, and his attitude at each line |
| `src\art.js` | the theatre, the sets, the other figures |
| `src\stage.js` | the timetable, the light, the fall |
| `src\sound.js` | the sound |
| `src\player.js`, `page.html`, `page.css` | subtitles, controls, list of lines, "About this staging" |

To build it, clone [openseforim/maaseh-shimshon](https://github.com/openseforim/maaseh-shimshon) (the text) and
[openseforim/openseforim.github.io](https://github.com/openseforim/openseforim.github.io) (the fonts, in a folder named
`openseforim-site`) beside this folder, build the reader's page `docs\part-06.html`, and run `py -3.13 -I build.py`. The
build stops if a verse row is missing, or if any row differs from the reader in Hebrew, English, references or line number.

Staging, code and English translation: Claude (Anthropic), directed by Ezra Brand.

## Sources and licences

- **Code** (`build.py`, `src\*.js`, `src\page.css`, `src\page.html`, and the same code in `index.html`): MIT, see [LICENSE](LICENSE).
- **English translation, drawings, staging and sound:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), see [LICENSE-TEXT](LICENSE-TEXT).
- **Hebrew text:** the edition of Simon Ginzburg (Tel Aviv: Dvir, 1927), from
  [Project Ben-Yehuda](https://benyehuda.org/read/7800), public domain.
- **Fonts** inside `index.html` (subsets): SIL Open Font License 1.1, see [LICENSE-FONTS.txt](LICENSE-FONTS.txt).
