/* Connect 6 engine + heuristic agent (v0). Shared by the 3D hero and the playable board.
   Board 9 columns x 10 rows. Black opens with 1 stone, then each side places 2 per turn. Six in a row wins.
   To use the trained PPO agent later, replace C6.agentMove(grid, me) with a policy call (see README). */
window.C6 = (() => {
  const COLS = 9, ROWS = 10, WIN = 6, DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
  const idx = (r, c) => r * COLS + c;
  const label = i => 'ABCDEFGHJ'[i % COLS] + (ROWS - Math.floor(i / COLS));
  const OWN = [0, 2, 12, 80, 600, 20000, 1e7], OPP = [0, 1, 8, 60, 4000, 90000, 0];

  function winLine(grid, i) {
    const p = grid[i], r = Math.floor(i / COLS), c = i % COLS;
    for (const [dr, dc] of DIRS) {
      const line = [i];
      for (const s of [1, -1]) {
        let rr = r + dr * s, cc = c + dc * s;
        while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && grid[idx(rr, cc)] === p) { line.push(idx(rr, cc)); rr += dr * s; cc += dc * s; }
      }
      if (line.length >= WIN) return line;
    }
    return null;
  }
  // score an empty cell by every 6-cell window through it: build own lines, block the opponent's
  function evalCell(grid, i, me) {
    const r = Math.floor(i / COLS), c = i % COLS; let s = 0;
    for (const [dr, dc] of DIRS) {
      for (let k = 0; k < WIN; k++) {
        const r0 = r - dr * k, c0 = c - dc * k, r5 = r0 + dr * 5, c5 = c0 + dc * 5;
        if (r0 < 0 || r0 >= ROWS || c0 < 0 || c0 >= COLS || r5 < 0 || r5 >= ROWS || c5 < 0 || c5 >= COLS) continue;
        let mine = 0, theirs = 0;
        for (let t = 0; t < WIN; t++) { const v = grid[idx(r0 + dr * t, c0 + dc * t)]; if (v === me) mine++; else if (v) theirs++; }
        if (!theirs) s += OWN[mine + 1] - OWN[mine];
        if (!mine) s += OPP[theirs + 1] - OPP[theirs] + (theirs >= 3 ? OPP[theirs] : 0);
      }
    }
    return s + (4.5 - Math.abs(r - 4.5)) * 0.1 + (4 - Math.abs(c - 4)) * 0.1;
  }
  function agentMove(grid, me, noise = 0.5) {
    let best = -Infinity, bi = -1;
    for (let i = 0; i < grid.length; i++) if (!grid[i]) { const s = evalCell(grid, i, me) + Math.random() * noise; if (s > best) { best = s; bi = i; } }
    return bi;
  }
  return {COLS, ROWS, WIN, idx, label, winLine, evalCell, agentMove};
})();

/* Playable 2D board: mounts on any element with id="board" when present. */
{
  const boardEl = document.getElementById('board');
  if (boardEl) {
    const {COLS, ROWS, label, winLine, agentMove} = C6;
    const statusEl = document.getElementById('status'), logEl = document.getElementById('log');
    let grid, turn, left, over, snaps = [], busy = false, score = {you: 0, agent: 0}, count = 0;
    try { score = JSON.parse(localStorage.getItem('c6score')) || score; } catch (e) {}
    boardEl.innerHTML = Array.from({length: ROWS * COLS}, (_, i) => `<button class="cell" data-i="${i}" aria-label="${label(i)}"><span class="st"></span></button>`).join('');
    const cells = [...boardEl.children];
    const $ = id => document.getElementById(id);
    const setStatus = (text, who = turn) => {
      statusEl.innerHTML = `<span class="dot ${who === 1 ? 'b' : 'w'}"></span>`;
      statusEl.append(text ?? (turn === 1 ? `Your move: place ${left} stone${left > 1 ? 's' : ''}` : 'Agent is thinking'));
    };
    const render = () => { $('sYou').textContent = score.you; $('sAgent').textContent = score.agent; $('sMoves').textContent = count; };
    function paint() { cells.forEach((c, i) => c.firstChild.className = 'st' + (grid[i] ? (grid[i] === 1 ? ' b' : ' w') : '')); }
    function reset() { grid = new Array(ROWS * COLS).fill(0); turn = 1; left = 1; over = false; snaps = []; count = 0; paint(); logEl.innerHTML = ''; render(); setStatus(); }
    function place(i, p) {
      grid[i] = p; count++;
      cells[i].firstChild.className = 'st new ' + (p === 1 ? 'b' : 'w');
      const li = document.createElement('li'); li.textContent = `${p === 1 ? 'You' : 'Agent'}: ${label(i)}`; logEl.append(li); logEl.parentElement.scrollTop = 1e6;
      const win = winLine(grid, i);
      if (win) {
        over = true; win.forEach(j => cells[j].firstChild.classList.add('win'));
        p === 1 ? score.you++ : score.agent++;
        try { localStorage.setItem('c6score', JSON.stringify(score)); } catch (e) {}
        setStatus(p === 1 ? 'Six in a row. You beat the agent!' : 'The agent connected six. New game?', p);
      } else if (!grid.includes(0)) { over = true; setStatus('Board full: a draw.'); }
      render();
    }
    function agentTurn() {
      busy = true; setStatus(); let n = 2;
      const step = () => {
        if (over || n === 0) { busy = false; if (!over) { turn = 1; left = 2; setStatus(); } return; }
        const i = agentMove(grid, 2); if (i < 0) { busy = false; return; }
        place(i, 2); n--; setTimeout(step, 360);
      };
      setTimeout(step, 400);
    }
    boardEl.addEventListener('click', e => {
      const b = e.target.closest('.cell'); if (!b || over || busy || turn !== 1) return;
      const i = +b.dataset.i; if (grid[i]) return;
      if (left === 2 || count === 0) snaps.push({grid: grid.slice(), left, count, log: logEl.children.length});
      place(i, 1); left--;
      if (over) return;
      if (left > 0) setStatus(); else { turn = 2; agentTurn(); }
    });
    $('newGame').addEventListener('click', () => { if (!busy) reset(); });
    $('undo').addEventListener('click', () => {
      if (busy || !snaps.length) return;
      const s = snaps.pop(); grid = s.grid; left = s.left; count = s.count; turn = 1; over = false; paint();
      while (logEl.children.length > s.log) logEl.lastChild.remove();
      render(); setStatus();
    });
    reset();
    // short opening so the board looks alive at load
    [[4, 4, 1], [3, 5, 2], [5, 3, 2]].forEach(([r, c, p]) => place(C6.idx(r, c), p));
    snaps = []; turn = 1; left = 2; setStatus();
  }
}
