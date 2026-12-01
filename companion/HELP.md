## sustain

Bitfocus Companion connection for [sustain](https://sustainapp.music) — live setlists,
click, pads and section transport over the desktop app’s OSC remote API.

Requires **Companion 5.1 or newer** (layered buttons, Stream Deck + dials).

### Setup

1. In sustain, enable the `oscRemote` feature flag and turn on **Settings → OSC → Remote control**.
2. Note the listen port (default **53100**) and PIN.
3. In Companion, add **Northworks: sustain**.
4. Set **Host** to the machine running sustain (LAN address from Settings), **Port**, and **PIN**.
5. Save — the module connects over **TCP** (SLIP-framed OSC), authenticates, and subscribes for status.

Prefer TCP: status pushes (`/sustain/update/…`) only arrive on subscribed TCP clients.

### Presets

Buttons look like sustain’s own: dark key, thin coloured frame, tinted icon, white label.
When a feature is on, the key fills with its colour (sustain’s “active” look).

| Section                | What you get                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Transport              | Start, Stop, Prev, Next, Loop, Queue, Next bar, Next beat, Now, and **Second Jump** (follows the second Jump button in sustain).                          |
| Pad                    | Pending-key chooser (prev / key / next), Play/Stop, one key per pad (green = sounding, amber = pending).                                                  |
| Click                  | Click Play/Stop, Accents, Tempo − / +, Tap.                                                                                                               |
| Mixer                  | Mute buttons with a post-fader meter and fader dB for click, pad, master, tracks and guide, plus **Mute stem type** (one per role: drums, bass, vocals…). |
| Views                  | One key per Live view.                                                                                                                                    |
| Rotary (Stream Deck +) | Dial presets for the LCD strip: pad key, tempo, section, song, view, and a level dial per bus and stem type (turn = ±1 dB, press = mute).                 |
| Feedback               | Status displays with no press action: song and setlist info, sections, jump countdown, pad, click, mutes, meters, view, MIDI, session.                    |
| Feedback with actions  | Displays that also act when pressed (e.g. section name that re-cues it).                                                                                  |

Stem-type presets are template groups — pick the role in the preset list.

### Variables

Song (`song_title`, `song_meta`, `playing_title`…), sections, jump (`jump_waiting_label`,
`jump_countdown`), pad (`pad_pair`), click (`click_bpm`), mixer (`gain_<bus>`, `level_<bus>`,
`gain_role_<role>`, `level_role_<role>`), view (`view_label`), MIDI and session.
Levels are whole dBFS (−60 = silent); gains are dB with one decimal (`-inf` when off).

### Docs

OSC contract (addresses + JSON shapes): sustain repo `docs/osc-api.md` (apiVersion 1).
Breaking API changes bump that version — keep this module in sync.
