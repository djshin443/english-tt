// ============================================================
// gfx-monsters.js - 알파벳 몬스터 26종, 보스 4종, UFO, 아이템, 이펙트
// ============================================================
'use strict';

const Mobs = (() => {
    const { ramp, Sculpt, clamp, lerp, makeCanvas } = GFX;
    const TAU = Math.PI * 2;
    const WHITE = ramp('#F6F4FA', { contrast: 0.8 }), INK = ramp('#2A1A2E'), GOLD = ramp('#F6B72E'), RED = ramp('#E0364A'), PINK = ramp('#FF9DB0', { contrast: 0.7 });

    // 여러 선분을 하나로 이어 붙인 굵은 획 (글자 몸통)
    function strokes(s, r, paths, rad, o = {}) {
        const seg = [];
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const p of paths) for (let i = 0; i < p.length - 1; i++) seg.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]]);
        for (const q of seg) { x0 = Math.min(x0, q[0], q[2]); x1 = Math.max(x1, q[0], q[2]); y0 = Math.min(y0, q[1], q[3]); y1 = Math.max(y1, q[1], q[3]); }
        return s._fill(r, x0 - rad - 1, y0 - rad - 1, x1 + rad + 1, y1 + rad + 1, (x, y) => {
            let best = 1e9, bx = 0, by = 0;
            for (const q of seg) {
                const dx = q[2] - q[0], dy = q[3] - q[1], t = clamp(((x - q[0]) * dx + (y - q[1]) * dy) / (dx * dx + dy * dy || 1e-6), 0, 1);
                const ex = x - q[0] - dx * t, ey = y - q[1] - dy * t, d = ex * ex + ey * ey;
                if (d < best) { best = d; bx = ex; by = ey; }
            }
            const d = Math.sqrt(best) / rad;
            if (d > 1) return null;
            const f = d < 0.35 ? 0 : (d - 0.35) / 0.65;                 // 가운데는 평평, 가장자리는 둥글게
            const nx = d > 0 ? bx / rad / d * f : 0, ny = d > 0 ? by / rad / d * f : 0;
            return Sculpt.shade(nx, ny, Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny)));
        }, o);
    }

    const O_LOOP = [[9, 1], [4, 3.4], [2, 10.4], [4, 17.6], [9, 20], [14, 17.6], [16, 10.4], [14, 3.4], [9, 1]];
    const C_ARC = [[15, 5], [12, 1.6], [7, 1.6], [3.4, 5], [2.2, 10.4], [3.4, 16], [7, 19.6], [12, 19.6], [15, 16]];
    const GLYPH = {
        A: [[[2, 20], [9, 1], [16, 20]], [[5, 13.6], [13, 13.6]]],
        B: [[[3, 1], [3, 20], [10, 20], [14.6, 17.4], [14.6, 13], [10, 10.4], [3, 10.4]], [[10, 10.4], [13.4, 8], [13.4, 3.6], [10, 1], [3, 1]]],
        C: [C_ARC],
        D: [[[3, 1], [3, 20], [9, 20], [14, 16], [15.4, 10.4], [14, 5], [9, 1], [3, 1]]],
        E: [[[14.6, 1], [3, 1], [3, 20], [14.6, 20]], [[3, 10.4], [12.4, 10.4]]],
        F: [[[14.6, 1], [3, 1], [3, 20]], [[3, 10.4], [12.4, 10.4]]],
        G: [[...C_ARC, [15, 11.4], [10, 11.4]]],
        H: [[[3, 1], [3, 20]], [[15, 1], [15, 20]], [[3, 10.4], [15, 10.4]]],
        I: [[[4, 1], [14, 1]], [[9, 1], [9, 20]], [[4, 20], [14, 20]]],
        J: [[[7, 1], [16, 1]], [[13, 1], [13, 15], [10, 19.4], [6, 19.4], [3, 15.6]]],
        K: [[[3, 1], [3, 20]], [[15, 1], [4, 11.6]], [[7, 9.6], [15.4, 20]]],
        L: [[[3, 1], [3, 20], [14.6, 20]]],
        M: [[[1.6, 20], [3, 1], [9, 12], [15, 1], [16.4, 20]]],
        N: [[[3, 20], [3, 1], [15, 20], [15, 1]]],
        O: [O_LOOP],
        P: [[[3, 20], [3, 1], [10.4, 1], [14.6, 4], [14.6, 8.4], [10.4, 11.4], [3, 11.4]]],
        Q: [O_LOOP, [[11, 14.4], [16.4, 21]]],
        R: [[[3, 20], [3, 1], [10.4, 1], [14.4, 4], [14.4, 8], [10.4, 11], [3, 11]], [[8.6, 11], [15, 20]]],
        S: [[[14.6, 4.6], [11.4, 1.4], [6.4, 1.4], [3.2, 4.4], [4, 8], [9, 10.4], [14, 12.8], [14.8, 16.6], [11.6, 19.6], [6.4, 19.6], [3, 16.4]]],
        T: [[[1.6, 1], [16.4, 1]], [[9, 1], [9, 20]]],
        U: [[[3, 1], [3, 14], [6, 19], [12, 19], [15, 14], [15, 1]]],
        V: [[[2, 1], [9, 19.6], [16, 1]]],
        W: [[[0.6, 1], [4.6, 19.6], [9, 7], [13.4, 19.6], [17.4, 1]]],
        X: [[[2.6, 1], [15.4, 20]], [[15.4, 1], [2.6, 20]]],
        Y: [[[2, 1], [9, 11], [16, 1]], [[9, 11], [9, 20]]],
        Z: [[[2.6, 1], [15.4, 1], [2.6, 20], [15.4, 20]]]
    };
    // 색, 눈 위치, 장식(horn 뿔 / ear 귀 / leaf 새싹 / bow 리본 / spike 가시 / halo 더듬이 / hat 모자)
    const LOOK = {
        A: ['#EE4B4B', 9, 6, 'horn'], B: ['#4B8BF0', 8, 5.4, 'ear'], C: ['#F59A2E', 6.4, 6, 'spike'], D: ['#3FBF6A', 8, 6, 'leaf'], E: ['#A45CE6', 7, 2.4, 'bow'],
        F: ['#F2C230', 7, 2.4, 'halo'], G: ['#28BFB0', 6.4, 6, 'horn'], H: ['#F0679C', 9, 9.6, 'ear'], I: ['#6A6BEE', 9, 5, 'hat'], J: ['#7CC83A', 11, 5, 'leaf'],
        K: ['#E8652E', 6, 7, 'spike'], L: ['#38A8E8', 5, 5, 'halo'], M: ['#C046C8', 9, 8.4, 'horn'], N: ['#2FB58A', 8, 8, 'bow'], O: ['#FFB02E', 9, 3.4, 'leaf'],
        P: ['#5B7DF2', 9, 4, 'hat'], Q: ['#E8508C', 9, 3.4, 'bow'], R: ['#D9483A', 9, 4, 'ear'], S: ['#46B848', 8.4, 3.6, 'halo'], T: ['#8A62E0', 9, 2.4, 'hat'],
        U: ['#F08A3C', 9, 14.6, 'spike'], V: ['#3CB4D8', 9, 12, 'ear'], W: ['#E2526A', 9, 10, 'horn'], X: ['#6AAE3A', 9, 9, 'spike'], Y: ['#F0A8D0', 9, 9, 'leaf'], Z: ['#5AC8C0', 9, 2.8, 'hat']
    };

    // 눈 한 쌍
    function eyes(s, x, y, mood, big = 1, gap = 5.6) {
        for (const k of [-1, 1]) {
            const ex = x + k * gap / 2;
            if (mood === 'happy') { const q = 2.1 * big; s.limb(INK, ex - q, y + 1.2 * big, 0.62 * big, ex, y - 1.2 * big, 0.7 * big, { ao: 0, lift: -3 }); s.limb(INK, ex, y - 1.2 * big, 0.7 * big, ex + q, y + 1.2 * big, 0.62 * big, { ao: 0, lift: -3 }); continue; }
            s.ball(WHITE, ex, y, 2.9 * big, 3.3 * big, { ao: 0.7, lift: 0.6 });
            if (mood === 'dead') { for (let i = -1; i <= 1; i++) { s.dot(INK, 0, ex + i, y + i); s.dot(INK, 0, ex + i, y - i); } continue; }
            s.ball(INK, ex - 0.8 * big, y + 0.5, 1.5 * big, 1.9 * big, { ao: 0, lift: -2 });
            s.dot(WHITE, 6, ex - 1.2 * big, y - 0.6);
        }
        if (mood === 'angry') { s.line(INK, 1, x - gap / 2 - 2.6, y - 3.6 * big, x - gap / 2 + 1.6, y - 2 * big); s.line(INK, 1, x + gap / 2 - 1.6, y - 2 * big, x + gap / 2 + 2.6, y - 3.6 * big); }
    }

    const mobCache = new Map();
    // 알파벳 몬스터 (왼쪽을 보고 걷는다). i: 걷기 0~5, mood: angry|n|happy|dead, wear: 모자
    function letter(ch, i = 0, mood = 'angry', wear) {
        i = ((Math.floor(i) % 6) + 6) % 6;
        const key = ch + i + mood + (wear || '');
        if (mobCache.has(key)) return mobCache.get(key);
        const s = new Sculpt(44, wear ? 60 : 50, 22, wear ? 55 : 45); paintLetter(s, ch, i, mood, wear);
        const c = s.bake(); mobCache.set(key, c); return c;
    }
    function letterPortrait(ch, mood = 'happy') {
        const key = 'L' + ch + mood; if (mobCache.has(key)) return mobCache.get(key);
        const s = new Sculpt(72, 80, 37, 76, 1.75); paintLetter(s, ch, 1, mood); const c = s.bake(); mobCache.set(key, c); return c;
    }
    function paintLetter(s, ch, i, mood, wear) {
        const [col, ex, ey, deco0] = LOOK[ch] || LOOK.A, R = ramp(col), F = ramp(col, { contrast: 1.4 }), deco = wear ? '' : deco0;
        const a = i / 6 * TAU, hop = Math.abs(Math.sin(a)) * 1.6, tilt = Math.sin(a) * 0.05;
        const X = -9, Y = -27.4 - hop;                                   // 글자 격자 원점
        const tr = p => { const x = p[0] - 9, y = p[1] - 20; return [x * Math.cos(tilt) - y * Math.sin(tilt) + 9 + X, x * Math.sin(tilt) + y * Math.cos(tilt) + 20 + Y]; };
        // 발
        const foot = (ox, ph) => { const fx = ox + Math.cos(ph) * 2.6, fy = -Math.max(0, Math.sin(ph)) * 3; s.limb(F, ox, -6 - hop * 0.5, 1.7, fx, fy - 2.4, 1.6, { lift: -0.8 }); s.ball(F, fx - 1, fy - 1.9, 3.4, 2.1, { ao: 0.4 }); };
        foot(-4.4, a); foot(4.4, a + Math.PI);
        // 장식 (몸 뒤)
        const at = (x, y) => tr([x, y]);
        const cream = ramp('#FFF0CF');
        if (deco === 'horn') for (const k of [-1, 1]) { const p = at(9 + k * 6, 0), q = at(9 + k * 9, -7); s.limb(cream, p[0], p[1], 2.2, q[0], q[1], 0.6); }
        if (deco === 'ear') for (const k of [-1, 1]) { const p = at(9 + k * 5.6, -2); s.ball(R, p[0], p[1], 3.4, 3.6); s.ball(PINK, p[0], p[1] + 0.4, 1.7, 1.9, { ao: 0 }); }
        if (deco === 'spike') for (const k of [-6, -1, 4]) { const p = at(9 + k + 1, -1), q = at(9 + k + 2.4, -6.4 + Math.abs(k + 1) * 0.3); s.limb(F, p[0], p[1], 2.2, q[0], q[1], 0.5); }
        if (deco === 'halo') for (const k of [-1, 1]) { const p = at(9 + k * 2, 0), q = at(9 + k * 5.4, -7.4); s.limb(F, p[0], p[1], 0.8, q[0], q[1], 0.7); s.ball(GOLD, q[0], q[1], 1.9); }
        // 팔
        const w = Math.sin(a) * 2.4;
        s.limb(R, -8, -14 - hop, 1.6, -12.4, -11 + w - hop, 1.5, { lift: -0.4 }); s.ball(WHITE, -12.8, -10.6 + w - hop, 2.1);
        s.limb(R, 8, -14 - hop, 1.6, 12, -11 - w - hop, 1.5, { lift: -0.6 }); s.ball(WHITE, 12.4, -10.6 - w - hop, 2.1, 2.1, { lift: -0.5 });
        strokes(s, R, GLYPH[ch].map(p => p.map(tr)), 3.5, { ao: 0.8 });
        if (deco === 'leaf') { const G = ramp('#6CC24A'), p = at(9, -2.6); s.limb(G, p[0], p[1], 0.8, p[0], p[1] - 4, 0.7); s.ball(G, p[0] - 2.8, p[1] - 5, 2.8, 1.6, { rot: 0.5 }); s.ball(G, p[0] + 2.8, p[1] - 5, 2.8, 1.6, { rot: -0.5 }); }
        if (deco === 'bow') { const p = at(13, -1.6); s.ball(PINK, p[0] - 2.6, p[1], 2.6, 2.1, { rot: 0.4 }); s.ball(PINK, p[0] + 2.6, p[1], 2.6, 2.1, { rot: -0.4 }); s.ball(RED, p[0], p[1], 1.4); }
        if (deco === 'hat') { const K = ramp('#3A3C68'), p = at(9, -2); s.ball(K, p[0], p[1], 6.4, 1.8); s.blob(K, [[p[0] - 4, p[1] - 0.6], [p[0] - 3.4, p[1] - 6], [p[0] + 3.4, p[1] - 6], [p[0] + 4, p[1] - 0.6]], { inflate: 3 }); s.line(RED, 4, p[0] - 3.6, p[1] - 1.6, p[0] + 3.6, p[1] - 1.6); }
        const e = at(ex, ey); eyes(s, e[0], e[1], mood);
        // 입 + 송곳니
        const m = at(ex, ey + 5.4);
        if (mood === 'dead') s.ball(INK, m[0], m[1], 1.6, 1.8, { ao: 0, lift: -1 });
        else if (mood === 'happy') { s.ball(ramp('#8E2A3C'), m[0], m[1] - 1, 2.6, 2.6, { ao: 0, lift: -1, cut: (x, y) => y > m[1] - 1.4 }); }
        else { s.line(INK, 0, m[0] - 3, m[1] - 0.6, m[0], m[1] + 0.6); s.line(INK, 0, m[0], m[1] + 0.6, m[0] + 3, m[1] - 0.6); s.dot(WHITE, 6, m[0] - 2, m[1] + 0.6); s.dot(WHITE, 6, m[0] + 2, m[1] + 0.6); }
        if (wear) { const p = at(ch === 'L' || ch === 'J' ? ex : 9, 0); Props.wear(s, wear, p[0], p[1] + (wear === 'cute' ? Math.min(5.4, ey + 1.1) : 5.4), 0.66); }      // 귀요미 모자는 눈을 가리지 않는 높이로
    }

    // ---------- 보스 ----------
    const BOSS = {
        // 스펠링 장군: 살아 움직이는 군인 책
        boss5(s, f, m) {
            const C = ramp('#B4552E'), P = ramp('#FFF3D6', { contrast: 0.8 }), G = ramp('#4E6B3A'), b = -Math.abs(Math.sin(f)) * 2, w = Math.sin(f) * 3;
            for (const k of [-1, 1]) { s.limb(INK, k * 9, -14 + b, 3, k * 10, -5, 3.2); s.blob(ramp('#4A3A34'), [[k * 10 - 7, 0, 1], [k * 10 - 6.4, -5], [k * 10 + 3, -6.6], [k * 10 + 5, 0, 1]], { inflate: 3 }); }
            s.limb(C, 20, -38 + b, 4, 29, -26 + w + b, 3.6, { lift: -0.6 }); s.ball(WHITE, 30, -23 + w + b, 4.8, 4.6, { lift: -0.5 });
            // 책장 두께
            s.blob(P, [[-18, -60 + b, 1], [24, -60 + b, 1], [24, -12 + b, 1], [-18, -12 + b, 1]], { inflate: 3 });
            for (let i = 0; i < 4; i++) s.line(P, 2 + i % 2, 20 + i, -57 + b, 20 + i, -14 + b);
            s.blob(C, [[-23, -62 + b, 1], [19, -62 + b, 1], [19, -9 + b, 1], [-23, -9 + b, 1]], { inflate: 6 });
            s.line(GOLD, 5, -19, -58 + b, 15, -58 + b); s.line(GOLD, 4, -19, -13 + b, 15, -13 + b); s.line(GOLD, 5, -19, -58 + b, -19, -13 + b); s.line(GOLD, 3, 15, -58 + b, 15, -13 + b);
            for (const q of [[-17, -56], [13, -56], [-17, -15], [13, -15]]) s.ball(GOLD, q[0], q[1] + b, 2.4);
            // 견장, 훈장
            for (const k of [-24, 19]) { s.ball(GOLD, k, -44 + b, 5.4, 3); for (let i = -2; i <= 2; i++) s.line(GOLD, 3 + (i & 1), k + i * 2, -42 + b, k + i * 2, -38 + b); }
            s.line(RED, 4, -10, -24 + b, -10, -20 + b); s.ball(GOLD, -10, -18 + b, 2.6); s.line(ramp('#4B8BF0'), 4, -3, -24 + b, -3, -20 + b); s.ball(ramp('#D8DEE8'), -3, -18 + b, 2.6);
            eyes(s, -4, -44 + b, m, 1.7, 11);
            // 콧수염
            const H = ramp('#F0E6DA'); s.blob(H, [[-4, -35 + b], [2, -37 + b], [12, -33 + b, 1], [5, -30 + b], [-4, -31.6 + b], [-13, -30 + b], [-20, -33 + b, 1], [-10, -37 + b]], { inflate: 3 });
            if (m === 'dead') s.ball(INK, -4, -27 + b, 2.6, 2.4, { ao: 0 }); else s.line(INK, 0, -8, -27.6 + b, 0, -27.6 + b);
            // 군모
            s.blob(G, [[-24, -60 + b], [-20, -74 + b], [-2, -79 + b], [16, -74 + b], [20, -60 + b]], { inflate: 8 }); s.blob(INK, [[-29, -58 + b, 1], [-24, -63 + b], [14, -63 + b], [18, -58 + b, 1], [-6, -56 + b]], { inflate: 3 }); s.line(GOLD, 5, -23, -64 + b, 18, -64 + b);
            star(s, GOLD, -2, -70 + b, 5);
            s.limb(C, -22, -38 + b, 4, -32, -28 - w + b, 3.6); s.ball(WHITE, -33, -25 - w + b, 4.8, 4.6);
            s.limb(ramp('#8A5A34'), -36, -20 - w + b, 1.4, -31, -44 - w + b, 1.4); s.ball(RED, -30.6, -46 - w + b, 6.4, 7, { flat: 0.6 });
        },
        // 문법 마법사
        boss10(s, f, m) {
            const V = ramp('#7E3CC8'), D = ramp('#4A2A96'), B = ramp('#F4F0FA', { contrast: 0.9 }), S = ramp('#FFD9B4', { contrast: 0.86 }), b = Math.sin(f) * 1.6, w = Math.cos(f) * 2;
            for (const k of [-1, 1]) s.blob(ramp('#C8962E'), [[k * 9 - 8, 0, 1], [k * 9 - 9, -4], [k * 9 + 3, -5], [k * 9 + 5, 0, 1]], { inflate: 3 });
            s.limb(V, 14, -36 + b, 5, 25, -28 - w + b, 6, { lift: -0.5 }); s.ball(S, 27, -26 - w + b, 3.4);
            s.blob(V, [[-13, -44 + b], [13, -44 + b], [18, -20], [25, -2, 1], [0, 0], [-25, -2, 1], [-18, -20]], { inflate: 9 });
            for (const k of [-14, -5, 5, 14]) s.tone(-1, k * 0.7, -30, k * 1.2, -3, { onRamp: V });
            s.line(GOLD, 5, -24, -4, 24, -4); s.line(GOLD, 3, -24, -3, 24, -3);
            [['A', -11, -15], ['B', 2, -12], ['C', 11, -18]].forEach(([c, x, y], i) => glyph(s, [GOLD, ramp('#6AE0D8'), PINK][i], c, x, y, 0.36));
            // 얼굴, 수염
            s.ball(S, 0, -48 + b, 13, 11.4);
            s.blob(B, [[-13, -46 + b], [-6, -41 + b], [0, -43 + b], [6, -41 + b], [13, -46 + b], [12, -32 + b], [5, -20 + b], [-3, -12 + b, 1], [-7, -22 + b], [-13, -34 + b]], { inflate: 6 });
            for (const k of [-6, 0, 6]) s.tone(-1, k, -36 + b, k * 0.4 - 1, -20 + b, { onRamp: B });
            s.ball(S, -1, -44 + b, 3, 2.6, { lift: 0.4 }); eyes(s, -1, -50 + b, m, 1.25, 9);
            if (m === 'dead') s.ball(INK, -1, -38 + b, 2, 2.4, { ao: 0 }); else s.ball(ramp('#8E2A3C'), -1, -38 + b, 2.6, 1.4, { ao: 0 });
            // 모자
            s.blob(D, [[-20, -56 + b, 1], [-12, -62 + b], [-9, -78 + b], [2, -92 + b], [15, -93 + b, 1], [9, -84 + b], [12, -64 + b], [20, -57 + b, 1], [0, -53 + b]], { inflate: 8 });
            s.limb(GOLD, -13, -60 + b, 1.8, 13, -61 + b, 1.8); star(s, GOLD, -1, -72 + b, 4.4); star(s, ramp('#6AE0D8'), 6, -82 + b, 2.6); s.dot(GOLD, 6, -6, -80 + b);
            // 연필 지팡이
            const px = -27, Y = ramp('#FFC83A');
            s.limb(Y, px, -2, 2.4, px + 1, -58 + b, 2.4); s.line(Y, 2, px + 1, -4, px + 2, -56 + b); s.blob(ramp('#F4D2A8'), [[px - 2, -57 + b, 1], [px + 4, -57 + b, 1], [px + 1, -68 + b, 1]], { inflate: 2 }); s.ball(INK, px + 1, -66 + b, 1.3, 2, { ao: 0 }); s.limb(PINK, px, -3, 2.7, px, -1.8, 2.7);
            s.limb(V, -13, -36 + b, 5, -24, -30 + w + b, 6); s.ball(S, -26.4, -30 + w + b, 3.8);
        },
        // 발음 괴물: TH 발음하느라 혀를 내민 털복숭이
        boss15(s, f, m) {
            const F = ramp('#F2B62E'), T = ramp('#FF7E9A'), M = ramp('#7A1E3A'), b = Math.abs(Math.sin(f)) * -2.4, w = Math.sin(f) * 4, op = 1 + Math.sin(f * 2) * 0.12;
            for (const k of [-1, 1]) { s.ball(F, k * 13, -4, 8, 5); for (let i = -1; i <= 1; i++) s.ball(WHITE, k * 13 - 3 + i * 4, -1.6, 1.6, 1.4); }
            for (const k of [-1, 1]) { s.limb(F, k * 26, -40 + b, 5.4, k * 36, -30 + k * w + b, 4.6, { lift: k > 0 ? -0.5 : 0 }); s.ball(F, k * 37, -27 + k * w + b, 5.6, 5.2); for (let i = -1; i <= 1; i++) s.limb(WHITE, k * 37 + i * 3, -23 + k * w + b, 1.1, k * 37 + i * 3.4, -20 + k * w + b, 0.4); }
            for (const k of [-1, 1]) s.limb(ramp('#8A5AD8'), k * 14, -66 + b, 4, k * 23, -80 + b, 0.8);
            const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 1 : 0.9; pts.push([Math.cos(a) * 30 * r, -38 + b + Math.sin(a) * 34 * r, i % 2]); }
            s.blob(F, pts, { inflate: 12 });
            for (let i = 0; i < 26; i++) { const a = GFX.hash(i, 3) * TAU, d = GFX.hash(i, 7) * 24, x = Math.cos(a) * d, y = -38 + b + Math.sin(a) * d * 1.1; s.tone(-1, x, y, x + 1, y + 3, { onRamp: F }); s.tone(1, x - 1, y, x, y + 2, { onRamp: F }); }
            eyes(s, -2, -54 + b, m, 1.9, 13);
            // 거대한 입
            s.ball(M, -1, -28 + b, 19, 12.4 * op, { ao: 0.4, lift: -1 });
            for (let i = -3; i <= 3; i++) s.blob(WHITE, [[i * 5 - 3.4, -38.4 + b + Math.abs(i) * 1.6, 1], [i * 5 + 1.4, -38.4 + b + Math.abs(i) * 1.6, 1], [i * 5 - 1, -33 + b + Math.abs(i) * 1.4, 1]], { inflate: 1.5 });
            s.blob(T, [[-9, -24 + b], [7, -24 + b], [9, -13 + b], [4, -5 + b], [-5, -4 + b], [-11, -12 + b]], { inflate: 5 }); s.tone(-1.4, -1, -21 + b, -2, -9 + b, { onRamp: T });
            glyph(s, WHITE, 'T', -8, -17 + b, 0.28); glyph(s, WHITE, 'H', 0, -17 + b, 0.28);
        },
        // ABC 대마왕: 무섭고 싶지만 귀여운 최종 보스. coach: 코치 버전
        boss20(s, f, m, o = {}) {
            const S = ramp('#FFE0D6', { contrast: 0.8 }), V = ramp('#6A2FB8'), C = ramp('#C42E8C'), b = Math.sin(f) * 1.6, w = Math.sin(f) * 2;
            // 망토
            s.blob(V, [[-14, -40 + b], [14, -40 + b], [26, -22 + w * 0.6], [30, -2, 1], [16, -4], [0, -1, 1], [-16, -4], [-30, -2, 1], [-26, -22 - w * 0.6]], { inflate: 8, lift: -0.4 });
            [['A', '#FF5A5A', -25], ['B', '#FFC23A', -17], ['C', '#5AD86A', 12], ['D', '#4AB8FF', 20]].forEach(([c, h, x], i) => glyph(s, ramp(h), c, x, -13 + (i % 3 ? 1 : 0), 0.32));
            for (const k of [-1, 1]) s.blob(INK, [[k * 7 - 6, 0, 1], [k * 7 - 5, -5], [k * 7 + 3, -5.4], [k * 7 + 4, 0, 1]], { inflate: 3 });
            s.blob(C, [[-12, -34 + b], [12, -34 + b], [13, -12], [8, -4], [-8, -4], [-13, -12]], { inflate: 7 });
            s.limb(GOLD, -12.4, -14, 1.8, 12.4, -14, 1.8); s.ball(GOLD, 0, -14, 3.2); s.ball(RED, 0, -14, 1.6);
            if (o.coach) { const L = ramp('#5AD8F0'); s.line(L, 5, -7, -32 + b, 0, -22 + b); s.line(L, 5, 7, -32 + b, 0, -22 + b); s.ball(ramp('#E8ECF4'), 1, -20 + b, 3.4, 2.6); }
            for (const k of [-1, 1]) { const up = o.coach || m === 'dead' ? 0 : 6; s.limb(C, k * 13, -29 + b, 3.8, k * 23, -24 - up + k * w + b, 3.4); s.ball(WHITE, k * 25, -24 - up + k * w + b, 4); }
            // 머리
            s.ball(S, 0, -50 + b, 21, 18, { ao: 1.1 }); for (const k of [-1, 1]) s.ball(S, k * 20.4, -48 + b, 3.4, 4, { lift: -0.4 });
            for (const k of [-1, 1]) { s.ball(PINK, -2 + k * 13, -43 + b, 3.6, 2.2, { ao: 0, lift: 0.4 }); }
            if (o.coach) { for (const k of [-1, 1]) { const x = -2 + k * 7; s.limb(INK, x - 3, -48 + b, 0.8, x, -51 + b, 0.9, { ao: 0, lift: -3 }); s.limb(INK, x, -51 + b, 0.9, x + 3, -48 + b, 0.8, { ao: 0, lift: -3 }); } }
            else { eyes(s, -2, -50 + b, m, 1.7, 14); if (m === 'angry') for (const k of [-1, 1]) s.limb(INK, -2 + k * 3, -55 + b, 1, -2 + k * 12, -60 + b, 1.2, { ao: 0, lift: -3 }); }
            s.ball(ramp('#8E2A3C'), -2, -40 + b, 4.4, m === 'dead' ? 2 : 3.2, { ao: 0, cut: (x, y) => y > -41.4 + b, lift: -1 }); s.dot(WHITE, 6, -5, -41 + b); s.dot(WHITE, 6, 1, -41 + b); s.dot(WHITE, 5, -5, -40 + b); s.dot(WHITE, 5, 1, -40 + b);
            if (o.wear === 'shades') Props.wear(s, 'shades', -2, -50 + b, 1.5);
            if (o.wear && o.wear !== 'shades') { Props.wear(s, o.wear, 0, -51 + b, 1.42); return; }
            // 왕관
            s.blob(GOLD, [[-17, -60 + b, 1], [-20, -76 + b, 1], [-10, -69 + b, 1], [-1, -81 + b, 1], [8, -69 + b, 1], [19, -76 + b, 1], [16, -60 + b, 1], [0, -57.6 + b]], { inflate: 5 });
            for (const [x, y, h] of [[-20, -77, '#FF5A5A'], [-1, -82, '#5AD86A'], [19, -77, '#4AB8FF']]) s.ball(ramp(h), x, y + b, 2.8);
            glyph(s, RED, 'A', -12.4, -67.6 + b, 0.3); glyph(s, ramp('#3FA0F0'), 'B', -3.6, -67.6 + b, 0.3); glyph(s, ramp('#3FBF6A'), 'C', 5.4, -67.6 + b, 0.3);
        },
        // 도마뱀 대표 키위
        kiwi(s, f, m) {
            const G = ramp('#7CC83A'), L = ramp('#F2F0B0'), b = Math.abs(Math.sin(f)) * -1.6;
            s.limb(G, 5, -8, 4, 14, -4, 2.6); s.limb(G, 14, -4, 2.6, 20, -9, 1);
            for (const k of [-1, 1]) s.ball(G, k * 5, -2.4, 4.6, 2.6);
            s.ball(G, 0, -13 + b, 8.6, 10); s.ball(L, -1.4, -12 + b, 5.4, 7.4, { ao: 0.2 });
            for (const k of [-1, 1]) s.limb(G, k * 7, -17 + b, 2, k * 12, -23 + b, 1.9);
            for (const [x, y] of [[0, -42], [6, -39], [10, -34]]) s.blob(ramp('#F08A3C'), [[x - 3, y + 3 + b, 1], [x, y - 4 + b, 1], [x + 3, y + 3 + b, 1]], { inflate: 2 });
            s.ball(G, 0, -30 + b, 11.4, 9.6); s.ball(G, -5, -27 + b, 8, 5.6, { ao: 0.2, lift: 0.3 }); eyes(s, -2, -33 + b, m, 1.2, 9); s.line(INK, 1, -10, -25 + b, -1, -24 + b); s.line(INK, 1, -1, -24 + b, 2, -26 + b);
        }
    };
    function star(s, r, x, y, R) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R * 0.45 : R; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } s.blob(r, p, { sharp: 1, inflate: 2 }); }
    function glyph(s, r, ch, x, y, k) { strokes(s, r, GLYPH[ch].map(p => p.map(q => [x + q[0] * k, y + (q[1] - 10) * k])), Math.max(0.75, 3.2 * k), { ao: 0.3, lift: 0.5 }); }

    const BOSS_N = 8;
    function boss(type, i = 0, mood = 'angry', o) {
        i = ((Math.floor(i) % BOSS_N) + BOSS_N) % BOSS_N;
        const key = type + i + mood + (o ? JSON.stringify(o) : '');
        if (mobCache.has(key)) return mobCache.get(key);
        const s = new Sculpt(100, 112, 50, 104);
        (BOSS[type] || BOSS.boss20)(s, i / BOSS_N * TAU, mood, o);
        const c = s.bake(); mobCache.set(key, c); return c;
    }
    // 보스 대화 초상화: 얼굴 부분만 2배 해상도로
    const PORT = { boss5: [-2, -46], boss10: [0, -50], boss15: [0, -46], boss20: [0, -54] };
    function bossPortrait(type, mood, o) {
        const key = 'P' + type + mood + (o ? JSON.stringify(o) : '');
        if (mobCache.has(key)) return mobCache.get(key);
        const [cx, cy] = PORT[type], K = 1.3, s = new Sculpt(72, 80, 36 - cx * K, 40 - cy * K, K);
        s.K = K; BOSS[type](s, 0.4, mood, o);
        const c = s.bake(); mobCache.set(key, c); return c;
    }

    // ---------- UFO ----------
    function ufo(i = 0, big) {
        i %= 4; const key = 'ufo' + i + (big ? 'B' : '');
        if (mobCache.has(key)) return mobCache.get(key);
        const k = big ? 1.7 : 1, s = new Sculpt(big ? 130 : 78, big ? 74 : 46, big ? 65 : 39, big ? 44 : 26, 1);
        const M = ramp('#8E96B8', { contrast: 1.15 }), G = ramp('#5AE0E8'), D = ramp('#4A4E78');
        s.ball(G, 0, -6 * k, 13 * k, 14 * k, { cut: (x, y) => y < -2 * k }); s.tone(1.6, -7 * k, -13 * k, -3 * k, -17 * k, { onRamp: G });
        s.ball(D, 0, 5 * k, 20 * k, 6 * k); s.ball(M, 0, 0, 34 * k, 8.4 * k); s.ball(M, 0, -3 * k, 20 * k, 4 * k, { ao: 0, lift: 0.7 });
        for (let j = 0; j < 7; j++) { const a = (j - 3) * 0.42, on = (j + i) % 4 === 0; s.ball(ramp(['#FF5A5A', '#FFD23A', '#5AF08A'][j % 3]), Math.sin(a) * 30 * k, 2.4 * k + Math.cos(a) * 2 * k, 2.2 * k, 1.9 * k, { lift: on ? 1.6 : -1 }); }
        const c = s.bake(); mobCache.set(key, c); return c;
    }

    // ---------- 아이템 ----------
    const itemCache = new Map();
    const memo = (key, f) => { let c = itemCache.get(key); if (!c) itemCache.set(key, c = f()); return c; };
    // 알파벳 카드 (금색 메달형 타일). state: next(지금 먹어야 하는 글자) | normal
    function card(ch) {
        return memo('card' + ch, () => {
            const s = new Sculpt(34, 36, 17, 18), F = ramp('#FFB52E'), I = ramp('#FFF4D2', { contrast: 0.75 }), L = ramp('#D8421E');
            s.blob(F, [[-12, -14, 1], [12, -14, 1], [14, -12, 1], [14, 12, 1], [12, 14, 1], [-12, 14, 1], [-14, 12, 1], [-14, -12, 1]], { sharp: 1, inflate: 3.4 });
            s.blob(I, [[-10, -11, 1], [10, -11, 1], [11, -10, 1], [11, 10, 1], [10, 11, 1], [-10, 11, 1], [-11, 10, 1], [-11, -10, 1]], { sharp: 1, inflate: 2, bulge: -0.6, ao: 0 });
            strokes(s, L, GLYPH[ch].map(p => p.map(q => [(q[0] - 9) * 0.82, (q[1] - 10.5) * 0.82])), 2.3, { ao: 0.7 });
            return s.bake();
        });
    }
    function potion() {
        return memo('potion', () => {
            const s = new Sculpt(30, 34, 15, 30), G = ramp('#DDF0FA', { contrast: 0.8 }), L = ramp('#F0355A'), K = ramp('#B4743A');
            s.limb(G, 0, -22, 3.4, 0, -14, 3.6); s.limb(K, 0, -26, 2.8, 0, -23, 3); s.limb(G, -3.4, -21, 1.4, 3.4, -21, 1.4);
            s.ball(G, 0, -9, 10.4, 9.4); s.ball(L, 0, -7.6, 9, 7.6, { ao: 0, cut: (x, y) => y > -11 }); s.ball(PINK, 0, -11, 8, 1.8, { ao: 0, lift: 0.5 });
            s.map(['.aa.aa.', 'aaaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...'], -3, -10, { a: [WHITE, 6] });
            s.line(WHITE, 6, -7, -13, -8, -9); s.dot(WHITE, 6, -6, -15);
            return s.bake();
        });
    }
    function poison(i = 0) {
        i %= 4;
        return memo('poison' + i, () => {
            const s = new Sculpt(34, 40, 17, 35), G = ramp('#3E6A3A'), L = ramp('#6CE42A', { contrast: 1.1 }), K = ramp('#5A4A5E'), N = ramp('#A8FF4A');
            s.blob(G, [[-4, -25], [4, -25], [4, -18], [11, -10], [11.4, -3], [8, 0], [-8, 0], [-11.4, -3], [-11, -10], [-4, -18]], { inflate: 6 });
            s.blob(L, [[-7, -14 + (i % 2)], [0, -13 - (i % 2)], [7, -14 + (i % 2)], [9.6, -8], [9.6, -3], [7, -1.4], [-7, -1.4], [-9.6, -3], [-9.6, -8]], { inflate: 5, ao: 0 });
            s.limb(K, 0, -28, 3, 0, -25, 3.4); s.limb(G, -4, -25, 1.6, 4, -25, 1.6);
            // 해골
            s.ball(WHITE, 0, -8.6, 5.4, 4.8, { ao: 0.8 }); s.limb(WHITE, -2, -4, 1.7, 2, -4, 1.7, { ao: 0 });
            s.map(['aa.aa', 'aa.aa', '..a..'], -2, -10, { a: [INK, 0] }); s.map(['a.a'], -1, -4, { a: [INK, 1] });
            for (const [x, y, p] of [[-7, -16, 0], [5, -18, 1], [0, -31, 2], [6, -33, 3]]) { const u = (i + p) % 4; s.ball(N, x, y - u * 1.6, 1 + (3 - u) * 0.4, 1 + (3 - u) * 0.4, { ao: 0 }); }
            return s.bake();
        });
    }
    const pingball = (hex = '#FFF6E6') => memo('ball' + hex, () => { const s = new Sculpt(12, 12, 6, 6); s.ball(ramp(hex, { contrast: 0.85 }), 0, 0, 4, 4); return s.bake(); });
    function heart(hex = '#FF5A7E') { return memo('heart' + hex, () => { const s = new Sculpt(14, 14, 7, 7), R = ramp(hex); s.blob(R, [[0, 5, 1], [-5, 0], [-4.4, -4], [-1.6, -4.4], [0, -2.4, 1], [1.6, -4.4], [4.4, -4], [5, 0]], { inflate: 3 }); return s.bake(); }); }
    function note(k = 0, hex = '#FFE36B') { return memo('note' + k + hex, () => { const s = new Sculpt(16, 18, 7, 14), R = ramp(hex); if (k) { s.line(R, 4, -2, -1, -2, -9); s.line(R, 4, 5, -2, 5, -10); s.limb(R, -2, -9, 1, 5, -10, 1); s.ball(R, -3.4, 0, 2.4, 1.9); s.ball(R, 3.6, -1, 2.4, 1.9); } else { s.line(R, 4, 1, 0, 1, -9); s.limb(R, 1, -9, 1, 4, -6, 0.8); s.ball(R, -0.6, 0, 2.6, 2); } return s.bake(); }); }

    // ---------- 이펙트 ----------
    const FX = {
        // 폭발 연기 10단계
        boom(i, hue = 'fire', size = 1) {
            i = clamp(Math.floor(i), 0, 9);
            return memo('boom' + hue + i + '_' + size, () => {
                const P = { fire: ['#FFFFFF', '#FFF1A8', '#FFC63A', '#F5792A', '#B63A2C', '#5C3450'], ice: ['#FFFFFF', '#E2FBFF', '#8FE4FA', '#46AEE8', '#3568B8', '#33356E'], holy: ['#FFFFFF', '#FCE6FF', '#E3A6FF', '#B064F0', '#7438BC', '#3E2468'], poison: ['#FFFFFF', '#EEFFB0', '#A8F04A', '#55BE36', '#2C7C3A', '#1E3E3A'], leaf: ['#FFFFFF', '#E6FFF0', '#8CF0C8', '#3CC8A0', '#1E8A88', '#1C4660'] }[hue].map(GFX.hexToRgb);
                const R = Math.round(20 * size), [c, g] = makeCanvas(R * 2, R * 2), im = g.createImageData(R * 2, R * 2), t = i / 9;
                const puffs = Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU + GFX.hash(k, 5) * 0.7, d = (0.15 + 0.6 * Math.sqrt(t)) * R * (0.6 + GFX.hash(k, 9) * 0.5); return [Math.cos(a) * d, Math.sin(a) * d - t * 4 * size, R * (0.42 - 0.3 * t) * (0.7 + GFX.hash(k, 2) * 0.6)]; });
                if (t < 0.45) puffs.push([0, 0, R * (0.35 + t * 0.7)]);
                for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
                    let v = -1;
                    for (const p of puffs) { const dx = x + 0.5 - R - p[0], dy = y + 0.5 - R - p[1], q = 1 - Math.sqrt(dx * dx + dy * dy) / p[2]; if (q > 0) v = Math.max(v, q + (dy < 0 ? 0.12 : -0.12)); }
                    if (v < 0 || (t > 0.62 && GFX.bayer(x, y) + 0.5 < (t - 0.62) * 2.2)) continue;
                    const l = clamp(Math.floor(t * 4.6 + (0.8 - v) * 2.4 + GFX.bayer(x, y) * 0.8), 0, 5), k = (y * R * 2 + x) * 4;
                    im.data[k] = P[l][0]; im.data[k + 1] = P[l][1]; im.data[k + 2] = P[l][2]; im.data[k + 3] = 255;
                }
                g.putImageData(im, 0, 0); c.ox = R; c.oy = R; return c;
            });
        },
        // 토네이도 8장
        tornado(i, k = 1) {
            i = ((Math.floor(i) % 8) + 8) % 8;
            return memo('torn' + i + '_' + k, () => {
                const W = Math.round(48 * k), H = Math.round(56 * k), [c, g] = makeCanvas(W, H), im = g.createImageData(W, H);
                const P = ['#F4FFFF', '#C8F6F0', '#8CE6DC', '#4CC4C4', '#2E92A8', '#2A5E88'].map(GFX.hexToRgb);
                for (let y = 0; y < H; y++) {
                    const v = y / (H - 1), rad = (4 + 19 * Math.pow(1 - v, 1.25)) * k, cx = W / 2 + Math.sin(v * 5 + i / 8 * TAU) * 3.4 * k * (1 - v * 0.4);
                    for (let x = 0; x < W; x++) {
                        const u = (x + 0.5 - cx) / rad; if (Math.abs(u) > 1) continue;
                        const band = Math.sin(v * 26 + Math.asin(u) * 1.5 - i / 8 * TAU * 2), edge = 1 - Math.abs(u);
                        if (band < -0.55 && GFX.bayer(x, y) > -0.1) continue;
                        const l = clamp(Math.round(2.6 - band * 1.9 + (u > 0 ? u * 1.9 : -u * 0.4) - edge * 0.5 + GFX.bayer(x, y)), 0, 5), q = (y * W + x) * 4;
                        im.data[q] = P[l][0]; im.data[q + 1] = P[l][1]; im.data[q + 2] = P[l][2]; im.data[q + 3] = edge < 0.08 ? 150 : 235;
                    }
                }
                g.putImageData(im, 0, 0); c.ox = Math.round(W / 2); c.oy = H; return c;
            });
        },
        bubble(r, i = 0) {
            r = Math.max(2, Math.round(r)); i %= 4;
            return memo('bub' + r + '_' + i, () => {
                const S = r * 2 + 4, [c, g] = makeCanvas(S, S), im = g.createImageData(S, S), sx = 1 + Math.sin(i / 4 * TAU) * 0.07, sy = 2 - sx;
                const put = (x, y, h, a) => { const p = GFX.hexToRgb(h), k = (y * S + x) * 4; im.data[k] = p[0]; im.data[k + 1] = p[1]; im.data[k + 2] = p[2]; im.data[k + 3] = a; };
                for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
                    const u = (x + 0.5 - S / 2) / (r * sx), v = (y + 0.5 - S / 2) / (r * sy), d = Math.sqrt(u * u + v * v);
                    if (d > 1) continue;
                    const w = 1.35 / r;
                    if (d > 1 - w) put(x, y, u + v < -0.3 ? '#F2FFFF' : u + v > 0.7 ? '#2C78C8' : '#5AC4F4', 255);
                    else if (d > 1 - w * 2.2) put(x, y, u + v > 0.4 ? '#FFB4E0' : '#A8E8FF', 150);
                    else if (r > 3 && Math.hypot(u + 0.38, v + 0.42) < 0.2) put(x, y, '#FFFFFF', 255);
                    else put(x, y, '#9EE2FF', 64);
                }
                g.putImageData(im, 0, 0); c.ox = S / 2; c.oy = S / 2; return c;
            });
        },
        spark(i, hex = '#FFE36B') {
            i = clamp(Math.floor(i), 0, 3);
            return memo('spk' + i + hex, () => { const [c, g] = makeCanvas(13, 13), L = [1, 3, 5, 3][i]; g.fillStyle = hex; g.fillRect(6 - L, 6, L * 2 + 1, 1); g.fillRect(6, 6 - L, 1, L * 2 + 1); if (i === 2) { g.fillRect(5, 5, 3, 3); g.fillRect(4, 4, 1, 1); g.fillRect(8, 8, 1, 1); g.fillRect(8, 4, 1, 1); g.fillRect(4, 8, 1, 1); } g.fillStyle = '#fff'; g.fillRect(6 - (L >> 1), 6, (L >> 1) * 2 + 1, 1); g.fillRect(6, 6 - (L >> 1), 1, (L >> 1) * 2 + 1); c.ox = 6; c.oy = 6; return c; });
        },
        // 신검 (날아가는 검, 16방향)
        blade(a) {
            const n = ((Math.round(a / TAU * 24) % 24) + 24) % 24;
            return memo('blade' + n, () => { const s = new Sculpt(56, 56, 28, 28), t = n / 24 * TAU; Heroes.ITEM.holy(s, [-Math.cos(t) * 11, -Math.sin(t) * 11], t); return s.bake(); });
        },
        // 도트 번개 (매 프레임 새로 그림)
        bolt(g, x0, y0, x1, y1, seed, w = 1) {
            const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(d / 9)), px = [], r = GFX.rng(seed + 1);
            for (let i = 0; i <= n; i++) { const t = i / n, k = i === 0 || i === n ? 0 : (r() - 0.5) * 13; px.push([x0 + (x1 - x0) * t - (y1 - y0) / d * k, y0 + (y1 - y0) * t + (x1 - x0) / d * k]); }
            const draw = (col, s) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const [ax, ay] = px[i], [bx, by] = px[i + 1], m = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))) || 1; for (let j = 0; j <= m; j++) g.fillRect(Math.round(ax + (bx - ax) * j / m - s / 2), Math.round(ay + (by - ay) * j / m - s / 2), s, s); } };
            g.save(); g.globalAlpha = 0.45; draw('#FF9A2E', 5 * w); g.globalAlpha = 1; draw('#FFD84A', 3 * w); draw('#FFFFFF', w); g.restore();
            GFX.light(g, x1, y1, 20, '#FFC84A', 0.8);
        },
        // 휘두르기 잔상 (12시 -> 3시)
        slash(i, hue) {
            return memo('sl' + i + hue, () => {
                const R = 44, [c, g] = makeCanvas(R, R + 6), im = g.createImageData(R, R + 6), P = { gold: ['#FFFFFF', '#FFF1A0', '#FFC63A'], jade: ['#FFFFFF', '#C8FFF0', '#5CE0C0'], holy: ['#FFFFFF', '#F2D4FF', '#C084FF'] }[hue].map(GFX.hexToRgb);
                const a1 = -Math.PI / 2 + [0.5, 1.15, Math.PI / 2 + 0.06][i] || 0, a0 = a1 - [0.5, 1.1, 0.95][i];
                for (let y = 0; y < R + 6; y++) for (let x = 0; x < R; x++) {
                    const dx = x + 0.5, dy = y + 0.5 - R, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (a < a0 || a > a1) continue;
                    const t = (a - a0) / (a1 - a0), th = 12 * t, out = R - 3; if (d > out || d < out - th) continue;
                    const l = d > out - th * 0.3 ? 0 : d > out - th * 0.65 ? 1 : 2; if (l === 2 && GFX.bayer(x, y) > t - 0.6) continue;
                    const k = (y * R + x) * 4; im.data[k] = P[l][0]; im.data[k + 1] = P[l][1]; im.data[k + 2] = P[l][2]; im.data[k + 3] = 235;
                }
                g.putImageData(im, 0, 0); c.ox = 0; c.oy = R; return c;
            });
        }
    };

    return { letter, letterPortrait, boss, bossPortrait, BOSS_N, ufo, card, potion, poison, pingball, heart, note, FX, strokes, GLYPH, LOOK, star };
})();
