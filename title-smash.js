// ============================================================
// title-smash.js - 타이틀 행진 중에 벌어지는 소동
//  크림이가 귀요미 크림이로 변신 -> 탁구 강스매시 -> "ABC 본부" 건물이 콩! ... 와르르 -> 항복
//  TitleSmash.clock(t, W)  걷는 시간(m)과 소동 시간(g)을 나눈다. 소동 중에는 모두 멈춰 서서 구경한다
//  시간만 넣으면 같은 그림이 나오므로 따로 기억하는 상태가 없다
// ============================================================
'use strict';

const TitleSmash = (() => {
    const { ramp, Sculpt, spr, shadow, light, clamp, lerp, hash } = GFX;
    const V = 0.55, PAN = 0.3, GAP = 62;                 // 화면 위 걷는 속도, 땅이 흐르는 속도, 대열 간격
    const FIRST = 84, LEN = 520;                         // 첫 소동이 시작되는 시각, 소동 길이
    // 소동 시간표
    const T = { pose: 150, toss: 188, wind: 200, swing: 238, hit: 256, crack: 312, wobble: 318, fall1: 366, fall2: 384, land: 398, flag: 436, cheer: 410 };
    const B = ramp('#46AFC0', { contrast: 1.05 }), C = ramp('#FFF1D2', { contrast: 0.85 }), D = ramp('#2A5674'), R = ramp('#F0485E'), G = ramp('#FFC83A'), W0 = ramp('#FFFFFF', { contrast: 0.7 }), INK = ramp('#1E1430'), PUFF = ramp('#FFF0DC', { contrast: 0.7 });
    const store = {}, once = (k, f) => store[k] || (store[k] = f());
    const mod = (a, n) => ((a % n) + n) % n, ease = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

    const lap = W => Math.max(W, 330) + GAP * 4 + 60;
    const spot = W => Math.round(Math.min(W * 0.5, W * 0.2 + 180));          // 크림이가 멈춰 서는 자리 (아린이가 아직 인형을 떨어뜨리기 전)
    const fortX = W => Math.round(Math.min(W * 0.83, spot(W) + 190));
    function clock(t, W) {
        const L = lap(W) / V; if (t < FIRST) return { m: t, g: -1, n: 0, done: false, since: 0 };
        const u = t - FIRST, n = Math.floor(u / (L + LEN)), r = u - n * (L + LEN), m0 = FIRST + n * L;
        return r < LEN ? { m: m0, g: r, n, done: false, since: 0 } : { m: m0 + r - LEN, g: -1, n, done: true, since: r - LEN };
    }
    // k번째 사람의 화면 위치
    const at = (m, k, W) => mod(spot(W) + 40 + (m - FIRST) * V - k * GAP, lap(W)) - 40;
    // 소동이 끝난 뒤 화면 밖으로 나갈 때까지는 변신한 모습으로 걷는다
    const cute = (c, W) => c.done && spot(W) + c.since * V < lap(W) - 40;

    // ---------- 건물 조각 (아래 가운데가 기준점) ----------
    function block(w, h, more) {
        const s = new Sculpt(w + 24, h + 30, (w >> 1) + 12, h + 24), x0 = -w / 2;
        s._fill(B, x0, -h, x0 + w, 0, (x, y) => {
            if (x < x0 || x > x0 + w || y > 0) return null;
            const row = Math.floor((y + h) / 5), bx = mod(x - x0 + (row & 1 ? 5 : 0), 10);
            return 3.7 + (x > x0 + w - 5 ? 1.1 : x < x0 + 5 ? -1 : 0) - (mod(y + h, 5) < 1 || bx < 1 ? 0.95 : 0) + (hash(row, Math.floor((x - x0 + (row & 1 ? 5 : 0)) / 10)) - 0.5) * 0.9;
        });
        s._fill(C, x0 - 2, -h - 1, x0 + w + 2, -h + 2, (x, y) => y < -h ? 6 : y < -h + 1 ? 5 : 3);
        if (more) more(s); return s;
    }
    const base = () => once('base', () => block(66, 22, s => {
        s._fill(D, -9, -17, 9, 0, (x, y) => x * x / 81 + Math.min(0, y + 9) ** 2 / 64 > 1 ? null : 1); s._fill(R, -7, -15, 7, 0, (x, y) => x * x / 49 + Math.min(0, y + 8.6) ** 2 / 42 > 1 ? null : Math.abs(x) < 0.6 ? 1 : 4); s.dot(G, 6, 2, -6); s.dot(G, 6, -3, -6);
        for (const m of [-1, 1]) { s._fill(C, m * 22 - 6, -16, m * 22 + 6, -5, () => 4); s._fill(G, m * 22 - 5, -15, m * 22 + 5, -6, (x, y) => y < -11 ? 6 : 5); s._fill(C, m * 22 - 0.5, -15, m * 22 + 0.5, -6, () => 3); }
    }).bake());
    const middle = () => once('middle', () => {
        const c = block(58, 22, s => { s._fill(D, -28, -19, 28, -2, () => 1); s._fill(C, -27, -18, 27, -3, (x, y) => y < -17 ? 6 : 5); }).bake();
        Txt.draw(c.getContext('2d'), 'ABC 본부', c.ox, c.oy - 17, { font: 'b', align: 'center', color: '#C2243E' }); return c;
    });
    // 얼굴 달린 층. mood: smug 거만, laugh 비웃음, blink, wow 깜짝, worry 울상, dizzy 빙글빙글
    const face = mood => once('face' + mood, () => block(54, 26, s => {
        const o = { ao: 0, glow: 1 }, L = (x0, y0, x1, y1, r = 0.9) => s.limb(INK, x0, y0, r, x1, y1, r, { ...o, lift: -4 });
        for (const m of [-1, 1]) {
            const x = m * 11.5, y = -15.5;
            if (mood === 'dizzy') { L(x - 3.6, y - 3.6, x + 3.6, y + 3.6, 1.1); L(x + 3.6, y - 3.6, x - 3.6, y + 3.6, 1.1); continue; }
            if (mood === 'laugh' || mood === 'blink') { L(x - 4, y + 1.4, x, y - (mood === 'laugh' ? 2 : -2)); L(x, y - (mood === 'laugh' ? 2 : -2), x + 4, y + 1.4); continue; }
            const big = mood === 'wow' ? 6.6 : 5.6; s.ball(INK, x, y, big + 1, big + 1, { ...o, lift: -6 }); s.ball(W0, x, y, big, big, { ao: 0, glow: 1, lift: 1 });
            const p = mood === 'wow' ? 1.7 : 2.7, lx = mood === 'wow' ? -0.6 : -2; s.ball(INK, x + lx, y + (mood === 'worry' ? 0.6 : 0.8), p, p + 0.3, { ...o, lift: -6 }); s.dot(W0, 6, x + lx - 1, y - 0.6);
            if (mood === 'smug') { s._fill(B, x - 6.6, y - 7, x + 6.6, y - 1.4, (X, Y) => (X - x) ** 2 + (Y - y) ** 2 > 46 ? null : 3.2, o); L(x - 6, y - 1.4, x + 6, y - 1.4, 0.8); }
            if (mood === 'worry') L(x - m * 5.4, y - 6.4, x + m * 4.6, y - 8.4 + 1.2, 0.9);
        }
        if (mood === 'smug') { L(-5, -5, 1, -3.6); L(1, -3.6, 6, -7); }
        else if (mood === 'laugh') { s.ball(INK, 0, -6.4, 6.4, 5, { ...o, lift: -6, cut: (x, y) => y > -7 }); s.ball(R, 0, -3.4, 3.6, 1.6, { ao: 0, glow: 1, lift: 1 }); }
        else if (mood === 'wow') { s.ball(INK, 0, -5, 3, 3.6, { ...o, lift: -6 }); s.ball(R, 0, -3.8, 1.8, 1.6, { ao: 0, glow: 1 }); }
        else if (mood === 'blink') L(-4, -5, 4, -5);
        else { for (let i = -3; i < 3; i++) L(i * 2.4, i & 1 ? -4 : -6, i * 2.4 + 2.4, i & 1 ? -6 : -4, 0.8); if (mood === 'dizzy') s.blob(ramp('#FF8AA8'), [[2, -4.6, 1], [7, -4.6, 1], [6.4, 0], [3, 0.4]], { inflate: 2, ao: 0.4 }); }
        for (const m of [-1, 1]) for (let i = 0; i < 6; i++) if (i % 2 === 0) s.dot(ramp('#FF9AB0'), 4, m * 21 - 2 + i, -8 + (i >> 1) % 2);
    }).bake());
    // 지붕과 깃발. f: 펄럭임
    const roof = f => once('roof' + f, () => {
        const s = new Sculpt(86, 58, 43, 50), x0 = -30;
        s.limb(D, 12, -10, 1, 12, -34, 1, { ao: 0.3 }); s.ball(G, 12, -35, 1.9);
        s.blob(R, [[12, -33, 1], [21, -32 + f], [30, -33 - f, 1], [30, -22 - f, 1], [21, -21 + f], [12, -22, 1]], { inflate: 2.4, ao: 0.4 }); s.map(['.#.', '#.#', '###', '#.#'], 19, -30 + (f > 0 ? 1 : 0), { '#': [W0, 6] });
        for (let i = 0; i < 4; i++) { const x = x0 + i * 16.4 - 0.6; s._fill(B, x, -13, x + 11, -5, (X, Y) => Y < -12 ? 6 : X > x + 9 ? 5 : X < x + 1.6 ? 2.4 : 3.8); }
        s._fill(B, x0, -7, -x0, 0, (x, y) => y < -6 ? 5 : x > 26 ? 4.8 : x < -26 ? 2.6 : 3.7 - (Math.abs(x % 9) < 1 ? 0.9 : 0)); s._fill(C, x0 - 2, -2, -x0 + 2, 0, (x, y) => y < -1 ? 6 : 4);
        return s.bake();
    });
    const brick = i => once('brick' + i, () => { const s = new Sculpt(18, 18, 9, 9), a = i * Math.PI / 6, c = Math.cos(a), n = Math.sin(a), P = [[-5, -3], [5, -3], [5, 3], [-5, 3]].map(q => [q[0] * c - q[1] * n, q[0] * n + q[1] * c, 1]); s.blob(i % 3 === 2 ? C : B, P, { sharp: 1, inflate: 2, ao: 0 }); return s.bake(); });
    const pile = () => once('pile', () => {
        const s = new Sculpt(124, 40, 62, 34); for (let i = 0; i < 46; i++) {
            const k = i / 46, x = (hash(i, 3) - 0.5) * lerp(104, 44, k), y = -2 - k * 15 - hash(i, 5) * 2, a = hash(i, 7) * 3, c = Math.cos(a), n = Math.sin(a);
            s.blob(i % 5 === 0 ? C : i % 11 === 3 ? R : B, [[-5.4, -3], [5.4, -3], [5.4, 3], [-5.4, 3]].map(q => [x + q[0] * c - q[1] * n, Math.min(0, y + q[0] * n + q[1] * c), 1]), { sharp: 1, inflate: 2.2, lift: -0.8 + k, ao: 0.8 });
        }
        return s.bake();
    });
    const white = f => once('white' + f, () => { const s = new Sculpt(44, 50, 12, 46), P = ramp('#B98652'); s.limb(P, 0, 0, 1.1, 0, -38, 1, {}); s.blob(W0, [[0, -38, 1], [9, -37 + f * 1.5], [20, -38 - f, 1], [20, -23 - f, 1], [9, -22 + f * 1.5], [0, -23, 1]], { inflate: 2.6, ao: 0.4 }); return s.bake(); });
    const cloud = r => once('cloud' + r, () => { const n = r + 4, s = new Sculpt(n * 2, n * 2, n, n); s.ball(PUFF, -r * 0.4, r * 0.2, r * 0.62); s.ball(PUFF, r * 0.42, r * 0.24, r * 0.56); s.ball(PUFF, 0, -r * 0.2, r * 0.7, r * 0.7, { ao: 0.3 }); return s.bake(); });
    const crack = () => once('crack', () => { const s = new Sculpt(50, 60, 25, 56), L = [[-20, -40], [-13, -36], [-15, -29], [-6, -26], [-9, -17], [0, -13], [-3, -4], [4, 0]]; for (let i = 1; i < L.length; i++) s.line(INK, 1, ...L[i - 1], ...L[i]); s.line(INK, 1, -6, -26, 3, -31); s.line(INK, 1, 3, -31, 7, -27); s.line(INK, 1, 0, -13, 9, -17); return s.bake({ outline: false }); });

    // ---------- 효과 ----------
    function puffs(g, x, y, q, n, wide, seed) {                      // 옆으로 피어오르는 흙먼지. q: 0~1
        if (q <= 0 || q >= 1) return;
        for (let i = 0; i < n; i++) { const m = i % 2 ? 1 : -1, h = hash(i, seed), r = Math.round((7 + h * 6) * (q < 0.25 ? 0.5 + q * 2 : 1 - (q - 0.25) * 1.15)); if (r > 1) spr(g, cloud(r), x + m * (8 + h * wide * ease(q * 1.2)), y - 4 - hash(i, seed + 1) * 16 - q * 16); }
    }
    const say = (g, str, x, y, col, line, q = 1) => { const p = q < 1 ? Math.round((1 - q) * 8) : 0; Txt.draw(g, str, x, y + p, { font: 'L', align: 'center', color: col, line, alpha: clamp(q * 2, 0, 1) }); };
    const show = (g, a, b) => g >= a && g < b;

    // ---------- 건물 ----------
    // g: 소동 시간(-1이면 멀쩡함), done: 이미 무너짐
    function fort(ctx, x, y, g, done, t) {
        x = Math.round(x); const wave = Math.floor(t / 10) % 4, f = [0, 1, 0, -1][wave];
        if (done || g >= T.land) {
            const v = done ? 999 : g - T.land, hop = v < 16 ? Math.round(Math.abs(Math.sin(v / 16 * Math.PI)) * 5) : 0, cap = v < 22 ? Math.round(Math.sin(v / 22 * Math.PI) * 26) : 0, sway = Math.round(Math.sin(t * 0.08));
            shadow(ctx, x, y, 46, 0.36); const up = done ? 1 : ease((g - T.flag) / 20); if (up > 0) spr(ctx, white(f), x + 38, y - 4 + Math.round((1 - up) * 34));
            spr(ctx, face('dizzy'), x + sway, y - 13 - hop); spr(ctx, roof(f), x + 4 + sway, y - 39 - hop - cap); spr(ctx, pile(), x, y + 1);
            for (let i = 0; i < 4; i++) { const a = t * 0.07 + i * Math.PI / 2; UI.star(ctx, x + 4 + Math.cos(a) * 30, y - 56 - cap + Math.sin(a) * 6, 2 + (i & 1), i & 1 ? '#FFFFFF' : '#FFD23E'); }
            return;
        }
        const hit = g >= T.hit, q = g - T.wobble, amp = q > 0 ? Math.min(3.4, q / 14) : hit && g < T.hit + 12 ? 0.5 : 0, sw = k => Math.round(Math.sin(t * 0.42) * amp * k);
        const mood = g < 0 ? (Math.floor(t / 70) % 3 === 1 ? 'laugh' : t % 130 < 7 ? 'blink' : 'smug') : show(g, T.hit, T.hit + 10) ? 'wow' : show(g, T.hit + 10, T.hit + 18) ? 'blink' : show(g, T.hit + 18, T.crack) ? 'laugh' : g >= T.crack + 14 ? 'worry' : g >= T.crack ? 'wow' : g > T.pose - 40 && g < T.wind ? 'wow' : Math.floor(t / 34) % 2 ? 'laugh' : 'smug';
        // 아래층부터 펑! 위층이 한 칸씩 내려앉는다
        const down = (a, h) => { const u = clamp((g - a) / 9, 0, 1); return h * u * u; }, bump = a => g > a + 9 && g < a + 17 ? Math.round(Math.sin((g - a - 9) / 8 * Math.PI) * 3) : 0;
        const b1 = g < T.fall1, b2 = g < T.fall2, h2 = 22 - down(T.fall1, 22) + bump(T.fall1), h3 = h2 + 22 - down(T.fall2, 22) + bump(T.fall2);
        shadow(ctx, x, y, 42, 0.36);
        if (b1) spr(ctx, base(), x, y); if (b2) spr(ctx, middle(), x + sw(1), y - Math.round(h2));
        spr(ctx, roof(f), x + sw(3.4), y - Math.round(h3) - 26); spr(ctx, face(mood), x + sw(2.2), y - Math.round(h3));
        if (g >= T.crack && b2) spr(ctx, crack(), x + 2 + sw(1.4), y - Math.round(h2) + 4);
        if (g >= T.crack && b1) ctx.drawImage(crack(), 0, 0, 50, 60, x - 30, y - 50, 50, 60);
        if (mood === 'worry') for (let i = 0; i < 3; i++) { const p = mod(t * 0.05 + i / 3, 1); ctx.fillStyle = '#BDF0FF'; ctx.fillRect(Math.round(x + (i - 1) * 26 + sw(2.4) + (i - 1) * p * 8), Math.round(y - h3 - 26 - p * 10 + p * p * 16), 2, 3); }
    }
    // 튀는 벽돌
    function bricks(ctx, x, y, g) {
        for (let i = 0; i < 26; i++) {
            const s = i < 8 ? T.crack + 8 + i * 6 : i < 17 ? T.fall1 + (i % 4) * 2 : T.fall2 + (i % 4) * 2, u = g - s; if (u < 0 || u > 46) continue;
            const vx = (hash(i, 2) - 0.5) * (i < 8 ? 1.6 : 4.4), vy = i < 8 ? 0.4 : 1.6 + hash(i, 4) * 2.2, h0 = i < 8 ? 26 + hash(i, 6) * 38 : 6 + hash(i, 6) * 22;
            const z = h0 + vy * u - 0.09 * u * u, bx = x + (hash(i, 8) - 0.5) * 50 + vx * u; if (z > 0) spr(ctx, brick((i + (u >> 2)) % 6), bx, y - z); else if (u < 40 && i % 2) spr(ctx, brick(i % 6), x + (hash(i, 8) - 0.5) * 50 + vx * u * 0.9, y - 2);
        }
    }

    // ---------- 크림이: 변신 -> 자세 -> 강스매시 ----------
    // cute: 저장된 판에서 이미 변신했으면 변신 장면 없이 신나게 뛰다가 바로 자세를 잡는다
    function hero(ctx, x, y, g, t, cute) {
        const S = (a, i, o) => Heroes.frame('shark', a, i, o);
        if (cute && g < T.pose) { shadow(ctx, x, y, 14, 0.34); spr(ctx, S(g < 14 ? 'idle' : 'joy', Math.floor(g / 7)), x, y); return; }
        if (g < T.pose) { shadow(ctx, x, y, 14, 0.34); Transform.stroll(ctx, x, y, g / T.pose, Heroes.frame('jiyul', g < 14 ? 'idle' : 'cheer', Math.floor(g / 7)), S('joy', Math.floor(g / 7))); return; }
        let f, dx = 0, z = 0;
        if (g < T.toss) f = S('pose', 0); else if (g < T.wind) f = S('ready', Math.floor(g / 9));
        else if (g < T.swing) { const i = g < T.wind + 10 ? 0 : g < T.wind + 20 ? 1 : 2; f = S('smash', i); if (i > 0) dx = Math.round(Math.sin(t * 2.1)); }
        else if (g < T.hit + 16) { f = S('smash', Math.min(6, 3 + Math.floor((g - T.swing) / 5))); z = g < T.swing + 12 ? Math.round(Math.sin((g - T.swing) / 12 * Math.PI) * 9) : 0; }
        else if (g < T.crack) f = S('idle', Math.floor(g / 10), { eye: 'wow', mouth: 'o' }); else if (g < T.cheer) f = S('wow', Math.floor(g / 6)); else f = S('joy', Math.floor(g / 7));
        shadow(ctx, x, y, z ? 11 : 14, 0.34);
        if (show(g, T.wind, T.swing)) { const k = (g - T.wind) / (T.swing - T.wind); light(ctx, x + 6, y - 38, 26 + k * 26, '#FF9CD0', 0.5 + k * 0.4); }
        spr(ctx, f, x + dx, y - z);
        if (show(g, T.pose, T.toss)) { const q = (g - T.pose) / 38; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + q; Scenes.twinkle(ctx, x + Math.cos(a) * 36, y - 40 + Math.sin(a) * 30, 14 + g * 2 + i * 9, i & 1 ? '#FFB8DC' : '#FFFFFF', 4); } }
        if (show(g, T.wind, T.swing)) for (let i = 0; i < 16; i++) { const q = mod(g * 0.05 + hash(i, 1), 1), a = hash(i, 2) * 6.283, r = (1 - q) * 46; ctx.fillStyle = i % 3 ? '#FFFFFF' : '#FF9CD0'; const n = q > 0.5 ? 2 : 1; ctx.fillRect(Math.round(x + 24 + Math.cos(a) * r), Math.round(y - 40 + Math.sin(a) * r), n, n); }
    }
    // 강스매시 공: 하트와 별 꼬리를 달고 날아가 콩! 하고 튕겨 나온다
    function ball(ctx, x, bx, y, g, t) {
        const X0 = x + 26, Y0 = y - 34, X1 = bx - 30, Y1 = y - 52;
        if (show(g, T.toss, T.swing)) { const u = (g - T.toss) / (T.swing - T.toss), px = lerp(x + 18, X0, u), py = lerp(y - 22, Y0, u) - Math.sin(u * Math.PI) * 26; light(ctx, px, py, 8 + u * 12, '#FF9CD0', 0.5 + u * 0.5); spr(ctx, Mobs.pingball('#FFFFFF'), px, py); return; }
        if (show(g, T.swing, T.hit)) {
            const u = clamp((g - T.swing - 3) / (T.hit - T.swing - 3), 0, 1), px = lerp(X0, X1, u), py = lerp(Y0, Y1, u) - Math.sin(u * Math.PI) * 6;
            for (let i = 9; i > 0; i--) { const k = u - i * 0.075; if (k < 0) continue; const tx = lerp(X0, X1, k), ty = lerp(Y0, Y1, k) - Math.sin(k * Math.PI) * 6 + Math.sin(i * 1.7 + t * 0.3) * 4; ctx.globalAlpha = 1 - i * 0.09; if (i % 3 === 1) spr(ctx, Mobs.heart('#FF7AB4'), tx, ty); else UI.star(ctx, tx, ty, i < 5 ? 4 : 2, i % 3 ? '#FFE36B' : '#9AE4FF'); } ctx.globalAlpha = 1;
            for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#FFC0E0'; ctx.fillRect(Math.round(px - 18 - i * 7), Math.round(py - 6 + i * 3), 14, 1); }
            light(ctx, px, py, 26, '#FF9CD0', 1); spr(ctx, Mobs.pingball('#FFFFFF'), px, py); return;
        }
        const v = g - T.hit; if (v < 0) return;
        if (v < 14) { const q = v / 14; light(ctx, X1 + 4, Y1, 34 * (1 - q) + 4, '#FFF0A0', 1); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, r = 6 + ease(q) * 24; UI.star(ctx, X1 + 4 + Math.cos(a) * r, Y1 + Math.sin(a) * r, Math.round(4 * (1 - q)), i & 1 ? '#FFFFFF' : '#FFD23E'); } }
        if (v < 74) {                                                 // 힘없이 톡톡 떨어진다
            const px = X1 - Math.min(34, v * 0.8), k = v < 26 ? 0 : v < 44 ? 1 : v < 56 ? 2 : 3, a = [0, 26, 44, 56][k], n = [26, 18, 12, 18][k], u = (v - a) / n, z = k === 0 ? 52 * (1 - u * u) : [0, 16, 7, 0][k] * 4 * u * (1 - u);
            shadow(ctx, px, y, 5, 0.3); if (v < 64 || v % 4 < 2) spr(ctx, Mobs.pingball('#FFFFFF'), px, y - 3 - z);
        }
    }
    // 먼지와 달아나는 알파벳들. 사람들 앞에 그린다
    function front(ctx, bx, y, g, t) {
        bricks(ctx, bx, y, g);
        puffs(ctx, bx, y, (g - T.fall1) / 34, 12, 34, 3); puffs(ctx, bx, y, (g - T.fall2) / 34, 12, 40, 9); puffs(ctx, bx, y, (g - T.land) / 44, 18, 52, 17);
        ['A', 'B', 'C'].forEach((ch, i) => { const u = g - T.land - 8 - i * 15; if (u < 0) return; const x = bx + 6 + u * 2.3, z = Math.abs(Math.sin(u * 0.2)) * 7; shadow(ctx, x, y + 5, 11, 0.3); spr(ctx, Mobs.letter(ch, Math.floor(u / 3), 'dead'), x, y + 5 - z, true); for (let k = 0; k < 2; k++) { const p = mod(u * 0.06 + k / 2, 1); ctx.fillStyle = '#BDF0FF'; ctx.fillRect(Math.round(x - 12 - p * 10), Math.round(y - 32 - z - p * 5), 2, 3); } });
    }
    // 효과 글씨. 로고에 가려지지 않게 맨 나중에, 크림이와 건물 사이 빈 곳에 쓴다
    function words(ctx, x, bx, y, g, t, cute) {
        const mx = Math.round((x + bx) / 2) - 2, my = y - 88, jig = k => Math.round(Math.sin(t * 1.8) * k);
        if (show(g, T.pose, T.toss)) say(ctx, cute ? '귀요미 출동!' : '귀요미 변신!', mx, my, ['#FFFFFF', '#FFE3EC', '#FF9DBB'], '#7A2A5A', (g - T.pose) / 5);
        if (show(g, T.swing, T.hit)) say(ctx, '얍!', mx - 24, my, ['#FFFFFF', '#FFD8EC', '#FF8FC0'], '#6A1A4A', (g - T.swing) / 5);
        if (show(g, T.hit, T.hit + 24)) say(ctx, '콩!', mx + 16, my, ['#FFFFFF', '#FFF2A8', '#FFC23E'], '#5A2A0A', (g - T.hit) / 5);
        if (show(g, T.hit + 28, T.crack)) say(ctx, '...?', mx, my, '#FFFFFF', '#2A1C5A', (g - T.hit - 28) / 6);
        if (show(g, T.crack, T.fall1 - 8)) say(ctx, '쩌적!', mx + 10 + jig(1), my, ['#FFFFFF', '#FFE0C8', '#FF9A5A'], '#5A1A0A', (g - T.crack) / 5);
        if (show(g, T.fall1, T.land + 26)) say(ctx, '와르르르!', mx + 4 + jig(2), my, ['#FFFFFF', '#FFF2A8', '#FFC23E'], '#5A2A0A', (g - T.fall1) / 5);
        if (g >= T.flag + 14) say(ctx, '항복~!', mx + 22, my + 14, '#FFFFFF', '#5A2A7A', (g - T.flag - 14) / 6);
    }
    const shake = g => g >= T.hit && g < T.hit + 8 ? Math.round(Math.sin(g * 2.4) * 1.6) : [T.fall1, T.fall2, T.land].reduce((a, s) => a + (g >= s + 6 && g < s + 18 ? Math.round(Math.sin(g * 2.4) * (s + 18 - g) * 0.3) : 0), 0);

    return { V, PAN, GAP, LEN, T, clock, at, cute, lap, spot, fortX, fort, hero, ball, front, words, shake };
})();
