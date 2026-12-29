// ============================================================
// 게임 본체: 상태, 입력, 스테이지(수집/퀴즈/보스), 크레딧, 화면 전환
// 좌표는 전부 저해상도 화면(Display) 기준 px. y는 "바닥에 발이 닿은 위치"다.
// 위/아래 이동은 공중이 아니라 바닥 안쪽/앞쪽으로 걷는 것이다.
// ============================================================
const GAME_MODE = { COLLECTING: 'collecting', QUIZ: 'quiz', BOSS: 'boss' };
const CREDIT_START = 8;
const TEAM = ['jiyul', 'seeun', 'harin', 'choi'];
const SLIPS = 3;                              // 변신 중에 이만큼 틀리면 원래 모습으로 돌아온다
window.gameCredits = CREDIT_START;

const gameState = {
    screen: 'loading',            // loading | title | cut | play | magic | continue | over | win
    isRunning: false, currentStage: 1, maxStage: 20,
    energy: 10, maxEnergy: 10, scrollSpeed: 0.8, mode: GAME_MODE.COLLECTING,
    stageWords: [], clearedStages: 0, score: 0,
    miss: 0,                      // 이 판에서 글자 순서와 뜻을 틀린 횟수 (엔딩이 달라진다)
    magic: false, slips: 0, clean: true      // 귀요미 크림이로 변신 중인지, 변신 뒤 틀린 횟수, 이 스테이지에서 아직 실수가 없는지
};
const currentStageData = { word: '', wordData: null, collectedLetters: [] };
const dialogueState = { active: false, dialogues: [], currentIndex: 0, age: 0, onComplete: null };
const player = { id: 'jiyul', x: 90, y: 0, vx: 0, vy: 0, dist: 0, act: null, actT: 0, hurtT: 0, inv: 0, blink: 0, cool: 0, poof: 0 };
const characterEnergies = {};

