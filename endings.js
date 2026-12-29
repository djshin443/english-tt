// ============================================================
// 멀티 엔딩: ABC 대마왕에게 마지막 공을 친 캐릭터에 따라 이야기가 달라진다
// 규칙: 평소 크림이(jiyul)와 귀요미 크림이(shark)는 같은 사람이라 한 엔딩에 한 모습만 나온다
//       글자가 거꾸로 보이지 않게, 오른쪽으로 걷는 몬스터는 좌우가 같은 글자(A H M O T U V W Y)만 쓴다
// ============================================================
const Endings = (() => {
    const { spr, shadow, light, clamp, lerp, hash, ramp, Sculpt } = GFX;
    const { actor, boss, rays, twinkle, dust, gait, cyc, notes, bang, confetti, mod, ease, petals, spot, study, ufos } = Scenes;
    const TAU = Math.PI * 2, D = Math.PI / 180, still = () => 0;
    const store = {}, once = (k, f) => store[k] || (store[k] = f());

    // ---------- 소품 ----------
    // 실제 규격 그대로: 길이 274cm, 폭 152.5cm, 높이 76cm, 네트 15.25cm (사람 키에 맞춰 1칸 = 2.5cm)
    // y = 0은 탁구대가 놓인 바닥의 한가운데라서 양쪽 선수의 발과 같은 줄이다
    const table = () => once('table', () => {
        const s = new Sculpt(136, 72, 68, 54), T = ramp('#2C78D8'), L = ramp('#3A4060'), W = Heroes.WHITE, A = ramp('#1C4E9A'), N = ramp('#C8D4F0');
        for (const x of [-36, 36]) { s.limb(L, x, -20, 1.5, x, -8, 1.5, {}); s.limb(L, x, -9, 1.2, x * 1.1, 9, 1.2, {}); }
        for (const x of [-41, 41]) { s.limb(L, x, -18, 1.9, x, 9, 1.9, {}); s.ball(ramp('#20243C'), x, 10.4, 2.6, 2.2, {}); }
        s.limb(L, -41, -4, 1.1, 41, -4, 1.1, { ao: 0.6 });
        s.blob(T, [[-50, -42, 1], [50, -42, 1], [58, -18, 1], [-58, -18, 1]], { inflate: 0.6, flat: 1 });
        s._fill(A, -58, -18, 58, -14, (x, y) => y < -17 ? 4 : 2);
        for (let y = -42; y <= -18; y++) { const h = lerp(50, 58, (y + 42) / 24); for (const m of [-1, 1]) s._fill(W, Math.min(m * h, m * (h - 2)), y, Math.max(m * h, m * (h - 2)), y, () => 6); }
        s._fill(W, -50, -42, 50, -42, () => 5); s._fill(W, -58, -19, 58, -18, () => 6); s._fill(W, -54, -31, 54, -31, () => 5);
        for (let k = 0; k <= 30; k++) { const q = k / 30, x = Math.round(lerp(3, -3, q)), y = Math.round(lerp(-44, -16, q)); s._fill(N, x, y - 6, x + 1, y, (a, b) => (Math.floor(a) + Math.floor(b)) % 2 ? 5 : 3, { lift: 4 }); s._fill(W, x, y - 7, x + 1, y - 6, () => 6, { lift: 6 }); }
        s.limb(L, -3, -23, 1.1, -3, -14, 1.1, { ao: 0, lift: 8 });
        return s.bake();
    });
    const podium = () => once('podium', () => {
        const s = new Sculpt(200, 64, 100, 60), box = (x, w, h, hex) => { const R = ramp(hex); s._fill(R, x, -h, x + w, 0, (a, b) => b < -h + 5 ? 6 : a < x + 2 ? 5 : a > x + w - 3 ? 2 : b > -3 ? 2 : 4 - (b + h > h * 0.7 ? 1 : 0)); s._fill(R, x, -h + 5, x + w, -h + 5, () => 2); };
        box(-88, 58, 26, '#B8C4DA'); box(30, 58, 18, '#D08A50'); box(-31, 62, 42, '#FFC63A');
        const c = s.bake(), g = c.getContext('2d');
        for (const [n, x, y] of [['1', 0, -31], ['2', -60, -17], ['3', 60, -13]]) Txt.draw(g, n, x + 100, y + 60, { font: n === '1' ? 'L' : 'b', align: 'center', color: '#FFFFFF', line: '#4A2A10' });
        return c;
    });
    const fire = i => once('fire' + i, () => {
        const s = new Sculpt(60, 70, 30, 62), R = ramp('#FF6A1E', { contrast: 1.1 }), Y = ramp('#FFC22E'), W = ramp('#FFF3B0'), L = ramp('#7A4A2C'), q = [0, 2, -1, -2][i], h = [0, 4, 2, 5][i];
        s.blob(R, [[-13, -4], [-14, -16], [-9 + q, -27, 1], [-6, -20], [q, -44 - h, 1], [6, -22], [10 + q, -31 - h * 0.5, 1], [14, -14], [12, -3]], { inflate: 6, glow: 1, ao: 0 });
        s.blob(Y, [[-8, -4], [-9, -12], [-3 + q, -26 - h, 1], [3, -15], [7 + q, -21, 1], [9, -9], [7, -3]], { inflate: 5, glow: 1, ao: 0 });
        s.blob(W, [[-4, -4], [-4, -9], [1 + q * 0.5, -17, 1], [5, -8], [4, -3]], { inflate: 4, glow: 1, ao: 0 });
        s.limb(L, -17, -1, 3.4, 15, -5, 3.2); s.limb(L, -15, -5, 3.2, 17, -1, 3.4);
        for (let k = -2; k <= 2; k++) s.ball(ramp('#8A8CA0'), k * 9, 2, 4.4, 3, { ao: 0.6 });
        return s.bake({ outline: true });
    });
    const log = () => once('log', () => { const s = new Sculpt(50, 22, 25, 18), L = ramp('#8A5A36'); s.limb(L, -18, -5, 5, 18, -5, 5); s.ball(ramp('#E0B47C'), 19, -5, 4, 4.6, { flat: 0.8 }); s.tone(-1, -16, -4, 14, -4, { onRamp: L }); return s.bake(); });
    const wings = i => once('wing' + i, () => {
        const s = new Sculpt(110, 80, 55, 50), W = ramp('#FFFFFF', { contrast: 0.7 }), k = [0, 3, 5, 3][i];
        for (const f of [-1, 1]) for (let n = 0; n < 5; n++) s.blob(W, [[f * 4, -8 + n * 2], [f * (22 - n), -30 - k + n * 7], [f * (46 - n * 5), -34 - k + n * 11, 1], [f * (34 - n * 4), -18 + n * 8], [f * 6, 2 + n]], { inflate: 5, ao: 0.7 });
        return s.bake();
    });
    const halo = () => once('halo', () => { const s = new Sculpt(40, 16, 20, 8), G = Heroes.GOLD; for (let a = 0; a < 40; a++) { const q = a / 40 * TAU; s.ball(G, Math.cos(q) * 13, Math.sin(q) * 3.6, 1.5, 1.5, { ao: 0, glow: 1 }); } return s.bake(); });
    const bigMic = () => once('mic', () => { const s = new Sculpt(56, 60, 24, 34), B = ramp('#5A5A78'), W = ramp('#E8E8F4'); s.limb(B, -10, 20, 4, 6, -4, 6, { ao: 0.4 }); s.ball(ramp('#FF5AA0'), 5, -3, 7.4, 4, { rot: -1, ao: 0.4 }); s.ball(W, 12, -13, 11, 11, { ao: 0.6, tex: (x, y) => (Math.floor(x) + Math.floor(y)) % 3 ? 0 : -1.2 }); Props.heart(s, ramp('#FF5A7A'), -14, -16, 1.7); return s.bake(); });
    const apple = () => once('apple', () => { const s = new Sculpt(24, 26, 12, 15), R = ramp('#E8344A'); s.ball(R, -3, 0, 6.4, 7.6); s.ball(R, 3, 0, 6.4, 7.6, { ao: 0.2 }); s.limb(ramp('#7A4A2C'), 0, -6, 0.9, 1, -10, 0.9); s.ball(ramp('#6CC24A'), 5, -9, 4, 2, { rot: -0.4 }); return s.bake(); });
    // 귀요미 모자를 산 외계인
    const paintAlien = (s, i, hatOn) => {
        const G = ramp('#7ADB6A'), K = ramp('#241C3C'), w = i ? 1 : -1; for (const m of [-1, 1]) { s.ball(G, m * 5, -2.4, 4, 2.6); s.limb(G, m * 7, -14, 2.2, m * 13, -14 - w * m * 3, 2.2); } s.ball(ramp('#8A6AF0'), 0, -11, 7.6, 8.4); s.ball(G, 0, -28, 14, 11.6);
        if (!hatOn) for (const m of [-1, 1]) { s.limb(G, m * 5, -38, 1, m * 8, -46, 1); s.ball(ramp('#FFD23E'), m * 8.4, -47, 2.4); }
        for (const m of [-1, 1]) { s.ball(K, m * 5.6, -28, 3.6, 4.6, { rot: m * 0.4, ao: 0 }); s.dot(Heroes.WHITE, 6, m * 5.6 - 1, -30); s.dot(Heroes.WHITE, 6, m * 5.6, -30); } s.ball(ramp('#C0344A'), 0, -21.4, 2, 1.5, { ao: 0 }); if (hatOn) Props.wear(s, 'cute', 0, -29, 1.02); return s.bake();
    };
    const alien = (i, hatOn) => once('alien' + i + hatOn, () => paintAlien(new Sculpt(48, 64, 24, 58), i, hatOn));
    const alienPortrait = hatOn => once('alienP' + hatOn, () => paintAlien(new Sculpt(72, 80, 36, 88, 1.55), 0, hatOn));

    // ---------- 배우 ----------
    // 알파벳 친구들. o: mood, flip, z 높이, wear 모자
    const pal = (g, ch, i, x, y, o = {}) => { shadow(g, x, y, 11, 0.32); spr(g, Mobs.letter(ch, mod(Math.floor(i), 6), o.mood || 'happy', o.wear), x, y - (o.z || 0), o.flip); };
    // 바닥에 벌러덩 (90도로 눕히므로 도트가 뭉개지지 않는다)
    const lie = (g, f, x, y, back = 1) => { shadow(g, x, y, 24, 0.34); g.save(); g.translate(Math.round(x), Math.round(y - 13)); g.rotate(-Math.PI / 2 * back); g.drawImage(f, -f.ox, -Math.round(f.oy * 0.62)); g.restore(); };
    const hearts = (g, x, y, t, n = 3, C = ['#FF6A9A', '#FFB02E', '#FF9AC8']) => { for (let i = 0; i < n; i++) { const p = mod(t * 0.012 + i / n, 1); g.globalAlpha = 1 - p; spr(g, Mobs.heart(C[i % C.length]), x + Math.sin(p * 7 + i * 2) * 8 + (i - (n - 1) / 2) * 9, y - p * 32); } g.globalAlpha = 1; };
    const jump = (t, k, h = 7) => Math.round(Math.abs(Math.sin(t * 0.13 + k * 0.9)) * h);
    const cheer = (c, id, dx, k = 0, o = {}) => actor(c.g, id, 'cheer', cyc(c.t + k * 11, 8, 6), c.cx + dx, c.gy + (o.dy || 0), { flip: dx > 0, ...o });
    const idle = (c, id, dx, k = 0, o = {}) => actor(c.g, id, 'idle', cyc(c.t + k * 13, 10, 6), c.cx + dx, c.gy + (o.dy || 0), { flip: dx > 0, ...o });
    const talk = (c, id, dx, o = {}) => actor(c.g, id, 'talk', c.talk ? cyc(c.t, 8, 4) : 0, c.cx + dx, c.gy + (o.dy || 0), { flip: dx > 0, ...o });
    const teach = (c, x, o = {}) => actor(c.g, 'seeun', 'sigStudy', c.talk ? cyc(c.t, 7, 8) : 3, x, c.gy + (o.dy || 0), { pose: { ff: [-3, 0], fb: [4, 0], by: 0, sway: 0, skirt: 0, eye: 'n', mouth: c.talk && cyc(c.t, 6, 2) ? 'open' : 'smile', ...(o.pose || {}) } });
    const tag = (g, str, x, y, st = 'navy') => { const w = Txt.width(str, 'b') + 16; UI.panel(g, x - w / 2, y, w, 21, st, { flat: 1 }); Txt.draw(g, str, x, y + 5, { font: 'b', align: 'center', color: '#FFFFFF', line: UI.STYLES[st].lo }); };

    // ---------- 함께 쓰는 장면 ----------
    const camp = c => c.W < 560 ? 60 : 0;
    // L: [누구, 가운데에서 거리, {stand 서 있기, act, pose}]
    const campfire = (c, L) => {
        const { g, cx, gy, t } = c, y = gy + 6; light(g, cx, y - 14, 120 + cyc(t, 7, 3) * 3, '#FF8A2E', 0.55);
        for (const [id, dx, o = {}] of L) {
            const x = cx + dx, f = dx > 0; if (o.stand) { actor(g, id, o.act || 'cheer', cyc(t, 8, 6), x, gy - 2, { flip: f, pose: o.pose }); continue; }
            spr(g, log(), x + (f ? 5 : -5), gy + 3); if (id === 'bear') { spr(g, Props.bear(o.bear), x, gy - 3, f); continue; }
            spr(g, id === 'shark' ? Heroes.frame(id, 'crouch', 0, { eye: cyc(t, 90, 3) ? 'happy' : 'n', mouth: 'open', head: [0, cyc(t, 30, 2)] }) : Heroes.frame(id, 'sit', cyc(t + dx, 16, 4), o.pose), x, gy + (id === 'shark' ? 1 : 2), f);
        }
        shadow(g, cx, y, 22, 0.4); spr(g, fire(cyc(t, 6, 4)), cx, y); for (let i = 0; i < 8; i++) { const p = mod(t * 0.012 + i / 8, 1); g.fillStyle = '#FFC84A'; g.globalAlpha = 1 - p; g.fillRect(Math.round(cx + Math.sin(p * 6 + i) * 12), Math.round(y - 30 - p * 70), 1, 2); } g.globalAlpha = 1;
    };
    const four = (me = 'jiyul', o = {}) => [['choi', -106], [me, -58], ['seeun', 58], ['harin', 106]].map(([a, b]) => [a, b, o[a] || {}]);
    // 마지막 장: 엔딩 이름과 번호
    const theEnd = (id, extra) => ({ set: 'dusk', scroll: still, draw: c => {
        const { g, cx, W, t } = c, E = INFO[id], y = c.gy + 22; ['harin', E.me, 'choi', 'seeun'].forEach((q, k) => actor(g, q, 'cheer', cyc(t + k * 11, 7, 6), cx + (k - 1.5) * 54, y, { pose: E.wear && E.wear[q] ? { wear: E.wear[q] } : undefined }));
        if (extra) extra(c, y); confetti(g, W, c.H, t); const L = UI.logo('THE END', { up: 2, font: 'b' }), s = c.age < 14 ? lerp(3, 1, c.age / 14) : 1; g.drawImage(L, Math.round(cx - L.width * s / 2), Math.round(2 + (1 - s) * 10), Math.round(L.width * s), Math.round(L.height * s));
        UI.caption(g, label(id), W, L.height - 8, { style: E.style, color: '#FFFFFF' }); UI.caption(g, E.bye, W, c.H - 52, { font: 'b' });
    } });
    // 탁구 결승전. o.score, o.names [왼쪽, 오른쪽], o.title
    const court = (c, o, L, R) => {
        const { g, cx, gy } = c, y = gy + 6; L(cx - 88, y); R(cx + 88, y); shadow(g, cx, y + 4, 62, 0.3); spr(g, table(), cx, y);
        UI.caption(g, o.title, c.W, 8); UI.panel(g, cx - 54, 40, 108, 30, 'steel', { flat: 1 }); Txt.draw(g, o.score, cx, 48, { font: 'L', align: 'center', color: Txt.FIRE, line: UI.INK });
        if (!o.names) return; const [n1, n2] = o.names, by = y + 8;
        UI.panel(g, cx - 14 - Txt.width(n1, 'b') - 22, by, Txt.width(n1, 'b') + 20, 21, 'blue', { flat: 1 }); Txt.draw(g, n1, cx - 26, by + 5, { font: 'b', align: 'right', color: '#FFFFFF', line: '#173A80' }); UI.panel(g, cx + 14, by, Txt.width(n2, 'b') + 20, 21, 'green', { flat: 1 }); Txt.draw(g, n2, cx + 24, by + 5, { font: 'b', color: '#FFFFFF', line: '#145A34' }); Txt.draw(g, 'VS', cx, by + 5, { font: 'b', align: 'center', color: Txt.FIRE, line: UI.INK });
    };
    const pingpong = (g, x, y) => { g.fillStyle = UI.INK; g.fillRect(Math.round(x) - 3, Math.round(y) - 2, 6, 4); g.fillRect(Math.round(x) - 2, Math.round(y) - 3, 4, 6); g.fillStyle = '#FFFFFF'; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); };

    // ============================================================
    // 1. 크림이: 세계 챔피언
    // ============================================================
    const angel = (c, o = {}) => {
        const { g, cx, gy, t } = c, z = 14 + Math.round(Math.sin(t * 0.04) * 3), x = cx + 40; rays(g, x, gy - 50, 100, t * 0.5, o.hex || '#FFE9B8', 0.7); shadow(g, x, gy, 16, 0.22); spr(g, wings(cyc(t, 12, 4)), x, gy - 26 - z); spr(g, Heroes.frame('sunzero', 'talk', c.talk ? cyc(t, 12, 4) : 0, { ff: [-2, 1, 0.5], fb: [2, 2, 0.5] }), x, gy - z, true); spr(g, halo(), x - 1, gy - z - 74);
        for (let i = 0; i < 9; i++) twinkle(g, x + Math.cos(i * 0.7) * (40 + hash(i, 2) * 40), gy - 50 + Math.sin(i * 0.7) * 44, t + i * 14); actor(g, 'jiyul', o.act || 'wow', cyc(t, o.per || 12, 6), cx - 66, gy);
    };
    const champion = () => [
        { set: 'street', scroll: c => c.dist, walk: 0.8, reset: 1, dur: 200, draw: c => { petals(c.g, c.W, c.H, c.t); [['choi', -84], ['harin', -28], ['seeun', 28], ['jiyul', 84]].forEach(([id, dx], n) => actor(c.g, id, 'walk', gait(c.dist + n * 7), c.cx + dx, c.gy, { pose: { eye: 'happy' } })); UI.caption(c.g, '1년 후...', c.W, 22); } },
        ...Endings.match(),                     // 아빠와의 결승전 (endings-match.js)
        { set: 'arena', cut: 1, scroll: () => 0, draw: c => {
            const { g, cx, gy, t } = c, y = gy + 8; for (const dx of [-90, 90]) spot(g, cx + dx * 1.6, cx + dx * 0.1, y, 34, '#FFF0B0', 0.16); shadow(g, cx, y, 96, 0.35); spr(g, podium(), cx, y); const j = Math.round(Math.abs(Math.sin(t * 0.09)) * 5);
            spr(g, Heroes.frame('dad', 'talk', cyc(t, 16, 4), { eye: 'happy', wear: 'afro', glass: 'crack' }), cx - 60, y - 25); spr(g, Mobs.boss('kiwi', cyc(t, 9, 8), 'n'), cx + 60, y - 17); spr(g, Heroes.frame('jiyul', 'medal', cyc(t, 8, 6)), cx, y - 41 - j); confetti(g, c.W, c.H, t);
            const L = UI.logo('CHAMPION!', { up: 1 }); g.drawImage(L, Math.round(cx - L.width / 2), 4); const yy = y + 8; [['아빠 · 동네 탁구장', -1, 'steel'], ['크림이 · 제니스 대표', 0, 'gold'], ['키위 · 도마뱀 대표', 1, 'green']].forEach(([s, k, st]) => { const w = Txt.width(s, 'b') + 14, x = cx + k * 128; UI.panel(g, x - w / 2, yy, w, 21, st, { flat: 1 }); Txt.draw(g, s, x, yy + 5, { font: 'b', align: 'center', color: '#FFFFFF', line: UI.STYLES[st].lo }); }); } },
        { set: 'club', scroll: () => 0, speaker: '크림이', text: '사령관님! 작전 대성공!\n금메달 획득 완료했습니다!', face: { eye: 'happy', mouth: 'smile' }, draw: c => { actor(c.g, 'sunzero', 'cheer', cyc(c.t, 9, 6), c.cx + 74, c.gy, { flip: true }); actor(c.g, 'jiyul', 'medal', cyc(c.t, 7, 6), c.cx - 8, c.gy); actor(c.g, 'seeun', 'cheer', cyc(c.t + 12, 8, 6), c.cx - 66, c.gy); actor(c.g, 'choi', 'cheer', cyc(c.t + 33, 8, 6), c.cx - 122, c.gy); actor(c.g, 'harin', 'cheer', cyc(c.t + 25, 8, 6), c.cx + 128, c.gy, { flip: true }); } },
        { set: 'club', scroll: () => 0, speaker: 'ABC 코치', text: '훌륭하다, 탁구 특공대!\n영어도 탁구도 이제 너희가 최강이다!', draw: c => { boss(c.g, 'boss20', c.t, c.cx + 86, c.gy, 'n', { coach: 1 }); actor(c.g, 'harin', 'cheer', cyc(c.t + 25, 8, 6), c.cx + 10, c.gy); actor(c.g, 'jiyul', 'medal', cyc(c.t, 8, 6), c.cx - 44, c.gy); actor(c.g, 'seeun', 'cheer', cyc(c.t + 12, 8, 6), c.cx - 96, c.gy); actor(c.g, 'choi', 'cheer', cyc(c.t + 33, 8, 6), c.cx - 148, c.gy); } },
        { set: 'camp', scroll: camp, speaker: '크림이', text: '작전 종료! 캠프파이어 점화!\n오늘 작전 진짜 최고였어. 금메달도 땄고!', face: { eye: 'happy' }, draw: c => campfire(c, [['choi', -106], ['jiyul', -58, { stand: c.age < 90, act: 'medal' }], ['seeun', 58], ['harin', 106]]) },
        { set: 'camp', scroll: camp, speaker: '쓰리실버', text: '최고의 작전이었어! 별도 진짜 예쁘다~\n다음 임무도 넷이 같이 가는 거다?', face: { eye: 'happy' }, draw: c => campfire(c, [['choi', -106], ['jiyul', -58], ['seeun', 58], ['harin', 106]]) },
        { set: 'camp', scroll: camp, speaker: '아린', text: '맞아! ABC 코치님도 축하해 주셨잖아!\n영어도 탁구도 완전 정복이야! 호호호~', face: { eye: 'happy', mouth: 'smile' }, draw: c => campfire(c, [['choi', -106], ['jiyul', -58], ['seeun', 58], ['harin', 106]]) },
        theEnd('jiyul', (c, y) => spr(c.g, Heroes.prop('medal', 0), c.cx - 27, y - 80 + Math.round(Math.sin(c.t * 0.08) * 2))),
        { set: 'heaven', scroll: () => 0, speaker: 'sunzero', text: '나는 너의 수호천사, sunzero...', draw: c => angel(c) },
        { set: 'heaven', scroll: () => 0, speaker: 'sunzero', text: '크림아, 넌 이제 영어를 마스터했어.\n하지만 이것은 시작에 불과하지...', draw: c => angel(c, { act: 'idle', per: 10 }) },
        { set: 'heaven', scroll: () => 0, speaker: 'sunzero', text: '곧... AI가 세상을 지배하게 될 거야.\n그때 진짜 싸움이 시작되는 거지...', draw: c => { angel(c, { hex: '#FF9AB8' }); for (let i = 0; i < 26; i++) { const x = hash(i, 1) * c.W, y = mod(hash(i, 2) * c.H + c.t * (0.5 + hash(i, 3)), c.fy); Txt.draw(c.g, hash(i, 4) > 0.5 ? '1' : '0', x, y, { font: 'r', color: '#8AF0C8', alpha: 0.4 }); } } },
        { set: 'heaven', cut: 1, scroll: () => 0, draw: c => { const { g, cx, gy, t } = c; actor(g, 'jiyul', 'fist', cyc(t, 8, 4), cx, gy + 14); rays(g, cx, gy - 20, 110, t, '#A88AFF', 0.5); const L = UI.logo('To be continued...', { up: 1, font: 'l', hex: '#B490FF', side: '#2A1A6A' }); g.drawImage(L, Math.round(cx - L.width / 2), Math.round(c.H * 0.13)); } }
    ];

    // ============================================================
    // 2. 쓰리실버: 영어 박사님
    // ============================================================
    const kid = { coach: 1, wear: 'chick' }, kidSad = { wear: 'chick' };
    // 교실 자리: 앞줄과 뒷줄. f(글자, 번호) -> { mood, z, lie }
    const pupils = (c, f) => { 'EFGHI'.split('').forEach((ch, k) => seat(c, ch, k + 3, c.cx + 10 + k * 34, c.gy - 26, f)); 'ABC'.split('').forEach((ch, k) => seat(c, ch, k, c.cx - 44 + k * 34, c.gy + 3, f)); };
    const seat = (c, ch, k, x, y, f) => { const o = f(ch, k) || {}; if (o.lie) lie(c.g, Mobs.letter(ch, 0, 'dead'), x, y); else pal(c.g, ch, c.t / 14 + k, x, y, o); };
    const bigKid = (c, dx, mood, o) => { boss(c.g, 'boss20', c.t, c.cx + dx, c.gy - 2, mood, o); shadow(c.g, c.cx + dx, c.gy + 7, 24, 0.3); spr(c.g, Props.desk(), c.cx + dx, c.gy + 8); };
    const CUP = '세계 영어 단어 대회 결승전';
    // 단어 대회 무대: 글자 자리 다섯 칸과 문제판
    const spell = (c, L, o = {}) => {
        const { g, cx, gy, t } = c, x0 = cx + 34; UI.caption(g, CUP, c.W, 8); const w = Txt.width('문제 : 사과', 'L') + 58; UI.panel(g, x0 - w / 2, 38, w, 31, 'paper', { flat: 1 }); spr(g, apple(), x0 - w / 2 + 19, 56); Txt.draw(g, '문제 : 사과', x0 + 14, 46, { font: 'L', align: 'center', color: '#3A1E10' });
        L.forEach((ch, i) => { const wide = o.king ? [-14, -14, 0, 14, 14][i] : 0, x = x0 + (i - 2) * 41 + wide, k = ease((c.age - i * 9) / 30), run = o.run ? (1 - k) * 260 : 0; g.fillStyle = 'rgba(30,8,30,0.45)'; g.fillRect(Math.round(x) - 17, gy + 1, 34, 6); g.fillStyle = ch === '?' ? (cyc(t, 12, 2) ? '#FF7A5A' : '#8A2A3A') : '#FFE36B'; g.fillRect(Math.round(x) - 16, gy + 2, 32, 4);
            if (ch === '?') Txt.draw(g, '?', x, gy - 34 + Math.round(Math.sin(t * 0.12) * 3), { font: 'L', scale: 2, align: 'center', color: Txt.FIRE, line: UI.INK }); else if (ch !== '*') pal(g, ch, run > 2 ? t / 5 : t / 14 + i, x + run, gy, { mood: o.mood || 'happy', z: o.hop ? jump(t, i, 9) : 0 }); });
        return x0;
    };
    const doctor = () => [
        { set: 'street', scroll: c => c.dist, walk: 0.8, reset: 1, dur: 230, draw: c => { const x = c.cx + 92; petals(c.g, c.W, c.H, c.t); 'YOMTHA'.split('').forEach((ch, k) => pal(c.g, ch, c.t / 6 + k * 1.5, x - 46 - k * 34, c.gy, { flip: true, z: mod(c.t + k * 14, 84) < 14 ? Math.round(Math.sin(mod(c.t + k * 14, 84) / 14 * Math.PI) * 7) : 0 })); actor(c.g, 'seeun', 'sigStudy', gait(c.dist), x, c.gy); study(c.g, x + 4, c.gy - 66, c.t); UI.caption(c.g, '1년 후...', c.W, 22); } },
        { set: 'classroom', scroll: still, speaker: '쓰리실버', text: '쓰리실버 영어 교실에 온 걸 환영해!\n자, 출석 부를게. A! B! C!', face: { eye: 'happy' }, draw: c => { const n = Math.floor(clamp(c.age - 70, 0, 119) / 24); pupils(c, (ch, k) => ({ z: c.age > 70 && k === n && n < 3 ? Math.round(Math.sin(mod(c.age - 70, 24) / 24 * Math.PI) * 16) : 0 })); teach(c, c.cx - 100); if (c.age > 70 && n < 3) tag(c.g, '네!', c.cx - 44 + n * 34, c.gy - 78, 'gold'); UI.caption(c.g, '쓰리실버 영어 교실', c.W, 8, { style: 'violet', color: '#FFFFFF' }); } },
        { set: 'classroom', scroll: still, speaker: '발음 괴물', text: 'Th... Th... 쓰리! 쓰리실버 선생님!\n나 이제 "뜨리"라고 안 해! 우하하!', face: { mood: 'happy' }, draw: c => { boss(c.g, 'boss15', c.t, c.cx + 62, c.gy, 'happy'); Txt.draw(c.g, 'THREE!', c.cx + 62, c.gy - 108 - jump(c.t, 0, 4), { font: 'L', align: 'center', color: Txt.GOLD, line: UI.INK }); 'ABC'.split('').forEach((ch, k) => pal(c.g, ch, c.t / 14 + k, c.cx - 30 + k * 6 + (k > 1 ? 130 : k * 26), c.gy + 5, { z: jump(c.t, k, 6) })); actor(c.g, 'seeun', 'cheer', cyc(c.t, 8, 6), c.cx - 100, c.gy); } },
        { set: 'classroom', scroll: still, cut: 1, speaker: 'ABC 대마왕', text: '저... 선생님, 질문 있어요!\nC 다음에는... 뭐가 나와요?', o: kidSad, draw: c => { pupilsSide(c); bigKid(c, 66, 'n', kidSad); if (cyc(c.t, 20, 3)) Txt.draw(c.g, '?', c.cx + 104, c.gy - 96, { font: 'L', align: 'center', color: Txt.FIRE, line: UI.INK }); teach(c, c.cx - 100); } },
        { set: 'classroom', scroll: still, shake: 1, speaker: '쓰리실버', text: '설마... A, B, C까지만 알아서\n이름이 ABC 대마왕이었어?!', face: { eye: 'wow', mouth: 'o' }, draw: c => { pupilsSide(c, 1); bigKid(c, 66, 'happy', kidSad); actor(c.g, 'seeun', 'wow', cyc(c.t, 7, 2), c.cx - 100, c.gy); bang(c.g, c.cx - 98, c.gy - 88, c.t); } },
        { set: 'classroom', scroll: still, speaker: '쓰리실버', text: '괜찮아! 모르는 건 배우면 되는 거야.\n자, D부터 다 같이! D, E, F, G!', face: { eye: 'happy', mouth: 'smile' }, draw: c => { const n = cyc(c.t, 22, 4); 'DEFG'.split('').forEach((ch, k) => pal(c.g, ch, c.t / 10 + k, c.cx - 50 + k * 33, c.gy + 5 - (k % 2) * 8, { z: k === n ? Math.round(Math.sin(mod(c.t, 22) / 22 * Math.PI) * 15) : 0 })); Txt.draw(c.g, 'DEFG'[n] + '!', c.cx - 50 + n * 33, c.gy - 74, { font: 'L', align: 'center', color: Txt.GOLD, line: UI.INK }); boss(c.g, 'boss20', c.t * 1.4, c.cx + 116, c.gy, 'happy', kidSad); teach(c, c.cx - 100, { pose: { eye: 'happy' } }); } },
        { set: 'arena', scroll: still, speaker: '쓰리실버', text: '사과는 A, P, P, L, E! ...어? 어떡해!\nP가 한 명 모자라잖아!', face: { eye: 'wow', mouth: 'open' }, draw: c => { spell(c, ['A', 'P', '?', 'L', 'E'], { run: 1, mood: c.age > 70 ? 'n' : 'happy' }); actor(c.g, 'seeun', c.age > 70 ? 'wow' : 'cheer', cyc(c.t, 8, 6), c.cx - 100, c.gy); } },
        { set: 'arena', scroll: still, shake: 1, speaker: 'ABC 대마왕', text: '걱정 마, 선생님! 내가 P 할게!\n나 이제 알파벳 다 안다고! 이얍!', face: { mood: 'angry' }, o: kid, draw: c => { const x0 = spell(c, ['A', 'P', '*', 'L', 'E'], { king: 1 }), z = Math.round((1 - ease(c.age / 18)) * 120); rays(c.g, x0, c.gy - 44, 74, c.t, '#FFE36B', 0.6); shadow(c.g, x0, c.gy, 30, 0.38); spr(c.g, Mobs.boss('boss20', cyc(c.t, 8, 8), 'happy', kidSad), x0, c.gy - z); spr(c.g, Mobs.card('P'), x0, c.gy - 26 - z); actor(c.g, 'seeun', 'wow', cyc(c.t, 8, 2), c.cx - 100, c.gy); } },
        { set: 'arena', scroll: still, dur: 210, draw: c => { const { g, W, H, t } = c, z = jump(t, 2, 8), x0 = spell(c, ['A', 'P', '*', 'L', 'E'], { king: 1, hop: 1 }); shadow(g, x0, c.gy, 30, 0.38); spr(g, Mobs.boss('boss20', cyc(t, 6, 8), 'happy', kidSad), x0, c.gy - z); spr(g, Mobs.card('P'), x0, c.gy - 26 - z); actor(g, 'seeun', 'cheer', cyc(t, 7, 6), c.cx - 100, c.gy); confetti(g, W, H, t); const L = UI.logo('APPLE! 정답!', { up: 1 }), k = c.age < 12 ? 2 - c.age / 12 : 1, y = Math.min(H - 26, c.gy + 36); g.drawImage(L, Math.round(c.cx - L.width * k / 2), Math.round(y - L.height * k / 2), Math.round(L.width * k), Math.round(L.height * k)); } },
        { set: 'library', scroll: () => -44, speaker: 'sunzero 선생님', text: '쓰리실버 대원에게 박사 모자를 수여한다!\n제니스 영어 교실을 앞으로도 부탁하네!', draw: c => { const { g, cx, gy, t } = c, x = cx - 6; rays(g, x, gy - 40, 80, t, '#FFE9A0', 0.5); const k = ease((c.age - 20) / 40); cheer(c, 'choi', -128, 1); cheer(c, 'jiyul', -72, 2); idle(c, 'harin', 116, 3); talk(c, 'sunzero', 58); if (k < 1) { actor(g, 'seeun', 'wow', 0, x, gy); spr(g, Props.hat('cap'), x, gy - 48 - (1 - k) * 70); } else { actor(g, 'seeun', 'cheer', cyc(t, 8, 6), x, gy, { pose: { wear: 'cap' } }); } for (let i = 0; i < 6; i++) twinkle(g, x + Math.cos(i * 1.05) * 40, gy - 44 + Math.sin(i * 1.05) * 30, t + i * 17); } },
        { set: 'library', scroll: () => -44, speaker: '쓰리실버', text: '"쓰리"를 "뜨리"라고 하던 내가 박사라니!\n얘들아, 틀려도 괜찮아. 또 하면 되니까!', face: { eye: 'happy', wear: 'cap' }, draw: c => { const { g, W, H, cx, gy, t } = c; cheer(c, 'choi', -128, 1); cheer(c, 'jiyul', -72, 2); cheer(c, 'harin', 112, 3); actor(g, 'sunzero', 'cheer', cyc(t, 9, 6), cx + 58, gy, { flip: true }); teach(c, cx - 6, { pose: { wear: 'cap', eye: 'happy' } }); study(g, cx + 2, gy - 78, t); confetti(g, W, H, t); } },
        { set: 'camp', scroll: camp, speaker: '초2', text: '박사님, 박사님! 질문이요!\n마시멜로는 영어로 뭐예요?', face: { eye: 'happy', mouth: 'open' }, draw: c => campfire(c, four('jiyul', { seeun: { pose: { wear: 'cap' } } })) },
        { set: 'camp', scroll: camp, speaker: '쓰리실버', text: '정답은 마시멜로! 마시멜로는 영어거든!\n자, 이제 공부 끝! 다 같이 냠냠 타임~!', face: { eye: 'happy', wear: 'cap' }, draw: c => { campfire(c, four('jiyul', { seeun: { pose: { wear: 'cap', eye: 'happy' } } })); UI.caption(c.g, '마시멜로 = marshmallow', c.W, 8, { style: 'violet', color: '#FFFFFF' }); } },
        theEnd('seeun')
    ];
    // 대마왕이 앉는 장면의 옆자리 친구들. down: 다 같이 벌러덩
    const pupilsSide = (c, down) => [['A', -56, 6], ['B', -20, 8], ['E', 118, 4], ['H', 6, -26], ['F', 134, -26]].forEach(([ch, dx, dy], k) => { const x = c.cx + dx, y = c.gy + dy; if (down && c.age > 8 + k * 4) lie(c.g, Mobs.letter(ch, 0, 'dead'), x, y); else pal(c.g, ch, c.t / 14 + k, x, y, { mood: 'n' }); });

    // ============================================================
    // 3. 아린: 곰돌이 대왕 대소동
    // ============================================================
    const base = c => c.W < 460 ? 0 : -((c.W - 460) >> 1);
    // 곰돌이 대왕님의 가마 행렬
    const parade = (c, x, y, o = {}) => { const { g, t } = c, b = cyc(t, 9, 2), up = 30 + b; if (o.shine !== 0) rays(g, x, y - up - 34, 62, t, '#FFF2B0', 0.6); ['A', 'M'].forEach((ch, k) => pal(g, ch, t / 6 + k * 3, x + (k ? 36 : -36), y - 7, { flip: true })); shadow(g, x, y, 40, 0.3); spr(g, Props.litter(), x, y - up + 4); spr(g, Props.bear({ crown: 1 }), x, y - up - 10); ['H', 'O'].forEach((ch, k) => pal(g, ch, t / 6 + k * 3 + 1, x + (k ? 46 : -46), y + 2, { flip: true })); };
    const bears = (c, x, y, n) => { for (let i = 0; i < n; i++) spr(c.g, Heroes.prop('bear', 0), x + (i % 5) * 13, y - Math.floor(i / 5) * 14); };
    const bearKing = () => [
        { set: 'street', scroll: c => c.dist, walk: 0.8, reset: 1, dur: 170, draw: c => { petals(c.g, c.W, c.H, c.t); actor(c.g, 'harin', 'sigBear', gait(c.dist), c.cx, c.gy); notes(c.g, c.cx - 10, c.gy - 66, c.t); UI.caption(c.g, '1년 후...', c.W, 22); } },
        { set: 'street', scroll: c => c.dist, dur: 230, draw: c => {
            const { g, cx, gy, t, age } = c, x = cx + age * 0.95, bx = cx + 16, got = age > 150, off = got ? (age - 150) * 1.5 : 0;
            if (x < c.W + 40) actor(g, 'harin', 'walk', gait(x), x, gy, { pose: { eye: 'happy' } }), notes(g, x - 8, gy - 66, t);
            const h = age < 14 ? (1 - age / 14) * 22 : age < 24 ? Math.sin((age - 14) / 10 * Math.PI) * 5 : 0; if (!got) { shadow(g, bx, gy, 7, 0.3); spr(g, Heroes.prop('bear', age < 14 ? age * 0.2 : 1.35), bx, gy - 5 - Math.round(h)); }
            ['A', 'H'].forEach((ch, k) => { const tx = bx - 28 - k * 26, X = Math.min(tx, -30 - k * 30 + (age - 40) * 3.2) - off; if (age > 40) pal(g, ch, X < tx - 1 || got ? t / 5 : 0, X, gy + 2, { flip: !got, z: age > 118 && age < 150 ? jump(t, k, 9) : 0 }); if (got && !k) spr(g, Heroes.prop('bear', 0), X, gy - 44 - cyc(t, 8, 2)); if (age > 110 && age < 150) { if (!k) hearts(g, tx, gy - 44, t, 2); } }); } },
        { set: 'street', scroll: c => c.dist, shake: 1, cut: 1, speaker: '아린', text: '룰루랄라~ 곰돌아, 뭐 하고 놀까? 어?\n곰, 곰돌이가 없어졌다아아아!!', face: { eye: 'wow', mouth: 'open' }, draw: c => { actor(c.g, 'harin', 'wow', cyc(c.t, 6, 2), c.cx, c.gy, { flip: cyc(c.t, 34, 2) === 1 }); bang(c.g, c.cx + 2, c.gy - 88, c.t); for (const m of [-1, 1]) for (let i = 0; i < 3; i++) { const p = mod(c.t * 0.03 + i / 3, 1); c.g.globalAlpha = 1 - p; c.g.fillStyle = '#8AD8FF'; c.g.fillRect(Math.round(c.cx + m * (14 + p * 22)), Math.round(c.gy - 50 - Math.sin(p * Math.PI) * 14), 2, 3); } c.g.globalAlpha = 1; } },
        { set: 'base', scroll: base, speaker: '아린', text: '탁구 특공대, 비상 소집!!\n작전명 [곰돌이 구출], 출동이다!!', face: { eye: 'angry', mouth: 'open' }, draw: c => { const x = c.cx - 70; rays(c.g, x, c.gy - 34, 84, c.t * 1.4, '#FF6A3A', 0.65); actor(c.g, 'harin', 'fist', cyc(c.t, 6, 4), x, c.gy); [['jiyul', 10], ['seeun', 58], ['choi', 106]].forEach(([id, dx], k) => actor(c.g, id, 'wow', cyc(c.t + k * 5, 9, 2), c.cx + dx, c.gy, { flip: true })); } },
        { set: 'base', scroll: base, speaker: '크림이', text: '아린이가 저렇게 무서운 건 처음 봐...\n대마왕이랑 싸울 때보다 더 진지해!', face: { eye: 'wow', mouth: 'line' }, draw: c => { const x = c.cx - 70; rays(c.g, x, c.gy - 34, 84, c.t * 1.4, '#FF6A3A', 0.5); actor(c.g, 'harin', 'run', cyc(c.t, 4, 8), x, c.gy, { pose: { eye: 'angry', mouth: 'grit' } }); dust(c.g, x, c.gy, c.t); actor(c.g, 'jiyul', 'talk', c.talk ? cyc(c.t, 8, 4) : 0, c.cx + 10, c.gy, { pose: { eye: 'sad' } }); idle(c, 'seeun', 58, 1); idle(c, 'choi', 106, 2); } },
        { set: 'park', scroll: c => c.dist, walk: 0.7, reset: 1, speaker: '알파벳 친구들', text: '곰돌이 대왕님 만세! 만세! 만만세!\n우리들의 새로운 임금님이시다~!', face: { ch: 'A' }, draw: c => { ['T', 'W', 'Y'].forEach((ch, k) => pal(c.g, ch, c.t / 6 + k * 2, c.cx - 88 - k * 30, c.gy - (k % 2) * 8, { flip: true, z: jump(c.t, k, 8) })); parade(c, c.cx, c.gy); ['V', 'U'].forEach((ch, k) => pal(c.g, ch, c.t / 6 + k * 2, c.cx + 92 + k * 32, c.gy - (k % 2) * 6, { flip: true, z: jump(c.t, k + 4, 8) })); confetti(c.g, c.W, c.fy, c.t); UI.caption(c.g, '곰돌이 대왕님 행차시오!', c.W, 8, { style: 'red', color: '#FFFFFF' }); } },
        { set: 'park', scroll: c => c.dist, shake: 1, speaker: '아린', text: '곰돌아!! 드디어 찾았... 엥? 대왕님?!\n왜 곰돌이가 왕관을 쓰고 있어?!', face: { eye: 'wow', mouth: 'o' }, draw: c => { const k = ease(c.age / 30), x = lerp(-40, c.cx - 92, k); parade(c, c.cx + 48, c.gy); if (k < 0.98) { actor(c.g, 'harin', 'run', gait(x, 'run'), x, c.gy); dust(c.g, x, c.gy, c.t); } else { actor(c.g, 'harin', 'wow', cyc(c.t, 7, 2), x, c.gy); bang(c.g, x + 2, c.gy - 88, c.t); } } },
        { set: 'park', scroll: c => c.dist, speaker: 'ABC 코치', text: '내가 탁구 코치가 되고 나서\n다들 임금님이 없어 심심했나 봐... 미안!', draw: c => { parade(c, c.cx + 16, c.gy, { shine: 0 }); boss(c.g, 'boss20', c.t, c.cx + 122, c.gy, 'n', { coach: 1 }); for (let i = 0; i < 2; i++) { const p = mod(c.t * 0.016 + i / 2, 1); c.g.fillStyle = '#8AD8FF'; c.g.fillRect(c.cx + 148, Math.round(c.gy - 72 + p * 24), 2, 3); } idle(c, 'harin', -92, 0); } },
        { set: 'park', scroll: c => c.dist, speaker: '아린', text: '그랬구나... 얘는 내 단짝이라 안 되지만,\n대신 너희 곰돌이를 하나씩 만들어 줄게!', face: { eye: 'happy', mouth: 'smile' }, draw: c => { actor(c.g, 'harin', 'sigBear', 0, c.cx - 84, c.gy, { pose: { ff: [-3, 0], fb: [4, 0], by: 0, sway: 0, skirt: 0, eye: 'happy', mouth: c.talk && cyc(c.t, 6, 2) ? 'open' : 'smile' } }); hearts(c.g, c.cx - 78, c.gy - 66, c.t, 3); [...'AHMOTY'].forEach((ch, k) => pal(c.g, ch, c.t / 10 + k, c.cx - 26 + k * 27, c.gy + (k % 2 ? 4 : -10), { z: jump(c.t, k, 11) })); } },
        { set: 'stationery', scroll: still, speaker: '아린', text: '자, 한 줄로 서세요~ 곰돌이 많아요!\n꼭 안고 자면 잠이 솔솔 온답니다!', face: { eye: 'happy' }, draw: c => { const { g, cx, gy, t } = c; UI.caption(g, '아린이네 곰돌이 가게', c.W, 8, { style: 'red', color: '#FFFFFF' }); actor(g, 'harin', 'cheer', cyc(t, 9, 6), cx - 84, gy - 12); shadow(g, cx - 68, gy + 4, 50, 0.3); spr(g, Props.signTable(), cx - 70, gy + 6); bears(c, cx - 102, gy - 28, 5); [...'ABCDE'].forEach((ch, k) => { const x = cx + 14 + k * 33; pal(g, ch, t / 12 + k, x, gy + (k % 2 ? 0 : 5), { z: k < 2 ? jump(t, k, 7) : 0 }); if (k < 2) spr(g, Heroes.prop('bear', 0), x - 11, gy - 14 - jump(t, k, 7)); }); } },
        { set: 'stationery', scroll: still, speaker: 'ABC 코치', text: '저기... 나도 하나만 주면 안 될까?\n밤에 불을 끄면 조금 무서워서...', draw: c => { const { g, cx, gy, t } = c; UI.caption(g, '아린이네 곰돌이 가게', c.W, 8, { style: 'red', color: '#FFFFFF' }); actor(g, 'harin', c.age > 120 ? 'cheer' : 'talk', cyc(t, 9, 4), cx - 84, gy - 12, { pose: { eye: 'happy' } }); shadow(g, cx - 68, gy + 4, 50, 0.3); spr(g, Props.signTable(), cx - 70, gy + 6); bears(c, cx - 102, gy - 28, 4); boss(g, 'boss20', t, cx + 40, gy + 2, 'happy', { coach: 1 }); if (c.age > 120) { spr(g, Heroes.prop('bear', 0), cx + 38, gy - 18); hearts(g, cx + 40, gy - 92, t, 3); } [...'AB'].forEach((ch, k) => { const x = cx + 102 + k * 34; pal(g, ch, t / 12 + k, x, gy + 4 - k * 6, {}); spr(g, Heroes.prop('bear', 0), x - 11, gy - 10 - k * 6); }); } },
        { set: 'camp', scroll: camp, speaker: '아린', text: '찾아서 정말 다행이야, 곰돌아.\n넌 우리 특공대의 다섯 번째 대원이니까!', face: { eye: 'happy', mouth: 'smile' }, draw: c => campfire(c, [['choi', -112], ['jiyul', -64], ['seeun', 118], ['harin', 80, { pose: { eye: 'happy' } }], ['bear', 42]]) },
        { set: 'camp', scroll: camp, speaker: '크림이', text: '앗, 별똥별이다! 다들 빨리 소원 빌어!\n우리 넷... 아니, 다섯이 영원히 함께!', face: { eye: 'happy' }, draw: c => { star(c); campfire(c, [['choi', -112, { pose: { eye: 'blink' } }], ['jiyul', -64, { pose: { eye: 'blink' } }], ['seeun', 118, { pose: { eye: 'blink' } }], ['harin', 80, { pose: { eye: 'blink' } }], ['bear', 42]]); } },
        { set: 'camp', scroll: camp, speaker: '곰돌이', text: '(...쉿! 내가 움직인 건 비밀이야.\n마시멜로, 냠냠!)', face: { wink: 1 }, draw: c => { const e = mod(c.t, 90) < 45; campfire(c, [['choi', -112, { pose: { eye: 'blink' } }], ['jiyul', -64, { pose: { eye: 'blink' } }], ['seeun', 118, { pose: { eye: 'blink' } }], ['harin', 80, { pose: { eye: 'blink' } }], ['bear', 42, { bear: e ? { wave: cyc(c.t, 9, 2) ? 1 : 0, wink: 1 } : { eat: 1 } }]]); twinkle(c.g, c.cx + 24, c.gy - 56, c.t * 2, '#FFFFFF', 5); } },
        theEnd('harin', (c, y) => { spr(c.g, Props.bear({ crown: 1, wave: cyc(c.t, 10, 2) ? 1 : 0 }), c.cx - 138, y); shadow(c.g, c.cx - 138, y, 14, 0.2); })
    ];
    const star = c => { const p = mod(c.age, 150) / 34; if (p > 1.3) return; const x = c.W * (0.82 - p * 0.5), y = 20 + p * 46; for (let i = 0; i < 16; i++) { c.g.globalAlpha = (1 - i / 16) * clamp(1.3 - p, 0, 1); c.g.fillStyle = i < 3 ? '#FFFFFF' : '#FFE9A0'; c.g.fillRect(Math.round(x + i * 4), Math.round(y - i * 1.7), i < 4 ? 3 : 2, 2); } c.g.globalAlpha = 1; UI.star(c.g, x, y, 4, '#FFF6C8'); };

    // ============================================================
    // 4. 초2: 핑퐁스타즈
    // ============================================================
    const BEAMS = ['#FF5AA0', '#5AC8FF', '#FFD24A', '#9A6AFF'], LINE = ['harin', 'jiyul', 'choi', 'seeun'];
    // 무지개 버블. a: 0이면 어둠 속, 1이면 환하게
    const bubbles = (c, n, a = 1) => { for (let i = 0; i < n; i++) { const q = mod(c.t * 0.006 + i / n, 1), x = hash(i, 1) * c.W, y = c.gy - q * c.gy, r = 4 + (i % 4) * 2; light(c.g, x, y, r * 2.6, BEAMS[i % 4], 0.6 * a); spr(c.g, Mobs.FX.bubble(r, cyc(c.t + i * 5, 8, 4)), x, y); } };
    // 응원봉을 흔드는 알파벳 관객
    const crowd = (c, y) => { const A = 'AHMOTVWYUX'; for (let i = 0; i < Math.ceil(c.W / 34) + 1; i++) { const x = i * 34 + 4, z = jump(c.t, i, 6), f = Mobs.letter(A[i % 10], cyc(c.t + i * 3, 9, 6), 'happy'); spr(c.g, f, x, y + 18 - z); const a = Math.sin(c.t * 0.12 + i) * 3; spr(c.g, Props.stick(BEAMS[i % 4]), x + 14 + a, y - 2 - z); light(c.g, x + 14 + a, y - 18 - z, 14, BEAMS[i % 4], 0.6); } };
    const stage = c => {
        const { g, W, cx, t } = c, gy = c.gy - 14; for (let i = 0; i < 4; i++) spot(g, W * (0.14 + i * 0.24), cx + (i - 1.5) * 62 + Math.sin(t * 0.03 + i * 1.6) * 30, gy + 4, 24, BEAMS[i], 0.2);
        LINE.forEach((id, k) => { const x = cx + (k - 1.5) * 62; light(g, x, gy, 26, BEAMS[k], 0.5); actor(g, id, k === 1 || k === 2 ? 'mic' : 'dance', cyc(t, 11, 8), x, gy); });
        notes(g, cx - 130, gy - 40, t); notes(g, cx + 130, gy - 40, t + 30); hearts(g, cx, gy - 74, t, 5, BEAMS); if (c.fans) crowd(c, c.fans);
    };
    const pingpongStars = () => [
        { set: 'roomPeace', scroll: c => c.W < 470 ? 50 : 0, dur: 190, draw: c => { actor(c.g, 'choi', 'dance', cyc(c.t, 11, 8), c.cx + 10, c.gy); notes(c.g, c.cx - 20, c.gy - 56, c.t); notes(c.g, c.cx + 42, c.gy - 60, c.t + 40); UI.caption(c.g, '1년 후...', c.W, 22); } },
        { set: 'roomPeace', scroll: c => c.W < 470 ? 50 : 0, speaker: '초2', text: '버블버블~ 팡! 핑퐁핑퐁~ 팡!\n됐다, 신곡 완성! 우리 이걸로 데뷔하자!', face: { eye: 'happy', mouth: 'open' }, draw: c => { actor(c.g, 'choi', 'mic', cyc(c.t, 10, 8), c.cx + 10, c.gy); for (let i = 0; i < 10; i++) { const q = mod(c.t * 0.01 + i / 10, 1); c.g.globalAlpha = q > 0.85 ? (1 - q) * 6 : 1; spr(c.g, Mobs.FX.bubble(3 + (i % 3) * 2, cyc(c.t + i * 5, 8, 4)), c.cx + 10 + Math.sin(i * 2.3 + q * 3) * (30 + q * 40), c.gy - 10 - q * 90); } c.g.globalAlpha = 1; notes(c.g, c.cx + 50, c.gy - 60, c.t); } },
        { set: 'club', scroll: still, speaker: 'ABC 매니저', text: '그 노래, 세계 1위로 만들어 주지!\n오늘부터 이 몸이 핑퐁스타즈의 매니저다!', draw: c => { rays(c.g, c.cx + 92, c.gy - 46, 70, c.t, '#FFD24A', 0.5); boss(c.g, 'boss20', c.t, c.cx + 92, c.gy, 'n', { wear: 'shades' }); twinkle(c.g, c.cx + 98, c.gy - 54, c.t * 2, '#FFFFFF', 6); [['choi', 20], ['jiyul', -28], ['seeun', -76], ['harin', -124]].forEach(([id, dx], k) => actor(c.g, id, k === 0 ? 'cheer' : c.age < 60 ? 'wow' : 'cheer', cyc(c.t + k * 9, 8, 6), c.cx + dx, c.gy)); } },
        { set: 'gym', scroll: still, speaker: '초2', text: '하나 둘 버블! 하나 둘 팡! 아린아, 반대!\n...근데 매니저님은 왜 같이 춰요?', face: { eye: 'n', mouth: 'open' }, draw: c => { const { g, cx, gy, t } = c, i = cyc(t, 12, 8); boss(g, 'boss20', t * 2.4, cx + 126 + (cyc(t, 24, 2) ? 5 : -5), gy - 12 - jump(t, 0, 8), 'happy', { wear: 'shades' }); [['choi', -92], ['jiyul', -42], ['seeun', 8], ['harin', 58]].forEach(([id, dx], k) => actor(g, id, 'dance', id === 'harin' ? i + 3 : i, cx + dx, gy, { flip: id === 'harin' })); if (cyc(t, 24, 3)) Txt.draw(g, '?', cx + 58, gy - 88, { font: 'L', align: 'center', color: Txt.FIRE, line: UI.INK }); notes(g, cx - 122, gy - 50, t); UI.caption(g, '데뷔 하루 전, 맹연습!', c.W, 8, { style: 'pink', color: '#FFFFFF' }); } },
        { set: 'idol', scroll: still, shake: 1, speaker: '크림이', text: '헉! 데뷔 무대인데 조명이 다 꺼졌어!\n어떡하지? 관객들이 기다리고 있는데!', face: { eye: 'wow', mouth: 'o' }, draw: c => { const { g, W, H, cx, t } = c, gy = c.gy - 14; if (c.age < 22 && cyc(c.age, 4, 2)) { stage(c); return; } LINE.forEach((id, k) => actor(g, id, 'wow', cyc(t + k * 4, 8, 2), cx + (k - 1.5) * 62, gy)); UI.dim(g, W, H, 0.7); LINE.forEach((id, k) => { const x = cx + (k - 1.5) * 62; bang(g, x, gy - 86, t + k * 7); }); } },
        { set: 'idol', scroll: still, speaker: '초2', text: '걱정 마! 나한테는 이게 있잖아!\n무지개 버블 물총, 발사아아아!!', face: { eye: 'happy', mouth: 'open' }, draw: c => { const { g, W, H, cx, t } = c, gy = c.gy - 14, k = clamp((c.age - 20) / 140, 0, 1), p = mod(t, 40), x = cx + 31; LINE.forEach((id, n) => { if (id !== 'choi') actor(g, id, k > 0.4 ? 'cheer' : 'wow', cyc(t + n * 7, 8, 6), cx + (n - 1.5) * 62, gy); }); UI.dim(g, W, H, 0.7 * (1 - k * 0.8)); bubbles(c, 4 + Math.floor(k * 18), 1); light(g, x, gy - 30, 60, '#8AE8FF', 0.7); actor(g, 'choi', 'attack', p < 24 ? Math.floor(p / 4) + 1 : 0, x, gy); for (let i = 0; i < 9; i++) { const q = mod(t * 0.02 + i / 9, 1), a = -0.9 + hash(i, 3) * 0.9; g.globalAlpha = 1 - q * 0.6; spr(g, Mobs.FX.bubble(4 + (i % 3) * 3, cyc(t + i * 5, 8, 4)), x + 26 + Math.cos(a) * q * 130, gy - 28 + Math.sin(a) * q * 110); } g.globalAlpha = 1; } },
        { set: 'idol', scroll: still, speaker: '크림이', text: '탁구도, 영어도, 그리고 노래까지!\n우리는 세계 최고 아이돌, 핑퐁스타즈!', face: { eye: 'happy' }, draw: c => { c.fans = UI.boxTop(c.H) + 4; bubbles(c, 12); stage(c); UI.caption(c.g, '세계 최고 아이돌 그룹, 핑퐁스타즈 데뷔!', c.W, 34, { font: 'b', style: 'pink', color: '#FFFFFF' }); } },
        { set: 'idol', scroll: still, speaker: '초2', text: '버블처럼 반짝반짝 빛나는 우리 넷!\n전 세계 여러분, 사랑해요~!', face: { eye: 'happy', mouth: 'smile' }, draw: c => { c.fans = UI.boxTop(c.H) + 4; bubbles(c, 16); stage(c); confetti(c.g, c.W, c.H, c.t); } },
        { set: 'stationery', scroll: still, speaker: 'ABC 대마왕', text: '1호 팬 대마왕입니다! 하트 그려 주세요!\n그리고 "대마왕에게"라고도 써 주세요!', o: { wear: 'fan' }, face: { mood: 'happy' }, draw: c => fanSign(c) },
        { set: 'stationery', scroll: still, speaker: '초2', text: '매니저님! 아까도 줄 섰잖아요!\n...헤헤, 특별히 하트 두 개 그려 줄게요!', face: { eye: 'happy', mouth: 'open' }, draw: c => { fanSign(c, 1); hearts(c.g, c.cx + 36, c.gy - 96, c.t, 4, BEAMS); } },
        { set: 'camp', scroll: camp, speaker: '초2', text: '세계 1위도 진짜 좋지만 있잖아,\n난 이렇게 넷이 같이 있는 게 제일 좋아!', face: { eye: 'happy', mouth: 'smile' }, draw: c => { campfire(c, four()); hearts(c.g, c.cx - 106, c.gy - 62, c.t, 3, BEAMS); } },
        theEnd('choi', c => bubbles(c, 9))
    ];
    const fanSign = (c, ok) => { const { g, cx, gy, t } = c; UI.caption(g, '핑퐁스타즈 팬 사인회', c.W, 8, { style: 'pink', color: '#FFFFFF' }); actor(g, 'choi', ok ? 'cheer' : 'wow', cyc(t, 9, 6), cx - 84, gy - 12); shadow(g, cx - 68, gy + 4, 50, 0.3); spr(g, Props.signTable(), cx - 70, gy + 6); boss(g, 'boss20', t, cx + 36, gy + 2, 'happy', { wear: 'fan' }); const a = Math.round(Math.sin(t * 0.14) * 4); spr(g, Props.stick('#FF5AA0'), cx + 62 + a, gy - 28); light(g, cx + 62 + a, gy - 42, 16, '#FF5AA0', 0.7); [...'AHM'].forEach((ch, k) => { const x = cx + 92 + k * 32; pal(g, ch, t / 12 + k, x, gy + (k % 2 ? 0 : 5), { z: jump(t, k, 5) }); spr(g, Props.stick(BEAMS[k + 1]), x + 13, gy - 14 - jump(t, k, 5)); }); };

    // ============================================================
    // 5. 귀요미 크림이: 귀요미 세상 (변신한 채로 이겼을 때)
    // ============================================================
    const HAT = { wear: 'cute' }, cuteBoss = { wear: 'cute' };
    const cuteWorld = () => [
        { set: 'street', scroll: c => c.dist, walk: 0.7, reset: 1, dur: 240, draw: c => { const { g, cx, gy, t } = c; petals(g, c.W, c.H, t); [...'BECFGK'].forEach((ch, k) => { const x = cx + 150 + k * 74 - c.dist, y = gy - (k % 2 ? 20 : 2); if (x < -40 || x > c.W + 40) return; if (x < cx + 74) { lie(g, Mobs.letter(ch, 0, 'happy'), x, y); hearts(g, x, y - 26, t + k * 20, 2); } else pal(g, ch, t / 9, x, y, { mood: 'n' }); }); actor(g, 'shark', 'walk', gait(c.dist, 'walk', 'shark'), cx - 10, gy + 2); hearts(g, cx - 10, gy - 66, t, 3); UI.caption(g, '1년 후...', c.W, 22); } },
        { set: 'street', scroll: c => c.dist, speaker: '귀요미 크림이', text: '히히, 안녕~? 어라, 이상하다...\n왜 다들 나만 보면 쓰러지지?', draw: c => { const { g, cx, gy, t } = c; [['B', -92, -4], ['E', -52, -24], ['G', 66, -20], ['K', 104, 2]].forEach(([ch, dx, dy], k) => { lie(g, Mobs.letter(ch, 0, 'happy'), cx + dx, gy + dy, k % 2 ? -1 : 1); hearts(g, cx + dx, gy + dy - 24, t + k * 25, 2); }); actor(g, 'shark', c.talk ? 'talk' : 'smile', cyc(t, 10, 4), cx + 6, gy); if (cyc(t, 24, 3)) Txt.draw(g, '?', cx + 34, gy - 74, { font: 'L', align: 'center', color: Txt.GOLD, line: UI.INK }); } },
        { set: 'arena', scroll: still, speaker: '아빠', text: '크흑...! 너무 귀여워서 공이 안 보여!\n내가 졌다! 아빠는 행복하다...!', face: { eye: 'happy', mouth: 'open' }, draw: c => { const { g, cx, gy, t } = c; rays(g, cx - 88, gy - 34, 92, t, '#FF9AC8', 0.7); court(c, { title: '세기의 탁구 대회 결승전', score: '11 : 0' }, (x, y) => actor(g, 'shark', 'joy', cyc(t, 8, 6), x, y), (x, y) => { if (c.age < 24) actor(g, 'dad', 'wow', cyc(t, 6, 2), x, y, { flip: true }); else { lie(g, Heroes.frame('dad', 'cheer', 0), x, y, -1); hearts(g, x, y - 34, t, 4); } }); } },
        { set: 'club', scroll: still, speaker: 'ABC 대마왕', text: '부... 부럽다! 무서운 대마왕은 이제 끝!\n나도 오늘부터 귀요미 대마왕 할래!', o: a => a < 30 ? null : cuteBoss, face: { mood: 'happy' }, draw: c => { const { g, cx, gy, t } = c, k = ease(c.age / 30), x = cx + 62; rays(g, x, gy - 46, 84, t, '#FF9AC8', 0.6); shadow(g, x, gy, 30, 0.38); spr(g, Mobs.boss('boss20', cyc(t, 7, 8), 'happy', k < 1 ? undefined : cuteBoss), x, gy - (k < 1 ? 0 : jump(t, 0, 6))); if (k < 1) spr(g, Props.hat('cute', 1.42), x, gy - 51 - (1 - k) * 60); else for (let i = 0; i < 5; i++) twinkle(g, x + Math.cos(i * 1.26) * 46, gy - 50 + Math.sin(i * 1.26) * 34, t + i * 17, '#FFFFFF', 5); actor(g, 'shark', 'joy', cyc(t, 8, 6), cx - 58, gy); } },
        { set: 'street', scroll: still, speaker: 'sunzero 선생님', text: '흠흠, 사령관인 나도 한번 써 봤다.\n...어떤가? 나도 귀여운가?', face: { wear: 'cute' }, draw: c => { const { g, cx, gy, t } = c; UI.caption(g, '귀요미 모자, 전 세계 매진!', c.W, 8, { style: 'pink', color: '#FFFFFF' }); [...'ABCDEFGHIJ'].forEach((ch, k) => pal(g, ch, t / 12 + k, cx - 170 + k * 38, c.fy + 9, { wear: 'cute', z: jump(t, k, 4) })); actor(g, 'dad', 'cheer', cyc(t, 9, 6), cx + 116, gy, { flip: true, pose: HAT }); actor(g, 'sunzero', 'talk', c.talk ? cyc(t, 9, 4) : 0, cx + 58, gy, { flip: true, pose: HAT }); actor(g, 'shark', 'joy', cyc(t, 9, 6), cx - 4, gy); actor(g, 'seeun', 'wow', cyc(t, 12, 2), cx - 60, gy, { pose: HAT }); actor(g, 'harin', 'cheer', cyc(t + 9, 8, 6), cx - 106, gy, { pose: HAT }); actor(g, 'choi', 'cheer', cyc(t + 20, 8, 6), cx - 152, gy, { pose: HAT }); } },
        { set: 'street', scroll: still, speaker: '아린', text: '푸하하! 사령관님 완전 귀요미예요!\n우리 이제 [귀요미 특공대]로 바꿔요!', face: { eye: 'happy', mouth: 'open', wear: 'cute' }, draw: c => { const { g, cx, gy, t } = c; [...'ABCDEFGHIJ'].forEach((ch, k) => pal(g, ch, t / 12 + k, cx - 170 + k * 38, c.fy + 9, { wear: 'cute', z: jump(t, k, 9) })); [['harin', -106], ['seeun', -56], ['choi', 46], ['sunzero', 100]].forEach(([id, dx], k) => actor(g, id, 'cheer', cyc(t + k * 9, 8, 6), cx + dx, gy, { flip: dx > 0, pose: HAT })); actor(g, 'shark', 'joy', cyc(t, 8, 6), cx - 5, gy + 2); hearts(g, cx, gy - 76, t, 5); } },
        { set: 'streetDark', scroll: still, shake: 1, speaker: '외계인', text: '지구인들아, 꼼짝 마라! 이 별은 우리가...\n헉?! 뭐, 뭐야. 왜 이렇게 귀여워?!', face: {}, draw: c => { const { g, cx, gy, t } = c, x = cx + 78; ufos(c, 3); Scenes.beam(g, x, 44, gy + 2, 12, 34, '#8AF0FF', 0.34); shadow(g, x, gy, 13); spr(g, alien(cyc(t, 8, 2), 0), x, gy - Math.round((1 - ease(c.age / 40)) * 50)); if (c.age > 60) bang(g, x, gy - 66, t); [['choi', -164], ['harin', -120], ['seeun', -76]].forEach(([id, dx], k) => actor(g, id, 'wow', cyc(t + k * 5, 9, 2), cx + dx, gy, { pose: HAT })); actor(g, 'shark', 'smile', cyc(t, 20, 2), cx - 22, gy); } },
        { set: 'streetDark', scroll: still, speaker: '외계인', text: '침략 취소! 우리는 이제 관광객이다!\n그 모자, 우리 별에 백만 개 주세요!', face: { hat: 1 }, draw: c => { const { g, cx, gy, t } = c; [-120, 6, 128].forEach((dx, i) => { const x = cx + dx + Math.sin(t * 0.02 + i * 2) * 10, y = 46 + (i % 2) * 14 + Math.sin(t * 0.04 + i) * 4; spr(g, Mobs.ufo(cyc(t, 8, 4), i === 1), x, y); spr(g, Props.hat('cute', i === 1 ? 1.4 : 1), x, y + (i === 1 ? 6 : 4)); }); [44, 84, 124].forEach((dx, i) => { shadow(g, cx + dx, gy, 13); spr(g, alien(cyc(t + i * 5, 8, 2), 1), cx + dx, gy - jump(t, i, 9)); }); hearts(g, cx + 84, gy - 58, t, 5); [['choi', -164], ['harin', -120], ['seeun', -76]].forEach(([id, dx], k) => actor(g, id, 'cheer', cyc(t + k * 9, 8, 6), cx + dx, gy, { pose: HAT })); actor(g, 'shark', 'joy', cyc(t, 8, 6), cx - 22, gy); } },
        { set: 'arena', scroll: still, speaker: '귀요미 크림이', text: '귀요미 규칙 하나! 친구 보면 활짝 웃기!\n규칙 둘! 영어 단어는 하루에 세 개씩!', draw: c => { const { g, cx, gy, t } = c, y = gy + 6; UI.caption(g, '세계 귀요미의 날', c.W, 8, { style: 'pink', color: '#FFFFFF' }); for (const dx of [-90, 90]) spot(g, cx + dx * 1.6, cx + dx * 0.1, y, 34, '#FFC0DC', 0.18); shadow(g, cx, y, 96, 0.35); spr(g, podium(), cx, y); spr(g, Heroes.frame('shark', c.talk ? 'talk' : 'joy', cyc(t, 9, 4)), cx, y - 41); spr(g, Mobs.boss('kiwi', cyc(t, 9, 8), 'happy'), cx + 60, y - 17); spr(g, Heroes.frame('dad', 'cheer', cyc(t, 9, 6), HAT), cx - 60, y - 25); confetti(g, c.W, c.H, t); hearts(g, cx - 34, gy - 86, t, 2); hearts(g, cx + 34, gy - 86, t + 40, 2); } },
        { set: 'camp', scroll: camp, speaker: '귀요미 크림이', text: '오늘도 귀엽게 보낸 하루 끝~!\n내일은 조금 더 귀엽게 만나자, 히히!', draw: c => { campfire(c, four('shark', { choi: { pose: HAT }, seeun: { pose: HAT }, harin: { pose: HAT } })); hearts(c.g, c.cx - 58, c.gy - 66, c.t, 3); } },
        theEnd('shark', c => { hearts(c.g, c.cx - 27, c.gy - 60, c.t, 3); })
    ];

    // ============================================================
    // 엔딩 목록과 엔딩 모음 화면
    // ============================================================
    // 다섯 모습(LOOKS) x 네 가지 조건(GRADES) = 스무 개. 이름은 'jiyul', 'jiyul-perfect'처럼 붙인다
    const LOOKS = [['jiyul', '크림이', 'gold'], ['seeun', '쓰리실버', 'violet'], ['harin', '아린', 'red'], ['choi', '초2', 'pink'], ['shark', '귀요미', 'blue']];
    const GOLD = 13000, RETRY = 3;                        // 점수왕 점수, 오뚝이가 되는 컨티뉴 횟수
    const GRADES = [
        { id: '', tag: '기본', how: '13,000점 아래로 깨기', stamp: '참 잘했어요!', style: 'steel', hex: '#8AD8FF' },
        { id: '-perfect', tag: '퍼펙트', how: '한 번도 안 틀리고 깨기', stamp: '퍼펙트!', style: 'pink', hex: '#FF7AC0' },
        { id: '-gold', tag: '점수왕', how: '13,000점 넘기고 깨기', stamp: '점수왕!', style: 'gold', hex: '#FFC83A' },
        { id: '-retry', tag: '오뚝이', how: '컨티뉴 3번 하고도 깨기', stamp: '포기 없음!', style: 'green', hex: '#8AE86A' }
    ];
    const ORDER = LOOKS.flatMap(([id]) => GRADES.map(q => id + q.id)), gradeOf = id => GRADES.find(q => q.id && id.endsWith(q.id)) || GRADES[0], lookOf = id => LOOKS.find(q => q[0] === id.split('-')[0]);
    // 성적으로 엔딩을 고른다. r: { score 점수, miss 틀린 횟수, used 컨티뉴한 횟수 }
    const grade = r => !r.miss ? GRADES[1] : r.score >= GOLD ? GRADES[2] : r.used >= RETRY ? GRADES[3] : GRADES[0], pick = (look, r) => look + grade(r).id;
    const hope = r => ({ '-perfect': '실수 0번! 퍼펙트 엔딩 도전 중!', '-gold': '13,000점 돌파! 점수왕 엔딩 도전 중!', '-retry': '포기하지 않는 마음! 오뚝이 엔딩 도전 중!' })[grade(r).id];
    const label = id => `엔딩 ${ORDER.indexOf(id) + 1}/${ORDER.length}  ${INFO[id].name}`;
    // me: 이 엔딩에 나오는 크림이의 모습. 조건별 엔딩은 endings-match.js, endings-more.js에서 add로 더한다
    const INFO = {
        jiyul: { me: 'jiyul', name: '세계 챔피언 크림이', short: '세계 챔피언', style: 'gold', make: champion, bye: '영어도 탁구도 최고가 된 크림이! 다음에 또 만나요!', win: ['크림이는 영어도 잘하고 탁구도 잘하는 선수가 되었습니다!', '영어 제국의 대마왕은 이제 최고의 탁구 코치!'], icon: () => Props.trophy() },
        seeun: { me: 'jiyul', name: '영어 박사 쓰리실버', short: '영어 박사님', style: 'violet', make: doctor, wear: { seeun: 'cap' }, bye: '오늘도 한 단어씩! 우리는 모두 영어 박사!', win: ['쓰리실버는 모두가 좋아하는 영어 박사님이 되었습니다!', 'ABC 대마왕은 이제 Z까지 다 외울 수 있대요!'], icon: () => Props.hat('cap', 1.2) },
        harin: { me: 'jiyul', name: '곰돌이 대왕 대소동', short: '곰돌이 대왕', style: 'red', make: bearKing, bye: '곰돌이가 움직인 건... 우리만의 비밀이에요!', win: ['아린이네 곰돌이 가게는 오늘도 줄이 길어요!', '그런데... 곰돌이가 방금 윙크한 것 같지 않아요?'], icon: () => Props.bear({ crown: 1 }) },
        choi: { me: 'jiyul', name: '핑퐁스타즈 데뷔!', short: '핑퐁스타즈', style: 'pink', make: pingpongStars, bye: '버블버블 팡! 핑퐁스타즈의 무대는 계속됩니다!', win: ['핑퐁스타즈의 "버블버블 팡"이 세계 1위를 했습니다!', '1호 팬은 물론 ABC 대마왕! 오늘도 맨 앞줄이에요!'], icon: () => bigMic() },
        shark: { me: 'shark', name: '귀요미 세상', short: '귀요미 세상', style: 'blue', make: cuteWorld, wear: { seeun: 'cute', harin: 'cute', choi: 'cute' }, bye: '온 우주가 귀여워졌어요! 귀요미는 세상을 구한다!', win: ['귀요미 크림이 덕분에 온 우주가 귀여워졌습니다!', '외계인들은 모자 백만 개를 사서 돌아갔대요!'], icon: () => Props.hat('cute', 1.1) }
    };
    const has = id => ORDER.includes(id), list = id => { const E = INFO[id]; return E.list || (E.list = E.make()); };

    const add = (id, info) => { INFO[id] = { me: id.startsWith('shark') ? 'shark' : 'jiyul', style: gradeOf(id).style, ...info }; };

    // 진짜로 이겼을 때 엔딩 앞에 나오는 작전 성적표
    const report = (id, r) => ({ set: 'dusk', scroll: still, draw: c => {
        const { g, W, H, cx, t, age } = c, q = gradeOf(id), [look, name] = lookOf(id), w = Math.min(W - 20, 400), h = H - 62, x = Math.round(cx - w / 2), y = 32, on = k => age > 16 + k * 22; UI.dim(g, W, H, 0.45);
        UI.panel(g, x, y, w, h, 'navy'); const L = UI.logo('작전 성적표', { up: 1 }); g.drawImage(L, cx - (L.width >> 1), y - 26);
        const hx = x + 62, hy = y + h - 34; rays(g, hx, hy - 34, 60, t, q.hex, on(4) ? 0.8 : 0.35); actor(g, look, on(4) ? 'cheer' : 'idle', cyc(t, on(4) ? 7 : 10, 6), hx, hy); Txt.draw(g, name === '귀요미' ? '귀요미 크림이' : name, hx, hy + 8, { font: 'b', align: 'center', color: Txt.GOLD, line: UI.INK });
        const lx = x + 126, rx = x + w - 16, n = Math.round(r.score * clamp((age - 16) / 40, 0, 1)), row = (h - 74) / 3;
        [['점수', n.toLocaleString('en-US') + '점', r.score >= GOLD], ['실수', r.miss + '번', !r.miss], ['컨티뉴', r.used + '번', r.used >= RETRY || !r.used]].forEach(([a, b, good], k) => { if (!on(k)) return; const yy = Math.round(y + 26 + k * row); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(lx - 8, yy + 19, rx - lx + 12, 1); Txt.draw(g, a, lx, yy, { font: 'L', color: '#C8D0F8', line: UI.INK }); Txt.draw(g, b, rx, yy, { font: 'L', align: 'right', color: good ? Txt.GOLD : '#FFFFFF', line: UI.INK }); });
        if (on(4)) { const S = UI.logo(q.stamp, { up: 1, hex: q.hex }), a = age - 104, k = a < 10 ? lerp(2.6, 1, a / 10) : 1, mx = (lx + rx) / 2, my = y + h - 26; g.drawImage(S, Math.round(mx - S.width * k / 2), Math.round(my - S.height * k / 2), Math.round(S.width * k), Math.round(S.height * k)); if (q.id) { confetti(g, W, H, t); for (let i = 0; i < 5; i++) twinkle(g, mx + (i - 2) * 40, my - 14 + (i % 2) * 26, t + i * 13); } }
        if (age > 130) UI.caption(g, q.id ? `${q.tag} 엔딩이 열렸어요!` : '새로운 이야기가 시작돼요!', W, H - 27, { font: 'b', style: q.style === 'steel' ? 'blue' : q.style, color: '#FFFFFF' });
    } });

    // 엔딩 모음: 위에서 캐릭터를 고르면 그 캐릭터의 네 엔딩이 나온다. 본 엔딩은 눌러서 다시 보고, 못 본 엔딩은 그림자와 조건만.
    // 두 크림이가 함께 나오지 않게 얼굴 대신 물건으로 그린다
    let tab = 0;
    function gallery(g, W, H, t, seen, play, back) {
        World.set(g, 'dusk', 0, t, W, H, Math.round(H * 0.72)); UI.dim(g, W, H, 0.45); const cx = Math.round(W / 2), L = UI.logo('엔딩 모음', { up: 1 }); g.drawImage(L, cx - (L.width >> 1), -3);
        Txt.draw(g, `${seen.length}/${ORDER.length}`, cx + (L.width >> 1) + 8, 11, { font: 'L', color: seen.length === ORDER.length ? Txt.GOLD : '#FFFFFF', line: UI.INK });
        const tw = Math.min(88, Math.floor((W - 34) / 5)), tx = Math.round(cx - (tw * 5 + 20) / 2), ty = L.height - 4;
        LOOKS.forEach(([id, name, st], i) => { const n = GRADES.filter(q => seen.includes(id + q.id)).length; UI.button(g, 'tab' + i, `${name} ${n}/4`, tx + i * (tw + 5), ty - (tab === i ? 2 : 0), tw, 22, tab === i ? st : 'steel', () => { tab = i; }); });
        const gap = 6, w = Math.min(108, Math.floor((W - 14 - gap * 3) / 4)), y = ty + 27, h = Math.min(130, H - y - 56), x0 = Math.round(cx - (w * 4 + gap * 3) / 2);
        GRADES.forEach((q, i) => {
            const id = LOOKS[tab][0] + q.id, E = INFO[id], on = seen.includes(id), x = x0 + i * (w + gap), ic = E.icon(), my = y + 22 + Math.round((h - 58) / 2), z = on ? Math.round(Math.sin(t * 0.06 + i) * 2) : 0;
            UI.panel(g, x, y, w, h, on ? E.style : 'steel'); Txt.draw(g, q.tag, x + w / 2, y + 6, { font: 'b', align: 'center', color: on ? '#FFFFFF' : Txt.GOLD, line: UI.INK });
            if (on) light(g, x + w / 2, my, 34, '#FFFFFF', 0.4); g.save(); g.beginPath(); g.rect(x + 3, y + 18, w - 6, h - 50); g.clip(); g.drawImage(on ? ic : GFX.silhouette(ic, '#171B2E'), Math.round(x + w / 2 - ic.width / 2), Math.round(my - ic.height / 2 + z)); g.restore(); if (on) twinkle(g, x + w - 16, y + 26, t + i * 23, '#FFFFFF', 4);
            const S = on ? [E.short] : Txt.wrap(E.how || q.how, w - 8, 'b'), yy = y + h - (on ? 32 : 6 + S.length * 13);
            S.forEach((s, k) => Txt.draw(g, s, x + w / 2, yy + k * 13, { font: 'b', align: 'center', color: on ? '#FFFFFF' : '#C8D0F0', line: UI.INK })); if (on) { Txt.draw(g, '▶ 다시 보기', x + w / 2, yy + 14, { font: 'r', align: 'center', color: cyc(t + i * 9, 26, 2) ? '#FFFFFF' : '#FFF2B0', line: UI.INK }); UI.hit('end' + id, x, y, w, h, () => play(id)); }
        });
        const all = seen.length === ORDER.length, who = ['크림이로', '쓰리실버로', '아린으로', '초2로', '변신한 크림이로'][tab], s = all ? '모든 엔딩을 다 모았어요! 최고의 탁구 특공대!' : `ABC 대마왕의 마지막 공을 ${who} 치면 나와요!`; Txt.draw(g, s, cx, y + h + 7, { font: 'b', align: 'center', color: all ? Txt.GOLD : '#FFFFFF', line: UI.INK }); if (all) confetti(g, W, H, t);
        UI.button(g, 'endback', '돌아가기', cx - 50, H - 29, 100, 25, 'green', back, { font: 'L' });
    }
    // 조건별 엔딩을 그리는 파일들이 함께 쓰는 도구
    const kit = { still, once, table, podium, fire, log, wings, halo, bigMic, apple, alien, pal, lie, hearts, jump, cheer, idle, talk, teach, tag, camp, campfire, four, theEnd, pingpong, bubbles, crowd, stage, BEAMS };
    return { ORDER, INFO, LOOKS, GRADES, add, pick, hope, label, report, has, list, gallery, alienPortrait, kit, match: () => [], show: id => { tab = Math.max(0, LOOKS.findIndex(q => q[0] === id)); } };
})();
