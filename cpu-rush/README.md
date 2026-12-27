# The CPU Rush: Four Friends

Play: double-click `dist/cpu-rush.html` (no server needed).

Edit and rebuild:

    npm install
    npm run build

## Controls
A/D or arrows move, Shift sprint, Space jump, W climb, S climb down / drop, E connect cable, Esc pause.
Phones and tablets get on-screen buttons; keep a direction held to sprint.

## Audio map (`src/audio.js`)
| Event | Source |
| --- | --- |
| Running (player, also used slowed down for walking) | your `run.mp3` |
| Jump | your `jump.mp3` |
| Long fall / knock-out | your `falling.mp3` |
| Landing, climbing, cable, power button, victory, defeat, music | generated in code |
| Dialogue | browser speech voice plus subtitles |

To replace a generated sound, drop the file in `assets/audio/`, import it in `src/audio.js` and play it in place of the synth entry.

## Tuning
- AI difficulty: `DIFFICULTY` in `src/game.js`; personalities: `PERSONA` in `src/ai.js`
- Level, cables, checkpoints, hazards: `src/platforming.js`
- Dialogue lines and timing: `LINES` in `src/story.js`
