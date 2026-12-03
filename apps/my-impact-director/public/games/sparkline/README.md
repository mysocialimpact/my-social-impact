# SPARKLINE

A complete, standalone browser arcade game. No build step, libraries, network requests, API keys, or external assets are required. All artwork and sound are generated in the game.

## Play

- **Keyboard:** Left/Right or A/D to move. Fire is automatic. Space releases a burst when its meter is full. P or Escape pauses; M toggles sound.
- **Touch:** Tap or drag in the playfield to move. Use the **BURST** button when charged.
- Use the on-screen buttons for pause, sound, and fullscreen. The game pauses and silences sound when the tab or window loses focus.

Shoot the drifting shadows. Every one you light releases a ripple that can wake its neighbours; beacons make bigger ripples. Each awakened shadow lights windows and restores some of the city. Protect the city through the final encounter. A skilled run takes about 2–3 minutes.

## Embed

Keep all three files together. Serve `index.html?embed=1` inside a **5:4 iframe**. The compact layout keeps the whole game and its controls within that ratio, including at 300 × 240 pixels.

```html
<iframe
  src="/games/sparkline/index.html?embed=1"
  title="Sparkline arcade game"
  sandbox="allow-scripts"
  allow="fullscreen"
  allowfullscreen
  style="display:block;width:min(100%,600px);aspect-ratio:5/4;border:0"
></iframe>
```

The plain `index.html` is a spacious standalone page with controls below the 5:4 playfield. The host must allow extra height for that version. No parent-page API access is used. A local high score is attempted, but the game works when sandbox storage is unavailable.

## Creative note

The player is a single spark above a dark city. A shot has an immediate effect, but its ripple can set off a chain that lights far more of the sky. The city's windows visibly respond, making collective impact the game's score, defense, and spectacle.
