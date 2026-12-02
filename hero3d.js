/* 3D hero: a vermilion Connect 6 board in real time. Two copies of the agent play each other,
   stones drop in with a bounce, and the camera swings round as you scroll down the page.
   Needs three.js (loaded before this file) and C6 from c6.js. Falls back to a still image if WebGL is missing. */
{
  const host = document.getElementById('stage');
  const ok = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } })();
  if (host && window.THREE && ok) {
    const {COLS, ROWS, idx, winLine, agentMove} = C6;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0e0c0b, 18, 42);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

    // lights: warm key, red rim, soft fill
    scene.add(new THREE.HemisphereLight(0xfff1e6, 0x1a0d08, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-6, 14, 8); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, {left: -9, right: 9, top: 9, bottom: -9}); scene.add(key);
    const rim = new THREE.PointLight(0xff4a1c, 2.2, 30); rim.position.set(8, 3, -7); scene.add(rim);

    // board slab
    const S = 1, W = COLS * S, D = ROWS * S;
    const board = new THREE.Group(); scene.add(board);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.6, D + 1.2), new THREE.MeshStandardMaterial({color: 0xff4a1c, roughness: 0.55, metalness: 0.05}));
    slab.position.y = -0.3; slab.receiveShadow = true; slab.castShadow = true; board.add(slab);
    const lines = [];
    for (let c = 0; c < COLS; c++) { const x = (c - (COLS - 1) / 2) * S; lines.push(x, 0.005, -(ROWS - 1) / 2 * S, x, 0.005, (ROWS - 1) / 2 * S); }
    for (let r = 0; r < ROWS; r++) { const z = (r - (ROWS - 1) / 2) * S; lines.push(-(COLS - 1) / 2 * S, 0.005, z, (COLS - 1) / 2 * S, 0.005, z); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    board.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0x3a120a, transparent: true, opacity: 0.6})));
    // floor catches the shadow
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({opacity: 0.45}));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.62; floor.receiveShadow = true; scene.add(floor);

    // stones
    const stoneGeo = new THREE.SphereGeometry(0.42, 32, 16); stoneGeo.scale(1, 0.42, 1);
    const mats = {1: new THREE.MeshStandardMaterial({color: 0x15100e, roughness: 0.25, metalness: 0.2}),
                  2: new THREE.MeshStandardMaterial({color: 0xf6efe9, roughness: 0.35})};
    const winMat = new THREE.MeshStandardMaterial({color: 0xffd84a, emissive: 0x6b4a00, roughness: 0.3});
    let stones = [], grid, turn, left, timer = 0, pause = 0;
    const pos = i => [((i % COLS) - (COLS - 1) / 2) * S, (Math.floor(i / COLS) - (ROWS - 1) / 2) * S];
    function newGame() {
      stones.forEach(s => board.remove(s.mesh)); stones = [];
      grid = new Array(COLS * ROWS).fill(0); turn = 1; left = 1;
    }
    function drop(i, p) {
      const m = new THREE.Mesh(stoneGeo, mats[p]); const [x, z] = pos(i);
      m.position.set(x, 6 + Math.random() * 2, z); m.castShadow = true; board.add(m);
      stones.push({mesh: m, i, vy: 0, landed: false});
    }
    function playOne() {
      const i = agentMove(grid, turn, 6); if (i < 0) { pause = 2; return newGame(); }
      grid[i] = turn; drop(i, turn);
      const win = winLine(grid, i);
      if (win) { win.forEach(j => { const s = stones.find(t => t.i === j); if (s) s.mesh.material = winMat; }); pause = 3.2; return; }
      if (--left === 0) { turn = 3 - turn; left = 2; }
    }
    newGame();
    // pre-fill a few moves so the first frame shows a game in progress
    for (let k = 0; k < 11; k++) { playOne(); }
    stones.forEach(s => { s.mesh.position.y = 0.17; s.landed = true; });

    // scroll drives the camera: orbit angle and height follow page progress through the hero + story
    let progress = 0, mx = 0, my = 0;
    const story = document.getElementById('story');
    const onScroll = () => {
      const end = (story ? story.offsetTop + story.offsetHeight : innerHeight * 2) - innerHeight;
      progress = Math.max(0, Math.min(1, scrollY / Math.max(1, end)));
    };
    addEventListener('scroll', onScroll, {passive: true}); onScroll();
    host.addEventListener('pointermove', e => { const b = host.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - 0.5; my = (e.clientY - b.top) / b.height - 0.5; });

    function resize() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    const stageObs = new ResizeObserver(resize); stageObs.observe(host); resize();

    const clock = new THREE.Clock();
    let visible = true;
    const visObs = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); visObs.observe(host);
    function frame() {
      const dt = Math.min(clock.getDelta(), 0.05);
      if (visible) {
        if (!reduce) {
          timer += dt; if (pause > 0) { pause -= dt; if (pause <= 0) newGame(); }
          else if (timer > 0.55) { timer = 0; playOne(); }
          for (const s of stones) if (!s.landed) { // gravity + one bounce
            s.vy -= 30 * dt; s.mesh.position.y += s.vy * dt;
            if (s.mesh.position.y <= 0.17) { s.mesh.position.y = 0.17; if (Math.abs(s.vy) > 4) s.vy *= -0.28; else { s.vy = 0; s.landed = true; } }
          }
        }
        const ang = -0.65 + progress * 2.4 + mx * 0.25, rad = 15 - progress * 4, h = 11 - progress * 6 + my * 1.5;
        camera.position.set(Math.sin(ang) * rad, h, Math.cos(ang) * rad);
        camera.lookAt(0, -0.4, 0);
        board.rotation.y = reduce ? 0 : Math.sin(clock.elapsedTime * 0.25) * 0.05;
        renderer.render(scene, camera);
      }
      requestAnimationFrame(frame);
    }
    frame();
    host.classList.add('live');
  }
}
