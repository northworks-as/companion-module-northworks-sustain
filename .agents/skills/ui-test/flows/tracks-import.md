# Flow: import your own stem set (tracks module, desktop agent run)

Gives the agent app a real multi-stem track to test Tracks, Live, Stems, Mixer and
the section editor against. Needs this worktree's desktop agent run (`.agent-run.json`) and a login
(see `login` in `.claude/skill-config/ui-test.md`).

**Your track set is yours.** Nobody's audio is in the repo. Each person points the
skill at a folder of their own stems through the git-ignored
`.claude/skill-config/ui-test.local.md` (template: `ui-test.local.md.example`):

```
tracks-dir: /absolute/path/to/folder-with-stems      # the *.wav files, nothing else
tracks-title: My Song
tracks-bpm: 120
tracks-sig: 4/4
tracks-key: C
```

If `tracks-dir` is missing, ask the user for a folder and the four song values (plain
text), save them there, and carry on. Never put the path or audio in a tracked file.

**The set must pass sustain's strict import:** all WAV (or other supported) stems at one
sample rate and one length within 10 ms, bar 1 on the first sample (see `docs/tracks.md`).
Any real multitrack export qualifies; a handful of short stems is faster than a full
song. If `probe`/`checkStemSet` reports a mismatch, tell the user which stem is off
instead of trimming files yourself. To keep the original safe and save disk, copy the
stems into `.playwright-mcp/fixtures/<name>/` as APFS clones (`cp -c`) and point
`tracks-dir` there.

**Why not the dialog:** an agent cannot drive the native picker (the Import dialog's
Choose files/folder), and Playwright's `browser_drop` refuses files over 50 MB. The
renderer's own IPC works from `browser_evaluate`, using the dev server's modules.
Do not send blind keystrokes (`osascript`) to the picker: they go to whatever app is in
front. Never change product code for this.

1. Check the library first (`await window.tracksAPI.list()`); skip the import if
   `tracks-title` is already there.
2. Run in `browser_evaluate` (about 7 s):

```js
async () => {
  // Fill from the config before running: list the stems with Bash (`ls <tracks-dir>/*.wav`)
  // and paste the absolute paths here; browser_evaluate cannot list a folder itself.
  const paths = ['<tracks-dir>/<stem 1>.wav', '<tracks-dir>/<stem 2>.wav' /* … */];
  const probes = await window.tracksAPI.probe(paths);
  const { checkStemSet } = await import('/src/lib/tracks/import-check.ts');
  const { buildImportRequest } = await import('/src/lib/tracks/import-request.ts');
  const mf = await import('/@fs/<repo>/apps/desktop/src/shared/musical-fields.ts');
  const check = checkStemSet(probes, undefined);
  const req = buildImportRequest({ check, roles: {}, existing: null, fields: {
    title: '<tracks-title>', songId: null, bpm: mf.asBpm(<tracks-bpm>),
    sig: mf.asTimeSignature('<tracks-sig>'), key: mf.asMusicalKey('<tracks-key>') } });
  const res = await window.tracksAPI.import(req);
  return { ok: res.ok, err: res.error, id: req.track.id };
}
```

   `<repo>` is the absolute repo root (in the `@fs` import). Roles are the app's guesses (no overrides).
3. Reload the renderer (`location.reload()`) so the store reads the library, then open
   **Tracks** in the sidebar (click the `Tracks` span with the pointer events dispatched:
   the window is `hidden`, so Playwright clicks hang).
4. Link the track to a setlist row (row's track picker), then continue with the scenarios.
