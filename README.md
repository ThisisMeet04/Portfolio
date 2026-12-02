# Meet Sagar: portfolio site

A static, multi-page site. Plain HTML, CSS and JavaScript with no build step, so it runs on GitHub Pages as-is.

```
index.html             Home: photo hero, 3D self-playing Connect 6 board, scroll story, project rail
about.html             Experience, education, skills, availability
connect6.html          Playable Connect 6 board + how the RL agents learn
prompt-injection.html  Attack lab + results (reads pi-data.js)
fairness.html          Fairness/accuracy trade-off demo (synthetic data)
tsp.html               Live genetic algorithm for the TSP
network-game.html      Playable CoExistence card game + live protocol log
site.css               Shared design system
site.js                Copy-email button, rail arrows, particle sphere
c6.js                  Connect 6 rules + heuristic agent + 2D board
hero3d.js              three.js 3D board on the home page
pi-data.js             Your prompt-injection numbers and examples
meet.webp              Your photo
resume.pdf             Linked from every "Resume" button
```
All files sit at the top level (no folders), so uploading to GitHub is just drag, drop, commit.

## Put it online (GitHub Pages)

1. On GitHub, create a public repository named `<your-username>.github.io` (or any name).
2. Upload every file and folder here, keeping the folder structure (Add file → Upload files, drag the folder contents in, Commit).
3. Settings → Pages → Source: "Deploy from a branch", Branch: `main`, folder `/ (root)` → Save.
4. After a minute the site is at `https://<your-username>.github.io/` (or `/<repo-name>/`).

To preview on your laptop: in this folder run `python -m http.server 8000` and open http://localhost:8000.

## Add your prompt-injection results

Open `pi-data.js` and fill in:

- `RESULTS`: one row per setup, your defence **last** (it gets highlighted):
  ```js
  RESULTS: [
    { setup: 'No defence',       asr: 0, task: 0, falseBlock: 0, tokens: 0, latency: 0 },
    { setup: 'Defensive prompt', asr: 0, task: 0, falseBlock: 0, tokens: 0, latency: 0 },
    { setup: 'My defence',       asr: 0, task: 0, falseBlock: 0, tokens: 0, latency: 0 },
  ],
  ```
  `asr`, `task`, `falseBlock` are percentages; `tokens` per response; `latency` in seconds. Leave a field out to hide that chart. While `RESULTS` is `null` the whole "The numbers" section stays hidden.
- `DEFENCE`: 2–4 sentences on how the defence works.
- `ATTACKS`: replace the three illustrative scenarios with real examples from your tests, then set `REAL_EXAMPLES: true`.

Only put in numbers you actually measured.

## After Connect 6 training (Dec 13)

The board currently plays against a hand-written heuristic (`agentMove` in `c6.js`). To use your trained policy:

1. Export it from PyTorch: `torch.onnx.export(model, dummy_input, "policy.onnx")` and put `policy.onnx` next to the other files.
2. Add `<script src="https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.min.js"></script>` to `connect6.html`.
3. Replace `agentMove` with a function that encodes the board the same way as in training, runs the session, masks illegal moves and picks the best legal cell.
4. Add your real results (Elo, win rates) to the "Evaluation" section.

## Optional database (Supabase)

Nothing needs a database right now (scores are kept in the visitor's browser). If you later want a global leaderboard or a guestbook: create a free Supabase project, make a table, turn on Row Level Security with an insert-only policy, and call it from the page with the public "anon" key via `@supabase/supabase-js` from a CDN. Never put the service-role key in the site.

## Editing text

Every page is ordinary HTML: search for the sentence you want to change and edit it. Colours and fonts are the variables at the top of `site.css`.
