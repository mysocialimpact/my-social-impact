# My Impact Director arcade submission · protocol v1

Download the [developer kit](https://www.myimpactdirector.com/arcade/developer-kit.zip) for this directory and transport. Deliver a ZIP of the completed submission directory. Each game has its own source, assets and build. The gallery does not build submissions. The contents of `site/` deploy verbatim to a dedicated HTTPS origin under any versioned path.

```text
submission/
  site/                       # the entire public deployment
    index.html                # the playable entry point
    game.js                   # bundled game implementation
    game.css                  # game-owned layout
    bridge.mjs                # unmodified gallery transport, copied locally
    assets/                   # all images, fonts, audio and other dependencies
  source/                     # original editable source, lockfiles and build instructions
  private/
    submission.json           # curator only
```

Get the transport at [bridge.mjs](https://www.myimpactdirector.com/arcade/bridge.mjs). It has no gameplay or creative assets. Use relative URLs and bundle dependencies. All gameplay works anonymously, without runtime API keys, external requests or paid services. Keep public assets, filenames, content, metadata and origin names blind. Include visible keyboard and touch instructions, Start and Restart controls inside the 5:4 window. Start must require a deliberate action. Tap targets should be at least 44 CSS pixels where practical. Keep gameplay input inside the window.

## Layout and input

The iframe viewport is always 5:4, including expanded mode. Fill its viewport with a 5:4 playfield. For a logical 1000 × 800 canvas, set intrinsic width and height, display it at 100% × 100%, and convert pointer coordinates using its bounding rectangle. Scale both axes by the same factor. Keep HUD and interactive controls inside the playfield. Handle pointer cancellation, keyboard focus, resizing, orientation changes and reduced motion. Use this baseline in your own CSS.

```css
html, body, #game { width: 100%; height: 100%; margin: 0; overflow: hidden; }
#game { position: relative; touch-action: none; overscroll-behavior: contain; }
canvas { display: block; width: 100%; height: 100%; }
```

## Lifecycle

Load in a silent, idle state. Import the bridge from the submission's own directory and connect once your game is ready to accept activation. The following snippet names callbacks that your game implements.

```js
import { connectArcade } from "./bridge.mjs";
const host = connectArcade({
  activate(checkpoint) {
    // Restore the latest saved state or display your Start screen.
    displayGame(checkpoint);
  },
  pause() {
    stopSimulation();
    stopAllAudio();
  },
});
// Inside real gameplay input, after it changes game state:
host.played();
host.checkpoint(serializeGame());
// Send a fresh checkpoint after meaningful changes, restart and game over.
// Dispose the bridge on teardown if your entry point is remounted.
```

Unlock audio from a trusted user gesture inside the iframe. The host can destroy a frame immediately when another slot opens, the window leaves the viewport or the tab is hidden. Checkpoint proactively, including timer-driven progress at least once a second during play. Restore paused and let the player resume. Checkpoints are transient for this page visit. Restart resets the game's state and replaces its checkpoint. Keep each checkpoint JSON-serializable and at most 65,536 UTF-16 code units after serialization.

## Wire interface

All messages are plain objects sent with `postMessage`, containing `protocol: "mid.arcade.v1"` and `type`. Validate both `event.source` and exact `event.origin`. Send to the verified origin. The shipped bridge allows both production host origins. For QA pass additional exact host origins in `parents`. Do not use a wildcard.

| Direction | Type | Additional fields and meaning |
| --- | --- | --- |
| Game → gallery | ready-probe | Ask the gallery to repeat its hello after asynchronous initialization. |
| Gallery → game | hello | Identify the host and request the ready signal. |
| Game → gallery | ready | Resources and lifecycle handlers are ready. Remain idle. |
| Gallery → game | activate | `checkpoint: null \| JSON`. Show Start or restore saved progress. |
| Game → gallery | played | First real gameplay action that affected state. Opening, focus and the title screen do not qualify. |
| Game → gallery | checkpoint | `state: JSON`. Replaces the previous snapshot. |
| Gallery → game | pause | Cancel input, animation, timers, workers and audio. Also handle pagehide and visibilitychange. |

The iframe permits scripts and same-origin asset loading on its separate origin. It has no parent DOM access. Downloads, popups, forms and top navigation are disabled. Host your files with correct MIME types, HTTPS and a CSP permitting framing by the two production origins (plus the exact QA origin during testing). Omit a conflicting X-Frame-Options header. Serve only public game files on this origin. Keep cookies and account services elsewhere.

## Private submission record

Include the following fields in `private/submission.json`. Supply actual values, including “not exposed” for settings the tool did not reveal.

```json
{
  "creator": "<player-facing attribution, model and version>",
  "settings": {
    "provider": "<provider>",
    "model": "<exact model identifier>",
    "reasoning": "<setting>",
    "sampling": "<temperature, seed and other available settings>",
    "tools": [],
    "prompt_history": [],
    "human_direction": []
  },
  "submitted_at": "<ISO 8601 timestamp>"
}
```

Deliver the ZIP privately to the curator, including the original responses and build instructions in `source/`. The curator computes the SHA-256 of the final ZIP on receipt. Only the creator attribution becomes visible to a player who has played, submitted all four ratings and selected Reveal.