const Game = (() => {
    const { spr, shadow, light, clamp, lerp, hash } = GFX;
    const { cyc, gait, CYCLE, ease } = Scenes;
    let tick = 0, scroll = 0, cutscene = null, shake = 0, flash = 0;
    let mobs = [], cards = [], potions = [], poisons = [], shots = [], bolts = [], fx = [], pops = [], bits = [];
    let toastMsg = null, banner = null, trans = null, quiz = null, boss = null, ball = null, spawnT = 0, wait = null, contT = 0, contAge = 0, overMsg = '';
    let scene = null, bake = [], baked = '';          // 변신 장면과 미리 굽기 목록
    let hold = 0;                                     // 이어하기 직후 잠깐 멈춰서 화면을 둘러볼 시간
    let pend = null, ask = false, won = false;        // 이미 깬 스테이지의 남은 점수와 변신, '처음부터' 확인 창, 진짜로 끝까지 깼는지
    let finisher = '', ended = 'jiyul', fresh = false, backTo = 'title';      // 마지막 보스에게 마지막 공을 친 모습, 방금 본 엔딩, 처음 본 엔딩인지, 엔딩 모음에서 돌아갈 화면
    const MAX_PARTICLES = 200;
    // 지금 보여 줄 모습. 크림이가 나오는 곳은 모두 이 함수를 거쳐서, 두 모습이 한 화면에 함께 나오지 않는다
    const look = id => id === 'jiyul' && gameState.magic ? 'shark' : id;

    // ---------- 바닥 ----------
    const floorY = () => Math.round(Display.H * 0.5);
    const topY = () => floorY() + 12, botY = () => Display.H - 7;
    const depth = k => lerp(topY(), botY(), k);
    const rnd = (a, b) => a + Math.random() * (b - a);

    // ---------- 입력 ----------
    const keys = {}, stick = { on: false, id: null, x: 0, y: 0, dx: 0, dy: 0 };
    let fireKey = false, firePtr = null, touch = false;
    const mq = q => window.matchMedia && matchMedia(q).matches;
    const checkTouch = () => { if (mq('(max-width: 800px)') || mq('(hover: none)')) touch = true; };
    const padHome = () => [48, Display.H - 46];

    function press(key) {                                // 확인 (화면 터치 / SPACE)
        const s = gameState.screen;
        if (ask) return true;                            // 확인 창은 단추로만 고른다
        if (s === 'title') { if (key && Scenes.title.menu && Scenes.title.t > 40) Scenes.title.go(resume); else Scenes.title.press(); }
        else if (s === 'cut') cutscene.press();
        else if (s === 'ends') return true;              // 엔딩 모음은 단추로만 고른다
        else if (s === 'magic') return true;           // 변신 장면은 SKIP 단추로만 넘긴다
        else if (s === 'continue') { if (contAge > 25) endContinue(true); }
        else if (dialogueState.active) nextDialogue();
        else return false;
        return true;
    }
    function bindInput() {
        window.addEventListener('keydown', e => {
            keys[e.key] = true;
            if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
            if (e.repeat) return;
            if (e.key === 'Escape') { ask = false; if (gameState.screen === 'ends') closeEnds(); }
            if ((e.key === 'e' || e.key === 'E') && gameState.screen === 'play') { save(); showEnding(Endings.pick(look(player.id), result())); return; }      // 테스트용: 지금 캐릭터의 엔딩 바로 보기
            if ((e.key === 'c' || e.key === 'C') && gameState.screen === 'play' && !dialogueState.active) switchCharacter();
            if (e.key === ' ' || e.key === 'Enter') { if (gameState.screen === 'over' || gameState.screen === 'win') { if (!ask && contAge > 20) again(); } else if (!press(true)) fireKey = true; }
        });
        window.addEventListener('keyup', e => { keys[e.key] = false; if (e.key === ' ' || e.key === 'Enter') fireKey = false; });
        document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); window.addEventListener('pagehide', save);
        window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; fireKey = false; firePtr = null; stick.on = false; });
        const c = Display.canvas;
        c.addEventListener('pointerdown', e => {
            e.preventDefault(); if (e.pointerType === 'touch') touch = true;
            const [x, y] = Display.toLocal(e.clientX, e.clientY); UI.hover(x, y);
            const q = UI.pick(x, y);
            if (q) { if (q.hold) firePtr = e.pointerId; if (q.fn) q.fn(); try { c.setPointerCapture(e.pointerId); } catch (_) {} return; }
            if (press()) return;
            if (touch && gameState.screen === 'play' && x < Display.W * 0.45 && y > Display.H * 0.3) {
                const [hx, hy] = padHome(); const near = Math.hypot(x - hx, y - hy) < 40;
                Object.assign(stick, { on: true, id: e.pointerId, x: near ? hx : x, y: near ? hy : y, dx: 0, dy: 0 }); moveStick(x, y); try { c.setPointerCapture(e.pointerId); } catch (_) {}
            }
        });
        c.addEventListener('pointermove', e => { const [x, y] = Display.toLocal(e.clientX, e.clientY); if (stick.on && e.pointerId === stick.id) moveStick(x, y); else if (e.pointerType !== 'touch') { UI.hover(x, y); c.style.cursor = UI.pick(x, y) ? 'pointer' : 'default'; } });
        const up = e => { if (e.pointerId === stick.id) { stick.on = false; stick.id = null; stick.dx = stick.dy = 0; } if (e.pointerId === firePtr) firePtr = null; if (e.pointerType === 'touch') UI.hover(-99, -99); };
        window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
        c.addEventListener('contextmenu', e => e.preventDefault());
        for (const n of ['touchstart', 'touchmove']) c.addEventListener(n, e => e.preventDefault(), { passive: false });
        Display.onResize(() => { checkTouch(); player.x = clamp(player.x, 16, Display.W - 16); player.y = clamp(player.y, topY(), botY()); });
        checkTouch();
    }
    function moveStick(x, y) { const R = 24; let dx = x - stick.x, dy = y - stick.y; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } stick.dx = dx / R; stick.dy = dy / R; }
    function axis() {
        let x = 0, y = 0;
        if (keys.ArrowLeft || keys.a || keys.A) x--; if (keys.ArrowRight || keys.d || keys.D) x++;
        if (keys.ArrowUp || keys.w || keys.W) y--; if (keys.ArrowDown || keys.s || keys.S) y++;
        if (x && y) { x *= 0.707; y *= 0.707; }
        if (stick.on) { const d = Math.hypot(stick.dx, stick.dy); if (d > 0.18) { x = clamp(stick.dx * 1.3, -1, 1); y = clamp(stick.dy * 1.3, -1, 1); } }
        return [x, y];
    }
    const firing = () => fireKey || firePtr !== null;

    // ---------- 효과 ----------
    const boom = (x, y, hue, size = 1, z = 18) => fx.push({ k: 'boom', x, y, z, hue, size, t: 0, life: 30 });
    const pop = (txt, x, y, color) => pops.push({ txt, x, y, color, t: 0 });
    function burst(x, y, z, n, cols, sp = 2) { for (let i = 0; i < n && bits.length < MAX_PARTICLES; i++) { const a = Math.random() * 6.283, v = rnd(0.4, sp); bits.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v + 1.2, vy: rnd(-0.3, 0.3), c: cols[i % cols.length], t: 0, life: rnd(18, 38), s: Math.random() < 0.4 ? 2 : 1 }); } }
    const toast = (text, style, icon, life, ch) => { toastMsg = { text, style, icon, ch, age: 0, life }; };
    const after = (n, fn) => { wait = { n, fn }; };
    const addScore = n => { gameState.score += n; };

    function hurt(why) {
        if (player.inv > 0) return;
        gameState.energy = Math.max(0, gameState.energy - 1); player.hurtT = 22; player.inv = player.blink = 50; shake = 10; flash = 5;
        pop('-1', player.x, player.y - 74, Txt.FIRE); burst(player.x, player.y, 34, 10, ['#FFFFFF', '#FF6A6A', '#FFD24A'], 2.4);
        if (gameState.energy <= 0) gameOver(why); else save();
    }

    // ---------- 스테이지 ----------
    function resetField() { mobs = []; cards = []; potions = []; poisons = []; shots = []; bolts = []; fx = []; pops = []; bits = []; quiz = null; boss = null; ball = null; wait = null; spawnT = 0; player.act = null; player.actT = 0; player.hurtT = 0; }
    function startStage(n, from) {                        // from: 이어하기로 들어온 기록 (모은 글자, 보스 체력)
        gameState.currentStage = n; resetField(); toastMsg = null; pend = null; hold = 0; finisher = ''; const f = from && from.field;
        player.x = Math.round(Display.W * (touch ? 0.26 : 0.2)); player.y = Math.round(depth(0.5)); player.inv = 60;
        if (f) { player.x = clamp(f.p[0], 16, Display.W - 16); player.y = depth(f.p[1]); player.vx = player.vy = 0; scroll = f.s; }
        trans = { t: 16, dir: -1 };
        if (isBossStage(n)) { startBoss(n, from); return save(); }
        gameState.mode = GAME_MODE.COLLECTING; gameState.clean = from ? from.clean : true;
        const w = gameState.stageWords[(n - 1) % gameState.stageWords.length];
        currentStageData.word = w.word.toUpperCase(); currentStageData.wordData = w; currentStageData.collectedLetters = from ? currentStageData.word.slice(0, from.got).split('') : [];
        if (currentStageData.collectedLetters.length === currentStageData.word.length) { startQuiz(f); return save(); }      // 글자를 다 모아 둔 판은 뜻 고르기부터
        if (f) {                                          // 끈 순간의 몬스터, 카드, 물약을 그 자리에
            mobs = f.mobs.map(([ch, x, k, sp]) => ({ ch, x, y: depth(k), sp, ph: Math.random() * 6, w: Math.random() * 6 })); cards = f.cards.map(([ch, x, k]) => ({ ch, x, y: depth(k), t: Math.random() * 100 }));
            potions = f.potions.map(([x, k]) => ({ x, y: depth(k) })); poisons = f.poisons.map(([x, k]) => ({ x, y: depth(k) })); spawnT = f.t; return save();
        }
        save(); spawnLetters(); for (let i = 0; i < 3; i++) spawnMob(Display.W + 60 + i * 96); potions.push({ x: Display.W + 260, y: depth(rnd(0.1, 0.9)) });
        banner = { a: 'STAGE ' + n, b: World.name(n) + (n > 1 && !gameState.miss ? '  실수 0번! 퍼펙트 도전 중!' : ''), c: currentStageData.word.split('').join(' ') + (from && from.got ? ' 이어서 모으기!' : ' 순서대로 모으기!'), t: 0, life: 130 };
    }
    function spawnMob(x = Display.W + 30) {
        const L = World.letters(gameState.currentStage), ch = L[Math.floor(Math.random() * L.length)];
        mobs.push({ ch, x, y: depth(rnd(0.04, 0.98)), sp: rnd(0.35, 0.8), ph: Math.random() * 6, w: Math.random() * 6 });
    }
    // 다음에 필요한 글자가 반드시 나오도록, 카드끼리는 겹치지 않도록 놓는다
    function spawnLetters() {
        const W = Display.W, word = currentStageData.word, got = currentStageData.collectedLetters.length;
        let x = Math.max(W + 40, ...cards.map(c => c.x + 116)); const need = word[got], n = 2 + (Math.random() < 0.5 ? 1 : 0), slot = Math.floor(Math.random() * n), rest = word.slice(got + 1).split('');
        let last = cards.length ? cards[cards.length - 1].y : -999;
        for (let i = 0; i < n; i++) {
            const ch = i === slot ? need : (rest.length && Math.random() < 0.6 ? rest[Math.floor(Math.random() * rest.length)] : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]);
            let y = depth(rnd(0.1, 0.95)); for (let k = 0; k < 12 && Math.abs(y - last) < 34; k++) y = depth(rnd(0.1, 0.95));
            cards.push({ ch, x, y, t: Math.random() * 100 }); last = y; x += rnd(108, 140);
        }
    }
    const clear = (list, x, y, dx, dy) => list.every(o => Math.abs(o.x - x) > dx || Math.abs(o.y - y) > dy);

    function collect(c) {
        const need = currentStageData.word[currentStageData.collectedLetters.length];
        if (c.ch === need) {
            currentStageData.collectedLetters.push(c.ch); addScore(20); pop('+20', c.x, c.y - 40, Txt.GOLD); burst(c.x, c.y, 20, 16, ['#FFE36B', '#FFFFFF', '#FFB02E'], 2.6); fx.push({ k: 'ring', x: c.x, y: c.y, z: 20, t: 0, life: 18, c: '#FFE36B' });
            if (currentStageData.collectedLetters.length === currentStageData.word.length) { player.act = 'cheer'; player.actT = 60; player.inv = 90; banner = { a: '완성!', b: '', c: currentStageData.word, t: 0, life: 64, mini: 1 }; mobs.forEach(m => boom(m.x, m.y, 'holy')); mobs = []; after(52, startQuiz); }
            save();
        } else { player.inv = 0; toast('순서가 틀렸어! 다음은 ' + need, 'fire', 'card', 96, need); burst(c.x, c.y, 20, 10, ['#8A86A8', '#FFFFFF', '#5A5478']); slip(); hurt(); }
    }

    // ---------- 공격 ----------
    function attack() {
        player.cool = player.id === 'choi' ? 54 : 60; player.act = 'attack'; player.actT = 24;
    }
    function release() {                                  // 무기를 휘두르는 순간 발사
        const { id } = player, x = player.x + 26, y = player.y;
        if (id === 'harin') for (const a of [-30, 0, 30]) shots.push({ k: 'holy', x, y, z: 22, a: a * Math.PI / 180, v: 6, life: 60, split: 30 });
        else if (id === 'seeun') shots.push({ k: 'wind', x: x + 8, y, a: 0, v: 2.8, s: 1, life: 120, split: 30, ph: 0 });
        else if (id === 'choi') for (const a of [-0.35, 0, 0.35]) shots.push({ k: 'bub', x: x + 8, y, z: 24, a, v: 3.6, r: 11, gen: 0, split: 22, life: 80, ph: Math.random() * 6 });
        else { fx.push({ k: 'slash', x: player.x + 4, y, z: 22, t: 0, life: 12 }); shots.push({ k: 'bolt', x: x + 8, y, z: 24, n: 0, d: 0, seen: [] }); }
        if (id !== 'jiyul') fx.push({ k: 'slash', x: player.x + 4, y, z: 22, t: 0, life: 12, hue: { seeun: 'jade', harin: 'holy' }[id] });
    }
    function kill(m, pts, hue) { m.dead = true; addScore(pts); boom(m.x, m.y, hue); pop('+' + pts, m.x, m.y - 44, '#FFFFFF'); burst(m.x, m.y, 20, 9, ['#FFFFFF', '#FFE36B', '#FF9A4A']); }
    function updShots() {
        const W = Display.W, add = [];
        for (const s of shots) {
            s.life--;
            if (s.k === 'bolt') {
                if (s.d-- > 0) continue;
                let best = null, bd = 190; for (const m of mobs) { if (m.dead || m.x > W + 10) continue; const d = Math.hypot(m.x - s.x, (m.y - s.y) * 1.3); if (d < bd && (s.n || m.x > player.x - 10)) { bd = d; best = m; } }
                if (best && s.n < 10) { bolts.push({ x0: s.x, y0: s.y - s.z, x1: best.x, y1: best.y - 22, t: 0 }); light0(best.x, best.y - 22); kill(best, 12, 'fire'); s.x = best.x; s.y = best.y; s.z = 22; s.n++; s.d = 5; }
                else { if (!s.n) bolts.push({ x0: s.x, y0: s.y - s.z, x1: s.x + 120, y1: s.y - s.z, t: 0 }); s.life = 0; s.done = 1; }
                continue;
            }
            const wob = s.k === 'holy' ? 0 : Math.sin((s.ph += 0.16)) * (s.k === 'wind' ? 0.7 : 0.5);
            s.x += Math.cos(s.a) * s.v; s.y += Math.sin(s.a) * s.v * 0.6 + wob;
            if (s.y < topY() - 4 || s.y > botY() + 2) { s.y = clamp(s.y, topY() - 4, botY() + 2); s.a = s.k === 'holy' ? 0 : -s.a; }
            const R = s.k === 'wind' ? [24 * s.s + 4, 20] : s.k === 'bub' ? [s.r + 11, s.r * 0.5 + 13] : [22, 15];
            for (const m of mobs) if (!m.dead && Math.abs(m.x - s.x) < R[0] && Math.abs(m.y - s.y) < R[1]) { kill(m, s.k === 'wind' ? 15 : 10, { holy: 'holy', wind: 'leaf', bub: 'ice' }[s.k]); if (s.k === 'bub') { s.life = 0; burst(s.x, s.y, s.z, 12, ['#BDF0FF', '#FFFFFF', '#5AC8FF', '#FF9AD0'], 2.4); break; } }
            if (s.life > 0 && s.split && --s.split === 0) {
                if (s.k === 'holy') for (const a of [-0.32, 0, 0.32]) add.push({ ...s, a: s.a * 0.4 + a, split: 0 });
                else if (s.k === 'wind') for (const a of [-75, -45, -15, 15, 45, 75]) add.push({ ...s, a: a * Math.PI / 180, s: 0.55, v: 2.6, split: 0, ph: a });
                else if (s.gen < 2) for (const a of s.gen === 0 ? [-0.5, 0, 0.5] : [-0.35, 0.35]) add.push({ ...s, a: s.a + a, r: s.gen === 0 ? 8 : 5, gen: s.gen + 1, split: 20, life: 60, ph: Math.random() * 6 });
                if (s.k !== 'bub' || s.gen < 2) { s.life = 0; if (s.k === 'bub') burst(s.x, s.y, s.z, 5, ['#BDF0FF', '#FFFFFF']); }
            }
            if (s.x > W + 40 || s.x < -40) s.life = 0;
        }
        shots = shots.filter(s => s.k === 'bolt' ? !s.done : s.life > 0).concat(add);
        mobs = mobs.filter(m => !m.dead);
    }
    const light0 = (x, y) => fx.push({ k: 'glow', x, y, z: 0, t: 0, life: 10 });

    // ---------- 수집 모드 ----------
    function movePlayer(x0, x1, sc) {
        const [ax, ay] = axis(), frozen = player.act === 'cheer';
        player.vx = lerp(player.vx, frozen ? 0 : ax * 2.3, 0.35); player.vy = lerp(player.vy, frozen ? 0 : ay * 1.7, 0.35);
        const ox = player.x; player.x = clamp(player.x + player.vx, x0, x1); player.y = clamp(player.y + player.vy, topY(), botY());
        player.dist += (player.x - ox) + sc + (Math.abs(player.vx) < 0.3 && !sc ? Math.abs(player.vy) : 0);
    }
    function updCollect() {
        const W = Display.W, sc = wait ? 0 : gameState.scrollSpeed; scroll += sc; movePlayer(16, W - 16, sc);
        if (firing() && player.cool <= 0 && !wait) attack();
        spawnT++; const st = gameState.currentStage;
        if (!wait) {
            if (spawnT % Math.round(Math.max(34, 62 - st * 1.4)) === 0 && mobs.length < 7 + Math.floor(st / 4)) spawnMob();
            if (spawnT % 600 === 0) potions.push({ x: W + 24, y: depth(rnd(0.1, 0.9)) });
            if (spawnT % 450 === 225 && poisons.length < 2) { const y = depth(rnd(0.08, 0.95)), x = W + 26; if (clear(cards, x, y, 62, 30) && clear(potions, x, y, 90, 40)) poisons.push({ x, y }); }
            const need = currentStageData.word[currentStageData.collectedLetters.length];
            if (cards.length < 3 || !cards.some(c => c.ch === need && c.x > 24)) spawnLetters();
        }
        const near = (o, dx, dy) => Math.abs(o.x - player.x) < dx && Math.abs(o.y - player.y) < dy;
        for (const c of cards) { c.x -= sc; c.t++; if (!wait && near(c, 19, 13)) { c.gone = 1; collect(c); } }
        cards = cards.filter(c => !c.gone && c.x > -24);
        for (const m of mobs) { m.x -= sc + m.sp; m.ph += m.sp * 0.22; m.y = clamp(m.y + Math.sin(tick * 0.03 + m.w) * 0.18, topY(), botY()); if (!wait && player.inv <= 0 && near(m, 18, 11)) { m.dead = 1; boom(m.x, m.y, 'fire'); hurt(); } }
        mobs = mobs.filter(m => !m.dead && m.x > -36);
        for (const p of potions) { p.x -= sc; if (near(p, 18, 14)) { p.gone = 1; addScore(30); gameState.energy = Math.min(gameState.maxEnergy, gameState.energy + 1); pop('+1 HP', p.x, p.y - 34, ['#D8FFD0', '#6AE85A']); burst(p.x, p.y, 14, 14, ['#FF9AB8', '#FFFFFF', '#FF5A7A'], 2.4); } }
        potions = potions.filter(p => !p.gone && p.x > -20);
        for (const p of poisons) { p.x -= sc; if (near(p, 17, 12)) { p.gone = 1; player.inv = 0; toast('독약이야! 에너지 -1', 'poison', 'poison', 84); boom(p.x, p.y, 'poison'); burst(p.x, p.y, 14, 18, ['#9BF04A', '#5AC22E', '#B06AF0'], 2.6); hurt(); } }
        poisons = poisons.filter(p => !p.gone && p.x > -20);
        updShots();
    }

    // ---------- 퀴즈 모드 ----------
    function quizBox() {
        const { W, H } = Display, y0 = floorY() + 27, st = (H - 7 - y0) / 3, x0 = Math.round(W * (touch ? 0.42 : 0.47)), x1 = W - (touch ? 84 : 12);
        return { x0, x1: Math.min(x1, x0 + 260), lane: i => Math.round(y0 + st * i), hx: touch ? 122 : Math.round(W * 0.2) };
    }
    function startQuiz(f) {
        gameState.mode = GAME_MODE.QUIZ; cards = []; mobs = []; shots = []; poisons = []; potions = []; bolts = []; player.act = null; player.actT = 0; player.cool = 20; player.inv = 0;
        const q = getQuizChoices(currentStageData.wordData), L = [{ text: q.correctMeaning, ok: true }, ...q.wrongMeanings.map(text => ({ text, ok: false }))];
        for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
        const old = f && f.quiz && f.quiz.find(o => o[1])[0] === q.correctMeaning ? f.quiz.map(([text, ok, no]) => ({ text, ok: !!ok, no })) : null;       // 풀던 문제는 보기 순서와 X 표시까지 그대로
        quiz = { L: old || L, lane: old ? f.lane : 1, delay: 0, state: 'aim', t: 0, hit: -1 }; ball = null;
    }
    function updQuiz() {
        const B = quizBox(); quiz.t++; const [, ay] = axis();
        if (gameState.clean && !gameState.magic && player.id === 'jiyul' && quiz.t % 2) { bakeMagic(); bakeSome(1); }
        if (quiz.delay > 0) quiz.delay--;
        if (quiz.state === 'aim' && Math.abs(ay) > 0.4) { if (!quiz.delay) { quiz.lane = clamp(quiz.lane + Math.sign(ay), 0, 3); quiz.delay = 12; } } else if (Math.abs(ay) <= 0.4) quiz.delay = 0;
        const ty = B.lane(quiz.lane), dx = B.hx - player.x, dy = ty - player.y; player.x += clamp(dx, -2.6, 2.6); player.y += clamp(dy, -2.6, 2.6); quiz.moving = Math.abs(dx) + Math.abs(dy) > 1; if (quiz.moving) player.dist += Math.abs(dx) > 1 ? Math.sign(dx) * 2.4 : 2;
        if (quiz.state === 'aim' && firing() && !quiz.moving && player.cool <= 0 && !ball) { player.act = 'smash'; player.actT = 28; player.cool = 60; quiz.state = 'swing'; }
        if (ball) { ball.x += 6; ball.t++; if (ball.x > B.x0 - 2) hitChoice(); }
    }
    function hitChoice() {
        const c = quiz.L[quiz.lane], B = quizBox(); quiz.hit = quiz.lane; quiz.hitT = 0; burst(ball.x, ball.y, 16, 14, ['#FFFFFF', '#FFE36B', '#FF9A4A'], 3); ball = null;
        if (c.ok) { quiz.state = 'right'; addScore(100); pend = { pts: 200, magic: gameState.clean && !gameState.magic && player.id === 'jiyul' }; save(); pop('+100', (B.x0 + B.x1) / 2, B.lane(quiz.lane) - 26, Txt.GOLD); player.act = 'cheer'; player.actT = 70; after(66, () => { if (pend.magic) startMagic(); else stageCleared(200); }); banner = { a: '정답!', b: '', c: `${currentStageData.word} = ${c.text}`, t: 0, life: 66, mini: 1 }; }
        else { quiz.state = 'wrong'; toast('아쉬워! 다시 골라 봐!  에너지 -1', 'fire', null, 70); player.inv = 0; c.no = 1; slip(); hurt(); if (gameState.screen === 'play') after(40, () => { quiz.state = 'aim'; quiz.hit = -1; }); }
    }

    // ---------- 귀요미 크림이 변신 ----------
    // 한 스테이지를 실수 없이 끝내면(글자 순서도, 단어 뜻도) 변신한다. 몬스터나 독약에 부딪힌 것은 실수가 아니다
    function bakeMagic() {                                // 뜻을 고르는 동안 조금씩 미리 구워서 장면이 끊기지 않게 한다
        const key = Display.W + ',' + Display.H; if (baked === key) return; baked = key; bake = Transform.jobs(Display.W, Display.H);
        for (const a of ['cheer', 'idle', 'walk', 'run', 'attack', 'hurt']) for (let i = 0; i < Shark.frames(a); i++) bake.push(() => Shark.frame(a, i));
    }
    function bakeSome(ms) { const t0 = performance.now(); do { const f = bake.shift(); if (!f) return; f(); } while (performance.now() - t0 < ms); }
    function startMagic() { bakeMagic(); scene = { t: 0 }; banner = null; stick.on = false; firePtr = null; fireKey = false; gameState.screen = 'magic'; }
    function updMagic() { if (bake.length) return bakeSome(12); if (++scene.t >= Transform.LEN) endMagic(); }
    function endMagic() {
        if (!scene) return; scene = null; bake = []; baked = ''; Transform.free();
        gameState.magic = true; gameState.slips = 0; gameState.screen = 'play'; trans = { t: 14, dir: -1 }; stageCleared(200);
        burst(player.x, player.y, 36, 24, ['#8CCDF0', '#F58CA6', '#FFD65A', '#FFFFFF'], 3);
    }
    function drawMagic(g, W, H) {
        Transform.draw(g, W, H, scene.t); UI.button(g, 'skip', 'SKIP ≫', W - 66, 7, 59, 21, 'steel', endMagic);
        const k = bake.length ? 1 : scene.t < 12 ? 1 - scene.t / 12 : 0; if (k) Scenes.fade(g, W, H, k);
        if (bake.length) Txt.draw(g, '두근두근' + '.'.repeat(Math.floor(tick / 12) % 4), W / 2 - 34, H / 2 - 8, { font: 'L', color: ['#FFFFFF', '#FFE3EC', '#FF9DBB'], line: '#7A2A5A' });
    }
    // 글자 순서나 뜻을 틀렸을 때. 변신 중이면 기회가 하나 줄고, 세 번째에는 원래 모습으로 돌아온다
    function slip() {
        gameState.clean = false; gameState.miss++; if (!gameState.magic) return;
        const say = s => { if (toastMsg) { toastMsg.sub = s; toastMsg.life = Math.max(toastMsg.life, 110); } };      // 틀렸다는 알림 바로 아래에 붙여 가려지지 않게
        if (++gameState.slips < SLIPS) return say(`변신 기회 ${SLIPS - gameState.slips}번 남았어!`);
        gameState.magic = false; gameState.slips = 0; say('변신이 풀렸어!');
        if (player.id === 'jiyul') { player.poof = 16; burst(player.x, player.y, 36, 30, ['#8CCDF0', '#F58CA6', '#FFD65A', '#FFFFFF'], 3); }
    }
    // 변신 중에는 크림이 대사의 얼굴도 변신한 모습으로
    const lines = list => gameState.magic ? list.map(s => s.speaker === '크림이' ? { ...s, speaker: '귀요미 크림이' } : s) : list;

    // ---------- 보스 ----------
    function startBoss(n, from) {
        const d = getBossData(n); gameState.mode = GAME_MODE.BOSS; currentStageData.word = ''; currentStageData.collectedLetters = [];
        boss = { d, name: d.name, type: d.type, hp: d.health, max: d.health, x: Display.W + 70, y: talkY(), dir: -1, t: 0, hit: 0, atk: 0, mood: 'angry', state: 'enter', balls: [] };
        player.vx = player.vy = 0; const f = from && from.field && from.field.boss;
        if (f) {                                          // 싸우던 중이면 보스와 날아오던 공까지 그 자리에서
            Object.assign(boss, { hp: clamp(from.hp, 1, d.health), x: f.x, y: depth(f.k), dir: f.dir, t: f.t, atk: f.atk, state: 'fight', balls: f.balls.map(([x, k, vy]) => ({ x, y: depth(k), vx: -2.6, vy, t: 0 })) }); return;
        }
        player.y = Math.round(talkY()); banner = { a: 'WARNING!', b: (n === gameState.maxStage && Endings.hope(result())) || World.name(n), c: d.name + ' 등장!', t: 0, life: 100, warn: 1 };
        after(96, () => showDialogue(lines(d.preBattleDialogue), () => { boss.state = 'fight'; player.cool = 20; banner = { a: '시합 시작!', b: '', c: d.finishDialogue ? '마지막 한 방을 친 친구의 엔딩이 나온다!' : '탁구공으로 맞혀라!', t: 0, life: d.finishDialogue ? 110 : 60, mini: 1 }; }));
    }
    const talkY = () => Math.max(topY(), Math.min(depth(0.45), UI.boxTop(Display.H) - 14));      // 대화창에 발이 가리지 않는 줄
    function updBoss() {
        const W = Display.W, b = boss, L = W * 0.58, R = W - (touch ? 112 : 62); b.t++; if (b.hit > 0) b.hit--;
        if (b.state === 'enter') { b.x = Math.max(Math.min(W * 0.76, R), b.x - 2.2); return; }
        if (b.state === 'fight') {
            movePlayer(16, W * 0.5, 0);
            b.x += b.dir * b.d.speed * 0.6; if (b.x < L) { b.x = L; b.dir = 1; } if (b.x > R) { b.x = R; b.dir = -1; }
            b.y += clamp(depth(0.5 + Math.sin(b.t * 0.011 * (0.7 + b.d.speed * 0.3)) * 0.34) - b.y, -0.9, 0.9);
            if (++b.atk % 200 === 0) b.balls.push({ x: b.x - 34, y: b.y + 1, vx: -2.6, vy: rnd(-0.55, 0.55), t: 0 });
            if (firing() && player.cool <= 0 && !ball) { player.act = 'smash'; player.actT = 28; player.cool = 60; }
            if (ball) { ball.x += 6; ball.t++; if (Math.abs(ball.x - b.x) < 34 && Math.abs(ball.y - b.y) < 27) { b.hp--; b.hit = 26; shake = 8; addScore(50); pop('+50', b.x, b.y - 96, Txt.GOLD); boom(ball.x, ball.y, 'fire', 1.2, 30); burst(ball.x, ball.y, 30, 18, ['#FFFFFF', '#FFE36B', '#FF7A3A'], 3.4); const by = ball.by; ball = null; if (b.hp <= 0) { pend = { pts: 500, magic: false }; if (b.d.finishDialogue) finisher = by; } else if (b.hp === 1 && b.d.finishDialogue) toast('마지막 한 방! 누가 칠까?', 'fire', null, 130); save(); if (b.hp <= 0) { b.state = 'down'; b.balls = []; player.act = 'cheer'; player.actT = 34; after(96, () => { b.state = 'talk'; b.mood = 'n'; const [a, ...rest] = b.d.postBattleDialogue; showDialogue(lines([a, ...(b.d.finishDialogue && b.d.finishDialogue[finisher] || []), ...rest]), () => stageCleared(500)); }); } } else if (ball.x > W + 12) ball = null; }
        }
        if (b.state === 'down') {                       // 쓰러진 보스와 주인공이 대화 자리로 걸어간다
            const ty = talkY(), dy = player.act ? 0 : clamp(ty - player.y, -1.7, 1.7); player.y += dy; player.vx = 0; player.vy = dy; player.dist += Math.abs(dy); b.y += clamp(ty - b.y, -1.2, 1.2);
        }
        if (b.state === 'down' && b.t % 9 === 0) boom(b.x + rnd(-30, 30), b.y + 1, 'fire', 1, rnd(10, 80));
        for (const q of b.balls) { q.x += q.vx; q.y = clamp(q.y + q.vy, topY(), botY()); q.t++; if (Math.abs(q.x - player.x) < 15 && Math.abs(q.y - player.y) < 12 && player.inv <= 0) { q.gone = 1; boom(q.x, q.y, 'fire', 0.8, 20); hurt(); } }
        b.balls = b.balls.filter(q => !q.gone && q.x > -20);
    }

    // ---------- 흐름 ----------
    function stageCleared(pts) {
        addScore(pts); gameState.clearedStages++; const n = gameState.currentStage; pend = { pts: 0, magic: false }; save();
        banner = { a: `STAGE ${n} CLEAR!`, b: '', c: '+' + pts, t: 0, life: 80, mini: 1 }; player.act = 'cheer'; player.actT = 80;
        after(76, () => { trans = { t: 0, dir: 1, fn: () => { if (n >= gameState.maxStage) gameWin(); else startStage(n + 1); } }; });
    }
    function showDialogue(list, done) { Object.assign(dialogueState, { active: true, dialogues: list, currentIndex: 0, age: 0, onComplete: done }); fireKey = false; firePtr = null; stick.on = false; }
    function nextDialogue() {
        const d = dialogueState, s = d.dialogues[d.currentIndex];
        if (d.age * UI.speed < UI.total(s.text, Display.W)) { d.age = 9999; return; }
        if (d.age < 10) return;
        if (++d.currentIndex >= d.dialogues.length) { d.active = false; const f = d.onComplete; d.onComplete = null; if (f) f(); } else d.age = 0;
    }
    function switchCharacter() {
        if (finisher || hold > 0 || player.poof > 0 || player.act === 'smash' || player.act === 'cheer' || (player.act === 'attack' && player.actT > 14)) return;
        player.act = null; player.actT = 0;
        characterEnergies[player.id] = gameState.energy; player.id = TEAM[(TEAM.indexOf(player.id) + 1) % TEAM.length]; gameState.energy = characterEnergies[player.id];
        player.poof = 16; player.cool = Math.max(player.cool, 12); burst(player.x, player.y, 30, 20, ['#FFFFFF', '#FFE9B0', '#C8E8FF'], 2.2); pop(Heroes.CAST[look(player.id)].name + '!', Math.max(player.x, 44), player.y - 78, '#FFFFFF'); save();
    }
    function gameOver() {
        player.act = null; player.actT = 0; wait = null; contAge = 0; fireKey = false; firePtr = null; stick.on = false; gameState.isRunning = false;
        if (window.gameCredits > 0) { gameState.screen = 'continue'; contT = 9 * 60 + 59; save(); }
        else { Save.clear(); gameState.screen = 'over'; overMsg = `스테이지 ${gameState.currentStage}까지 도전!  CREDIT 소진!`; }
    }
    const refill = () => TEAM.forEach(id => { characterEnergies[id] = gameState.maxEnergy; });
    function endContinue(ok) {
        if (ok && window.gameCredits > 0) { window.gameCredits--; refill(); gameState.energy = gameState.maxEnergy; gameState.screen = 'play'; gameState.isRunning = true; startStage(gameState.currentStage); }
        else { gameState.screen = 'over'; contAge = 0; overMsg = `스테이지 ${gameState.currentStage}까지 도전!  CREDIT ${String(window.gameCredits).padStart(2, '0')}`; }
    }
    // ---------- 저장과 이어하기 ----------
    // 스테이지를 이미 깼으면(pend) 다음 스테이지의 시작으로 적는다. 그래서 변신 장면 도중에 꺼도 변신이 남는다
    const deep = y => +clamp((y - topY()) / (botY() - topY()), 0, 1).toFixed(3), px = x => Math.round(x);
    const nowField = () => ({
        p: [px(player.x), deep(player.y)], s: px(scroll), t: spawnT, lane: quiz ? quiz.lane : 1, quiz: quiz ? quiz.L.map(c => [c.text, c.ok ? 1 : 0, c.no ? 1 : 0]) : null,
        mobs: mobs.map(m => [m.ch, px(m.x), deep(m.y), +m.sp.toFixed(2)]), cards: cards.map(c => [c.ch, px(c.x), deep(c.y)]), potions: potions.map(o => [px(o.x), deep(o.y)]), poisons: poisons.map(o => [px(o.x), deep(o.y)]),
        boss: boss && boss.state === 'fight' ? [px(boss.x), deep(boss.y), boss.dir, boss.t, boss.atk, boss.balls.map(q => [px(q.x), deep(q.y), +q.vy.toFixed(2)])] : null
    });
    function save() {
        if (!['play', 'magic', 'continue'].includes(gameState.screen)) return;
        const p = pend, up = !!p && p.magic;
        Save.write({
            stage: gameState.currentStage + (p ? 1 : 0), words: gameState.stageWords, hero: player.id, energy: { ...characterEnergies, [player.id]: gameState.energy }, credits: window.gameCredits,
            magic: gameState.magic || up, finish: finisher, slips: up ? 0 : gameState.slips, clean: p ? true : gameState.clean, miss: gameState.miss, got: p ? 0 : currentStageData.collectedLetters.length, hp: !p && boss ? boss.hp : 0, field: p ? null : nowField(),
            score: gameState.score + (p ? p.pts : 0), cleared: gameState.clearedStages + (p && p.pts ? 1 : 0)
        });
    }
    function resume() {
        const s = Save.get(); if (!s) return showOpening();
        window.gameCredits = s.credits; Object.assign(characterEnergies, s.energy); player.id = s.hero; scroll = 0; scene = null; banner = null; dialogueState.active = false; ask = false;
        Object.assign(gameState, { screen: 'play', isRunning: true, energy: s.energy[s.hero], score: s.score, clearedStages: s.cleared, magic: s.magic, slips: s.slips, clean: s.clean, miss: s.miss, stageWords: s.words });
        if (s.stage > gameState.maxStage) { gameState.currentStage = gameState.maxStage; finisher = s.finish; return gameWin(); }        // 마지막 보스까지 이긴 판은 엔딩부터
        const dead = gameState.energy <= 0; startStage(s.stage, s); if (dead) return gameOver();                     // 쓰러진 채로 껐으면 CONTINUE 화면부터
        const F = s.field; if (!F || (boss && !F.boss)) return;                                                      // 보스와 싸우기 전이면 등장부터
        const w = currentStageData, say = boss ? '시합 계속!' : quiz ? '' : `다음 글자는 ${w.word[w.collectedLetters.length]}!`;
        hold = 80; player.inv = 70; banner = { a: '이어하기!', b: '', c: say, t: 0, life: 84, mini: 1 };
    }
    // 게임 오버나 엔딩 뒤의 확인 단추: 저장된 판이 있으면 이어하고, 없으면 새로 시작한다
    const again = () => { if (!Save.has()) restartGame(); else if (gameState.screen === 'over') endContinue(true); else resume(); };
    const saveLabel = () => { const s = Save.get(), n = s ? s.stage : 1; return n > gameState.maxStage ? '이어하기 엔딩' : '이어하기 STAGE ' + n; };
    // icon: 이어할 캐릭터 얼굴. 타이틀에서는 크림이가 변신하므로, 평소 크림이 판은 얼굴 대신 라켓을 그려 두 모습이 함께 나오지 않게 한다
    function drawMenu(g, cx, y, fresh, label, icon) {     // 이어하기 / 처음부터
        if (ask) return; const w1 = Txt.width(label, 'L') + 26 + (icon ? 34 : 0), w2 = 88, x = Math.round(cx - (w1 + w2 + 10) / 2);
        UI.button(g, 'cont', label, x, y, w1, 25, 'green', fresh.go, { font: 'L', dx: icon ? 16 : 0 });
        if (icon === 'paddle') { spr(g, Heroes.prop('paddle', -0.9, 'purple'), x + 15, y + 18); spr(g, Mobs.pingball('#FFFFFF'), x + 31, y + 8); } else if (icon) UI.face(g, icon, x + 7, y + 3, 29, 19, tick, '', icon === 'shark' ? 15 : 9);
        UI.button(g, 'new', '처음부터', x + w1 + 10, y, w2, 25, 'red', () => { ask = fresh.anew; }, { font: 'L' });
    }
    const saveIcon = () => { const s = Save.get(); return !s ? '' : s.hero !== 'jiyul' ? s.hero : s.magic ? 'shark' : 'paddle'; };
    function drawAsk(g, W, H) {
        const w = Math.min(W - 16, 300), h = 104, x = Math.round((W - w) / 2), y = Math.round((H - h) / 2), f = ask; UI.dim(g, W, H, 0.6); UI.hit('askbg', 0, 0, W, H, null); UI.panel(g, x, y, w, h, 'navy');
        Txt.draw(g, '처음부터 시작할까?', W / 2, y + 14, { font: 'L', align: 'center', color: Txt.GOLD, line: UI.INK }); Txt.draw(g, '지금까지 저장한 기록은 지워져!', W / 2, y + 38, { font: 'b', align: 'center', color: '#FFFFFF', line: UI.INK });
        UI.button(g, 'askno', '취소', W / 2 - 104, y + 66, 98, 26, 'steel', () => { ask = false; }, { font: 'L' }); UI.button(g, 'askyes', '처음부터', W / 2 + 6, y + 66, 98, 26, 'red', () => { ask = false; f(); }, { font: 'L' });
    }

    function startGame() {
        window.gameCredits = CREDIT_START;
        Object.assign(gameState, { screen: 'play', isRunning: true, currentStage: 1, energy: gameState.maxEnergy, score: 0, clearedStages: 0, magic: false, slips: 0, clean: true, miss: 0, stageWords: getRandomWords(gameState.maxStage) });
        player.id = 'jiyul'; refill(); scroll = 0; scene = null; dialogueState.active = false; startStage(1);
    }
    function restartGame() { ask = false; startGame(); }
    function showTitle() { gameState.screen = 'title'; Scenes.title.start(showOpening, Save.load()); }
    function showOpening() { gameState.screen = 'cut'; cutscene = Scenes.cut(Scenes.opening, startGame); }
    // 이 판의 성적. 마지막 공을 친 모습과 함께 엔딩을 정한다 (Endings.pick)
    const result = () => ({ score: gameState.score, miss: gameState.miss, used: CREDIT_START - window.gameCredits });
    // id: 엔딩 이름. how: 'real' 진짜로 이김(기록에 남고 저장은 지운다), 'view' 엔딩 모음에서 다시 보기, 없으면 시험용
    function showEnding(id, how) {
        id = Endings.has(id) ? id : look(player.id); const view = how === 'view'; if (!view) { ended = id; won = how === 'real'; fresh = false; }
        ask = false; gameState.screen = 'cut'; gameState.isRunning = false; dialogueState.active = false;
        cutscene = Scenes.cut(how === 'real' ? [Endings.report(id, result()), ...Endings.list(id)] : Endings.list(id), () => { if (view) { gameState.screen = 'ends'; return; } if (won) { fresh = Save.see(id); Save.clear(); } gameState.screen = 'win'; contAge = 0; });
    }
    function gameWin() { showEnding(Endings.pick(finisher || look(player.id), result()), 'real'); }
    // 엔딩 모음
    function openEnds() { backTo = gameState.screen; if (backTo === 'win') Endings.show(ended.split('-')[0]); gameState.screen = 'ends'; }
    function closeEnds() { if (backTo === 'win') { gameState.screen = 'win'; return; } showTitle(); Scenes.title.t = 70; }

    // ---------- 갱신 ----------
    function update() {
        tick++;
        const s = gameState.screen;
        if (s === 'title') return Scenes.title.update();
        if (s === 'cut') return cutscene.update();
        if (s === 'magic') return updMagic();
        if (s === 'over' || s === 'win') { contAge++; return; }
        if (s === 'continue') { contAge++; if (--contT < 60) endContinue(false); return; }
        if (s !== 'play') return;
        if (tick % 60 === 0) save();
        if (trans) { trans.t += trans.dir; if (trans.dir > 0 && trans.t >= 14) { const f = trans.fn; trans = null; f(); return; } if (trans && trans.t <= 0) trans = null; }
        if (toastMsg && ++toastMsg.age >= toastMsg.life) toastMsg = null;
        if (banner && ++banner.t >= banner.life) banner = null;
        if (shake > 0) shake--; if (flash > 0) flash--;
        fx = fx.filter(f => ++f.t < f.life); pops = pops.filter(p => ++p.t < 46); bolts = bolts.filter(b => ++b.t < 15);
        for (const b of bits) { b.x += b.vx; b.y += b.vy; b.z += b.vz; b.vz -= 0.13; if (b.z < 0) { b.z = 0; b.vz *= -0.4; b.vx *= 0.7; } b.t++; } bits = bits.filter(b => b.t < b.life);
        if (hold > 0) { hold--; return; }
        if (dialogueState.active) { dialogueState.age++; if (boss) boss.t++; return; }
        for (const k of ['inv', 'blink', 'hurtT', 'cool', 'poof']) if (player[k] > 0) player[k]--;
        if (player.actT > 0) {
            player.actT--;
            if (player.act === 'attack' && player.actT === 14) release();
            if (player.act === 'smash' && player.actT === 14) { ball = { x: player.x + 28, y: player.y, t: 0, by: look(player.id) }; burst(ball.x, ball.y, 20, 6, ['#FFFFFF', '#FFE36B']); if (quiz) quiz.state = 'fly'; }
            if (!player.actT) player.act = null;
        }
        if (gameState.mode === GAME_MODE.COLLECTING) updCollect(); else if (gameState.mode === GAME_MODE.QUIZ) updQuiz(); else updBoss();
        if (wait && gameState.screen === 'play' && --wait.n <= 0) { const f = wait.fn; wait = null; f(); }
    }

    // ---------- 그리기 ----------
    function heroSprite() {
        const p = player, id = look(p.id), moving = hold > 0 ? false : gameState.mode === GAME_MODE.COLLECTING ? !wait : quiz ? quiz.moving : Math.hypot(p.vx, p.vy) > 0.35;
        if (p.hurtT > 0) return Heroes.frame(id, 'hurt', id === 'shark' ? (p.hurtT > 15 ? 0 : p.hurtT > 7 ? 1 : 2) : 0);
        if (p.act === 'attack') { const i = clamp(Math.floor((24 - p.actT) / 3.4), 0, 6); return Heroes.frame(id, 'attack', i, moving ? Heroes.legs('walk', gait(p.dist, 'walk', id), id) : undefined); }
        if (p.act === 'smash') return Heroes.frame(id, 'smash', clamp(Math.floor((28 - p.actT) / 4), 0, 6));
        if (p.act === 'cheer') return Heroes.frame(id, 'cheer', cyc(tick, 7, 6));
        if (moving) { const act = p.vx > 1.2 && !quiz ? 'run' : 'walk'; return Heroes.frame(id, act, gait(p.dist, act, id)); }
        return gameState.mode === GAME_MODE.COLLECTING ? Heroes.frame(id, 'idle', cyc(tick, 10, 6)) : Heroes.frame(id, dialogueState.active ? 'idle' : 'ready', cyc(tick, 9, 6));
    }
    function drawHero(g) {
        const p = player; shadow(g, p.x, p.y, 14, 0.36);
        if (p.blink > 0 && !p.act && p.hurtT <= 0 && gameState.mode !== GAME_MODE.QUIZ && Math.floor(tick / 4) % 2) return;
        const f = heroSprite(), hop = p.act === 'cheer' ? 0 : 0;
        if (p.poof > 8 || (p.hurtT > 16)) spr(g, GFX.silhouette(f, '#FFFFFF'), p.x, p.y - hop); else spr(g, f, p.x, p.y - hop);
        if (p.vx > 1.4 && gameState.mode === GAME_MODE.COLLECTING) Scenes.dust(g, p.x, p.y, tick);
        if (p.act === 'attack' && p.id === 'choi' && p.actT < 16 && p.actT > 8) spr(g, Mobs.FX.spark(cyc(tick, 3, 4), '#BDF0FF'), p.x + 36, p.y - 25);
    }
    function drawShot(g, s) {
        if (s.k === 'holy') { const a = Math.atan2(Math.sin(s.a) * 0.6, Math.cos(s.a)); shadow(g, s.x, s.y, 9, 0.25); light(g, s.x, s.y - s.z, 20, '#C89AFF', 0.6); g.globalAlpha = 0.35; spr(g, Mobs.FX.blade(a), s.x - Math.cos(s.a) * 11, s.y - s.z); g.globalAlpha = 1; spr(g, Mobs.FX.blade(a), s.x, s.y - s.z); }
        else if (s.k === 'wind') { shadow(g, s.x, s.y, 15 * s.s, 0.3); g.globalAlpha = Math.min(0.92, s.life / 14); spr(g, Mobs.FX.tornado(cyc(tick + (s.ph | 0), 3, 8), s.s), s.x, s.y); g.globalAlpha = 1; }
        else if (s.k === 'bub') { const z = s.z + Math.sin(s.ph * 1.4) * 4; shadow(g, s.x, s.y, s.r * 0.8, 0.2); spr(g, Mobs.FX.bubble(s.r, cyc(tick, 6, 4)), s.x, s.y - z); for (let i = 1; i < 4; i++) { g.globalAlpha = 0.5 - i * 0.12; g.fillStyle = '#BDF0FF'; g.fillRect(Math.round(s.x - i * 9), Math.round(s.y - z + Math.sin(s.ph * 2 + i) * 5), 3, 2); } g.globalAlpha = 1; }
    }
    function ballSprite(g, x, y, z, hue) { shadow(g, x, y, 5, 0.32); light(g, x, y - z, 14, hue || '#FFE9B0', 0.6); for (let i = 3; i > 0; i--) { g.globalAlpha = 0.45 - i * 0.12; g.fillStyle = '#FFFFFF'; g.fillRect(Math.round(x - i * 7) - 1, Math.round(y - z) - 1, 4, 3); } g.globalAlpha = 1; }
    function drawBall(g) { const z = 20 + Math.sin(ball.t * 0.16) * 5; ballSprite(g, ball.x, ball.y, z); spr(g, Mobs.pingball('#FFFFFF'), ball.x, ball.y - z); }

    function drawChoices(g) {
        const B = quizBox(), w = B.x1 - B.x0;
        return quiz.L.map((c, i) => ({ y: B.lane(i) - 0.5, f() {
            const y = B.lane(i), on = i === quiz.lane && quiz.state !== 'right', hit = i === quiz.hit, dy = hit ? Math.round(Math.sin(quiz.t * 1.6) * 2) : on ? Math.round(Math.sin(tick * 0.12)) : 0;
            const st = hit && c.ok ? 'green' : hit ? 'red' : on ? 'gold' : c.no ? 'steel' : 'paper', light2 = st === 'paper' || st === 'gold';
            if (quiz.state === 'right' && !c.ok) g.globalAlpha = 0.45;
            g.fillStyle = 'rgba(10,6,24,0.3)'; g.fillRect(B.x0 + 4, y - 2, w - 6, 4);
            UI.panel(g, B.x0, y - 26 + dy, w, 26, st, { flat: 1 });
            const num = ['#E8485A', '#4C9AF0', '#2FA04A', '#9A5AE0'][i]; g.fillStyle = UI.INK; g.fillRect(B.x0 + 6, y - 21 + dy, 16, 16); g.fillStyle = num; g.fillRect(B.x0 + 7, y - 20 + dy, 14, 14); Txt.draw(g, String(i + 1), B.x0 + 14, y - 19 + dy, { font: 'b', align: 'center', color: '#FFFFFF' });
            Txt.draw(g, c.text, B.x0 + 24 + (w - 24) / 2, y - 20 + dy, { font: 'L', align: 'center', color: light2 ? '#3A1E10' : '#FFFFFF', line: light2 ? undefined : UI.INK });
            g.globalAlpha = 1; if (hit && c.ok) for (let k = 0; k < 5; k++) Scenes.twinkle(g, B.x0 + hash(k, 1) * w, y - 26 + hash(k, 2) * 26, tick * 2 + k * 20, '#FFFFFF', 5);
            UI.hit('q' + i, B.x0, y - 27, w, 28, () => { if (quiz && quiz.state === 'aim') quiz.lane = i; });
        } }));
    }
    function drawField(g, W, H) {
        const n = gameState.currentStage, fy = floorY(), L = [];
        World.stage(g, n, scroll, tick, W, H, fy);
        if (quiz && quiz.state === 'aim' && !quiz.moving) { const B = quizBox(), y = player.y - 16; g.fillStyle = '#FFF2B0'; for (let x = player.x + 34 + (tick % 12); x < B.x0 - 6; x += 12) g.fillRect(Math.round(x), y, 5, 2); }
        for (const m of mobs) L.push({ y: m.y, f: () => Scenes.mob(g, m.ch, m.ph, m.x, m.y) });
        for (const c of cards) L.push({ y: c.y, f: () => { const z = 20 + Math.round(Math.sin(c.t * 0.07) * 3); shadow(g, c.x, c.y, 12, 0.36); light(g, c.x, c.y - z, 26, '#FFE9A0', 0.35 + Math.sin(c.t * 0.07) * 0.12); spr(g, Mobs.card(c.ch), c.x, c.y - z); } });
        for (const p of potions) L.push({ y: p.y, f: () => { shadow(g, p.x, p.y, 9, 0.34); light(g, p.x, p.y - 12, 22, '#FF8AA8', 0.5); spr(g, Mobs.potion(), p.x, p.y - 2 - Math.round(Math.abs(Math.sin(tick * 0.06)) * 3)); Scenes.twinkle(g, p.x + 9, p.y - 24, tick, '#FFFFFF', 3); } });
        for (const p of poisons) L.push({ y: p.y, f: () => { shadow(g, p.x, p.y, 11, 0.4); light(g, p.x, p.y - 12, 26 + Math.round(Math.sin(tick * 0.1) * 3), '#7AF03A', 0.6); spr(g, Mobs.poison(cyc(tick, 8, 4)), p.x, p.y); for (let i = 0; i < 3; i++) { const q = Scenes.mod(tick * 0.016 + i / 3, 1); g.globalAlpha = 1 - q; g.fillStyle = i % 2 ? '#C8FF7A' : '#7AE03A'; g.fillRect(Math.round(p.x + Math.sin(q * 6 + i * 2) * 7), Math.round(p.y - 26 - q * 18), 2, 2); } g.globalAlpha = 1; } });
        if (boss) {
            const b = boss; L.push({ y: b.y, f: () => {
                const wind = b.state === 'fight' && b.atk % 200 > 165, m = b.hit > 0 || b.state === 'down' ? 'dead' : b.mood, sx = b.hit > 0 ? Math.round(Math.sin(b.hit * 2) * 3) : wind ? Math.round(Math.sin(tick * 1.4) * 1.4) : 0;
                shadow(g, b.x, b.y, 32, 0.4); const f = Mobs.boss(b.type, cyc(b.t, b.state === 'fight' || b.state === 'enter' ? 7 : 11, 8), m); spr(g, f, b.x + sx, b.y); if (b.hit > 18) { g.globalAlpha = 0.8; spr(g, GFX.silhouette(f, '#FFFFFF'), b.x + sx, b.y); g.globalAlpha = 1; }
                if (wind) Txt.draw(g, '!', b.x, b.y - 118, { font: 'L', align: 'center', color: Txt.FIRE, line: UI.INK });
            } });
            for (const q of b.balls) L.push({ y: q.y, f: () => { const z = 18 + Math.abs(Math.sin(q.t * 0.09)) * 12; shadow(g, q.x, q.y, 7, 0.36); light(g, q.x, q.y - z, 20, '#FF5A3A', 0.7); spr(g, Mobs.pingball('#FF7A4A'), q.x, q.y - z); } });
        }
        if (quiz) L.push(...drawChoices(g));
        for (const s of shots) if (s.k !== 'bolt') L.push({ y: s.y + 0.5, f: () => drawShot(g, s) });
        if (ball) L.push({ y: ball.y + 0.6, f: () => drawBall(g) });
        if (gameState.screen === 'play') L.push({ y: player.y + 0.2, f: () => drawHero(g) });
        L.sort((a, b) => a.y - b.y).forEach(o => o.f());
        for (const b of bolts) { const w = b.t < 5 ? 2 : 1; if (b.t % 4 !== 3) Mobs.FX.bolt(g, b.x0, b.y0, b.x1, b.y1, (tick >> 1) + b.x1, w); }
        for (const f of fx) {
            if (f.k === 'boom') spr(g, Mobs.FX.boom(Math.min(9, Math.floor(f.t / 3)), f.hue, f.size), f.x, f.y - f.z);
            else if (f.k === 'slash') spr(g, Mobs.FX.slash(Math.min(2, Math.floor(f.t / 4)), f.hue || 'gold'), f.x, f.y - f.z);
            else if (f.k === 'glow') light(g, f.x, f.y, 34, '#FFF0A0', 1 - f.t / f.life);
            else if (f.k === 'ring') { const r = 8 + f.t * 1.8; g.fillStyle = f.c; g.globalAlpha = 1 - f.t / f.life; for (let i = 0; i < 20; i++) g.fillRect(Math.round(f.x + Math.cos(i * 0.314) * r), Math.round(f.y - f.z + Math.sin(i * 0.314) * r), 2, 2); g.globalAlpha = 1; }
        }
        for (const b of bits) { g.globalAlpha = Math.min(1, (b.life - b.t) / 10); g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y - b.z), b.s, b.s); } g.globalAlpha = 1;
        for (const p of pops) Txt.draw(g, p.txt, p.x, p.y - ease(p.t / 30) * 16, { font: 'b', align: 'center', color: p.color, line: UI.INK, alpha: p.t > 36 ? (46 - p.t) / 10 : 1 });
    }
    function drawBanner(g, W, H, b) {
        const k = b.t < 12 ? ease(b.t / 12) : b.t > b.life - 10 ? (b.life - b.t) / 10 : 1, cx = Math.round(W / 2);
        if (b.mini) { const L = UI.logo(b.a, { up: 1 }), y = Math.round(H * 0.27 + (quiz ? 20 : 0) - (1 - k) * 14); g.globalAlpha = clamp(k, 0, 1); g.drawImage(L, cx - (L.width >> 1), y - (L.height >> 1)); if (b.c) UI.caption(g, b.c, W, y + (L.height >> 1) - 5, { alpha: clamp(k, 0, 1) }); g.globalAlpha = 1; return; }
        const y = Math.round(H * 0.3), h = Math.round(82 * k); if (h < 4) return;
        g.fillStyle = b.warn ? 'rgba(90,8,24,0.86)' : 'rgba(18,12,44,0.84)'; g.fillRect(0, y - (h >> 1), W, h); g.fillStyle = b.warn ? '#FF5A4A' : '#FFC83A'; g.fillRect(0, y - (h >> 1), W, 2); g.fillRect(0, y + (h >> 1) - 2, W, 2);
        if (k < 1) return; const L = UI.logo(b.a, b.warn ? { up: 1, hex: '#FF5A3A', side: '#5A0E1E' } : { up: 1 }); g.drawImage(L, cx - (L.width >> 1), y - 42); if (b.b) Txt.draw(g, b.b, cx, y + 1, { font: 'b', align: 'center', color: '#C8E4FF', line: UI.INK }); Txt.draw(g, b.c, cx, y + 18, { font: 'L', align: 'center', color: '#FFFFFF', line: UI.INK });
    }
    function drawHud(g, W, H) {
        const p = player, m = gameState.mode; if (dialogueState.active) return;
        UI.heroPanel(g, { id: look(p.id), magic: gameState.magic, chance: SLIPS - gameState.slips, chances: SLIPS, hope: !gameState.magic && gameState.clean && p.id === 'jiyul' && m !== GAME_MODE.BOSS, energy: gameState.energy, max: gameState.maxEnergy, score: gameState.score, mood: p.hurtT > 0 ? 'hurt' : p.act === 'attack' || p.act === 'smash' ? 'attack' : '' }, tick);
        UI.hit('face', 5, 5, 48, 48, switchCharacter);
        if (m === GAME_MODE.COLLECTING) { UI.wordPanel(g, { word: currentStageData.word, got: currentStageData.collectedLetters.length, stage: gameState.currentStage, maxStage: gameState.maxStage }, W, tick); UI.credit(g, window.gameCredits, W, H); }
        else if (m === GAME_MODE.QUIZ && quiz) { const w = Math.max(170, Txt.width(currentStageData.word, 'L') * 2 + 34, Txt.width('STAGE 20/20  무슨 뜻일까?', 'b') + 28), x = W - w - 5; UI.panel(g, x, 5, w, 62); Txt.draw(g, `STAGE ${gameState.currentStage}/${gameState.maxStage}  무슨 뜻일까?`, x + w / 2, 11, { font: 'b', align: 'center', color: '#C8C0F8' }); Txt.draw(g, currentStageData.word, x + w / 2, 26, { font: 'L', scale: 2, align: 'center', color: Txt.GOLD, line: UI.INK }); }
        else if (boss && boss.state !== 'talk') UI.bossPanel(g, boss, W, tick);
        if (touch) {
            const [hx, hy] = padHome(); UI.pad(g, stick.on ? stick.x : hx, stick.on ? stick.y : hy, 30, stick.dx * 20, stick.dy * 20, stick.on);
            const ax = W - 42, ay = H - 44, cool = p.cool > 0;
            if (m === GAME_MODE.COLLECTING) UI.round(g, 'fire', ax, ay, 27, cool ? '#B06A7A' : '#F0485E', (x, y) => { const kd = Heroes.WEAPON[p.id]; const a = kd === 'watergun' ? -15 : -48; spr(g, Heroes.prop(kd, a * Math.PI / 180), x + (kd === 'watergun' ? -4 : kd === 'glaive' ? -8 : -9), y + (kd === 'watergun' ? 2 : kd === 'glaive' ? 6 : 6)); }, '공격', firePtr !== null, null, { hold: 1 });
            else UI.round(g, 'fire', ax, ay, 27, cool ? '#8A7AB0' : '#8A5AF0', (x, y) => { spr(g, Heroes.prop('paddle', -0.9, 'pink'), x - 7, y + 3); spr(g, Mobs.pingball('#FFFFFF'), x + 12, y - 12); }, '탁구공', firePtr !== null, null, { hold: 1 });
            UI.round(g, 'chg', ax - (m === GAME_MODE.COLLECTING ? 58 : 0), ay + (m === GAME_MODE.COLLECTING ? 9 : -66), 19, '#4C9AF0', (x, y) => { const nx = TEAM[(TEAM.indexOf(p.id) + 1) % 4], f = Heroes.frame(look(nx), 'idle', 0); g.save(); g.beginPath(); g.arc(x, y - 1, 16, 0, 7); g.clip(); if (look(nx) === 'shark') g.drawImage(f, x - f.ox, y - 67); else g.drawImage(f, x - 47, y - 60);      /* 글씨 위로 눈과 입이 보이는 높이 */ g.restore(); }, '체인지', p.poof > 0, switchCharacter);
        } else if (gameState.currentStage === 1 && spawnT < 330 && m === GAME_MODE.COLLECTING) Txt.draw(g, '방향키 이동   SPACE 공격   C 캐릭터 체인지', W / 2, H - 31, { font: 'b', align: 'center', color: '#FFFFFF', line: UI.INK, alpha: clamp((330 - spawnT) / 30, 0, 1) });
    }
    function drawContinue(g, W, H) {
        const cx = Math.round(W / 2), n = clamp(Math.floor(contT / 60), 0, 9); UI.dim(g, W, H, 0.8); UI.scan(g, W, H);
        let L = UI.logo('GAME OVER', { up: 1 }); g.drawImage(L, cx - (L.width >> 1), Math.round(H * 0.05)); L = UI.logo('CONTINUE?', { up: 1, font: 'b', hex: '#FF6A3A', side: '#5A0E1E' }); g.drawImage(L, cx - (L.width >> 1), Math.round(H * 0.05) + 36);
        const gy = Math.round(H * 0.74); light(g, cx - 70, gy - 24, 60, '#6A5AE0', 0.5); shadow(g, cx - 70, gy, 16, 0.6); spr(g, Heroes.frame(look(player.id), 'crouch', 0, { eye: 'sad', mouth: 'sad' }), cx - 70, gy);
        const sub = (contT % 60) / 60, N = UI.logo(String(n), { up: 2, font: 'l', hex: n <= 3 ? '#FF4A3A' : '#FFFFFF', side: n <= 3 ? '#5A0E1E' : '#2A2A6A' }), k = sub > 0.86 ? 1.25 : 1; g.drawImage(N, Math.round(cx + 44 - N.width * k / 2), Math.round(H * 0.56 - N.height * k / 2), Math.round(N.width * k), Math.round(N.height * k));
        if (Math.floor(tick / 24) % 3) Txt.draw(g, '터치 / SPACE 로 계속하기', cx, H - 46, { font: 'L', align: 'center', color: Txt.GOLD, line: UI.INK });
        UI.panel(g, cx - 56, H - 26, 112, 22, 'navy', { flat: 1 }); Txt.draw(g, 'CREDIT ' + String(window.gameCredits).padStart(2, '0'), cx, H - 21, { font: 'b', align: 'center', color: window.gameCredits > 2 ? Txt.GOLD : Txt.FIRE, line: UI.INK });
    }
    function drawEnd(g, W, H, win) {
        const cx = Math.round(W / 2), cy = Math.round(H * 0.5);
        if (win) { World.set(g, 'dusk', 0, tick, W, H, Math.round(H * 0.7)); Scenes.confetti(g, W, H, tick); } else { UI.dim(g, W, H, 0.8); UI.scan(g, W, H); }
        const E = Endings.INFO[ended], lines = win ? [Endings.label(ended), ...E.win] : [overMsg], w = Math.min(W - 16, win ? 380 : 330), h = win ? 102 : 150, x = cx - w / 2, y = win ? 20 + Math.max(0, Math.round((H - 222) * 0.3)) : cy - h / 2 + 4, by = win ? H - 30 : y + h - 36;      // 이겼을 때: 판, 캐릭터, 단추를 위에서 아래로
        UI.panel(g, x, y, w, h, win ? 'navy' : 'fire'); const L = UI.logo(win ? 'HAPPY ENDING!' : '게임 오버!', win ? { up: 1 } : { up: 1, hex: '#FF6A4A', side: '#4A0E1E' }); g.drawImage(L, cx - (L.width >> 1), y - 18);
        let yy = y + 30; lines.forEach((s, i) => { Txt.wrap(s, w - 30, i ? 'r' : 'b').forEach(q => { Txt.draw(g, q, cx, yy, { font: i ? 'r' : 'b', align: 'center', color: i ? '#FFFFFF' : Txt.GOLD, line: UI.INK }); yy += 15; }); });
        Txt.draw(g, 'SCORE ' + String(gameState.score).padStart(6, '0'), cx, yy + 6, { font: 'L', align: 'center', color: '#FFFFFF', line: UI.INK });
        if (win) { TEAM.map(id => id === 'jiyul' ? E.me : id).forEach((id, k) => Scenes.actor(g, id, 'cheer', cyc(tick + k * 11, 7, 6), cx + Math.round((k - 1.5) * 62), Math.min(H - 35, y + h + 78), { flip: k > 1, pose: E.wear && E.wear[id] ? { wear: E.wear[id] } : undefined })); if (fresh) { const q = '새 엔딩!', nw = Txt.width(q, 'b') + 18, up = Math.floor(tick / 16) % 2; UI.panel(g, x + 4, y - 12 - up, nw, 21, 'pink', { flat: 1 }); Txt.draw(g, q, x + 4 + nw / 2, y - 7 - up, { font: 'b', align: 'center', color: '#FFFFFF', line: UI.STYLES.pink.lo }); } }
        else { shadow(g, cx - 104, y + h - 14, 14, 0.5); spr(g, Heroes.frame(look(player.id), 'crouch', 0, { eye: 'sad', mouth: 'sad' }), cx - 104, y + h - 14); }
        if (contAge > 20) { const mx = cx + (win ? -52 : 24); if (Save.has()) drawMenu(g, mx, by, { go: again, anew: restartGame }, '이어하기'); else UI.button(g, 'again', '다시 시작', win ? cx - 106 : cx - 50, by, 100, 26, 'red', restartGame, {}); if (win && !ask) UI.button(g, 'ends', '엔딩 모음', Save.has() ? cx + 60 : cx + 6, by, Save.has() ? 88 : 100, Save.has() ? 25 : 26, 'violet', openEnds); }
    }
    function draw() {
        const g = Display.g, W = Display.W, H = Display.H, s = gameState.screen;
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
        if (s === 'loading') { g.fillStyle = '#120C22'; g.fillRect(0, 0, W, H); }
        else if (s === 'title') { const q = Scenes.title; q.draw(g, W, H); if (q.menu && q.t > 60 && !q.out) drawMenu(g, W / 2, H - 27, { go: () => q.go(resume), anew: () => q.go(showOpening) }, saveLabel(), saveIcon()); const n = Save.seen().length; if (n && q.t > 60 && !q.out && !ask) UI.button(g, 'ends', `엔딩 ${n}/${Endings.ORDER.length}`, 6, 6, 74, 21, 'violet', openEnds); }
        else if (s === 'cut') cutscene.draw(g, W, H);
        else if (s === 'magic') drawMagic(g, W, H);
        else if (s === 'win') drawEnd(g, W, H, true);
        else if (s === 'ends') Endings.gallery(g, W, H, tick, Save.seen(), id => showEnding(id, 'view'), closeEnds);
        else {
            g.save(); if (shake > 0) g.translate(Math.round(Math.sin(shake * 2.3) * shake * 0.4), Math.round(Math.cos(shake * 1.7) * shake * 0.25));
            drawField(g, W, H); g.restore();
            if (flash > 0) { g.fillStyle = `rgba(255,70,70,${flash * 0.07})`; g.fillRect(0, 0, W, H); }
            if (s === 'continue') drawContinue(g, W, H); else if (s === 'over') drawEnd(g, W, H, false);
            else {
                drawHud(g, W, H); if (banner) drawBanner(g, W, H, banner);
                if (dialogueState.active) UI.dialog(g, dialogueState.dialogues[dialogueState.currentIndex], dialogueState.age, W, H, tick);
                if (toastMsg) UI.toast(g, toastMsg, W, H, tick);          // 알림은 항상 맨 위
                if (trans) Scenes.fade(g, W, H, trans.t / 14);
            }
        }
        if (ask) drawAsk(g, W, H);
        UI.flip();
    }

    // ---------- 시작 ----------
    let lastT = 0, acc = 0;
    function loop(now) {
        requestAnimationFrame(loop);
        acc += Math.min(100, now - lastT); lastT = now;         // 화면 주사율과 상관없이 초당 60번 갱신
        while (acc >= 16.6) { update(); acc -= 16.667; }
        draw();
    }
    async function boot() {
        Display.init(document.getElementById('gameCanvas')); bindInput(); draw();
        await Txt.load(); showTitle(); lastT = performance.now(); requestAnimationFrame(loop);
    }
    return { boot, startGame, restartGame, showTitle, showOpening, showEnding, resume, save, startStage, startQuiz, switchCharacter, stageCleared, update, draw, get cut() { return cutscene; }, get dbg() { return { mobs, cards, potions, poisons, shots, quiz, boss, ball, wait, toastMsg, banner, scroll, scene, bake, hold }; } };
})();
const restartGame = Game.restartGame;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', Game.boot); else Game.boot();
