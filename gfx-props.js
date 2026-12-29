// ============================================================
// 엔딩 소품: 모자(누구든 쓸 수 있다), 곰돌이, 트로피, 간판
// 모자는 머리 한가운데 (x, y)와 배율 k만 받으므로 사람, 보스, 알파벳 몬스터가 같은 모자를 쓴다
// ============================================================
const Props = (() => {
    const { Sculpt, ramp } = GFX;
    const INK = ramp('#2A2030'), WHITE = ramp('#FFFFFF', { contrast: 0.7 }), GOLD = ramp('#FFC63A', { contrast: 1.1 }), RED = ramp('#E8485A'), PINK = ramp('#FF8FB8'), BROWN = ramp('#6A4430');
    const SEA = ramp('#B9DDF0', { contrast: 0.85 }), SEA2 = ramp('#8FC0DC'), BLUSH = ramp('#F7B3C2', { contrast: 0.6 }), NAVY = ramp('#363C82', { contrast: 1.1 }), CHICK = ramp('#FFD84A');
    const heart = (s, r, x, y, k = 1) => { s.ball(r, x - 1.7 * k, y - 1 * k, 2.1 * k, 2.1 * k, { ao: 0 }); s.ball(r, x + 1.7 * k, y - 1 * k, 2.1 * k, 2.1 * k, { ao: 0 }); s.blob(r, [[x - 3.7 * k, y - 0.4 * k], [x + 3.7 * k, y - 0.4 * k], [x, y + 4 * k, 1]], { inflate: 1.6, ao: 0 }); };

    const WEAR = {
        // 박사 모자
        cap(s, x, y, k) {
            s.blob(NAVY, [[x - 11 * k, y - 15 * k], [x + 11 * k, y - 15 * k], [x + 13 * k, y - 7.4 * k], [x, y - 9.4 * k], [x - 13 * k, y - 7.4 * k]], { inflate: 4 * k, ao: 0.8, lift: -0.6 });
            s.blob(NAVY, [[x, y - 24 * k, 1], [x + 20 * k, y - 17 * k, 1], [x, y - 11.6 * k, 1], [x - 20 * k, y - 17 * k, 1]], { sharp: 1, inflate: 1.4 * k, lift: 0.8, ao: 0.8 });
            s.limb(GOLD, x, y - 17.6 * k, 0.7 * k, x + 15 * k, y - 15 * k, 0.7 * k, { ao: 0, lift: 0.6 }); s.limb(GOLD, x + 15 * k, y - 15 * k, 0.8 * k, x + 15.6 * k, y - 7 * k, 0.8 * k, { ao: 0.4 }); s.ball(GOLD, x + 15.7 * k, y - 5.4 * k, 1.8 * k, 2.6 * k, { ao: 0.3 }); s.ball(GOLD, x, y - 18 * k, 1.8 * k, 1.3 * k, { ao: 0.3 });
        },
        // 귀요미 모자: 변신한 크림이의 모자를 본뜬 상품. 얼굴을 가리지 않게 머리 위에 얹는다
        cute(s, x, y, k) {
            for (const m of [-1, 1]) s.blob(SEA, [[x + m * 13 * k, y - 9 * k], [x + m * 19 * k, y - 6 * k], [x + m * 18.4 * k, y + 3 * k, 1], [x + m * 15.6 * k, y + 1 * k], [x + m * 13 * k, y + 3.4 * k, 1], [x + m * 12 * k, y - 3 * k]], { inflate: 3 * k, ao: 0.6, lift: m > 0 ? 0 : -0.4 });
            s.blob(SEA, [[x - 16 * k, y - 5.6 * k], [x - 16.6 * k, y - 12 * k], [x - 11 * k, y - 20 * k], [x, y - 23.4 * k], [x + 11 * k, y - 20 * k], [x + 16.6 * k, y - 12 * k], [x + 16 * k, y - 5.6 * k], [x + 8 * k, y - 8.6 * k], [x - 8 * k, y - 8.6 * k]], { inflate: 8 * k, ao: 0.9, lift: 0.3 });
            for (const m of [-1, 1]) { s.ball(BLUSH, x + m * 10.4 * k, y - 10.6 * k, 2.8 * k, 1.8 * k, { ao: 0, onRamp: SEA }); s.ball(BROWN, x + m * 7 * k, y - 14.4 * k, 1.9 * k, 2 * k, { ao: 0, lift: -1 }); s.dot(WHITE, 6, x + m * 7 * k - 1, y - 15.4 * k); }
            for (let i = -2; i <= 2; i++) s.blob(WHITE, [[x + (i * 5 - 2) * k, y - (8.8 - Math.abs(i) * 0.7) * k, 1], [x + (i * 5 + 2) * k, y - (8.8 - Math.abs(i) * 0.7) * k, 1], [x + i * 5 * k, y - (5 - Math.abs(i) * 0.7) * k, 1]], { sharp: 1, inflate: 1, ao: 0.4 });
            for (const m of [-1, 1]) s.blob(PINK, [[x + m * 1 * k, y - 23.4 * k], [x + m * 6 * k, y - 27 * k, 1], [x + m * 6 * k, y - 20.6 * k, 1]], { inflate: 2 * k, ao: 0.6 }); s.ball(PINK, x, y - 23.6 * k, 1.8 * k, 1.9 * k, { ao: 0.6 });
        },
        // 사람이 쓴 귀요미 모자. 사람 얼굴은 살짝 오른쪽을 보므로 상어 얼굴도 같은 쪽을 보고, 옆머리와 귀까지 폭 감싼다
        cuteOn(s, x, y, k) {
            const P = a => a.map(p => p[2] ? [x + p[0] * k, y + p[1] * k, 1] : [x + p[0] * k, y + p[1] * k]);
            s.blob(SEA, P([[12.4, -7], [15.6, -8], [16.8, -4], [18.8, 0, 1], [16.2, 1.4], [15.8, 4], [14.4, 5.2], [13, 3.6], [12.6, -1]]), { inflate: 3 * k, ao: 0.5, lift: -0.3 });
            s.blob(SEA, P([[-6.4, -4], [-3.6, -7.4], [3.6, -9.4], [10.4, -8.4], [14.4, -5.4], [16.2, -9], [13.4, -17], [6, -21.8], [-2, -22.6], [-10.6, -19.4], [-16, -12], [-17.4, -5], [-20.6, 0.6, 1], [-16.2, 2], [-15.2, 6.6], [-12, 8.4], [-8.4, 7.4], [-6.4, 4.4], [-5.8, 0]]), { inflate: 9 * k, ao: 0.9, lift: 0.3 });
            for (const [a, b] of [[-7.6, 2.5], [13, 1.7]]) s.ball(BLUSH, x + a * k, y - 10.6 * k, b * k, 1.7 * k, { ao: 0, onRamp: SEA });
            for (const a of [-3, 9.6]) { s.ball(BROWN, x + a * k, y - 14.4 * k, 1.9 * k, 2 * k, { ao: 0, lift: -1 }); s.dot(WHITE, 6, x + a * k - 1, y - 15.4 * k); }
            for (const [a, b, w] of [[-3.4, -7.6, 1.8], [0.4, -8.7, 2], [4.4, -9.2, 2], [8.4, -8.8, 1.8], [11.8, -7.4, 1.5]]) s.blob(WHITE, P([[a - w, b - 0.4, 1], [a + w, b - 0.4, 1], [a, b + 3.4, 1]]), { sharp: 1, inflate: 1, ao: 0.4 });
            for (const m of [-1, 1]) s.blob(PINK, P([[1.4 + m, -22.2], [1.4 + m * 5.6, -25.6, 1], [1.4 + m * 5.6, -19.4, 1]]), { inflate: 2 * k, ao: 0.6 }); s.ball(PINK, x + 1.4 * k, y - 22.4 * k, 1.8 * k, 1.9 * k, { ao: 0.6 });
        },
        // 병아리반 모자
        chick(s, x, y, k) {
            s.ball(CHICK, x, y - 8.6 * k, 19 * k, 3.6 * k, { ao: 0.9 }); s.blob(CHICK, [[x - 12.4 * k, y - 9 * k], [x - 11 * k, y - 19 * k], [x, y - 23 * k], [x + 11 * k, y - 19 * k], [x + 12.4 * k, y - 9 * k]], { inflate: 7 * k, ao: 0.4 });
            s.limb(RED, x - 12 * k, y - 10.8 * k, 1.1 * k, x + 12 * k, y - 10.8 * k, 1.1 * k, { ao: 0, lift: 0.2 }); s.ball(WHITE, x, y - 16 * k, 3.6 * k, 3.4 * k, { ao: 0.4 }); s.ball(ramp('#FF9A3A'), x, y - 15.4 * k, 1.4 * k, 1 * k, { ao: 0 });
        },
        // 매니저 선글라스
        shades(s, x, y, k) { const D = ramp('#2A2440'); for (const m of [-1, 1]) { s.blob(D, [[x + (m * 4.6 - 4) * k, y - 2.4 * k], [x + (m * 4.6 + 4) * k, y - 2.4 * k], [x + (m * 4.6 + 3) * k, y + 2.8 * k], [x + (m * 4.6 - 3) * k, y + 2.8 * k]], { inflate: 1.6, ao: 0.4 }); s.line(D, 6, x + (m * 4.6 - 2.4) * k, y - 1 * k, x + (m * 4.6 - 0.6) * k, y - 1.6 * k); } s.limb(D, x - 10 * k, y - 2.4 * k, 0.6 * k, x + 10 * k, y - 2.4 * k, 0.6 * k, { ao: 0 }); },
        // 응원 머리띠
        fan(s, x, y, k) { s.limb(PINK, x - 12 * k, y - 8 * k, 1.2 * k, x, y - 13.6 * k, 1.3 * k, { ao: 0.4 }); s.limb(PINK, x, y - 13.6 * k, 1.3 * k, x + 12 * k, y - 8 * k, 1.2 * k, { ao: 0.4 }); for (const m of [-1, 1]) { s.limb(WHITE, x + m * 5 * k, y - 13 * k, 0.6 * k, x + m * 8 * k, y - 20 * k, 0.6 * k, { ao: 0 }); heart(s, RED, x + m * 8.4 * k, y - 22.4 * k, 1.25 * k); } },
        // 번개 맞은 폭탄 머리
        afro(s, x, y, k) { const H = ramp('#2A2630', { contrast: 1.15 }); for (let i = 0; i < 13; i++) { const a = Math.PI * (0.86 + i / 12 * 1.28), r = (i % 2 ? 13 : 15.4) * k; s.ball(H, x + Math.cos(a) * r, y - 7 * k + Math.sin(a) * r * 0.95, 6.2 * k, 6 * k, { ao: 0.7, lift: i % 2 ? 0 : -0.6 }); } s.ball(H, x, y - 14 * k, 13 * k, 7.6 * k, { ao: 0.5 }); for (const [a, b] of [[-9, -18], [-2, -22], [7, -20], [12, -12], [-14, -10]]) s.tone(1.4, x + a * k, y + b * k, x + (a + 3) * k, y + (b - 1) * k, { onRamp: H }); },
        // 머리띠
        band(s, x, y, k) { s.blob(RED, [[x - 12.6 * k, y - 8.4 * k], [x, y - 10.4 * k], [x + 12.6 * k, y - 8.8 * k], [x + 12.8 * k, y - 5.6 * k], [x, y - 7 * k], [x - 12.8 * k, y - 5.2 * k]], { inflate: 1.6 * k, ao: 0.6 }); s.ball(WHITE, x + 1 * k, y - 8.6 * k, 2.2 * k, 1.5 * k, { ao: 0 }); s.blob(RED, [[x - 12 * k, y - 7 * k], [x - 21 * k, y - 10 * k, 1], [x - 19 * k, y - 5 * k, 1]], { inflate: 1.4 * k, ao: 0.4 }); s.blob(RED, [[x - 12 * k, y - 6 * k], [x - 19 * k, y - 2 * k, 1], [x - 15.6 * k, y + 0.4 * k, 1]], { inflate: 1.4 * k, ao: 0.4 }); },
        // 간호사 모자 (곰돌이 병원)
        nurse(s, x, y, k) { s.blob(WHITE, [[x - 10 * k, y - 11 * k, 1], [x - 12 * k, y - 20 * k], [x, y - 22 * k], [x + 12 * k, y - 20 * k], [x + 10 * k, y - 11 * k, 1]], { inflate: 4 * k, ao: 0.7 }); s.limb(RED, x, y - 19 * k, 1.2 * k, x, y - 13.4 * k, 1.2 * k, { ao: 0, lift: 1 }); s.limb(RED, x - 3 * k, y - 16.2 * k, 1.2 * k, x + 3 * k, y - 16.2 * k, 1.2 * k, { ao: 0, lift: 1 }); },
        // 우주 헬멧 (테두리와 반짝임만 그려 얼굴이 보인다)
        helmet(s, x, y, k) { const G = ramp('#DCE8F8', { contrast: 0.9 }); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; s.ball(G, x + Math.cos(a) * 19 * k, y - 3 * k + Math.sin(a) * 18.4 * k, 1.3 * k, 1.3 * k, { ao: 0, lift: 1 }); } for (let i = 0; i < 7; i++) { const a = -2.5 + i * 0.12; s.dot(WHITE, 6, x + Math.cos(a) * 15.4 * k, y - 3 * k + Math.sin(a) * 15 * k); } s.limb(ramp('#8A94B4'), x - 11 * k, y + 14.4 * k, 1.8 * k, x + 11 * k, y + 14.4 * k, 1.8 * k, { ao: 0.6, lift: 1 }); s.limb(ramp('#8A94B4'), x + 9 * k, y - 20 * k, 0.8 * k, x + 13 * k, y - 28 * k, 0.6 * k, { ao: 0 }); s.ball(RED, x + 13.4 * k, y - 29 * k, 1.9 * k, 1.9 * k, { ao: 0 }); },
        // 금색 대통령 모자(실크해트)
        tophat(s, x, y, k) { s.ball(NAVY, x, y - 9.6 * k, 17 * k, 3.2 * k, { ao: 0.8 }); s.blob(NAVY, [[x - 10 * k, y - 10 * k, 1], [x - 11 * k, y - 27 * k, 1], [x + 11 * k, y - 27 * k, 1], [x + 10 * k, y - 10 * k, 1]], { inflate: 5 * k, ao: 0.4 }); s.limb(GOLD, x - 10 * k, y - 12.6 * k, 1.3 * k, x + 10 * k, y - 12.6 * k, 1.3 * k, { ao: 0, lift: 0.6 }); },
        // 수염 (BREAD를 BEARD로 잘못 쓴 빵집)
        beard(s, x, y, k) { const B = ramp('#8A5A36', { contrast: 1.1 }); s.blob(B, [[x - 12.4 * k, y + 2 * k], [x - 7 * k, y + 5.6 * k], [x, y + 4.6 * k], [x + 7 * k, y + 5.6 * k], [x + 12.4 * k, y + 2 * k], [x + 11 * k, y + 13 * k], [x + 5 * k, y + 19 * k, 1], [x, y + 23 * k, 1], [x - 5 * k, y + 19 * k, 1], [x - 11 * k, y + 13 * k]], { inflate: 6 * k, ao: 0.8, tex: (a, b) => (Math.floor(a) * 3 + Math.floor(b * 0.5)) % 4 ? 0 : -0.9 }); for (const m of [-1, 1]) s.ball(B, x + m * 4 * k, y + 5.4 * k, 4.6 * k, 2.2 * k, { rot: m * 0.35, ao: 0.8, lift: 0.6 }); s.ball(ramp('#8E2A3C'), x, y + 9 * k, 2.6 * k, 1.6 * k, { ao: 0, lift: -0.4 }); },
        // 변장: 흰 수염과 까만 안경
        disguise(s, x, y, k) { const B = ramp('#F0F0F8'); s.blob(B, [[x - 11 * k, y + 5 * k], [x, y + 6 * k], [x + 11 * k, y + 5 * k], [x + 9 * k, y + 15 * k], [x, y + 26 * k, 1], [x - 9 * k, y + 15 * k]], { inflate: 6 * k, ao: 0.8, tex: a => Math.floor(a) % 3 ? 0 : -0.7 }); for (const m of [-1, 1]) s.ball(B, x + m * 5 * k, y + 5.6 * k, 5.6 * k, 2.2 * k, { rot: m * 0.3, ao: 0.7, lift: 0.5 }); WEAR.shades(s, x, y - 1 * k, k); },
        // 물놀이 안전 요원 모자
        guard(s, x, y, k) { s.blob(RED, [[x - 12.6 * k, y - 8 * k], [x - 11 * k, y - 18 * k], [x, y - 22 * k], [x + 11 * k, y - 18 * k], [x + 12.6 * k, y - 8 * k]], { inflate: 7 * k, ao: 0.6 }); s.blob(RED, [[x - 13 * k, y - 9 * k], [x + 13 * k, y - 9 * k], [x + 17 * k, y - 5 * k], [x - 9 * k, y - 5.4 * k]], { inflate: 2 * k, ao: 0.8, lift: -0.4 }); s.limb(WHITE, x, y - 18 * k, 1.3 * k, x, y - 12 * k, 1.3 * k, { ao: 0, lift: 1 }); s.limb(WHITE, x - 3 * k, y - 15 * k, 1.3 * k, x + 3 * k, y - 15 * k, 1.3 * k, { ao: 0, lift: 1 }); },
        crown(s, x, y, k) { s.blob(GOLD, [[x - 9 * k, y - 11 * k, 1], [x - 11 * k, y - 21 * k, 1], [x - 5 * k, y - 16.6 * k, 1], [x, y - 23.6 * k, 1], [x + 5 * k, y - 16.6 * k, 1], [x + 11 * k, y - 21 * k, 1], [x + 9 * k, y - 11 * k, 1]], { sharp: 1, inflate: 3 * k, ao: 0.8 }); for (const [a, b, r] of [[-11, -21.6, RED], [0, -24.2, ramp('#5AD86A')], [11, -21.6, ramp('#4AB8FF')]]) s.ball(r, x + a * k, y + b * k, 1.7 * k, 1.7 * k, { ao: 0 }); s.ball(RED, x, y - 14 * k, 1.6 * k, 1.5 * k, { ao: 0 }); }
    };
    const wear = (s, kind, x, y, k = 1) => { if (WEAR[kind]) WEAR[kind](s, x, y, k); };

    // ---------- 곰돌이 ----------
    // o.crown 왕관, o.wave 손 흔들기(0~1), o.wink 윙크, o.eat 마시멜로
    function paintBear(s, o = {}) {
        const F = ramp('#B07842'), M = ramp('#EBC899'), w = o.wave || 0;
        for (const m of [-1, 1]) { s.ball(F, m * 9.4, -4.4, 6, 5); s.ball(M, m * 10, -3.8, 3.3, 3, { ao: 0.2 }); }
        s.ball(F, 0, -13, 11, 12); s.ball(M, 0, -11.4, 7, 7.8, { ao: 0.2 });
        for (const m of [-1, 1]) { s.ball(F, m * 10.4, -42, 5, 5); s.ball(M, m * 10.4, -41.6, 2.8, 2.8, { ao: 0 }); }
        s.ball(F, 0, -32, 14.4, 12.6); s.ball(M, 0, -28, 6.6, 4.8, { ao: 0.2, lift: 0.3 }); s.ball(INK, 0, -30.4, 2.3, 1.6, { ao: 0 });
        s.line(INK, 1, 0, -29, 0, -27); s.line(INK, 1, -2.4, -26.4, 0, -27); s.line(INK, 1, 2.4, -26.4, 0, -27);
        for (const m of [-1, 1]) if (o.wink && m > 0) { s.limb(INK, 4, -34, 0.6, 6, -35.4, 0.7, { ao: 0, lift: -2 }); s.limb(INK, 6, -35.4, 0.7, 8, -34, 0.6, { ao: 0, lift: -2 }); } else { s.ball(INK, m * 6, -34.4, 1.7, 2.1, { ao: 0, lift: -1 }); s.dot(WHITE, 6, m * 6 - 1, -35.6); }
        for (const m of [-1, 1]) s.ball(PINK, m * 9.6, -30, 2.2, 1.4, { ao: 0 });
        for (const m of [-1, 1]) s.blob(RED, [[0, -20.4], [m * 6.4, -23.6, 1], [m * 6.4, -17, 1]], { inflate: 2, ao: 0.6 }); s.ball(RED, 0, -20.4, 1.8, 1.8, { ao: 0.6 });
        s.limb(F, -9, -18, 3.5, -14, -10, 3.3, { ao: 0.8 });
        if (o.wave !== undefined) s.limb(F, 9, -18, 3.5, 17 + w * 3, -30 + w * 4, 3.4, { ao: 0.8 }); else if (o.eat) { s.limb(F, 9, -18, 3.5, 9, -24, 3.3, { ao: 0.8 }); s.ball(WHITE, 5, -25.4, 3.4, 3, { ao: 0.6 }); } else s.limb(F, 9, -18, 3.5, 14, -10, 3.3, { ao: 0.8 });
        if (o.crown) wear(s, 'crown', 0, -31, 1); if (o.wear) wear(s, o.wear, 0, -31, 1);
        return s;
    }
    const cache = new Map(), memo = (k, f) => { let c = cache.get(k); if (!c) cache.set(k, c = f()); return c; };
    const bear = (o = {}) => memo('bear' + JSON.stringify(o), () => paintBear(new Sculpt(60, 66, 30, 62), o).bake());
    const bearPortrait = o => memo('bearP' + JSON.stringify(o || {}), () => paintBear(new Sculpt(72, 80, 36, 88, 1.7), o || {}).bake());

    // ---------- 그 밖의 소품 ----------
    const hat = (kind, k = 1) => memo('hat' + kind + k, () => { const s = new Sculpt(48 * k, 40 * k, 24 * k, 32 * k); wear(s, kind, 0, 0, k); return s.bake(); });
    const trophy = () => memo('trophy', () => {
        const s = new Sculpt(52, 58, 26, 54), W = ramp('#7A4A30');
        for (const m of [-1, 1]) { s.limb(GOLD, m * 11, -42, 2, m * 19, -38, 1.8); s.limb(GOLD, m * 19, -38, 1.8, m * 16, -28, 1.8); s.limb(GOLD, m * 16, -28, 1.8, m * 8, -25, 1.8); }
        s.blob(GOLD, [[-14, -48, 1], [14, -48, 1], [12, -32], [5, -22], [-5, -22], [-12, -32]], { inflate: 9 }); s.ball(GOLD, 0, -48, 14, 3, { ao: 0.4, lift: 0.8 }); s.limb(GOLD, 0, -22, 2.6, 0, -13, 2.4); s.ball(GOLD, 0, -11, 8, 3); s._fill(W, -12, -9, 12, 0, (x, y) => y < -7 ? 5 : x < -10 ? 5 : 3); Mobs.star(s, WHITE, 0, -37, 6);
        return s.bake();
    });
    // 곰돌이 가마
    const litter = () => memo('litter', () => { const s = new Sculpt(120, 28, 60, 22), W = ramp('#A8703E'), C = ramp('#D8344A'); s.limb(W, -56, -6, 2.2, 56, -6, 2.2); s._fill(W, -26, -9, 26, -3, (x, y) => y < -7 ? 5 : 3); s.ball(C, 0, -12, 25, 5.4, { ao: 0.6 }); for (const m of [-1, 1]) s.ball(GOLD, m * 26, -12, 2.6); for (let i = -4; i <= 4; i++) s.ball(GOLD, i * 6, -2, 1.5, 1.5, { ao: 0 }); return s.bake(); });
    const desk = () => memo('desk', () => { const s = new Sculpt(48, 26, 24, 24), W = ramp('#D9A463'), L = ramp('#8A94B4'); for (const m of [-1, 1]) s.limb(L, m * 17, -14, 1.2, m * 17, -1, 1.2); s._fill(W, -21, -18, 21, -13, (x, y) => y < -15.5 ? 5 : 3); s._fill(ramp('#FFFFFF'), -6, -19, 6, -18, () => 6); return s.bake(); });
    const signTable = () => memo('signTable', () => { const s = new Sculpt(110, 40, 55, 36), C = ramp('#FF8FC0'), W = WHITE; s._fill(C, -48, -26, 48, 0, (x, y) => y < -24 ? 6 : Math.floor((x + 48) / 8) % 2 ? 4 : 3); s._fill(W, -50, -29, 50, -25, (x, y) => y < -27 ? 6 : 4); heart(s, W, 0, -13, 1.7); for (const m of [-1, 1]) heart(s, W, m * 28, -13, 1.1); return s.bake(); });
    const stick = hex => memo('stick' + hex, () => { const s = new Sculpt(14, 30, 7, 26); s.limb(WHITE, 0, 0, 1.5, 0, -7, 1.5); s.limb(ramp(hex), 0, -9, 2.6, 0, -20, 2.6, { glow: 1, ao: 0 }); return s.bake(); });
    // ---------- 아기 문어 ----------
    // 문어 인형처럼 머리는 크고 다리는 짧은 방울 모양이다. 길게 꼬이는 다리와 빨판은 무서워 보여서 그리지 않는다
    const OCTO = ramp('#FF9CC2', { contrast: 0.68 }), OCTO2 = ramp('#FFE0EC', { contrast: 0.5 }), EYE = ramp('#3B2350'), IRIS = ramp('#8A5AD0');
    const heads = {}, OCTO_N = 8;
    // 머리는 표정마다 한 번만 조각해 두고, 통통 튈 때 위아래로 옮겨 붙인다
    const octoHead = open => heads[open] || (heads[open] = (() => {
        const s = new Sculpt(88, 84, 44, 80), y = -32, o = { ao: 0, glow: 1 };
        s.blob(OCTO, [[-30, -17], [-36.4, -30], [-35, -47], [-25, -62], [-9, -69.4], [9, -69.4], [25, -62], [35, -47], [36.4, -30], [30, -17], [15, -11.6], [0, -10.4], [-15, -11.6]], { inflate: 30, bulge: 0.62, ao: 0.3, lift: 0.5 });
        s.ball(OCTO2, 13, -60, 7.4, 3.2, { ao: 0, rot: 0.42, flat: 1, lift: 2 }); s.ball(OCTO2, 23.6, -52.4, 1.9, 1.7, { ao: 0, flat: 1, lift: 2 });
        for (const m of [-1, 1]) {
            const x = m * 15.4;
            s.ball(ramp('#FF6E9C'), m * 26, y + 8.4, 5, 3, { ao: 0, flat: 1, lift: 0 });
            if (!open) { for (let k = 0; k < 8; k++) { const q = v => Math.PI * (1 + v / 8), a = q(k), b = q(k + 1); s.limb(EYE, x + Math.cos(a) * 6, y + 2.4 + Math.sin(a) * 6, 1.25, x + Math.cos(b) * 6, y + 2.4 + Math.sin(b) * 6, 1.25, { ...o, lift: -1 }); } continue; }
            s.ball(EYE, x, y, 6.6, 8, { ...o, lift: -1.6 }); s.ball(IRIS, x, y + 3.6, 5, 3.6, { ...o, flat: 0.6 }); s.ball(EYE, x, y - 0.6, 3.8, 4.8, { ...o, lift: -1.6 });
            s.ball(WHITE, x + 2, y - 3.6, 2.7, 3, { ...o, lift: 3 }); s.ball(WHITE, x - 2.6, y + 3.6, 1.4, 1.4, { ...o, lift: 3 });
        }
        if (open) for (const m of [-1, 1]) { s.limb(EYE, 0, y + 5.4, 0.75, m * 1.8, y + 7.4, 0.8, { ...o, lift: -1 }); s.limb(EYE, m * 1.8, y + 7.4, 0.8, m * 3.8, y + 5.6, 0.75, { ...o, lift: -1 }); }
        else { const c = (px, py) => py > y + 3.4; s.ball(ramp('#A83A5C'), 0, y + 3.4, 5, 7, { ...o, lift: -1.6, cut: c }); s.ball(ramp('#FF9CAC'), 0, y + 8.2, 3.2, 2, { ...o, cut: c }); }
        // 머리핀 대신 꽂은 불가사리
        Mobs.star(s, CHICK, -21, -58, 8.4); s.ball(ramp('#FF9A3A'), -21, -57.6, 1.6, 1.6, { ao: 0 });
        return s;
    })());
    // mood: n 방긋 | happy 활짝(눈웃음, 만세) | hug 볼 비비기(왼팔은 octoHug가 앞에 그린다)
    const octo = (i, mood = 'n') => memo('octo' + mood + i, () => {
        const s = new Sculpt(112, 94, 56, 88), a = i / OCTO_N * Math.PI * 2, w = (k, h) => Math.max(0, Math.sin(a + k * Math.PI)) * h;
        const leg = (x, y, k, r, lift = 0) => { const u = w(k, 2.6); s.limb(OCTO, x * 0.8, -21, r, x, y - r + 0.4 - u, r, { ao: 1.1, lift }); };
        // 짧은 다리 여덟 개가 모두 보인다: 아래에 여섯, 옆에 둘. 번갈아 콩콩 구른다
        for (const m of [-1, 1]) {
            const q = m > 0 ? 0 : 1;
            if (mood === 'happy') s.limb(OCTO, m * 29, -31, 7, m * (42 + w(q, 2)), -46 - w(q, 4), 5.8, { ao: 0.5 });
            else if (mood !== 'hug' || m > 0) s.limb(OCTO, m * 28, -27, 6.6, m * 43, -17 - w(q, 2.4), 5.4, { ao: 0.5 });
            leg(m * 31, -4, q, 5.2, -0.2); leg(m * 18.4, -1, 1 - q, 5.4, 0); leg(m * 6.2, 0, q, 5.5, 0.2);
        }
        s.stampOn(octoHead(mood === 'n'), 0, -5 + Math.round(Math.sin(a * 2) * 1.2));
        return s.bake();
    });
    // 안긴 사람 앞으로 감싸는 짧은 팔. 몸 위에 놓이는 쪽(뿌리)은 외곽선 없이 그려 몸에서 이어져 보인다
    const octoHug = i => memo('octoHug' + i, () => {
        const s = new Sculpt(72, 44, 64, 40), q = Math.sin(i / OCTO_N * Math.PI * 2) * 1.2, A = [[-20, -17, 6], [-30, -17.4, 6.6], [-41, -20 + q * 0.4, 6.4], [-51, -25 + q, 5.6]];
        for (let k = 0; k < 3; k++) s.limb(OCTO, ...A[k], ...A[k + 1], { ao: 0, lift: k ? 0 : -0.5 });
        const c = s.bake(), root = s.bake({ outline: false }), g = c.getContext('2d'), x = c.ox - 32; g.clearRect(x, 0, c.width, c.height); g.drawImage(root, x, 0, c.width - x, c.height, x, 0, c.width - x, c.height); return c;
    });
    return { WEAR, wear, bear, bearPortrait, hat, trophy, litter, desk, signTable, stick, paintBear, heart, octo, octoHug, OCTO_N };
})();
