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
    // 다리는 마디가 없는 부드러운 관 하나다. 지나갈 점들을 잇고 끝은 동그랗게 만다
    const OCTO = ramp('#FF86B0', { contrast: 0.8 }), OCTO2 = ramp('#FFD3E4', { contrast: 0.6 }), EYE = ramp('#3B2350'), IRIS = ramp('#8A5AD0');
    function arm(s, pts, o = {}) {
        const P = [], n = pts.length, at = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), r0 = o.r || 6, r1 = 1.5;
        for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)]; for (let k = 0; k < 8; k++) P.push([at(a[0], b[0], c[0], d[0], k / 8), at(a[1], b[1], c[1], d[1], k / 8)]); }
        P.push(pts[n - 1].slice());
        const q = P[P.length - 2]; let [x, y] = P[P.length - 1], h = Math.atan2(y - q[1], x - q[0]);
        if (o.curl) for (let k = 0; k < 15; k++) { h += o.curl * (0.2 + k * 0.022); const d = 1.9 - k * 0.06; x += Math.cos(h) * d; y += Math.sin(h) * d; P.push([x, y]); }
        const L = P.length - 1, R = i => r1 + (r0 - r1) * Math.pow(1 - i / L, 0.75), near = new Map();
        for (let i = 0; i < L; i++) {        // 조각마다 제 둘레의 점만 계산한다
            const ax = P[i][0], ay = P[i][1], dx = P[i + 1][0] - ax, dy = P[i + 1][1] - ay, l2 = dx * dx + dy * dy || 1e-6, m = R(i), n1 = R(i + 1);
            for (let py = Math.floor(Math.min(ay, ay + dy) - m) + 0.5; py <= Math.max(ay, ay + dy) + m; py++) for (let px = Math.floor(Math.min(ax, ax + dx) - m) + 0.5; px <= Math.max(ax, ax + dx) + m; px++) {
                const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)), r = m + (n1 - m) * t, u = (px - ax - dx * t) / r, v = (py - ay - dy * t) / r, d = u * u + v * v, key = py * 1000 + px, q = near.get(key);
                if (d < 1 && (!q || d < q[0])) near.set(key, [d, u, v]);
            }
        }
        const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
        s._fill(OCTO, Math.min(...xs) - r0, Math.min(...ys) - r0, Math.max(...xs) + r0, Math.max(...ys) + r0, (px, py) => { const q = near.get(py * 1000 + px); return q ? Sculpt.shade(q[1] * 0.9, q[2] * 0.9, Math.sqrt(1 - q[0] * 0.81)) : null; }, { ao: o.ao === undefined ? 0.8 : o.ao, lift: o.lift || 0 });
        // 빨판: 말리는 안쪽을 따라 점점 작아진다
        const side = o.cup || Math.sign(o.curl || 1); let run = 0;
        for (let i = 1; i < L - 3; i++) {
            const dx = P[i + 1][0] - P[i - 1][0], dy = P[i + 1][1] - P[i - 1][1], d = Math.hypot(dx, dy) || 1, r = R(i); run += d / 2; if (i < L * (o.from || 0.3) || run < r * 1.15 + 2.2) continue; run = 0;
            const cx = P[i][0] - dy / d * side * r * 0.5, cy = P[i][1] + dx / d * side * r * 0.46; s.ball(OCTO2, cx, cy, Math.max(1, r * 0.42), Math.max(1, r * 0.42), { ao: 0, flat: 0.7, onRamp: OCTO });
        }
    }
    // 머리는 표정마다 한 번만 조각해 두고, 숨 쉴 때 위아래로 옮겨 붙인다
    const heads = {};
    const octoHead = open => heads[open] || (heads[open] = (() => {
        const s = new Sculpt(72, 80, 36, 84);
        // 다리 사이의 막과 둥근 머리
        s.blob(OCTO, [[-22, -33], [22, -33], [19, -21], [9, -17], [0, -19], [-9, -17], [-19, -21]], { inflate: 9, ao: 0.5 });
        s.blob(OCTO, [[-22, -36], [-28, -48], [-27.4, -61], [-20.6, -73], [-8, -80], [6, -80.6], [19, -74], [27, -62], [28, -48], [22, -36], [0, -30]], { inflate: 26, bulge: 0.7, ao: 0.35, lift: 0.4 });
        // 이마 반짝임과 옅은 무늬
        for (const [x, y, r] of [[-15, -68, 3.4], [-20.5, -59, 2], [-7.6, -74, 1.9]]) s.ball(OCTO, x, y, r, r * 0.8, { ao: 0, flat: 1, rot: -0.6, lift: 1.3, onRamp: OCTO });
        s.ball(OCTO2, 8.4, -73.6, 6, 2.6, { ao: 0, rot: 0.32, flat: 1, lift: 2 }); s.ball(OCTO2, 17, -68, 1.5, 1.3, { ao: 0, flat: 1, lift: 2 });
        // 얼굴: 낮게 자리 잡은 큰 눈, 발그레한 볼, 작은 입
        const y = -46, o = { ao: 0, glow: 1 };
        for (const m of [-1, 1]) {
            const x = m * 12;
            if (!open) { for (let k = 0; k < 8; k++) { const q = v => Math.PI * (1 + v / 8), e = [q(k), q(k + 1)]; s.limb(EYE, x + Math.cos(e[0]) * 5.6, y + 1.6 + Math.sin(e[0]) * 5.2, 1.15, x + Math.cos(e[1]) * 5.6, y + 1.6 + Math.sin(e[1]) * 5.2, 1.15, { ...o, lift: -1 }); } }
            else {
                s.ball(OCTO, x, y - 1, 8.4, 9.2, { ao: 0.3, lift: 0.5, flat: 0.5 }); s.ball(EYE, x, y, 6.4, 7.4, { ...o, lift: -1.6 }); s.ball(IRIS, x, y + 3, 4.8, 3.6, { ...o, flat: 0.6 });
                s.ball(EYE, x, y - 0.4, 3.4, 4.4, { ...o, lift: -1.6 }); s.ball(WHITE, x + 2, y - 3.4, 2.3, 2.6, { ...o, lift: 3 }); s.ball(WHITE, x - 2.4, y + 3.4, 1.2, 1.2, { ...o, lift: 3 });
            }
            s.ball(ramp('#FF5C8C'), m * 20.4, y + 8, 4.2, 2.5, { ao: 0, flat: 0.8, lift: -0.2 });
        }
        if (open) { s.limb(EYE, -3.4, y + 7.6, 0.7, 0, y + 9.4, 0.8, { ...o, lift: -1 }); s.limb(EYE, 0, y + 9.4, 0.8, 3.4, y + 7.6, 0.7, { ...o, lift: -1 }); }
        else { const c = (px, py) => py > y + 6; s.ball(ramp('#8E2A4C'), 0, y + 6, 4.6, 5.6, { ...o, lift: -2, cut: c }); s.ball(ramp('#FF8A9C'), 0, y + 9.8, 2.8, 1.7, { ...o, cut: c }); }
        return s;
    })());
    const OCTO_N = 8;
    // mood: n 방긋 | happy 활짝(눈웃음, 두 다리 번쩍) | hug 볼 비비기(왼쪽 앞다리는 octoHug가 앞에 그린다)
    const octo = (i, mood = 'n') => memo('octo' + mood + i, () => {
        const s = new Sculpt(136, 114, 68, 108), a = i / OCTO_N * Math.PI * 2, w = (k, h) => Math.sin(a + k * 1.3) * h, up = mood === 'happy', hug = mood === 'hug';
        for (const m of [-1, 1]) {
            const W = (k, h) => w(k + (m > 0 ? 2.4 : 0), h);
            // 뒤쪽 다리 넷
            if (hug && m < 0) arm(s, [[-14, -34], [-36, -42], [-54, -62], [-58, -82 + W(0, 1.5)], [-50, -92 + W(0, 2)]], { r: 5.6, curl: 1, lift: -0.4 });
            else if (up) arm(s, [[m * 16, -32], [m * 34, -34], [m * 44 + W(0, 2), -48], [m * 45 + W(1, 4), -62]], { r: 5.6, curl: m, lift: -0.4 });
            else arm(s, [[m * 16, -30], [m * 34, -30 + W(0, 1.5)], [m * 46, -22 + W(1, 2.5)], [m * 54, -28 + W(2, 3)]], { r: 5.6, curl: -m, lift: -0.4 });
            if (!(hug && m < 0)) arm(s, [[m * 13, -26], [m * 27, -17], [m * 40, -8 + W(3, 1.4)], [m * 50, -9 + W(4, 2.4)]], { r: 6, curl: -m, lift: -0.2 });
        }
        for (const m of [-1, 1]) {
            const W = (k, h) => w(k + (m > 0 ? 1.9 : 0), h);
            // 앞쪽 다리 넷
            if (!(hug && m < 0)) arm(s, [[m * 9, -22], [m * 17, -11], [m * 28, -4 + W(5, 0.8)], [m * 36, -5 + W(6, 1.8)]], { r: 6.2, curl: -m });
            arm(s, [[m * 4, -20], [m * 6, -9], [m * 11, -3], [m * 18, -3 + W(7, 1)]], { r: 6.2, curl: -m, from: 0.25 });
        }
        s.stampOn(octoHead(mood === 'n'), 0, Math.round(Math.sin(a) * 1.4));
        return s.bake();
    });
    // 안긴 사람 앞으로 감싸는 두 다리
    const octoHug = i => memo('octoHug' + i, () => {
        const s = new Sculpt(120, 60, 78, 54), a = i / OCTO_N * Math.PI * 2, q = Math.sin(a) * 1.3;
        arm(s, [[4, -28], [-10, -21 + q], [-32, -20 + q], [-54, -25 + q]], { r: 6, curl: 1, cup: -1, from: 0.2 });
        arm(s, [[6, -20], [-8, -9 - q], [-30, -7 - q], [-50, -11 - q]], { r: 6, curl: 1, cup: -1, from: 0.2 });
        return s.bake();
    });
    return { WEAR, wear, bear, bearPortrait, hat, trophy, litter, desk, signTable, stick, paintBear, heart, octo, octoHug, OCTO_N };
})();
