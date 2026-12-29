// ============================================================
// 화면 요소: 패널, 버튼, 상태창, 대화창, 알림, 로고
// 전부 저해상도 화면(Display)에 직접 그리므로 도트 크기가 게임과 똑같다.
// ============================================================
const UI = (() => {
    const { ramp, rampAt, css, clamp, makeCanvas, hash } = GFX;
    const INK = '#120C22';
    const STYLES = {
        navy: { top: '#322C68', bot: '#1B1640', edge: '#FFC83A', hi: '#FFF0A8', lo: '#B4680E' },
        steel: { top: '#3E4668', bot: '#23283E', edge: '#8E9CC4', hi: '#D6E0F8', lo: '#525E86' },
        red: { top: '#E8485A', bot: '#A8213C', edge: '#FFC0B0', hi: '#FFF0E4', lo: '#7A1430' },
        green: { top: '#5AC24E', bot: '#23803E', edge: '#D2FF9A', hi: '#F6FFDC', lo: '#145A34' },
        poison: { top: '#2C5A2E', bot: '#143020', edge: '#9BF04A', hi: '#E6FFB0', lo: '#3E8A2A' },
        fire: { top: '#7A2030', bot: '#3E0F24', edge: '#FF9A3A', hi: '#FFE2A0', lo: '#B83A1A' },
        pink: { top: '#FF8FC0', bot: '#D24A8E', edge: '#FFE0EE', hi: '#FFFFFF', lo: '#9A2E6A' },
        blue: { top: '#4C9AF0', bot: '#2456B8', edge: '#CBE8FF', hi: '#FFFFFF', lo: '#173A80' },
        gold: { top: '#FFD95A', bot: '#EE9420', edge: '#FFF6C8', hi: '#FFFFFF', lo: '#A8560C' },
        violet: { top: '#9A6AF0', bot: '#5A34B0', edge: '#E4D2FF', hi: '#FFFFFF', lo: '#36207A' },
        paper: { top: '#FFFDF4', bot: '#F2E6CC', edge: '#C99A5A', hi: '#FFFFFF', lo: '#8A5A2C' }
    };
    const panels = new Map();

    // 모서리를 깎은 도트 패널 (세로 디더 그라데이션 + 이중 테두리 + 그림자)
    function panelCanvas(w, h, style, o) {
        const key = [w, h, style, o.flat ? 1 : 0].join();
        const hit = panels.get(key);
        if (hit) return hit;
        const S = STYLES[style], [c, g] = makeCanvas(w + 2, h + 3);
        const cut = [3, 2, 1, 1].slice(0, h < 16 ? 2 : 4);
        const inset = (y, n) => { const d = Math.min(y, h - 1 - y); return d < cut.length ? Math.max(0, cut[d] - n) : 0; };
        const fill = (n, col) => { g.fillStyle = col; for (let y = n; y < h - n; y++) { const q = n + inset(y - 0, n); g.fillRect(q, y, w - q * 2, 1); } };
        g.globalAlpha = 0.35; g.translate(1, 3); fill(0, '#000'); g.translate(-1, -3); g.globalAlpha = 1;
        fill(0, INK); fill(1, S.edge);
        // 테두리 명암
        g.fillStyle = S.hi; g.fillRect(4, 1, w - 8, 1); g.fillRect(1, 4, 1, h - 8);
        g.fillStyle = S.lo; g.fillRect(4, h - 2, w - 8, 1); g.fillRect(w - 2, 4, 1, h - 8);
        fill(2, INK);
        const body = GFX.gradCanvas(w, h, [[0, S.top], [1, S.bot]], { steps: 7 });
        for (let y = 3; y < h - 3; y++) { const q = 3 + inset(y, 3); g.drawImage(body, q, y, w - q * 2, 1, q, y, w - q * 2, 1); }
        if (!o.flat && h > 26) {
            g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(5, 4, w - 10, 1);
            for (const [x, y] of [[5, 5], [w - 7, 5], [5, h - 7], [w - 7, h - 7]]) { g.fillStyle = S.lo; g.fillRect(x, y, 2, 2); g.fillStyle = S.hi; g.fillRect(x, y, 1, 1); }
        }
        if (panels.size > 160) panels.clear();
        panels.set(key, c);
        return c;
    }
    function panel(g, x, y, w, h, style = 'navy', o = {}) {
        x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
        if (o.alpha !== undefined) { g.save(); g.globalAlpha *= o.alpha; g.drawImage(panelCanvas(w, h, style, o), x, y); g.restore(); }
        else g.drawImage(panelCanvas(w, h, style, o), x, y);
    }

    // ---------- 큰 로고 글자 ----------
    // 글자를 EPX 방식으로 키워 계단을 다듬고, 금속 명암과 두꺼운 외곽선, 옆면을 입힌다
    const logos = new Map();
    function logo(str, o = {}) {
        const key = [str, o.font, o.up, o.hex].join('|');
        if (logos.has(key)) return logos.get(key);
        const font = o.font || 'l', up = o.up || 2;
        const base = Txt.make(str, { font, color: '#fff' });
        let w = base.c.width, h = base.c.height;
        const d = base.c.getContext('2d').getImageData(0, 0, w, h).data;
        let m = new Uint8Array(w * h);
        for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 100 ? 1 : 0;
        for (let k = 0; k < up; k++) {
            const n = new Uint8Array(w * 2 * h * 2), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : m[y * w + x];
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), e = at(x, y + 1);
                let q = [p, p, p, p];
                if (c === a && c !== e && a !== b) q[0] = a;
                if (a === b && a !== c && b !== e) q[1] = b;
                if (e === c && e !== b && c !== a) q[2] = c;
                if (b === e && b !== a && e !== c) q[3] = e;
                const W = w * 2; n[y * 2 * W + x * 2] = q[0]; n[y * 2 * W + x * 2 + 1] = q[1]; n[(y * 2 + 1) * W + x * 2] = q[2]; n[(y * 2 + 1) * W + x * 2 + 1] = q[3];
            }
            m = n; w *= 2; h *= 2;
        }
        // 굵게
        const grow = (src, r) => { const n = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = -r; j <= r && !v; j++) for (let i = -r; i <= r && !v; i++) { if (i * i + j * j > r * r + 1) continue; const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h && src[Y * w + X]) v = 1; } n[y * w + x] = v; } return n; };
        const pad = 7, W = w + pad * 2, H = h + pad * 2 + 5;
        const P = new Uint8Array(W * H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P[(y + pad) * W + x + pad] = m[y * w + x];
        w = W; h = H; m = o.bold === false ? P : grow(P, 1);
        const rim = grow(m, 2), out = grow(m, 4);
        const [c, g] = makeCanvas(W, H), im = g.createImageData(W, H);
        const R = ramp(o.hex || '#FFB62A', { contrast: 1.25 }), DK = ramp(o.side || '#8A1E3A'), RIM = ramp(o.rim || '#FFF3D0');
        const put = (x, y, rgb) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const k = (y * W + x) * 4; im.data[k] = rgb[0]; im.data[k + 1] = rgb[1]; im.data[k + 2] = rgb[2]; im.data[k + 3] = 255; };
        const ink = GFX.hexToRgb('#1A0E26');
        let y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (out[y * W + x]) for (let k = 0; k <= 4; k++) put(x, y + k, ink);
        for (let k = 3; k >= 1; k--) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rim[y * W + x]) put(x, y + k, DK[k > 2 ? 2 : 4 - (k === 2 ? 1 : 0)]);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rim[y * W + x]) put(x, y, RIM[y > (y0 + y1) / 2 ? 3 : 5]);
        const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) {
            const t = (y - y0) / Math.max(1, y1 - y0);
            // 위: 밝은 금속, 가운데: 어두운 수평선, 아래: 다시 밝아짐
            let l = t < 0.46 ? 6 - t * 4.6 : 2.2 + (t - 0.46) * 4.4;
            l += (GFX.bayer(x, y) - 0.5) * 0.9;
            if (!on(x - 1, y) || !on(x, y - 1)) l += 1.7;
            if (!on(x + 1, y) || !on(x, y + 1)) l -= 1.6;
            put(x, y, R[clamp(Math.round(l), 0, 6)]);
        }
        g.putImageData(im, 0, 0);
        c.ox = Math.round(W / 2); c.oy = Math.round(H / 2);
        logos.set(key, c);
        return c;
    }

    // ---------- 입력 영역 ----------
    let hits = [], next = [];
    const flip = () => { hits = next; next = []; };
    const hit = (id, x, y, w, h, fn, o = {}) => next.push({ id, x, y, w, h, fn, ...o });
    const pick = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const q = hits[i]; if (x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h) return q; } return null; };
    let hoverX = -99, hoverY = -99;
    const hover = (x, y) => { hoverX = x; hoverY = y; };
    const over = (x, y, w, h) => hoverX >= x && hoverY >= y && hoverX < x + w && hoverY < y + h;

    function button(g, id, label, x, y, w, h, style, fn, o = {}) {
        const on = over(x, y, w, h), dy = o.down ? 1 : 0;
        panel(g, x, y + dy, w, h, style, { flat: 1 });
        if (on) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 3, y + 3 + dy, w - 6, h - 6); }
        Txt.draw(g, label, x + w / 2 + (o.dx || 0), y + Math.round((h - (o.font === 'L' ? 15 : 12)) / 2) + dy, { font: o.font || 'b', align: 'center', color: o.color || '#FFFFFF', line: o.line || STYLES[style].lo });
        hit(id, x - 4, y - 4, w + 8, h + 8, fn);
    }

    // ---------- 작은 그림들 ----------
    function star(g, x, y, r, col) {
        g.fillStyle = col; x = Math.round(x); y = Math.round(y);
        g.fillRect(x, y - r, 1, r * 2 + 1); g.fillRect(x - r, y, r * 2 + 1, 1);
        if (r > 2) { g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = '#FFFFFF'; g.fillRect(x, y, 1, 1); }
    }
    function gauge(g, x, y, w, h, val, max, t, o = {}) {
        const p = val / max, col = p > 0.6 ? '#4ADE5A' : p > 0.3 ? '#FFC93A' : '#FF4A4A', R = ramp(o.hex || col);
        g.fillStyle = INK; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = o.edge || '#5A5488'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#1A1430'; g.fillRect(x, y, w, h);
        const n = max, cw = (w + 1) / n;
        for (let i = 0; i < n; i++) {
            const a = x + Math.round(i * cw), b = x + Math.round((i + 1) * cw) - 1;
            if (i < val) {
                if (p <= 0.3 && !o.hex && Math.floor(t / 14) % 2) { g.fillStyle = '#6A1A28'; g.fillRect(a, y, b - a, h); continue; }
                for (let k = 0; k < h; k++) { g.fillStyle = css(R[k === 0 ? 6 : k < h * 0.45 ? 5 : k < h - 1 ? 3 : 2]); g.fillRect(a, y + k, b - a, 1); }
            } else { g.fillStyle = '#2C2450'; g.fillRect(a, y, b - a, h); }
        }
    }
    // 얼굴 칸: 게임 속 캐릭터의 상반신을 그대로 보여준다
    function face(g, id, x, y, w, h, t, act, dy = 0) {              // dy: 작은 칸에서 얼굴 쪽으로 내려다보기
        g.fillStyle = INK; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#FFC83A'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = '#8A3A08'; g.fillRect(x - 1, y + h, w + 2, 1);
        g.drawImage(faceBg(w, h), x, y);
        const blink = t % 200 < 7;
        const f = act === 'hurt' ? Heroes.frame(id, 'hurt', 0) : act === 'attack' ? Heroes.frame(id, 'fist', 0) : Heroes.frame(id, 'idle', 0, blink ? { eye: 'blink' } : undefined);
        const cy = { jiyul: 37, harin: 40, seeun: 40, choi: 40, shark: 44 }[id] || 32;
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.drawImage(f, x - f.ox + Math.round(w / 2), y - cy - dy + (act === 'hurt' ? 1 : 0)); g.restore();
    }
    let _fb = {};
    function faceBg(w, h) { const k = w + ',' + h; return _fb[k] || (_fb[k] = GFX.gradCanvas(w, h, [[0, '#6AA8F0'], [1, '#C8E8FF']], { steps: 6 })); }

    // 작은 별(남은 변신 기회)
    const STAR = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.##...##.', '.#.....#.'];
    function chance(g, x, y, on, up) {
        y -= up ? 1 : 0;
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) { g.fillStyle = dx || dy ? INK : on ? '#FFD23E' : '#7A5A78'; STAR.forEach((r, j) => { for (let i = 0; i < 9; i++) if (r[i] === '#') g.fillRect(x + i + dx, y + j + dy, 1, 1); }); }
        if (on) { g.fillStyle = '#FFF8D0'; g.fillRect(x + 4, y + 1, 1, 2); g.fillRect(x + 2, y + 3, 4, 1); }
    }

    // ---------- 상태창 ----------
    function heroPanel(g, s, t) {
        const x = 5, y = 5;
        panel(g, x, y, 162, 48);
        face(g, s.id, x + 7, y + 7, 34, 34, t, s.mood);
        Txt.draw(g, s.id === 'shark' ? '크림이' : Heroes.CAST[s.id].name, x + 48, y + 6, { font: 'b', color: Txt.GOLD, line: INK });
        Txt.draw(g, String(s.score).padStart(6, '0'), x + 153, y + 6, { font: 'b', color: '#FFFFFF', line: INK, align: 'right' });
        gauge(g, x + 50, y + 22, 104, 7, s.energy, s.max, t);
        Txt.draw(g, 'ENERGY', x + 48, y + 32, { font: 'r', color: '#B8B0E8' });
        Txt.draw(g, s.energy + '/' + s.max, x + 153, y + 32, { font: 'r', color: '#FFFFFF', align: 'right' });
        // 변신 표시: 변신 중이면 남은 기회를 별로, 아니면 아직 실수가 없다는 표시를 상태창 아래에 단다
        const str = s.magic ? '귀요미 변신 중' : s.hope ? '실수 없으면 변신!' : ''; if (!str) return;
        const n = s.magic ? s.chances : 1, w = Txt.width(str, 'b') + n * 12 + 16;
        panel(g, x, y + 50, w, 19, s.magic ? 'pink' : 'violet', { flat: 1 });
        Txt.draw(g, str, x + 7, y + 54, { font: 'b', color: '#FFFFFF', line: STYLES[s.magic ? 'pink' : 'violet'].lo });
        for (let i = 0; i < n; i++) chance(g, x + w - 8 - (n - i) * 12 + 3, y + 54, !s.magic || i < s.chance, s.magic ? 0 : Math.floor(t / 20) % 2);
    }
    function wordPanel(g, s, W, t) {
        const word = s.word, n = word.length, cw = 17, tw = n * cw;
        const sg = `STAGE ${s.stage}/${s.maxStage}`, w = Math.max(132, tw + 18, Txt.width(sg, 'b') + Txt.width('목표', 'r') + Txt.width(word, 'b') + 38), x = W - w - 5, y = 5;
        panel(g, x, y, w, 48);
        Txt.draw(g, sg, x + 10, y + 6, { font: 'b', color: Txt.GOLD, line: INK });
        Txt.draw(g, '목표', x + w - 10 - Txt.width(word, 'b') - 4, y + 6, { font: 'r', color: '#B8B0E8', align: 'right' });
        Txt.draw(g, word, x + w - 10, y + 6, { font: 'b', color: '#FFB26A', line: INK, align: 'right' });
        const x0 = x + Math.round((w - tw) / 2);
        for (let i = 0; i < n; i++) {
            const a = x0 + i * cw, got = i < s.got, now = i === s.got, bob = now ? Math.round(Math.sin(t * 0.12)) : 0;
            g.fillStyle = INK; g.fillRect(a, y + 21 + bob, 16, 20);
            g.fillStyle = got ? '#E8941C' : now ? (Math.floor(t / 16) % 2 ? '#FFFFFF' : '#8E86D8') : '#3A3266'; g.fillRect(a + 1, y + 22 + bob, 14, 18);
            g.fillStyle = got ? '#FFE27A' : now ? '#4A3FA0' : '#241E48'; g.fillRect(a + 2, y + 23 + bob, 12, 16);
            if (got) { g.fillStyle = '#FFF8D0'; g.fillRect(a + 2, y + 23, 12, 1); }
            if (got) Txt.draw(g, word[i], a + 8, y + 25, { font: 'b', align: 'center', color: '#7A3408' });
            else if (now) { if (Math.floor(t / 16) % 2) Txt.draw(g, word[i], a + 8, y + 25 + bob, { font: 'b', align: 'center', color: '#FFFFFF' }); }
            else { g.fillStyle = '#7A70B8'; g.fillRect(a + 4, y + 35, 8, 2); }
        }
        return x;
    }
    function bossPanel(g, b, W, t) {
        const w = 196, x = W - w - 5, y = 5, fy = { boss5: 23, boss10: 26, boss15: 13, boss20: 24 }[b.type] || 20;
        panel(g, x, y, w, 48, 'fire');
        g.fillStyle = INK; g.fillRect(x + w - 62, y + 6, 56, 36); g.fillStyle = b.hit > 0 ? '#FFFFFF' : '#FFB26A'; g.fillRect(x + w - 61, y + 7, 54, 34);
        const P = Mobs.bossPortrait(b.type, b.hit > 0 ? 'dead' : 'angry');
        g.save(); g.beginPath(); g.rect(x + w - 60, y + 8, 52, 32); g.clip(); g.drawImage(faceBg(52, 32), x + w - 60, y + 8); g.drawImage(P, 9, fy, 52, 32, x + w - 60, y + 8, 52, 32); g.restore();
        Txt.draw(g, b.name, x + 8, y + 7, { font: 'b', color: Txt.FIRE, line: INK });
        gauge(g, x + 10, y + 25, w - 82, 9, b.hp, b.max, t, { hex: '#FF5A3A', edge: '#C8703A' });
    }
    function credit(g, n, W, H) {
        const s = 'CREDIT ' + String(n).padStart(2, '0');
        Txt.draw(g, s, W / 2, H - 15, { font: 'b', align: 'center', color: n > 2 ? Txt.GOLD : Txt.FIRE, line: INK });
    }

    // ---------- 알림 (항상 맨 위) ----------
    function toast(g, m, W, H, t) {
        const age = m.age, life = m.life, pop = age < 8 ? 1 - Math.pow(1 - age / 8, 3) : 1, out = life - age < 10 ? (life - age) / 10 : 1;
        const tw = Txt.width(m.text, 'L'), w = tw + (m.icon ? 58 : 32), h = 34;
        const shake = age < 14 ? Math.round(Math.sin(age * 1.9) * (14 - age) * 0.3) : 0;
        const x = Math.round(W / 2 - w / 2) + shake, y = Math.round(H * 0.4 - h / 2 - (1 - pop) * 16);
        g.save(); g.globalAlpha = Math.min(pop, out);
        if (m.sub) { const sw = Txt.width(m.sub, 'b') + 22; panel(g, W / 2 - sw / 2 + shake, y + h - 3, sw, 22, 'pink', { flat: 1 }); Txt.draw(g, m.sub, W / 2 + shake, y + h + 3, { font: 'b', align: 'center', color: '#FFFFFF', line: STYLES.pink.lo }); }
        panel(g, x, y, w, h, m.style, { flat: 1 });
        if (Math.floor(t / 10) % 2) { g.fillStyle = STYLES[m.style].hi; g.globalAlpha *= 0.35; g.fillRect(x + 3, y + 1, w - 6, 1); g.fillRect(x + 3, y + h - 2, w - 6, 1); g.globalAlpha = Math.min(pop, out); }
        if (m.icon === 'poison') { const c = Mobs.poison(Math.floor(t / 8) % 4); GFX.spr(g, c, x + 21, y + h - 4); }
        if (m.icon === 'card') { g.drawImage(Mobs.card(m.ch), x + 4, y - 1); }
        Txt.draw(g, m.text, x + w - 14, y + 9, { font: 'L', align: 'right', color: m.style === 'poison' ? Txt.POISON : ['#FFFFFF', '#FFF2C0', '#FFD27A'], line: INK });
        g.restore();
    }

    // ---------- 대화창 ----------
    const WHO = {
        '크림이': ['jiyul'], '귀요미 크림이': ['shark'], '쓰리실버': ['seeun'], '아린': ['harin'], '초2': ['choi'],
        'sunzero 선생님': ['sunzero'], 'sunzero': ['sunzero'], '아빠': ['dad'],
        'ABC 대마왕': [null, 'boss20'], 'ABC 코치': [null, 'boss20', { coach: 1 }], 'ABC 매니저': [null, 'boss20', { wear: 'shades' }], '스펠링 장군': [null, 'boss5'], '문법 마법사': [null, 'boss10'], '발음 괴물': [null, 'boss15'], '???': [null, 'boss20', null, 1],
        // 엔딩에만 나오는 친구들: 얼굴을 직접 그리는 함수
        '알파벳 친구들': [null, null, null, 0, f => Mobs.letterPortrait(f.ch || 'A')], '곰돌이': [null, null, null, 0, f => Props.bearPortrait(f)], '외계인': [null, null, null, 0, f => Endings.alienPortrait(f.hat ? 1 : 0)]
    };
    const boxH = H => H < 252 ? 68 : 74;
    const boxTop = H => H - boxH(H) - 4;
    const speed = 1.1;
    function lines(text, W) {
        const max = Math.min(W - 12, 460) - 106;
        let f = 'L', L = Txt.wrap(text, max, 'L');
        if (L.length > 3) { f = 'b'; L = Txt.wrap(text, max, 'b'); }
        return { f, L };
    }
    const total = (text, W) => lines(text, W).L.reduce((a, s) => a + s.length, 0);
    // age: 이 대사가 나온 뒤 지난 프레임. more: 다음으로 넘길 수 있을 때 표시
    function dialog(g, d, age, W, H, t) {
        const w = Math.min(W - 12, 460), h = boxH(H), x = Math.round((W - w) / 2), y = boxTop(H);
        const pop = age < 6 ? (6 - age) * 2 : 0;
        const who = WHO[d.speaker] || [], sh = Math.floor(age * speed), all = total(d.text, W), talking = sh < all;
        panel(g, x, y + pop, w, h, 'navy');
        // 초상화 칸 (d.face를 함수로 주면 시간에 따라 표정이 바뀐다)
        const px = x + 7, py = y + pop + h - 7, pw = 72, ph = 78;
        let P = null;
        const o2 = (typeof d.face === 'function' ? d.face(age) : d.face) || {}, mouth = talking && Math.floor(t / 6) % 2 ? 'open' : (o2.mouth || 'smile');
        if (who[0]) P = Heroes.portrait(o2.id || who[0], t % 210 < 7 && !o2.eye ? 'blink' : (o2.eye || 'n'), mouth, o2.wear, o2.glass);
        else if (who[1]) P = Mobs.bossPortrait(who[1], o2.mood || 'n', (typeof d.o === 'function' ? d.o(age) : d.o) || who[2] || undefined);          // d.o: 모자를 쓴 보스
        else if (who[4]) P = who[4](o2);
        if (P) {
            g.save(); g.beginPath(); g.rect(x + 4, y + pop - 26, 80, h + 21); g.clip();
            const bob = talking ? (Math.floor(t / 6) % 2) : 0;
            GFX.light(g, x + 42, y + pop + 26, 46, '#6A5AE0', 0.5);
            g.drawImage(who[3] ? GFX.silhouette(P, '#0C0818') : P, px, py - P.height + 5 + bob);
            if (who[3] && Math.floor(t / 40) % 5) { g.fillStyle = '#FF4A4A'; g.fillRect(px + 28, py - 40 + bob, 5, 2); g.fillRect(px + 42, py - 40 + bob, 5, 2); }
            g.restore();
            g.fillStyle = INK; g.fillRect(x + 84, y + pop + 6, 1, h - 12); g.fillStyle = '#5A4E9A'; g.fillRect(x + 85, y + pop + 6, 1, h - 12);
        }
        const tx = P ? x + 94 : x + 16;
        // 이름표
        const nw = Txt.width(d.speaker, 'b') + 16, st = who[1] ? 'red' : d.speaker === '초2' ? 'pink' : d.speaker === '쓰리실버' ? 'violet' : d.speaker === '아린' ? 'red' : d.speaker === '크림이' || d.speaker === '귀요미 크림이' ? 'blue' : 'gold';
        panel(g, tx - 4, y + pop - 11, nw, 19, st, { flat: 1 });
        Txt.draw(g, d.speaker, tx - 4 + nw / 2, y + pop - 7, { font: 'b', align: 'center', color: '#FFFFFF', line: STYLES[st].lo });
        const { f, L } = lines(d.text, W), lh = f === 'L' ? 18 : 14;
        let left = sh, yy = y + pop + (L.length < 3 ? 17 : 12);
        for (const s of L) { if (left <= 0) break; Txt.draw(g, s.slice(0, left), tx, yy, { font: f, color: '#FFFFFF', line: '#150F30' }); left -= s.length; yy += lh; }
        if (!talking && Math.floor(t / 18) % 2 === 0) Txt.draw(g, '▼', x + w - 18, y + pop + h - 18, { font: 'b', color: Txt.GOLD, line: INK });
        return !talking;
    }
    function caption(g, str, W, y, o = {}) {
        const f = o.font || 'L', w = Txt.width(str, f) + 34, h = f === 'L' ? 27 : 23;
        panel(g, W / 2 - w / 2, y, w, h, o.style || 'navy', { flat: 1, alpha: o.alpha });
        Txt.draw(g, str, W / 2, y + (f === 'L' ? 6 : 6), { font: f, align: 'center', color: o.color || Txt.GOLD, line: INK, alpha: o.alpha });
    }

    // ---------- 터치 조작부 ----------
    function pad(g, x, y, r, sx, sy, active) {
        const c = disc(r, '#5A6490', 0.55), s = disc(Math.round(r * 0.5), active ? '#FFC93A' : '#C8D4F4', 1);
        g.save(); g.globalAlpha = active ? 0.85 : 0.6; g.drawImage(c, x - r - 1, y - r - 1);
        g.fillStyle = '#FFFFFF'; for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) for (let k = 0; k < 4; k++) { const q = r - 5 - k; if (dx) g.fillRect(x + dx * (q + 2) - (dx < 0 ? 0 : 0), y - (k), 1, k * 2 + 1); else g.fillRect(x - k, y + dy * (q + 2), k * 2 + 1, 1); }
        g.globalAlpha = 0.95; const q = Math.round(r * 0.5); g.drawImage(s, Math.round(x + sx) - q - 1, Math.round(y + sy) - q - 1); g.restore();
    }
    const discs = new Map();
    function disc(r, hex, k = 1) {
        const key = r + hex; if (discs.has(key)) return discs.get(key);
        const s = new GFX.Sculpt(r * 2 + 3, r * 2 + 4, r + 1, r + 1), R = ramp(hex);
        s.ball(R, 0, 0, r, r, { flat: 0.85, ao: 0 }); const c = s.bake(); discs.set(key, c); return c;
    }
    function round(g, id, x, y, r, hex, icon, label, down, fn, o = {}) {
        const dy = down ? 2 : 0;
        g.save(); g.globalAlpha = 0.35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y + 4, r, r * 0.9, 0, 0, 7); g.fill(); g.restore();
        g.drawImage(disc(r, hex), x - r - 1, y - r - 1 + dy);
        icon(x, y + dy);
        if (label) Txt.draw(g, label, x, y + r - 5 + dy, { font: 'b', align: 'center', color: '#FFFFFF', line: INK });
        hit(id, x - r - 6, y - r - 6, r * 2 + 12, r * 2 + 12, fn, { hold: o.hold });
    }

    const dim = (g, W, H, a) => { g.fillStyle = `rgba(10,6,24,${a})`; g.fillRect(0, 0, W, H); };
    const scan = (g, W, H) => { g.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 0; y < H; y += 2) g.fillRect(0, y, W, 1); };

    return { STYLES, INK, panel, logo, button, hit, flip, pick, hover, star, gauge, face, heroPanel, wordPanel, bossPanel, credit, toast, dialog, total, speed, boxH, boxTop, caption, pad, round, disc, dim, scan, WHO };
})();
