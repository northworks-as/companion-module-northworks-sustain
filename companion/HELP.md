## sustain

Bitfocus Companion connection for [sustain](https://sustainapp.music) — live setlists,
click, pads and section transport over the desktop app’s OSC remote API.

### Setup

1. In sustain, enable the `oscRemote` feature flag and turn on **Settings → OSC → Remote control**.
2. Note the listen port (default **53100**) and PIN.
3. In Companion, add **Northworks: sustain**.
4. Set **Host** to the machine running sustain (LAN address from Settings), **Port**, and **PIN**.
5. Save — the module connects over **TCP** (SLIP-framed OSC), authenticates, and subscribes for status.

Prefer TCP: status pushes (`/sustain/update/…`) only arrive on subscribed TCP clients.

### Browse / commit

Stream Deck–friendly three-button layouts (no native pickers):

| Group | Prev / next | Commit |
| --- | --- | --- |
| Songs | Song focus prev/next | GO |
| Sections | Section focus prev/next | Section commit |
| Pad keys | Pad pending prev/next | Pad commit |

Variables such as `song_title`, `section_cursor_name`, and `pad_pending` update from TCP status.

### Docs

OSC contract (addresses + JSON shapes): sustain repo `docs/osc-api.md` (apiVersion 1).
Breaking API changes bump that version — keep this module in sync.
