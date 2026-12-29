// ============================================================
// 타이틀 / 오프닝 장면과 컷신 엔진 (엔딩은 endings.js)
// 규칙: 모든 인물은 지면(gy)에 발을 딛고 그림자를 가진다. 뜨는 것은 UFO, 음표, 반짝임뿐이다.
// ============================================================
const Scenes = (() => {
    const { spr, shadow, light, clamp, lerp, hash, ramp, makeCanvas, Sculpt } = GFX;
    const TAU = Math.PI * 2, D = Math.PI / 180;
    const mod = (a, n) => ((a % n) + n) % n;
    const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const CYCLE = { walk: 25.6, run: 33.6 };             // 한 걸음 주기에 나아가는 거리(px). 발이 미끄러지지 않게 이동 거리에 맞춘다
    const gait = (dist, act = 'walk', id) => id === 'shark' ? Shark.stride(dist, act) : Math.floor(mod(dist / CYCLE[act], 1) * 8);

    // ---------- 배우 ----------
    function actor(g, id, act, i, x, y, o = {}) {
        // 왼쪽을 볼 때도 아빠 옷의 글자가 거꾸로 보이지 않게 한다
        const f = Heroes.frame(id, act, mod(i, Heroes.frames(act, id)), o.flip && Heroes.CAST[id] && Heroes.CAST[id].track ? { ...o.pose, mir: 1 } : o.pose);
        shadow(g, x, y, o.sr || 13, o.sa || 0.34);
        spr(g, f, x, y - (o.z || 0), o.flip);
    }
    const mob = (g, ch, i, x, y, mood, flip) => { shadow(g, x, y, 11, 0.32); spr(g, Mobs.letter(ch, mod(i, 6), mood || 'angry'), x, y, flip); };
    const boss = (g, type, t, x, y, mood, o, flip) => { shadow(g, x, y, 30, 0.38); spr(g, Mobs.boss(type, mod(Math.floor(t / 8), 8), mood || 'n', o), x, y, flip); };
    const cyc = (t, per, n) => mod(Math.floor(t / per), n);

    // ---------- 효과 ----------
    const rayCache = new Map();
    function rays(g, x, y, r, t, hex, a = 0.5) {
        const k = cyc(t, 5, 8), key = r + hex + k;
        let c = rayCache.get(key);
        if (!c) {
            const [cv, cg] = makeCanvas(r * 2, r * 2), im = cg.createImageData(r * 2, r * 2), C = GFX.hexToRgb(hex);
            for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) {
                const dx = i - r + 0.5, dy = j - r + 0.5, d = Math.hypot(dx, dy) / r; if (d >= 1) continue;
                const q = mod(Math.atan2(dy, dx) / TAU * 12 + k / 8, 1);
                let v = (q < 0.5 ? 1 : 0.25) * (1 - d);
                v = Math.floor(v * 5 + GFX.bayer(i, j)) / 5;
                const n = (j * r * 2 + i) * 4; im.data[n] = C[0]; im.data[n + 1] = C[1]; im.data[n + 2] = C[2]; im.data[n + 3] = v * 255;
            }
            cg.putImageData(im, 0, 0); if (rayCache.size > 60) rayCache.clear(); rayCache.set(key, c = cv);
        }
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(c, Math.round(x - r), Math.round(y - r)); g.restore();
    }
    // 점점 어두워지는 점묘 전환
    const pat = {};
    function fade(g, W, H, k) {
        k = clamp(Math.round(k * 8), 0, 8); if (!k) return;
        if (k === 8) { g.fillStyle = '#0A0618'; g.fillRect(0, 0, W, H); return; }
        if (!pat[k]) { const [c, cg] = makeCanvas(8, 8); cg.fillStyle = '#0A0618'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (GFX.bayer(x, y) * 8 < k) cg.fillRect(x, y, 1, 1); pat[k] = c; }
        g.fillStyle = g.createPattern(pat[k], 'repeat'); g.fillRect(0, 0, W, H);
    }
    const twinkle = (g, x, y, t, col = '#FFF6B8', R = 4) => { const k = Math.sin(t * 0.12); if (k > 0) UI.star(g, x, y, Math.max(1, Math.round(k * R)), col); };
    function notes(g, x, y, t, n = 3) {
        for (let i = 0; i < n; i++) { const p = mod(t * 0.012 + i / n, 1); g.globalAlpha = p > 0.75 ? (1 - p) * 4 : 1; spr(g, Mobs.note(i % 2, ['#FFFFFF', '#FFD24A', '#FF9AC8'][i % 3]), x + Math.sin(p * 9 + i * 2) * 9 + (i - 1) * 12, y - p * 34); g.globalAlpha = 1; }
    }
    function dust(g, x, y, t, seed = 0) { for (let i = 0; i < 4; i++) { const p = mod(t * 0.045 + i / 4, 1), r = Math.round(1 + p * 3); g.globalAlpha = (1 - p) * 0.6; g.fillStyle = '#FFF4E0'; g.fillRect(Math.round(x - 8 - p * 18), Math.round(y - 1 - p * 7 - hash(i, seed) * 3), r, r); } g.globalAlpha = 1; }
    const words = ['A', 'B', 'C', 'CAT', 'DOG', 'SUN'];
    function study(g, x, y, t) {
        for (const k of [0, 1]) {
            const T = t + k * 45, n = Math.floor(T / 90), p = mod(T, 90) / 90;
            Txt.draw(g, words[mod(n * 2 + k, 6)], x + (k ? 12 : -8) + Math.sin(p * 5) * 3, y - p * 22, { font: 'b', align: 'center', color: k ? '#FFE36B' : '#FFFFFF', line: '#2A1C5A', alpha: p < 0.12 ? p * 8 : p > 0.75 ? (1 - p) * 4 : 1 });
        }
    }
    function bang(g, x, y, t) { const j = Math.abs(Math.sin(t * 0.2)) * 3; Txt.draw(g, '!', x, y - j, { font: 'L', scale: 1, align: 'center', color: Txt.FIRE, line: '#2A0A18' }); }

    // ---------- 소품 ----------
    const props = {};
    const once = (k, f) => props[k] || (props[k] = f());
    const bigPaddle = (face, a) => once('bp' + face + a, () => {
        const s = new Sculpt(150, 150, 75, 75), W = ramp('#DDA05C'), R = ramp(face === 'pink' ? '#FF6FA6' : '#8E48E0', { contrast: 1.1 });
        const at = (p, q) => [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)];
        s.limb(W, ...at(-46, 0), 5.4, ...at(-14, 0), 6, { ao: 0.4 }); for (let k = -42; k < -20; k += 5) s.tone(-1.2, ...at(k, -5), ...at(k + 2, 5), { onRamp: W });
        s.ball(W, ...at(12, 0), 31, 28, { rot: a, flat: 0.8 }); s.ball(R, ...at(12, 0), 28.6, 25.6, { rot: a, ao: 0, flat: 0.72 });
        s.blob(W, [at(-17, -9), at(-9, -20), at(-9, 20), at(-17, 9)], { inflate: 3, ao: 0.5 });
        s.tone(1.4, ...at(18, -18), ...at(32, -8), { onRamp: R }); s.tone(1.4, ...at(15, -17), ...at(31, -6), { onRamp: R });
        return s.bake();
    });
    const noPong = () => once('nopong', () => {
        const s = new Sculpt(64, 84, 32, 80), R = ramp('#E8344A'), W = Heroes.WHITE, P = ramp('#9A6A44');
        s.limb(P, 0, -36, 2.4, 0, 0, 2.6); s.ball(R, 0, -50, 26, 26, { flat: 0.8 }); s.ball(W, 0, -50, 20.5, 20.5, { flat: 0.95, ao: 0.4 });
        Heroes.ITEM.paddle(s, [-7, -41], -48 * D, 'purple'); s.limb(R, -15, -65, 2.6, 15, -35, 2.6, { lift: 6 });
        return s.bake();
    });
    function beam(g, x, y0, y1, w0, w1, hex, a) {
        g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hex;
        for (let y = y0; y < y1; y++) { const k = (y - y0) / (y1 - y0), w = lerp(w0, w1, k); g.globalAlpha = a * (y % 2 ? 1 : 0.7) * (1 - k * 0.45); g.fillRect(Math.round(x - w), y, Math.round(w * 2), 1); }
        g.restore();
    }
    function spot(g, x0, x1, y1, w, hex, a) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hex; for (let y = 0; y < y1; y++) { const k = y / y1, r = 2 + w * k; g.globalAlpha = a * (y % 2 ? 1 : 0.65); g.fillRect(Math.round(lerp(x0, x1, k) - r), y, Math.round(r * 2), 1); } g.restore(); }
    function show(g, kind, x, y, t, hex, list) {              // 무기 등장: 빛줄기 + 받침 빛 + 반짝임
        rays(g, x, y, 62, t, hex, 0.75); light(g, x, y, 34, hex, 0.9);
        for (const [a, dx, dy] of list) spr(g, Heroes.prop(kind, a * D), x + dx, y + dy + Math.round(Math.sin(t * 0.06) * 2));
        for (let i = 0; i < 6; i++) twinkle(g, x + Math.cos(i * 1.05 + t * 0.01) * 38, y + Math.sin(i * 1.05 + t * 0.01) * 26, t + i * 17);
    }
    const petals = (g, W, H, t) => { for (let i = 0; i < 26; i++) { const x = mod(hash(i, 1) * W - t * (0.4 + hash(i, 2) * 0.5) + Math.sin(t * 0.02 + i) * 12, W + 10), y = mod(hash(i, 3) * H + t * (0.3 + hash(i, 4) * 0.4), H); g.fillStyle = i % 3 ? '#FFC0DA' : '#FFE4F0'; g.fillRect(Math.round(x), Math.round(y), 2, i % 2 + 1); } };
    const confetti = (g, W, H, t) => { const C = ['#FF5A7A', '#FFD23E', '#5AD0FF', '#8AE05A', '#C08CFF']; for (let i = 0; i < 60; i++) { const y = mod(hash(i, 3) * H + t * (0.7 + hash(i, 4)), H), x = mod(hash(i, 1) * W + Math.sin(t * 0.04 + i) * 9, W); g.fillStyle = C[i % 5]; const f = Math.sin(t * 0.15 + i) > 0; g.fillRect(Math.round(x), Math.round(y), f ? 3 : 1, f ? 2 : 3); } };

    // ============================================================
    // 타이틀
    // ============================================================
    const title = {
        t: 0, out: 0, done: null, menu: false, magic: false,           // menu: 저장된 판이 있어서 단추(이어하기/처음부터)로 고른다. magic: 그 판에서 변신 중
        start(done, saved = null) { this.t = 0; this.out = 0; this.done = done; this.menu = !!saved; this.magic = !!saved && saved.magic; },
        press() { if (this.t > 40 && !this.out && !this.menu) this.out = 1; else if (this.t <= 40) this.t = 41; },
        go(f) { if (!this.out) { this.done = f; this.out = 1; } },
        update() { this.t++; if (this.out && ++this.out > 26) { this.out = 0; const f = this.done; this.done = null; if (f) f(); } },
        draw(g, W, H) {
            const t = this.t, gy = H - 31, fy = gy - 19, hit = 36;
            const c = TitleSmash.clock(t, W), shake = (t >= hit && t < hit + 14 ? Math.round(Math.sin(t * 2.4) * (hit + 14 - t) * 0.35) : 0) + TitleSmash.shake(c.g), pan = c.m * TitleSmash.PAN;
            g.save(); g.translate(0, shake);
            World.set(g, 'dusk', pan, t, W, H, fy);
            this.march(g, W, gy, t, c);
            // 로고
            const L = [UI.logo('탁구 헌터 J', { up: 2 })];
            const top = UI.logo('잉글리쉬', { up: 1, hex: '#7CC4FF', side: '#1E3A8A', rim: '#F4FBFF' });
            const th = L.reduce((a, c) => a + c.height - 14, 0), y0 = Math.max(0, Math.round((gy - 92 - th - top.height) * 0.45));
            const yl = y0 + top.height - 9, cx = Math.round(W / 2);
            if (t >= hit) {
                const lw = Math.max(...L.map(c => c.width)) / 2, py = yl + Math.round(th / 2), k = ease((t - hit) / 16), off = Math.min(lw - 8, W / 2 - 46);
                rays(g, cx, py, 110, t * 0.6, '#FFD27A', 0.5 * k);
                spr(g, bigPaddle('purple', -125 * D), cx - off * k, py + 4 - Math.round(Math.sin(t * 0.04) * 2)); spr(g, bigPaddle('pink', -55 * D), cx + off * k, py + 4 + Math.round(Math.sin(t * 0.04) * 2));
            }
            if (t > 6) { const k = ease((t - 6) / 16); g.drawImage(top, Math.round(cx - top.width / 2), Math.round(lerp(-60, y0, k))); }
            if (t >= 22) {
                let y = yl; const s = t < hit ? lerp(4, 1, Math.pow((t - 22) / (hit - 22), 2)) : 1;
                for (const c of L) {
                    if (s === 1) { g.drawImage(c, Math.round(cx - c.width / 2), y); this.shine(g, c, Math.round(cx - c.width / 2), y, t - hit); }
                    else { g.globalAlpha = 1 / s; g.drawImage(c, Math.round(cx - c.width * s / 2), Math.round(y + c.height / 2 - c.height * s / 2), Math.round(c.width * s), Math.round(c.height * s)); g.globalAlpha = 1; }
                    y += c.height - 14;
                }
                if (t >= hit && t < hit + 26) { const p = (t - hit) / 26; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, r = 60 + ease(p) * (70 + hash(i, 1) * 50); g.fillStyle = i % 3 ? '#FFE9B0' : '#FFFFFF'; g.globalAlpha = 1 - p; const q = Math.round((1 - p) * 5); g.fillRect(Math.round(cx + Math.cos(a) * r * 1.5), Math.round(yl + th * 0.6 + Math.sin(a) * r * 0.4), q, q); } g.globalAlpha = 1; }
                if (t > hit + 10) {
                    const sub = 'ENGLISH PING PONG HUNTER', a = ease((t - hit - 10) / 14); Txt.draw(g, sub, cx, y + 1 + (1 - a) * 6, { font: 'b', align: 'center', color: ['#FFFFFF', '#FFF0C8', '#FFD98A'], line: '#3A1450', alpha: a });
                    for (let i = 0; i < 5; i++) twinkle(g, cx + (hash(i, 7) - 0.5) * Math.min(W - 30, 330), yl + 10 + hash(i, 8) * (th - 20), t * 0.8 + i * 41, '#FFFFFF', 5);
                }
            }
            if (c.g >= 0) TitleSmash.words(g, TitleSmash.at(c.m, 0, W), TitleSmash.fortX(W), gy, c.g, t, this.magic);
            if (!this.menu && t > hit + 24 && (Math.floor(t / 24) % 4 !== 3 || this.out)) {
                const y = H - 21; const s = '터치해서 시작!', w = Txt.width(s, 'L') + 36;
                UI.panel(g, cx - w / 2, y - 5, w, 26, 'red', { flat: 1 }); Txt.draw(g, s, cx, y + 1, { font: 'L', align: 'center', color: ['#FFFFFF', '#FFF6D0', '#FFE08A'], line: '#5A0E28' });
            }
            g.restore();
            if (t < 12) fade(g, W, H, 1 - t / 12);
            if (this.out) { g.fillStyle = `rgba(255,255,255,${clamp(Math.floor(this.out / 3) / 6, 0, 1)})`; g.fillRect(0, 0, W, H); }
        },
        shine(g, c, x, y, t) {
            const p = mod(t, 210); if (p > 46) return;
            const k = once('shine', () => makeCanvas(8, 8)[0]); if (k.width !== c.width || k.height !== c.height) { k.width = c.width; k.height = c.height; }
            const q = k.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, k.width, k.height); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#FFFFFF';
            const m = once('shineM', () => makeCanvas(8, 8)[0]); if (m.width !== c.width || m.height !== c.height) { m.width = c.width; m.height = c.height; }
            const n = m.getContext('2d'); n.clearRect(0, 0, m.width, m.height); n.fillStyle = '#fff'; const bx = p / 46 * (c.width + 60) - 30; for (let j = 0; j < c.height; j++) { n.fillRect(Math.round(bx - j * 0.6), j, 10, 1); n.fillRect(Math.round(bx - j * 0.6) + 13, j, 3, 1); }
            q.drawImage(m, 0, 0); g.globalAlpha = 0.6; g.drawImage(k, x, y); g.globalAlpha = 1;
        },
        // 캐릭터 행진: 화면 이동 속도 + 배경 이동 속도 = 실제 걷는 속도
        // 도중에 크림이가 변신해 강스매시로 ABC 본부를 무너뜨린다. 그동안 모두 멈춰 서서 구경한다 (title-smash.js)
        march(g, W, gy, t, c) {
            const S = TitleSmash, v = S.V, pan = S.PAN, walk = v + pan, at = k => S.at(c.m, k, W), step = k => c.m * walk + k * 9, stop = c.g >= 0, G = c.g, by = gy - 5, px0 = S.fortX(W), lapPan = S.lap(W) / v * pan;
            for (let j = c.n - 1; j <= c.n + 1; j++) { const fx = px0 + (j - c.n) * lapPan - c.since * pan + (c.n === 0 && !c.done && !stop ? (84 - c.m) * pan : 0); if (j >= 0 && fx > -90 && fx < W + 70) S.fort(g, fx, by, j === c.n && stop ? G : -1, j < c.n || (j === c.n && c.done), t); }
            // 구경하는 친구들: 깜짝 -> 기대 -> 어라? -> 깜짝 -> 만세
            const mood = k => { const q = G - k * 5; return q < 14 ? ['idle', 'n', 'smile'] : q < 146 ? ['wow', 'wow', 'o'] : q < 200 ? ['cheer', 'happy', 'big'] : q < 262 ? ['idle', 'n', 'open'] : q < 316 ? ['idle', 'blink', 'line'] : q < 412 ? ['wow', 'wow', 'o'] : ['cheer', 'happy', 'big']; };
            const watch = (id, k, x) => { const [a, e, m] = mood(k); if (id === 'harin') actor(g, id, 'sigBear', 0, x, gy, { z: a === 'cheer' ? Math.round(Math.abs(Math.sin(t * 0.14)) * 5) : 0, pose: { ff: [-3, 0], fb: [4, 0], by: 0, eye: e, mouth: m } }); else actor(g, id, a, cyc(t + k * 11, a === 'wow' ? 8 : a === 'cheer' ? 7 : 10, 6), x, gy, { pose: a === 'idle' ? { eye: e, mouth: m } : undefined }); };
            // 크림이: 보라 러버 / 핑크 러버로 번갈아 공 튀기기. 변신한 뒤에는 화면 밖으로 나갈 때까지 귀요미 크림이
            let x = at(0);
            if (stop) { S.ball(g, x, px0, gy, G, t); S.hero(g, x, gy, G, t, this.magic); }
            else if (this.magic || S.cute(c, W)) actor(g, 'shark', 'walk', gait(step(0), 'walk', 'shark'), x, gy);
            else { const i = mod(Math.floor(step(0) / CYCLE.walk * 8), 16); actor(g, 'jiyul', 'sigBall', i, x, gy); if (i % 8 === 0) UI.star(g, x + 24, gy - 26, 3, i < 8 ? '#C890FF' : '#FF9AC8'); }
            if (stop) { watch('seeun', 1, at(1)); watch('choi', 2, at(2)); watch('harin', 3, at(3)); if (G > 420) for (let i = 0; i < 4; i++) { const p = mod(t * 0.014 + i / 4, 1); g.globalAlpha = 1 - p; spr(g, Mobs.heart(['#FF6A9A', '#FFB02E', '#8A6AF0', '#5AC8FF'][i]), at(i) + Math.sin(p * 6 + i) * 6, gy - 74 - p * 22); g.globalAlpha = 1; } S.front(g, px0, by, G, t); return; }
            // 쓰리실버: 귀에 연필, 단어 외우기
            x = at(1); actor(g, 'seeun', 'sigStudy', gait(step(1)), x, gy); study(g, x + 4, gy - 66, t);
            // 초2: 걸으면서 아이돌 안무
            x = at(2); {
                const b = cyc(t, 14, 8), A = [[[-4, 7], [6, 6, -1]], [[-8, -5, 1], [6, 7]], [[-6, 4, 1], [9, -7, -1]], [[4, 2, -1], [9, -7, -1]], [[-7, -7, 1], [8, -7, -1]], [[-7, -7, 1], [8, -7, -1]], [[-6, 5, 1], [7, 5, -1]], [[6, -1, -1], [10, -1, -1]]][b], j = mod(t, 112) - 56, z = j >= 0 && j < 28 ? Math.round(Math.sin(j / 28 * Math.PI) * 13) : 0;
                actor(g, 'choi', z ? 'jump' : 'walk', z ? 0 : gait(step(2)), x, gy, { z, sr: z ? 10 : 13, flip: b === 6, pose: z ? undefined : { hf: A[0], hb: A[1], armFOver: A[0][1] < 0, eye: b > 1 && b < 6 ? 'happy' : 'n', mouth: 'open', sway: Math.round(Math.sin(t * 0.11) * 2) } });
                notes(g, x, gy - 62, t); if (z) for (let i = 0; i < 4; i++) twinkle(g, x + [-22, 20, -16, 24][i], gy - [50, 58, 22, 26][i] - z, t * 2 + i * 13, '#FF9AC8', 4);
            }
            // 아린: 곰인형을 떨어뜨리고 → 놀라 돌아가 줍고 → 달려서 따라붙기
            const run = 1.75, p0 = W * 0.2, px = at(3), T = px >= p0 ? (px - p0) / v : -1, x0 = p0, y = gy;
            const E = 175, end = (E * (run - pan)) / (run - pan - v);
            const bearAt = tt => x0 - pan * tt;                     // 떨어진 인형은 땅과 함께 흐른다
            if (T < 0 || T > end) actor(g, 'harin', 'sigBear', gait(step(3)), px, y);
            else {
                const stopX = x0 + v * 40, w0 = stopX - pan * (T - 40);
                if (T < 150) { const h = T < 14 ? Math.round(Math.sin(T / 14 * Math.PI) * 10 + (1 - T / 14) * 24) : T < 24 ? Math.round(Math.sin((T - 14) / 10 * Math.PI) * 5) : 0; const bx = bearAt(T) + 7; shadow(g, bx, y, 6, 0.3); spr(g, Heroes.prop('bear', T < 14 ? T * 0.2 : 1.35), bx, y - 5 - h); }
                if (T < 40) actor(g, 'harin', 'walk', gait(step(3)), x0 + v * T, y);
                else if (T < 78) { actor(g, 'harin', 'wow', cyc(T, 5, 2), w0, y, { flip: T > 58 }); bang(g, w0 + 1, y - 84, T); }
                else if (T < 100) { const k = (T - 78) / 22, a = stopX - pan * 38, b = bearAt(100) + 18; actor(g, 'harin', 'run', gait(T * 2.4, 'run'), lerp(a, b, k), y, { flip: true }); }
                else if (T < 150) actor(g, 'harin', 'crouch', 0, bearAt(T) + 18, y, { flip: true });
                else if (T < E) { const hx = lerp(bearAt(150) + 18, x0 + 0, (T - 150) / (E - 150)); actor(g, 'harin', 'sigBear', 0, hx, y, { pose: { eye: 'happy' } }); spr(g, Mobs.heart('#FF6A9A'), hx + 2, y - 74 - Math.round((T - 150) * 0.5)); }
                else { const hx = x0 + (run - pan) * (T - E); actor(g, 'harin', 'run', gait(run * T, 'run'), hx, y, { pose: { hf: [7, 6, -1], hb: [7, 5, -1], armFOver: true } }); spr(g, Heroes.prop('bear', 0.12), hx + 7, y - 24); dust(g, hx, y, T); }
            }
        }
    };

    // ============================================================
    // 컷신 엔진
    // ============================================================
    function cut(list, onEnd) {
        const st = { i: 0, age: 0, t: 0, dist: 0, tr: 14, going: false, over: false };
        const sc = () => list[st.i];
        const typing = W => sc().text && st.age * UI.speed < UI.total(sc().text, W);
        function go(n) {
            if (n >= list.length) { if (!st.over) { st.over = true; onEnd(); } return; }
            const same = list[n].set === sc().set && !list[n].cut; st.i = n; st.age = 0; if (!same) st.tr = 14; if (list[n].reset) st.dist = 0;
        }
        return {
            get index() { return st.i; }, get length() { return list.length; }, st, goto: go,
            press() { if (st.over || st.going) return; if (typing(Display.W)) { st.age = 9999; return; } if (st.age < 8) return; this.next(); },
            list,
            next() { const n = st.i + 1, same = n < list.length && list[n].set === sc().set && !list[n].cut; if (same) go(n); else { st.going = true; st.tr = -12; } },
            skip() { if (!st.over) { st.over = true; onEnd(); } },
            update() {
                st.t++; if (st.age < 9000) st.age++; else st.age++;
                const s = sc(); if (s.walk) st.dist += s.walk;
                if (st.going) { if (++st.tr >= 0) { st.going = false; go(st.i + 1); if (!st.over) st.tr = 14; } } else if (st.tr > 0) st.tr--;
                if (s.dur && !st.going && st.age >= s.dur && st.age < 9000) this.next();
            },
            draw(g, W, H) {
                const s = sc(), fy = Math.round(H * (s.fy || 0.5)), gy = Math.round(lerp(fy, UI.boxTop(H), 0.74)), t = st.t, age = st.age > 9000 ? st.age - 9999 + 120 : st.age;
                const c = { g, W, H, fy, gy, t, age, cx: Math.round(W / 2), dist: st.dist, talk: !!typing(W) };
                g.save();
                if (s.shake && age < 26) g.translate(0, Math.round(Math.sin(age * 2.2) * (26 - age) * 0.16));
                World.set(g, s.set, s.scroll ? s.scroll(c) : 0, t, W, H, fy);
                s.draw(c); g.restore();
                if (s.text) UI.dialog(g, s, st.age, W, H, t); else if (s.dur === undefined && age > 40 && Math.floor(t / 24) % 3) Txt.draw(g, '▶ 터치해서 계속', W - 12, H - 20, { font: 'b', align: 'right', color: Txt.GOLD, line: UI.INK });
                UI.button(g, 'skip', 'SKIP ≫', W - 66, 7, 59, 21, 'steel', () => this.skip());
                if (st.tr > 0) fade(g, W, H, st.tr / 14); else if (st.tr < 0) fade(g, W, H, 1 + st.tr / 12);
            }
        };
    }

    // ============================================================
    // 오프닝 20장면
    // ============================================================
    // 탁구장 앞에서 출발해 화면이 크림이를 따라간다. 건물은 땅과 같은 속도로 지나간다
    const walkX = c => Math.min(c.W * 0.24 + c.dist, c.W * 0.5), camS = c => Math.max(0, c.dist - c.W * 0.26);
    const redScroll = c => 300 + Math.max(0, 0);
    const ufos = (c, n) => { for (let i = 0; i < n; i++) { const b = i === 0, x = c.cx + [40, -150, 170, -70, 240][i] + Math.sin(c.t * 0.02 + i * 2) * 14, y = [40, 34, 62, 78, 30][i] + Math.sin(c.t * 0.035 + i) * 5 + (1 - ease(c.age / 40 + (c.enter ? 0 : 1))) * -90; spr(c.g, Mobs.ufo(cyc(c.t, 8, 4), b), x, y); } };
    const army = (c, back) => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', n = back ? 16 : 10, y = back ? c.gy - 26 : c.gy + 12, sp = c.W / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * sp; if (!back && Math.abs(x - c.cx) < 34) continue; if (!back && x < 100) continue; mob(c.g, A[back ? i : 16 + i], cyc(c.t, 7, 6) + i, x, y + (i % 2) * 3, 'angry', x < c.cx); } };
    const alarm = c => { const a = Math.max(0, Math.sin(c.t * 0.09)) * 0.16; c.g.fillStyle = `rgba(255,30,40,${a})`; c.g.fillRect(0, 0, c.W, c.H); };
    const team = (c, L) => L.forEach(([id, act, dx, o = {}], k) => actor(c.g, id, act, o.i !== undefined ? o.i : cyc(c.t + k * 9, o.per || 9, 60), c.cx + dx, c.gy + (o.dy || 0), o));
    const opening = [
        { set: 'street', scroll: camS, walk: 0.8, dur: 170, reset: 1, draw: c => { actor(c.g, 'jiyul', 'walk', gait(c.dist), walkX(c), c.gy); if (c.age < 150) UI.caption(c.g, '어느 평화로운 오후', c.W, 18, { font: 'b' }); } },
        { set: 'street', scroll: camS, walk: 0.8, speaker: '크림이', text: '후~ 오늘 탁구 특훈 완료!\n역시 스매싱은 내가 최고라니까?', face: { eye: 'happy' }, draw: c => { actor(c.g, 'jiyul', 'walk', gait(c.dist), walkX(c), c.gy, { pose: c.talk ? { mouth: cyc(c.t, 6, 2) ? 'open' : 'smile', eye: 'happy' } : undefined }); twinkle(c.g, walkX(c) + 22, c.gy - 60, c.t); } },
        { set: 'street', scroll: camS, walk: 1.75, dur: 190, draw: c => { const i = mod(Math.floor(c.dist / CYCLE.walk * 8), 16); actor(c.g, 'jiyul', 'sigBall', i, walkX(c), c.gy); dust(c.g, walkX(c), c.gy, c.t); notes(c.g, walkX(c) - 14, c.gy - 72, c.t); } },
        { set: 'street', scroll: camS, walk: 0.8, speaker: '크림이', text: '이제 집에 가서 영어 단어 외워야지!\nCAT, DOG, SUN... 오늘도 완벽하게!', draw: c => { actor(c.g, 'jiyul', 'walk', gait(c.dist), walkX(c), c.gy); study(c.g, walkX(c) + 4, c.gy - 82, c.t); } },
        { set: 'streetRed', scroll: redScroll, shake: 1, speaker: '크림이', text: '비상!! 상공에 미확인 비행물체!\n...UFO다! 적기 출현!!', face: { eye: 'wow', mouth: 'o' }, draw: c => { c.enter = 1; ufos(c, 5); actor(c.g, 'jiyul', 'wow', cyc(c.t, 7, 2), c.cx - 60, c.gy); bang(c.g, c.cx - 58, c.gy - 98, c.t); alarm(c); } },
        { set: 'streetRed', scroll: redScroll, speaker: '???', text: '쿠하하하! 영어 제국 침공군이 도착했다!\n이 마을은 이제 우리 영토다!', draw: c => {
            ufos(c, 5); const bx = c.cx + 40 + Math.sin(c.t * 0.02) * 14; beam(c.g, bx, 52, c.gy + 2, 14, 40, '#8AF0FF', 0.34); light(c.g, bx, c.gy, 40, '#8AF0FF', 0.6);
            const p = ease(c.age / 60), f = Mobs.boss('boss20', 0, 'angry'); shadow(c.g, bx, c.gy, 28, 0.4); c.g.globalAlpha = 0.95; spr(c.g, GFX.silhouette(f, '#140A2A'), bx, c.gy - (1 - p) * 60); c.g.globalAlpha = 1; actor(c.g, 'jiyul', 'wow', 1, c.cx - 96, c.gy); alarm(c); } },
        { set: 'streetRed', scroll: redScroll, shake: 1, cut: 1, speaker: 'ABC 대마왕', text: '나는 영어 제국 총사령관, ABC 대마왕!\n알파벳 군단이여, 총공격하라! 크크크!', face: { mood: 'angry' }, draw: c => { ufos(c, 5); army(c, true); rays(c.g, c.cx, c.gy - 50, 90, c.t, '#FF7A9A', 0.5); boss(c.g, 'boss20', c.t, c.cx, c.gy - 4, 'angry'); army(c, false); alarm(c); } },
        { set: 'streetRed', scroll: redScroll, speaker: 'ABC 대마왕', text: '지금부터 탁구 금지령을 선포한다!\n모두 영어 문제집만 풀어라! 하하하!', draw: c => {
            ufos(c, 3); army(c, true); const x = c.cx + 74, d = ease(c.age / 16); shadow(c.g, x, c.gy, 13); spr(c.g, noPong(), x, c.gy - (1 - d) * 70);
            for (let i = 0; i < 6; i++) { const C = ['#E8485A', '#4C9AF0', '#5AC24E', '#FFC63A', '#9A6AF0', '#FF8FC0'][i], y = c.gy - i * 6; if (!i) shadow(c.g, c.cx - 76, c.gy, 18); c.g.fillStyle = UI.INK; c.g.fillRect(c.cx - 94 + (i % 2) * 3, y - 7, 34, 7); c.g.fillStyle = C; c.g.fillRect(c.cx - 93 + (i % 2) * 3, y - 6, 32, 5); c.g.fillStyle = '#FFF8EA'; c.g.fillRect(c.cx - 93 + (i % 2) * 3, y - 4, 32, 2); }
            boss(c.g, 'boss20', c.t, c.cx, c.gy, 'angry'); } },
        { set: 'streetRed', scroll: redScroll, cut: 1, speaker: '크림이', text: '뭐라고?! 탁구는 내 심장이다!\n침략자들, 절대 용서 못 해!', face: { eye: 'angry', mouth: 'grit' }, draw: c => {
            for (let i = 0; i < 4; i++) mob(c.g, 'ABCD'[i], cyc(c.t, 7, 6) + i, c.cx + 92 + i * 34, c.gy - 8 + (i % 2) * 10); const x = c.cx - 34; rays(c.g, x, c.gy - 34, 80, c.t * 1.4, '#FF8A3A', 0.65);
            actor(c.g, 'jiyul', 'fist', cyc(c.t, 6, 4), x, c.gy); for (let i = 0; i < 10; i++) { const p = mod(c.t * 0.02 + i / 10, 1); c.g.fillStyle = i % 2 ? '#FFD24A' : '#FF7A2E'; c.g.globalAlpha = 1 - p; c.g.fillRect(Math.round(x - 26 + hash(i, 1) * 52), Math.round(c.gy - p * 70), 2, 3); } c.g.globalAlpha = 1; } },
        { set: 'base', scroll: c => c.W < 460 ? 0 : -((c.W - 460) >> 1), speaker: '크림이', text: '누, 누구냐! 정체를 밝혀라!', face: { eye: 'wow', mouth: 'o' }, draw: c => {
            const x = c.cx + 66, k = ease(c.age / 40); rays(c.g, x, c.gy - 36, 84, c.t, '#FFE9A0', 0.8); shadow(c.g, x, c.gy, 13); spr(c.g, GFX.silhouette(Heroes.frame('sunzero', 'idle', 0), '#1A1038'), x + (1 - k) * 60, c.gy, true); actor(c.g, 'jiyul', 'wow', cyc(c.t, 9, 2), c.cx - 46, c.gy); } },
        { set: 'base', scroll: c => c.W < 460 ? 0 : -((c.W - 460) >> 1), speaker: 'sunzero 선생님', text: '나는 제니스 저항군 사령관 sunzero다!\n크림이 대원, 너를 특공대로 스카우트하러 왔다!', draw: c => { light(c.g, c.cx + 66, c.gy - 34, 46, '#FFE9A0', 0.4); actor(c.g, 'sunzero', 'talk', cyc(c.t, 14, 4), c.cx + 66, c.gy, { flip: true }); actor(c.g, 'jiyul', 'idle', cyc(c.t, 10, 6), c.cx - 46, c.gy); } },
        { set: 'base', scroll: c => c.W < 460 ? 0 : -((c.W - 460) >> 1), speaker: 'sunzero 선생님', text: '작전명 [메탈 스매시]! 전설의 사인검 라켓을 지급한다!\n번개 체인이 ABC 대마왕의 본진을 꿰뚫을 것이다!', draw: c => {
            actor(c.g, 'sunzero', 'talk', cyc(c.t, 14, 4), c.cx + 90, c.gy, { flip: true }); actor(c.g, 'jiyul', 'cheer', cyc(c.t, 7, 6), c.cx - 74, c.gy); const y = c.gy - 62; show(c.g, 'sword', c.cx + 4, y, c.t, '#FFD84A', [[-55, -9, 12]]);
            if (cyc(c.t, 5, 6) < 3) { const a = c.t * 0.7; Mobs.FX.bolt(c.g, c.cx + 4, y, c.cx + 4 + Math.cos(a) * 40, y + Math.sin(a) * 30, c.t >> 2, 1); } } },
        { set: 'base', scroll: c => c.W < 460 ? 0 : -((c.W - 460) >> 1), speaker: '크림이', text: '임무 접수 완료!\nABC 대마왕을 격파하고 탁구를 되찾겠습니다!', face: { eye: 'angry', mouth: 'smile' }, draw: c => {
            actor(c.g, 'sunzero', 'idle', cyc(c.t, 10, 6), c.cx + 90, c.gy, { flip: true }); const p = mod(c.age, 90), i = p < 24 ? 0 : p < 28 ? 1 : p < 33 ? 2 : p < 37 ? 3 : p < 41 ? 4 : 5, x = c.cx - 50;
            actor(c.g, 'jiyul', 'attack', i, x, c.gy); if (p >= 33 && p < 45) spr(c.g, Mobs.FX.slash(Math.floor((p - 33) / 4), 'gold'), x + 6, c.gy - 24); if (p > 36 && p < 62 && cyc(c.t, 3, 2)) Mobs.FX.bolt(c.g, x + 40, c.gy - 22, x + 96, c.gy - 30 + hash(p, 1) * 18, c.t >> 2, 1); } },
        { set: 'base', scroll: c => c.W < 460 ? 0 : -((c.W - 460) >> 1), speaker: '쓰리실버', text: '크림이 대원! 2번 대원 쓰리실버, 작전에 합류한다!', draw: c => {
            const k = clamp(c.age / 46, 0, 1), x = lerp(-60, c.cx - 92, k); actor(c.g, 'sunzero', 'idle', cyc(c.t, 10, 6), c.cx + 90, c.gy, { flip: true }); actor(c.g, 'jiyul', 'idle', cyc(c.t, 10, 6), c.cx - 30, c.gy, { flip: true });
            if (k < 1) { actor(c.g, 'seeun', 'run', gait(x, 'run'), x, c.gy); dust(c.g, x, c.gy, c.t); } else actor(c.g, 'seeun', 'talk', cyc(c.t, 12, 4), x, c.gy); } },
        { set: 'base', scroll: c => c.W < 460 ? 0 : -((c.W - 460) >> 1), speaker: '아린', text: '3번 대원 아린, 전투 준비 완료!', face: { eye: 'happy' }, draw: c => {
            const k = clamp(c.age / 40, 0, 1), x = lerp(c.W + 50, c.cx + 34, k); actor(c.g, 'sunzero', 'idle', cyc(c.t, 10, 6), c.cx + 96, c.gy, { flip: true }); actor(c.g, 'seeun', 'idle', cyc(c.t, 10, 6), c.cx - 92, c.gy); actor(c.g, 'jiyul', 'idle', cyc(c.t + 20, 10, 6), c.cx - 30, c.gy);
            if (k < 1) { actor(c.g, 'harin', 'run', gait(-x, 'run'), x, c.gy, { flip: true }); } else actor(c.g, 'harin', 'cheer', cyc(c.t, 7, 6), x, c.gy, { flip: true }); } },
        { set: 'base', scroll: c => c.W < 460 ? 0 : -((c.W - 460) >> 1), speaker: 'sunzero 선생님', text: '쓰리실버 대원에게는 곡도 라켓을 지급한다!\n휘두르면 토네이도가 적진을 쓸어버린다!', draw: c => {
            actor(c.g, 'sunzero', 'talk', cyc(c.t, 14, 4), c.cx + 96, c.gy, { flip: true }); actor(c.g, 'seeun', 'cheer', cyc(c.t, 7, 6), c.cx - 74, c.gy); show(c.g, 'glaive', c.cx + 6, c.gy - 60, c.t, '#5AF0C0', [[-55, -10, 14]]);
            const x = c.cx + 6; c.g.globalAlpha = 0.85; spr(c.g, Mobs.FX.tornado(cyc(c.t, 4, 8), 0.7), x + Math.sin(c.t * 0.05) * 14, c.gy); c.g.globalAlpha = 1; } },
        { set: 'base', scroll: c => c.W < 460 ? 0 : -((c.W - 460) >> 1), speaker: 'sunzero 선생님', text: '아린 대원에게는 신검 라켓을 지급한다!\n신성한 검 세 자루가 적진을 갈라버린다!', draw: c => {
            actor(c.g, 'sunzero', 'talk', cyc(c.t, 14, 4), c.cx + 96, c.gy, { flip: true }); actor(c.g, 'harin', 'cheer', cyc(c.t, 7, 6), c.cx - 74, c.gy); show(c.g, 'holy', c.cx + 4, c.gy - 52, c.t, '#D8A8FF', [[-128, -8, 2], [-52, 8, 2], [-90, 0, 0]]); } },
        { set: 'room', scroll: c => c.W < 470 ? 50 : 0, speaker: '초2', text: '큰일이야! 크림이가 영어 제국 침략자들과\n싸우고 있다고?! 나도 도와주러 가야지!', face: { eye: 'wow', mouth: 'open' }, draw: c => { actor(c.g, 'choi', c.age < 70 ? 'wow' : 'fist', cyc(c.t, 8, 4), c.cx + 10, c.gy); if (c.age < 90) bang(c.g, c.cx + 12, c.gy - 82, c.t); } },
        { set: 'room', scroll: c => c.W < 470 ? 50 : 0, speaker: '초2', text: '내 비장의 무기, 반짝반짝 버블 물총!\n기다려 크림아, 4번 대원 초2가 간다!', face: { eye: 'happy', mouth: 'smile' }, draw: c => {
            const x = c.cx - 10, p = mod(c.t, 60); rays(c.g, x + 24, c.gy - 26, 50, c.t, '#8AE8FF', 0.5); actor(c.g, 'choi', 'attack', p < 20 ? Math.floor(p / 4) + 1 : 0, x, c.gy);
            for (let i = 0; i < 12; i++) { const q = mod(c.t * 0.011 + i / 12, 1), r = 3 + Math.floor(hash(i, 2) * 6); c.g.globalAlpha = q > 0.85 ? (1 - q) * 6 : 1; spr(c.g, Mobs.FX.bubble(r, cyc(c.t + i * 5, 8, 4)), x + 34 + q * 90 + hash(i, 3) * 20, c.gy - 28 - q * (20 + hash(i, 4) * 70) + Math.sin(c.t * 0.06 + i) * 4); } c.g.globalAlpha = 1; } },
        { set: 'streetRed', scroll: c => 300 + c.dist, walk: 2.1, reset: 1, speaker: '크림이', text: '탁구 특공대, 출격!!\nABC 대마왕을 무찌르고 탁구를 되찾는다! GO GO GO!', face: { eye: 'angry', mouth: 'smile' }, draw: c => {
            ufos(c, 3); const k = ease(c.age / 40); [['choi', -96], ['harin', -44], ['seeun', 10], ['jiyul', 66]].forEach(([id, dx], n) => { const x = c.cx + dx - (1 - k) * (200 + n * 20); dust(c.g, x, c.gy, c.t + n * 7, n); actor(c.g, id, 'run', gait(c.dist + n * 11, 'run'), x, c.gy, { pose: { eye: 'angry' } }); });
            const L = UI.logo('출격!', { up: 1 }); if (c.age > 20) { const b = c.age < 30 ? 2 : 1; c.g.drawImage(L, Math.round(c.cx - L.width * b / 2), 12, L.width * b, L.height * b); } } }
    ];

    return { title, cut, opening, actor, mob, boss, rays, fade, twinkle, dust, gait, CYCLE, cyc, notes, bang, confetti, mod, ease, petals, spot, study, beam, ufos };
})();
