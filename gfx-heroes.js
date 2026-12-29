// ============================================================
// gfx-heroes.js - 주인공 4인방과 등장인물 스프라이트
//  관절(골반/어깨/손/발) 위치만 정하면 팔다리를 자동으로 굽혀서
//  걷기 8장, 대기 6장, 공격 6장 같은 연속 동작을 만들어낸다.
//  기준점은 항상 발밑(0,0). 위쪽이 음수.
// ============================================================
'use strict';

const Heroes = (() => {
    const { ramp, Sculpt, lerp, clamp } = GFX;
    const SKIN = ramp('#FFD3AE', { contrast: 0.86 });
    const WHITE = ramp('#F4F1F6', { contrast: 0.8 });
    const INK = ramp('#2A1A2E');
    const PINK = ramp('#FF9DB0', { contrast: 0.7 });
    const GOLD = ramp('#F6B72E');
    const LIP = ramp('#C8505E');

    // ---------- 인물 설정 ----------
    const CAST = {
        jiyul: {
            name: '크림이', hair: '#3A2E40', top: '#2E3D80', trim: '#4A5AA8', bottom: '#4A5078', shoe: '#F6F4FC', eye: '#7A52D0',
            style: 'cat', legs: 'pants', sleeve: true, vest: '#D3BEF4', sole: '#FF8FB0', rod: true, tall: -3
        },
        seeun: {
            name: '쓰리실버', hair: '#6E452E', top: '#8E63D8', trim: '#E9DDFF', bottom: '#38406E', shoe: '#4A4468', eye: '#7A4FD0',
            style: 'long', legs: 'skirt', socks: '#F2EEFA', pins: true
        },
        harin: {
            name: '아린', hair: '#33232E', top: '#E0364A', trim: '#FFE2B8', bottom: '#33406E', shoe: '#B8303E', eye: '#2E8A78',
            style: 'apple', legs: 'skirt', socks: '#F6F2F0'
        },
        choi: {
            name: '초2', hair: '#2A2030', top: '#F03A4E', trim: '#FFD0D8', bottom: '#C41E3C', shoe: '#3A2E44', eye: '#3A62C8',
            style: 'straight', legs: 'skirt', crop: true, socks: null, heart: true
        },
        sunzero: {
            name: 'sunzero 선생님', hair: '#4A2C2A', top: '#E2A52A', trim: '#FFF0C0', bottom: '#3A3548', shoe: '#7A4630', eye: '#6A3A2E',
            style: 'wave', legs: 'pants', tall: 10, lady: true, jacket: true
        },
        dad: {
            name: '아빠', hair: '#2A2630', top: '#2F6FE4', trim: '#FFFFFF', bottom: '#2F6FE4', shoe: '#F4F6FC', eye: '#3A2A22',
            style: 'short', legs: 'pants', tall: 11, wide: 1.6, man: true, glasses: true, track: '#FFFFFF', sole: '#8A92AC'
        },
        // 트레이닝복을 벗었더니 또 트레이닝복 (진짜 실력)
        dadPro: {
            name: '아빠', hair: '#2A2630', top: '#FFC22E', trim: '#E8344A', bottom: '#FFC22E', shoe: '#F4F6FC', eye: '#3A2A22',
            style: 'short', legs: 'pants', tall: 11, wide: 1.6, man: true, glasses: true, track: '#D8203C', sole: '#8A92AC'
        }
    };

    // 두 관절 팔다리: 뿌리(a)와 끝(b) 사이 꺾인 지점
    function joint(ax, ay, bx, by, l1, l2, bend) {
        const dx = bx - ax, dy = by - ay;
        const d = clamp(Math.hypot(dx, dy), 0.5, l1 + l2 - 0.05);
        const a = Math.atan2(dy, dx);
        const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
        const t = a + Math.acos(c) * bend;
        return [ax + Math.cos(t) * l1, ay + Math.sin(t) * l1];
    }

    // ---------- 얼굴 ----------
    // K 속눈썹  D 눈동자 진한색  M 중간  L 밝은색  W 반짝임  w 흰자
    const EYES = {
        n: [['.KKKK', 'KKDDDK', '.DWWDK', '.DWMDw', '.DMMLw', '..LLw'], ['KKK.', 'DDDK', 'WWDK', 'WMD', 'MMD', '.LL']],
        blink: [['', '', '', '', 'K....K', '.KKKK.'], ['', '', '', '', 'K..K', '.KK.']],
        happy: [['', '', '.KKKK.', 'K....K', 'K....K'], ['', '', '.KK.', 'K..K', 'K..K']],
        angry: [['KK....', '.KKKK', '.DDDDK', '.DWMDw', '.DMMLw', '..LL'], ['...K', 'KKKK', 'DDDK', 'WMD', 'MMD', '.LL']],
        wow: [['.KKKK.', 'KwwwwK', 'wDDDDw', 'wDWMDw', 'wDMLDw', '.wLLw'], ['.KKK', 'KwwK', 'wDDK', 'wWDw', 'wMDw', '.LL']],
        sad: [['..KKK.', 'KKDDDK', '.DWWDw', '.DWMDw', '.WMMLw', '..WWw'], ['KKK.', 'DDDK', 'WWDK', 'WMD', 'WWD', '.LL']]
    };
    const MOUTHS = {
        n: ['s..s', '.ss.'], smile: ['s...s', '.sss.'], open: ['ssss', 'srrs', '.pp.'], big: ['sssss', 'srrrs', 'srpps', '.ppp.'],
        o: ['.ss.', 'srrs', '.ss.'], line: ['sss'], grit: ['sssss', 'swwws', 'sssss'], sad: ['.ss.', 's..s'], cat: ['s.s.s', '.s.s.']
    };

    // 초상화용 큰 얼굴: 눈/눈썹/입을 도형으로 그린다
    function bigFace(s, d, eye, mouth, look) {
        const E = ramp(d.eye), H = ramp(d.hair, { contrast: 1.12 }), RED = ramp('#8E2A3C'), TG = ramp('#FF8A96');
        const big = d.man ? 0.8 : 1;
        const one = (cx, cy, rx, ry, far) => {
            const o = { ao: 0, on: 1, glow: 1 };
            if (eye === 'happy') { s.limb(INK, cx - rx, cy + 1.4, 0.55, cx - rx * 0.2, cy - 1.2, 0.6, o); s.limb(INK, cx - rx * 0.2, cy - 1.2, 0.6, cx + rx, cy + 1.4, 0.55, o); return; }
            if (eye === 'blink') { s.limb(INK, cx - rx, cy + 0.8, 0.5, cx, cy + 2, 0.55, o); s.limb(INK, cx, cy + 2, 0.55, cx + rx, cy + 0.8, 0.5, o); return; }
            const wow = eye === 'wow';
            s._fill(WHITE, cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => { const u = (x - cx) / (rx + 0.5), v = (y - cy) / ry; return u * u + v * v > 1 ? null : (v < -0.4 ? 3 : 5); }, o);
            const ir = wow ? 0.62 : 0.86, ix = cx + look * 0.5 + 0.15;
            s._fill(E, cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => {
                const u = (x - ix) / (rx * ir), v = (y - cy - 0.1) / (ry * (wow ? 0.7 : 0.94));
                const q = u * u + v * v;
                if (q > 1) return null;
                if (u * u * 3 + (v + 0.05) * (v + 0.05) * 2.6 < 0.42) return 0;
                return v < -0.25 ? 1 : v < 0.2 ? 2 : v < 0.6 ? 4 : 5;
            }, o);
            s.ball(WHITE, ix - rx * 0.32, cy - ry * 0.42, rx * 0.34, ry * 0.26, { ...o, lift: 3 });
            s.dot(WHITE, 6, ix + rx * 0.3, cy + ry * 0.36, { on: 1 });
            if (eye === 'sad') s.ball(WHITE, ix + rx * 0.2, cy + ry * 0.5, rx * 0.4, ry * 0.2, { ...o, lift: 3 });
            // 윗눈꺼풀
            const a = eye === 'angry' ? (far ? -0.6 : 1) : eye === 'sad' ? (far ? 0.9 : -0.6) : 0;
            s.limb(INK, cx - rx - 0.4, cy - ry * 0.45 - a, 0.6, cx, cy - ry - 0.1, 0.85, o);
            s.limb(INK, cx, cy - ry - 0.1, 0.85, cx + rx + 0.4, cy - ry * 0.45 + a, 0.6, o);
            if (!d.man && !far) s.limb(INK, cx - rx - 0.4, cy - ry * 0.45, 0.5, cx - rx - 1.5, cy - ry * 0.75, 0.3, o);
            if (d.lady) s.limb(ramp('#C86A7A'), cx - rx, cy - ry - 0.7, 0.4, cx + rx, cy - ry - 0.5, 0.4, { ...o, onRamp: SKIN });
        };
        one(0.6 + look, 1.4, 2.7 * big, 3.5 * big, false); one(8.5 + look, 1.2, 2.0 * big, 3.3 * big, true);
        const bw = d.man ? 0.95 : 0.5, bo = { ao: 0, onRamp: SKIN, glow: 1, lift: -3 };
        const bd = eye === 'angry' ? [1.6, -1.6] : eye === 'sad' ? [-1.4, 1.2] : eye === 'wow' ? [-1, -1] : [0, 0];
        const by = eye === 'wow' ? -5 : -4;
        if (d.style !== 'cat' || eye === 'angry') s.limb(H, -2 + look, by - bd[0] * 0.5, bw, 3 + look, by - 0.5 + bd[0] * 0.5, bw, bo); if (d.style !== 'cat' || eye === 'angry') s.limb(H, 6.6 + look, by - 0.5 - bd[1] * 0.5, bw, 10.2 + look, by + bd[1] * 0.5, bw, bo);
        const mx = 4.8 + look, my = 8.2, o = { ao: 0, on: 1, glow: 1 }, L = (x0, y0, x1, y1, r = 0.42) => s.limb(RED, x0, y0, r, x1, y1, r, { ...o, lift: -2.4 });
        if (mouth === 'open' || mouth === 'big') {
            const w = mouth === 'big' ? 2.7 : 2, h = mouth === 'big' ? 3 : 2.1;
            const cutM = (x, y) => y > my - 0.5;
            s.ball(RED, mx, my - 0.4, w, h, { ...o, lift: -2.5, cut: cutM }); s.ball(TG, mx, my + h * 0.62 - 0.4, w * 0.6, h * 0.36, { ...o, cut: cutM });
            s.limb(WHITE, mx - w * 0.6, my - 0.1, 0.35, mx + w * 0.6, my - 0.1, 0.35, { ...o, lift: 2 });
        } else if (mouth === 'o') s.ball(RED, mx, my, 1.1, 1.4, { ...o, lift: -2.4 });
        else if (mouth === 'grit') { s.ball(RED, mx, my, 2.6, 1.3, { ...o, lift: -2.4 }); s.limb(WHITE, mx - 1.8, my, 0.55, mx + 1.8, my, 0.55, { ...o, lift: 2 }); }
        else if (mouth === 'sad') { L(mx - 1.6, my + 0.8, mx, my); L(mx, my, mx + 1.6, my + 0.8); }
        else if (mouth === 'line') L(mx - 1.4, my, mx + 1.4, my);
        else { const w = mouth === 'smile' ? 2.4 : 1.7; L(mx - w, my - 0.5, mx, my + 0.5); L(mx, my + 0.5, mx + w, my - 0.5); if (d.lady) s.ball(LIP, mx, my + 0.6, 1.7, 0.75, { ...o, lift: -1 }); }
    }

    // 동그란 안경(위쪽 테가 굵다). kind: on | shine 번쩍 | crack 금 감 | askew 삐뚤 | sun 선글라스(원래 안경 대신 쓴다)
    function glasses(s, K, kind, look = 0) {
        const F = ramp('#2A2630'), T = ramp('#6A6E86'), a = kind === 'askew' ? 1.6 : 0, o = { ao: 0, on: 1, glow: 1 }, L = [[0.5 + look, 1.4 - a, 5, 4.9], [8.8 + look * 0.6, 1.3 + a, 4, 4.7]];
        if (kind === 'sun') {
            const D = ramp('#2C2848'), S = ramp('#8C9CE8');
            if (K === 1) {
                const m = { K: [F, 1], d: [D, 2], e: [D, 3], w: [S, 4] };
                s.map(['KKKKKKKKK', 'KdwwddddK', 'KdwdddddK', 'KdddddddK', 'KddddddeK', '.KdddeeK.', '..KKKKK..'], -4 + look, -2, m, { on: 1 });
                s.map(['KKKKKKK', 'KdwwddK', 'KdwdddK', 'KdddddK', 'KddddeK', '.KddeK.', '..KKK..'], 6 + look, -2, m, { on: 1 });
                s.map(['K', 'K'], 5 + look, -2, m, { on: 1 }); s.line(F, 1, -5 + look, -1, -9, -2, { on: 1 }); return;
            }
            for (const [cx, rx] of [[0.4 + look, 5.1], [8.9 + look * 0.6, 4]]) {
                s.blob(D, [[cx - rx, -2.8, 1], [cx + rx, -2.8, 1], [cx + rx * 0.94, 2], [cx + rx * 0.5, 5.6], [cx - rx * 0.5, 5.6], [cx - rx * 0.94, 2]], { ...o, inflate: 1.4 });
                s.limb(S, cx - rx * 0.55, 1.4, 0.5, cx - rx * 0.05, -1.2, 0.5, { ...o, lift: 1 }); s.limb(S, cx - rx * 0.12, 1.2, 0.3, cx + rx * 0.24, -1.1, 0.3, { ...o, lift: 1 });
            }
            s.limb(F, -4.8 + look, -2.7, 0.7, 12.8 + look * 0.6, -2.7, 0.7, o); s.limb(F, -4.6 + look, -2.2, 0.6, -9.4, -1, 0.5, o); return;
        }
        if (K === 1) {
            const m = { K: [F, 1], k: [F, 3], w: [WHITE, 6], c: [WHITE, 5] }, y = -4;
            if (kind === 'shine') { s.map(['.......', 'wwwwwww', 'wwwwwww', 'wwwwwwc', 'wwwwwcc', 'wwwwccc', '.wwccc.'], -3 + look, y, m, { on: 1 }); s.map(['.....', 'wwwww', 'wwwww', 'wwwwc', 'wwwcc', 'wwccc', '.ccc.'], 7 + look, y, m, { on: 1 }); }
            s.map(['.KKKKKKK.', 'KK.....KK', 'K.......K', 'K.......K', 'K.......K', 'k.......k', 'kk.....kk', '.kkkkkkk.'], -4 + look, y - Math.round(a * 0.6), m, { on: 1 });
            s.map(['.KKKKK.', 'K.....K', 'K.....K', 'K.....K', 'K.....K', 'k.....k', 'k.....k', '.kkkkk.'], 6 + look, y + Math.round(a * 0.6), m, { on: 1 }); s.map(['K'], 5 + look, y + 2, m, { on: 1 });
            s.line(F, 2, -5 + look, y + 2, -9, y + 1, { on: 1 }); if (kind === 'crack') { s.line(WHITE, 6, -2, -3, 1, 0, { on: 1 }); s.line(WHITE, 6, 1, 0, 0, 3, { on: 1 }); s.line(WHITE, 6, 1, 0, 3, 1, { on: 1 }); }
            return;
        }
        for (const [cx, cy, rx, ry] of L) {
            if (kind === 'shine') { s.ball(WHITE, cx, cy, rx - 0.4, ry - 0.4, { ...o, lift: 3 }); s.limb(ramp('#BFE4FF'), cx - rx * 0.1, cy + ry * 0.6, 0.6, cx + rx * 0.6, cy - ry * 0.2, 0.6, { ...o, lift: 1 }); }
            for (let i = 0; i < 28; i++) { const p = i / 28 * Math.PI * 2, q = (i + 1) / 28 * Math.PI * 2, up = Math.sin(p) < 0.1; s.limb(up ? F : T, cx + Math.cos(p) * rx, cy + Math.sin(p) * ry, up ? 0.66 : 0.36, cx + Math.cos(q) * rx, cy + Math.sin(q) * ry, up ? 0.66 : 0.36, o); }
            if (kind !== 'shine') s.limb(WHITE, cx + rx * 0.35, cy - ry * 0.62, 0.3, cx + rx * 0.62, cy - ry * 0.3, 0.3, { ...o, lift: 2 });
        }
        const [l, r] = L; s.limb(F, l[0] + l[2], l[1] - 0.6, 0.45, r[0] - r[2], r[1] - 0.6, 0.45, o); s.limb(F, l[0] - l[2], l[1] - 1, 0.55, -9.4, -0.8, 0.5, o);
        if (kind === 'crack') for (const [x0, y0, x1, y1] of [[-3, -2, 0.4, 1], [0.4, 1, -0.6, 4.6], [0.4, 1, 4, 2.4], [0.4, 1, 2.4, -2]]) s.limb(WHITE, x0, y0, 0.3, x1, y1, 0.3, { ...o, lift: 3 });
    }

    // 아빠 수염. 머리색과 비슷한 털이 구레나룻에서 턱선을 따라 이어지고, 입 둘레는 비워 둔다. lv: 1 까칠까칠, 2 짧은 수염, 3 덥수룩
    const BEARD = ramp('#4A3838', { contrast: 1.2 });
    const beardLv = w => w === 'beard' ? 3 : w === 'beard2' ? 2 : w === 'beard1' ? 1 : 0;
    function beard(s, K, lv, mouth, look) {
        const long = lv === 3 ? (K > 1 ? 0.45 : 0.6) : 0, mx = 4.8 + look, big = mouth === 'big' ? 1 : 0, open = big || mouth === 'open' || mouth === 'o' || mouth === 'grit' ? 1 : 0;
        const rnd = (x, y) => { let h = Math.imul(Math.floor(x * K) + 99, 374761393) ^ Math.imul(Math.floor(y * K) + 99, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
        const lip = (x, y) => { const u = (x - mx) / (3.1 + big * 0.4), v = (y - 8.5 - open * 0.5 - big * 0.4) / (1.25 + open * 0.75 + big * 0.5); return u * u + v * v < 1; };
        const area = g => [[-6.6, -1], [-6.5, 4.6], [-7.7 - g * 1.8, 8], [-4.8 - g * 1.8, 11.6 + g * 1.2], [-0.6, 12.6 + g * 2.6], [3.6, 12.8 + g * 3.2], [7.6 + g * 1, 11.2 + g * 2.6], [10.6 + g * 2, 8.2 + g * 1.6], [12 + g * 0.8, 4], [11.6, 1.6], [10.8, 4.6], [9.4, 6.6], [6.6 + look, 5.7], [3.4 + look, 6], [0.4, 7.2], [-2.6, 7.6], [-4.6, 5], [-5, -1]];
        // 살갗에 드문드문 난 털 (수염 가장자리도 이렇게 흐려진다)
        const dots = (pts, p, lev) => s.blob(BEARD, pts, { inflate: 0, ao: 0, onRamp: SKIN, glow: 1, cut: (x, y) => !lip(x, y) && rnd(x, y) < p, lift: lev - 4 });
        if (lv === 1) { s.blob(SKIN, area(0), { inflate: 0, ao: 0, onRamp: SKIN, cut: (x, y) => !lip(x, y), lift: -1.3 }); dots(area(0), K > 1 ? 0.24 : 0.2, 2.6); return; }
        dots(area(0).map(([x, y]) => [x + (x < 0 ? 0.9 : x > 9 ? -0.9 : 0), y - (y < 8 && x > -4 && x < 10 ? 0.9 : 0)]), 0.42, 3);
        // 털 결은 입에서 바깥쪽으로 뻗는다
        const tex = (px, py) => { const a = Math.atan2(py / K - 5, px / K - 3.4) * (K > 1 ? 13 : 7), v = Math.sin(Math.floor(a) * 57.3) * 991.7, f = v - Math.floor(v); return f < 0.34 ? -0.8 : f > 0.78 ? 0.75 : 0; };
        if (long) for (const [x, y, a, b] of [[-7, 7.6, -8.7, 10.8], [-6, 10, -8, 12.6], [-3.4, 12, -4.8, 14.4], [-0.2, 13, -0.8, 15.2], [3, 13.4, 3.4, 15.6], [6.4, 12.4, 7.6, 14.8], [9.4, 9.8, 11, 12.8], [11, 6.6, 12.5, 9.8]]) s.limb(BEARD, x, y, 1.7, a, b, 0.4, { ao: 0, tex });
        s.blob(BEARD, area(long), { inflate: 4.4, ao: 0.6, bulge: 0.8, cut: (x, y) => !lip(x, y), tex });
        // 콧수염: 가운데서 갈라져 입꼬리 옆으로 내려온다
        for (const m of [-1, 1]) s.limb(BEARD, mx + m * 0.7, 6.4, 1.05 + long * 0.3, mx + m * (m > 0 ? 3.4 : 4.4), 7.9 + long, 0.6, { ao: 0.9, lift: 1.3, cut: (x, y) => !lip(x, y) || y < 7.5 });
    }

    const headCache = new Map();
    // 머리는 표정별로 한 번만 조각해 두고 정수 위치에 붙인다(프레임마다 얼굴이 흔들려 보이지 않게)
    function head(id, eye, mouth, look = 0, K = 1, gl = 'on', hair = 0, hat = false) {
        const key = [id, eye, mouth, look, K, gl, hair, hat].join();
        if (headCache.has(key)) return headCache.get(key);
        const d = CAST[id], H = ramp(d.hair, { contrast: 1.12 }), E = ramp(d.eye);
        const s = K === 1 ? new Sculpt(56, 56, 26, 30) : new Sculpt(72, 80, 36, 50, K);
        const man = d.man;
        // 얼굴
        s.blob(SKIN, [[-10, -6], [-10.2, 2], [-7, 8.4], [-1, 11.6], [3.4, 12], [8.4, 9.4], [11.6, 3.6], [12, -4], [8, -11], [-4, -12]], { inflate: 10, bulge: 0.55, lift: 0.35 });
        if (man) { s.ball(SKIN, -8.6, 2.6, 2.9, 3.6, { ao: 0.7, lift: 0.6 }); s.dot(SKIN, 2, -8, 3); s.dot(SKIN, 2, -8, 4); s.dot(SKIN, 2, -9, 2); }
        if (hair) beard(s, K, hair, mouth, look);
        // 볼터치
        if (!man) {
            const bl = (x, y) => { s.dot(PINK, 4, x, y); s.dot(PINK, 4, x + 1, y); s.dot(PINK, 5, x + 2, y); s.dot(PINK, 3, x, y + 1, { on: 1 }); s.dot(PINK, 4, x + 1, y + 1, { on: 1 }); };
            bl(-4, 6); bl(9, 5);
        }
        // 눈
        const key2 = { K: [INK, 0], D: [E, 1], M: [E, 3], L: [E, 5], W: [WHITE, 6], w: [WHITE, 5], s: [LIP, 1], r: [ramp('#7A2436'), 2], p: [ramp('#FF7E8C'), 4] };
        const [near, far] = EYES[eye] || EYES.n;
        const ey = man ? -1 : -1;
        if (K > 1) bigFace(s, d, eye, mouth, look);
        else {
            s.map(near, -2 + look, ey, key2, { on: 1 });
            s.map(far, 7 + look, ey, key2, { on: 1 });
        }
        // 눈썹
        const br = eye === 'angry' ? [[-2, -5, 2, -3], [7, -3, 10, -5]] : eye === 'sad' ? [[-2, -3, 2, -5], [7, -5, 10, -3]] : eye === 'wow' ? [[-2, -5, 2, -6], [7, -6, 9, -5]] : [[-2, -4, 2, -4], [7, -4, 9, -4]];
        if (K === 1 && !(d.style === 'cat' && eye !== 'angry')) br.forEach(b => s.line(H, man ? 0 : 1, b[0] + look, b[1] + 0, b[2] + look, b[3], { onRamp: SKIN }));
        if (man && K === 1) br.forEach(b => s.line(H, 0, b[0] + look, b[1] - 1, b[2] + look, b[3] - 1, { onRamp: SKIN }));
        // 코, 입
        s.dot(SKIN, 2, 6 + look, 4); if (man) s.dot(SKIN, 2, 7 + look, 4);
        const mo = MOUTHS[mouth] || MOUTHS.n;
        if (K === 1) s.map(mo, 3 + look + (mo[0].length > 4 ? -0.5 : 0), 7, key2, { on: 1 });
        if (d.lady && K === 1) { s.dot(LIP, 3, 4 + look, 8); s.dot(LIP, 3, 5 + look, 8); }
        if (d.glasses && gl !== 'off') glasses(s, K, gl, look);

        // ---- 머리카락 (앞) ----
        const strand = (pts, o = {}) => s.blob(H, pts, { inflate: 3.4, bulge: 0.9, ao: 0.75, ...o });
        const shine = (x0, y0, x1, y1) => { s.tone(1.5, x0, y0, x1, y1, { onRamp: H }); };
        if (d.style === 'short') {
            // 덮은 앞머리 + 짧은 옆머리
            s.blob(H, [[-10.4, 1, 1], [-12.2, -3], [-13, -8.6], [-9.8, -15], [-2, -18], [6.6, -16.8], [12.2, -11.4], [13, -5], [12, -2.6, 1], [11.2, -6.4], [9.6, -5.8, 1], [7.6, -8.6], [4.6, -6.4, 1], [2.4, -9], [-0.4, -6, 1], [-2.6, -8.4], [-5, -5, 1], [-6.8, -5], [-7.6, -0.4, 1], [-8.8, -1]], { inflate: 7 });
            for (const [x0, y0, x1, y1] of [[-6, -12, -4.4, -7], [-1, -13.6, 0, -8], [4.4, -13.6, 5, -8.4], [9, -11, 9.6, -7]]) s.tone(-0.9, x0, y0, x1, y1, { onRamp: H });
            shine(-8.6, -11, -5, -14); shine(-3, -14.8, 3.6, -15.2); shine(6, -14, 8.6, -12.4);
        } else {
            // 정수리~뒤통수 덩어리
            s.blob(H, [[-12.6, 6], [-14, -3], [-11.5, -12], [-4, -17], [5, -16.6], [11.6, -12], [13.4, -5], [12.6, -1, 1], [10.6, -6], [4, -9.4], [-3, -8], [-6.4, -2], [-6.6, 5], [-8.4, 9.4, 1]], { inflate: 8 });
            if (d.style === 'buns') {
                // 시스루 앞머리 + 옆 잔머리
                strand([[-6, -9], [1, -10.6], [1.6, -7], [-1, -2.6, 1], [-3, -4], [-5, -0.4, 1]]);
                strand([[0.6, -10.6], [6, -10.4], [6.4, -6], [4.4, -3, 1], [2.6, -5]]);
                strand([[5.6, -10.6], [11, -9], [12.4, -3, 1], [9.6, -5], [8, -3.4, 1]]);
                strand([[-9, -4], [-5.6, -3], [-6.4, 5], [-8.4, 10.6, 1], [-9.6, 4]], { lift: 0.3 });
            } else if (d.style === 'long' || d.style === 'wave') {
                strand([[-5, -11], [4, -12], [3, -8], [-1, -3.4], [-6.6, 1, 1], [-6.6, -5]]);
                strand([[2.6, -12], [9, -11], [13, -4], [13, 1, 1], [9.6, -4.4], [4.6, -7]]);
                strand([[-9.6, -4], [-5.4, -4], [-5.6, 4], [-7.4, 13], [-9.4, 16, 1], [-10.6, 6]], { lift: 0.35 });
                strand([[11.6, -4], [13.6, -3], [13.2, 5], [12, 9, 1], [11.4, 3]], { ao: 0.3 });
            } else if (d.style === 'apple') {
                strand([[-7, -9], [-1, -11], [-1, -6], [-3, -1.6, 1], [-5, -4], [-7, -1, 1]]);
                strand([[-1.6, -11], [5, -11.6], [4.6, -6], [2.4, -2.6, 1], [0.4, -5]]);
                strand([[4.4, -11.4], [11.4, -9], [12.8, -2.6, 1], [9.6, -4.8], [7.4, -2.6, 1]]);
                strand([[-10.6, -3], [-6, -3], [-6, 4], [-7.4, 9], [-11, 9.6, 1], [-12, 4]], { lift: 0.2 });
                strand([[11.4, -4], [13.4, -3], [13, 4], [11.6, 7, 1], [11, 2]], { ao: 0.3 });
            } else if (d.style === 'cat') {
                // 눈썹을 덮는 앞머리 + 갈색 브릿지 + 긴 옆머리
                strand([[-8, -10], [2, -12.4], [12, -9], [13, -2, 1], [10.6, -2.6], [9, -1.6, 1], [6.4, -3], [4, -1.8, 1], [1.6, -3], [-1, -1.6, 1], [-4, -3], [-6.6, -1.4, 1]], { inflate: 4 });
                strand([[-11, -4], [-6, -4], [-5.8, 6], [-6.4, 16], [-10.6, 17, 1], [-11.8, 6]], { lift: 0.35 });
                strand([[11.4, -4], [14, -3], [14, 8], [12.8, 14, 1], [11.6, 5]], { ao: 0.3 });
                const B = ramp('#B98A54'); for (const [x0, y0, x1, y1] of [[-3, -11, -3.6, -4], [2.4, -11, 2.2, -4], [7.4, -9, 7.6, -5], [-9, 0, -9, 8]]) { s.line(B, 4, x0, y0, x1, y1, { onRamp: H }); }
                s.line(B, 3, -2, -11, -2.4, -7, { onRamp: H });
            } else if (d.style === 'straight') {
                // 일자 앞머리
                strand([[-8, -10], [2, -12.4], [12, -9], [13, -2.4, 1], [10.6, -3], [8.6, -2.6, 1], [6, -3.2], [3, -2.4, 1], [0, -3], [-3, -2.2, 1], [-6.6, -2.2, 1]], { inflate: 4 });
                for (const x of [-4, 0, 4, 8]) s.tone(-1.1, x, -8, x + 0.6, -3, { onRamp: H });
                strand([[-10, -4], [-5.8, -4], [-5.6, 6], [-6, 15], [-10, 16, 1], [-11, 6]], { lift: 0.35 });
                strand([[11.6, -4], [13.8, -3], [13.8, 7], [12.4, 12, 1], [11.6, 4]], { ao: 0.3 });
            }
            // 머릿결 광택 띠
            s.tone(1.9, -10, -8, -5, -12, { onRamp: H }); s.tone(2.1, -3, -12.6, 3, -13, { onRamp: H }); s.tone(1.7, 5, -12.6, 9.6, -10, { onRamp: H });
            s.tone(1.4, -9, -7, -5, -10.8, { onRamp: H }); s.tone(1.5, -2, -11.6, 2, -12, { onRamp: H }); s.tone(1.1, 6, -11.6, 8, -10.4, { onRamp: H });
            s.tone(-0.9, -11, -2, -10.4, 5, { onRamp: H });
        }
        if (d.style === 'buns') {
            const rib = ramp('#FF8FB4');
            const bun = (x, y) => {
                s.ball(H, x, y, 6.2, 5.8, { ao: 1 });
                s.tone(-1, x - 3, y + 1, x + 1, y + 3, { onRamp: H }); s.tone(-0.8, x - 1, y - 3, x + 3, y, { onRamp: H });
                s.tone(1.2, x - 2, y - 4, x + 1, y - 4.4, { onRamp: H });
            };
            bun(-10.6, -16); bun(9.6, -17);
            s.limb(rib, -9.4, -11.4, 1.5, -5.6, -13.6, 1.3); s.limb(rib, 5.6, -14.4, 1.3, 10, -12, 1.5);
        }
        if (d.style === 'cat') {
            // 까만 고양이 귀 머리띠
            const K2 = ramp('#34323F', { contrast: 1.1 }), P2 = ramp('#FF8FB2', { contrast: 0.8 });
            s.limb(K2, -12.6, -9, 1.8, -7, -15.6, 1.9); s.limb(K2, -7, -15.6, 1.9, 6, -16.4, 1.9); s.limb(K2, 6, -16.4, 1.9, 12.4, -10, 1.8);
            const ear = (x, y, k) => {
                s.blob(K2, [[x - 6, y + 4], [x - 6.4, y - 2], [x - 2.4 + k * 1.6, y - 8.4], [x + 2.4 + k * 1.6, y - 7.4], [x + 6.2, y - 1], [x + 5.8, y + 4]], { inflate: 4, ao: 1 });
                s.blob(P2, [[x - 3, y + 2.8, 1], [x - 2.8, y - 1], [x + k * 1.2, y - 4.6], [x + 3, y - 0.6], [x + 3.2, y + 2.8, 1]], { inflate: 2, ao: 0.6 });
                s.tone(1.5, x - 4.6, y - 2, x - 2.4 + k, y - 6, { onRamp: K2 });
            };
            ear(-8.4, -17, -0.6); ear(8.4, -18, 0.6);
        }
        if (d.style === 'apple' && !hat) {               // 푹 눌러쓰는 모자를 쓰면 묶은 머리는 모자 속으로
            const tie = ramp('#FF5A4E');
            s.blob(H, [[-2.4, -16], [-7, -22], [-8, -27, 1], [-3, -24.4], [0, -29.4, 1], [2.6, -24.6], [7.6, -27, 1], [6, -21.6], [2.6, -16]], { inflate: 3 });
            s.ball(tie, 0, -16.6, 3.6, 2.4); s.dot(tie, 6, 1, -18); s.dot(tie, 6, 0, -18);
            const leaf = ramp('#6CC24A'); s.dot(leaf, 5, 3, -19); s.dot(leaf, 4, 4, -19); s.dot(leaf, 4, 4, -20);
        }
        if (d.pins) { const S = ramp('#DCE4F2'); for (let i = 0; i < 3; i++) { s.line(S, 6, -7 + i, -8 + i * 2.4, -3 + i, -9 + i * 2.4); s.dot(S, 2, -7 + i, -7 + i * 2.4); } }
        if (d.heart) { const R = ramp('#FF6A8A'); s.map(['ab.bb', 'abbbb', '.bbb.', '..c..'], -9, -7, { a: [R, 6], b: [R, 4], c: [R, 2] }); }
        if (d.lady) { s.dot(GOLD, 6, -6, 9); s.dot(GOLD, 4, -6, 10); }
        headCache.set(key, s);
        return s;
    }

    // ---------- 몸 ----------
    // 자세 p: by 몸 높이, lean 기울기, head [x,y], ff/fb 앞뒤 발, hf/hb 앞뒤 손(어깨 기준), sway 머리카락 흔들림
    function body(id, p) {
        const d = CAST[id], tall = d.tall || 0, wide = d.wide || 0, K = p.K || 1;
        const s = new Sculpt((p.W || 96) * K, (p.H || 96) * K, (p.OX || 44) * K, (p.OY || 88) * K, K);
        const H = ramp(d.hair, { contrast: 1.12 }), T = ramp(d.top, { contrast: d.top === '#F3F1F7' ? 0.8 : 1 }), TR = ramp(d.trim), B = ramp(d.bottom), S = ramp(d.shoe);
        const by = p.by || 0, lean = p.lean || 0, sw = p.sway || 0, hs = p.hairUp || 0;
        const legL = 15.5 + tall * 0.62, torL = 12.5 + tall * 0.38;
        const hipY = -legL + by, chY = hipY - torL + 2.6, hipX = p.hipX || 0, chX = hipX + lean;
        const hx = chX + 1 + (p.head ? p.head[0] : 0), hy = chY - 12.4 + (p.head ? p.head[1] : 0);

        // 뒷머리
        if (d.style === 'long' || d.style === 'wave' || d.style === 'straight' || d.style === 'cat') {
            const L = d.style === 'straight' ? 31 : d.style === 'cat' ? 25 : 27, w = d.style === 'wave' ? 1.4 : 0;
            const tip = d.style === 'straight' || d.style === 'cat' ? [[-14 + sw * 1.4 - 1, L - hs * 2, 1], [-9 + sw * 1.4, L + 1.6 - hs * 2], [-3 + sw, L - 0.6 - hs * 2, 1]]
                : [[-16 + sw * 1.8, L - 4 - hs * 2], [-14.6 + sw * 1.6, L + 1.4 - hs * 3, 1], [-9.6 + sw * 1.4, L - 1.4 - hs * 2], [-7 + sw, L + 1 - hs * 2, 1], [-3 + sw * 0.6, L - 3.4 - hs]];
            s.blob(H, [[5, -8], [-6, -14], [-13.4, -6], [-14.4 - w + sw * 0.4, 6], [-14.6 + w + sw * 0.9, 16], ...tip, [2, 14], [7, 6]].map(q => [q[0] + hx, q[1] + hy, q[2]]), { inflate: 6, lift: -0.55 });
            for (const k of [-11.5, -8, -4.5]) s.tone(-0.9, hx + k, hy + 6, hx + k + sw * 1.1 - 0.6, hy + L - 5, { onRamp: H });
            s.tone(0.9, hx - 13 + sw * 0.4, hy + 7, hx - 12.4 + sw * 0.8, hy + 15, { onRamp: H });
        } else if (d.style === 'apple') {
            s.blob(H, [[5, -8], [-6, -14], [-13, -6], [-13.6 + sw * 0.3, 5], [-12.6 + sw * 0.6, 11.4, 1], [-7 + sw * 0.3, 12.4], [-3, 11, 1], [4, 6]].map(q => [q[0] + hx, q[1] + hy, q[2]]), { inflate: 6, lift: -0.5 });
        } else if (d.style === 'buns') {
            s.blob(H, [[5, -8], [-6, -13], [-12.6, -5], [-12.4, 5], [-9.4, 10.4], [-3, 9], [4, 6]].map(q => [q[0] + hx, q[1] + hy, q[2]]), { inflate: 6, lift: -0.5 });
        }

        const shF = [chX - 3.4 - wide, chY + 2.2], shB = [chX + 4.2 + wide, chY + 1.8];
        const armU = 5.6 + tall * 0.2, armL = 5.4 + tall * 0.2;
        const arm = (sh, h, front) => {
            const hand = [sh[0] + h[0], sh[1] + h[1]];
            const dist = Math.hypot(h[0], h[1]), mx = armU + armL - 0.1;
            if (dist > mx) { hand[0] = sh[0] + h[0] / dist * mx; hand[1] = sh[1] + h[1] / dist * mx; }
            const e = joint(sh[0], sh[1], hand[0], hand[1], armU, armL, h[2] || (front ? 1 : 1));
            const lf = front ? 0 : -0.8;
            const long = d.jacket || d.man || d.sleeve;
            s.limb(long ? T : SKIN, e[0], e[1], 2.3 + wide * 0.4, hand[0], hand[1], long ? 2.3 : 1.9, { lift: lf });
            s.limb(T, sh[0], sh[1], 3.1 + wide * 0.5, lerp(sh[0], e[0], long ? 1 : 0.78), lerp(sh[1], e[1], long ? 1 : 0.78), 2.9 + wide * 0.3, { lift: lf, ao: 0.8 });
            if (!long) { const q = 0.86; s.dot(TR, 5, lerp(sh[0], e[0], q) - 1.4, lerp(sh[1], e[1], q)); s.dot(TR, 5, lerp(sh[0], e[0], q), lerp(sh[1], e[1], q) + 0.6); s.dot(TR, 4, lerp(sh[0], e[0], q) + 1.4, lerp(sh[1], e[1], q)); }
            if (d.track) { s.line(TR, 5, sh[0] - 1.4, sh[1] - 1, e[0] - 1.4, e[1], { onRamp: T }); s.line(TR, 5, sh[0] + 0.6, sh[1] - 1, e[0] + 0.6, e[1], { onRamp: T }); s.line(TR, 5, lerp(e[0], hand[0], 0.1) - 0.4, lerp(e[1], hand[1], 0.1), lerp(e[0], hand[0], 0.7), lerp(e[1], hand[1], 0.7), { onRamp: T }); }
            s.ball(SKIN, hand[0], hand[1], 2.5, 2.4, { lift: lf * 0.7, ao: 0.4 });
            if (d.bangle) { const q = 0.62; s.dot(GOLD, 5, lerp(e[0], hand[0], q), lerp(e[1], hand[1], q) - 1); s.dot(GOLD, 6, lerp(e[0], hand[0], q), lerp(e[1], hand[1], q)); s.dot(GOLD, 3, lerp(e[0], hand[0], q), lerp(e[1], hand[1], q) + 1); }
            return hand;
        };
        const hb = p.hb || [3, 9], hf = p.hf || [-3, 9.6];
        const hands = {};
        if (p.itemBack) p.itemBack(s, [shB[0] + hb[0], shB[1] + hb[1]], hx, hy);
        if (!p.armBOver) hands.b = arm(shB, hb, false);
        if (p.itemMid) p.itemMid(s, hands.b || [shB[0] + hb[0], shB[1] + hb[1]], hx, hy);

        // 다리
        const leg = (ox, f, lf) => {
            const a = [hipX + ox, hipY + 0.6], foot = [f[0], f[1] - 2.6];
            const u = (legL - 3.1) * 0.5, l = (legL - 3.1) * 0.52;
            const k = joint(a[0], a[1], foot[0], foot[1], u, l, -1);
            const pants = d.legs === 'pants';
            const M = pants ? B : SKIN, r = pants ? 3.5 + wide * 0.4 : 2.9;
            s.limb(M, a[0], a[1], r + 0.3, k[0], k[1], r, { lift: lf, ao: 0.4 });
            s.limb(M, k[0], k[1], r, foot[0], foot[1] - 0.6 - (d.track ? 1.2 : 0), pants ? r - 0.3 : 2.4, { lift: lf, ao: 0 });
            if (d.track) { s.line(TR, 5, a[0] - 1.6, a[1], k[0] - 1.6, k[1], { onRamp: B }); s.line(TR, 5, k[0] - 1.6, k[1], foot[0] - 1.8, foot[1] - 2, { onRamp: B }); }
            if (d.socks) s.limb(ramp(d.socks), lerp(k[0], foot[0], 0.62), lerp(k[1], foot[1], 0.62), 2.6, foot[0], foot[1], 2.6, { lift: lf, ao: 0.3 });
            const t = f[2] || 0, c = Math.cos(t), n = Math.sin(t);
            const rot = q => [foot[0] + q[0] * c - q[1] * n, foot[1] + q[0] * n + q[1] * c, q[2]];
            s.blob(S, [[-3.4, 2.6, 1], [-3.7, -1.2], [-1, -2.8], [2, -1.6], [5.4, 0], [6, 2.6, 1]].map(rot), { inflate: 3, lift: lf, ao: 0.4 });
            const a0 = rot([-3, 2]), a1 = rot([5.4, 2]);
            s.line(d.sole ? ramp(d.sole) : WHITE, lf < 0 ? 3 : d.sole ? 4 : 5, a0[0], a0[1], a1[0], a1[1], { onRamp: S });
        };
        leg(2.2, p.fb || [3, 0], -1.0);
        leg(-1.6, p.ff || [-2, 0], 0);

        // 몸통
        const cx = chX, w0 = 6.3 + wide * 1.4 + (d.lady ? 0.3 : 0), w1 = 5.6 + wide * 1.2;
        if (d.legs === 'pants') {
            s.blob(B, [[hipX - 5.6 - wide, hipY - 2.4], [hipX + 5.6 + wide, hipY - 2.4], [hipX + 5.4 + wide, hipY + 2.4], [hipX, hipY + 3.6], [hipX - 5.4 - wide, hipY + 2.4]], { inflate: 4, ao: 0.4 });
        }
        if (d.crop) s.blob(SKIN, [[hipX - 4.6, hipY - 6], [hipX + 4.8, hipY - 6], [hipX + 4.8, hipY], [hipX - 4.8, hipY]], { inflate: 4 }), s.dot(SKIN, 2, hipX + 1, hipY - 3);
        const bot = d.crop ? hipY - 4.6 : hipY + (d.jacket ? 1.2 : -0.6);
        s.blob(T, [[cx - w0 + 1.4, chY - 0.6], [cx + w0 - 1, chY - 0.8], [cx + w0 + 0.2, chY + 3.4], [lerp(cx, hipX, 0.8) + w1 + 0.4, bot, 1], [lerp(cx, hipX, 0.8) - w1 - 0.2, bot, 1], [cx - w0 - 0.2, chY + 3.4]], { inflate: 5.5, ao: 0.9 });
        // 옷 디테일
        if (d.jacket) {
            s.blob(WHITE, [[cx + 0.4, chY - 0.4], [cx + 5, chY - 0.4], [lerp(cx, hipX, 0.8) + 4.4, bot - 0.4], [lerp(cx, hipX, 0.8) + 1.6, bot - 0.4]], { inflate: 3, ao: 0.6 });
            s.line(T, 6, cx + 0.2, chY, lerp(cx, hipX, 0.8) + 1.2, bot - 1); s.dot(GOLD, 5, cx - 2, bot - 4); s.dot(GOLD, 5, cx - 2, bot - 7);
        } else if (d.track) {                                          // 가슴에 "아빠"라고 쓴 트레이닝복
            s.blob(TR, [[cx - 3.4, chY - 1.6], [cx + 5.4, chY - 1.6], [cx + 3.4, chY + 0.8], [cx - 1.4, chY + 0.8]], { inflate: 2 }); s.dot(T, 2, cx + 1, chY - 1);
            const row = q => p.mir ? [...q].reverse().join('') : q, wr = p.mir ? 1 : 0, L = { a: [ramp(d.track), id === 'dad' ? 6 : 2] };
            s.map(['.aa..a.', 'a..a.a.', 'a..a.aa', 'a..a.a.', '.aa..a.'].map(row), Math.round(cx) - 0 + wr, Math.round(chY) + 3, L, { onRamp: T });
            s.map(['a.aa.a.a.', 'aaaaaa.a.', 'a.aa.a.aa', 'aaaaaa.a.', '.......a.'].map(row), Math.round(cx) - 1, Math.round(chY) + 9, L, { onRamp: T });
            s.tone(-1, cx - w0, bot - 1, cx + w0, bot - 1, { onRamp: T });
        } else {
            for (let i = -2; i <= 4; i++) s.dot(TR, 5, cx + i, chY + (Math.abs(i - 1) < 3 ? 1.6 : 0.6), { onRamp: T });
            s.tone(-0.8, cx - 4, bot - 2, cx - 1, bot - 4, { onRamp: T });
            if (d.vest) {                                          // 라벤더 롱 패딩 조끼
                const V = ramp(d.vest, { contrast: 0.95 }), hb0 = hipY + 4.6, m = lerp(cx, hipX, 0.8), R2 = ramp('#F0404E');
                s.map(['aaa', 'a.a', 'aa.'], cx + 1, chY + 4, { a: [R2, 4] });
                s.blob(V, [[cx - w0 + 0.6, chY - 0.8], [cx - 0.6, chY - 0.4], [m - 0.2, hb0, 1], [m - w1 - 2.6, hb0 - 0.4, 1], [cx - w0 - 1.2, chY + 4]], { inflate: 4.5, ao: 0.8 });
                s.blob(V, [[cx + 4.4, chY - 0.6], [cx + w0 - 0.4, chY - 0.4], [cx + w0 + 1, chY + 4], [m + w1 + 2.4, hb0 - 0.4, 1], [m + 4.2, hb0, 1]], { inflate: 3.4, ao: 0.8 });
                for (let y = chY + 3; y < hb0 - 1; y += 3.4) { s.tone(-1.15, cx - w0 - 3, y, cx + w0 + 3, y, { onRamp: V }); s.tone(0.7, cx - w0 - 3, y + 1, cx + w0 + 3, y + 1, { onRamp: V }); }
                s.line(V, 6, cx - 0.8, chY + 0.4, m - 0.6, hb0 - 1, { onRamp: V }); s.line(V, 6, cx + 4.6, chY + 0.4, m + 4.4, hb0 - 1, { onRamp: V });
            }
            if (id === 'seeun') s.map(['a.a', '.a.', 'a.a'], cx + 1, chY + 5, { a: [TR, 6] });
            if (id === 'harin') s.map(['ab', 'bb', '.c'], cx + 1, chY + 5, { a: [TR, 6], b: [TR, 4], c: [ramp('#6CC24A'), 4] });
            if (id === 'choi') s.map(['a.a', 'aaa', '.a.'], cx + 1, chY + 4, { a: [WHITE, 6] });
        }
        if (d.legs === 'skirt') {
            const sk = p.skirt || 0;
            s.blob(B, [[hipX - 5.2, hipY - 2.6, 1], [hipX + 5.4, hipY - 2.6, 1], [hipX + 8.2 + sk * 0.4, hipY + 5.2 - Math.abs(sk) * 0.3, 1], [hipX + 2, hipY + 6.2], [hipX - 4, hipY + 6], [hipX - 8 + sk, hipY + 5 - Math.abs(sk) * 0.5, 1]], { inflate: 5, ao: 1 });
            for (const k of [-4.4, -1, 2.6, 5.4]) s.tone(-1.05, hipX + k * 0.7, hipY, hipX + k * 1.15 + sk * 0.4, hipY + 5, { onRamp: B });
            s.line(TR, 4, hipX - 5, hipY - 2, hipX + 5, hipY - 2, { onRamp: B });
        }
        // 목
        s.limb(SKIN, chX + 0.8, chY - 0.8, 2.3, chX + 1, chY - 3, 2.3, { lift: -1.1, ao: 0.4 });

        if (p.armBOver) hands.b = arm(shB, hb, false);
        if (p.itemChest) p.itemChest(s, [chX, chY], hx, hy);
        if (!p.armFOver) hands.f = arm(shF, hf, true);
        s.stampOn(head(id, p.eye || 'n', p.mouth || 'n', p.look || 0, K, p.wear === 'shades' ? 'sun' : p.glass, d.man ? beardLv(p.wear) : 0, p.wear === 'cute'), Math.round(hx) * K, Math.round(hy) * K);
        if (d.rod) ITEM.fishRod(s, hx, hy, -sw * 0.16 - (p.lean || 0) * 0.05, 0);
        if (p.armFOver) hands.f = arm(shF, hf, true);
        if (p.wear && !(d.man && (p.wear === 'shades' || beardLv(p.wear)))) Props.wear(s, p.wear === 'cute' ? 'cuteOn' : p.wear, Math.round(hx), Math.round(hy) + (p.wear === 'shades' ? 1 : 0), 1);      // 모자 (gfx-props.js)
        if (p.itemFront) p.itemFront(s, hands.f, hx, hy);
        s.hands = hands; s.headAt = [hx, hy];
        return s;
    }

    // ---------- 대화창 초상화 (어깨 위, 2배 해상도) ----------
    const portCache = new Map();
    function portrait(id, eye = 'n', mouth = 'n', wear = '', glass) {
        if (looks[id]) return looks[id].portrait(eye, mouth);
        const key = [id, eye, mouth, wear, glass].join();
        if (portCache.has(key)) return portCache.get(key);
        const d = CAST[id], K = 2, up = d.track ? 9 : 0, s = new Sculpt(72, 80, 36, 50 - up, K);
        const H = ramp(d.hair, { contrast: 1.12 }), T = ramp(d.top, { contrast: d.top === '#F3F1F7' ? 0.8 : 1 }), TR = ramp(d.trim);
        if (d.style !== 'short') s.blob(H, [[8, -8], [-6, -14], [-13.6, -6], [-14.6, 6], [-15, 22], [-4, 22], [4, 14], [9, 8]], { inflate: 6, lift: -0.6 });
        if (d.style === 'long' || d.style === 'straight' || d.style === 'wave' || d.style === 'cat') for (const k of [-11.5, -8.6]) s.tone(-0.9, k, 6, k - 0.8, 20, { onRamp: H });
        s.blob(T, [[-9.5, 14.6], [-3, 12.4], [5, 12.4], [11, 14.6], [13, 24], [-12, 24]], { inflate: 5 });
        s.limb(SKIN, 0.8, 9, 2.8, 1, 13, 2.8, { lift: -1 });
        if (d.jacket) { s.blob(WHITE, [[-1.6, 12.8], [4, 12.8], [5, 24], [-0.6, 24]], { inflate: 3 }); }
        else if (d.track) { s.blob(T, [[-11, 14.4], [-4, 12], [6, 12], [12.6, 14.4], [16, 26], [-15, 26]], { inflate: 5 }); s.blob(TR, [[-4.6, 10.8], [6.4, 10.8], [4.6, 14], [-2.6, 14]], { inflate: 2 }); for (const x of [-12.4, -10.8, 11.6, 13.2]) s.line(TR, 5, x, 14, x + (x < 0 ? -1.4 : 1.4), 26, { onRamp: T }); }
        else { s.limb(TR, -3.4, 13, 0.7, 1, 14.8, 0.7, { ao: 0 }); s.limb(TR, 1, 14.8, 0.7, 5.4, 13, 0.7, { ao: 0 }); }
        if (d.vest) { const V = ramp(d.vest); s.blob(V, [[-10, 14], [-3, 11.6], [-1.4, 14], [-0.8, 24], [-13, 24]], { inflate: 4 }); s.blob(V, [[4.6, 11.8], [11, 14], [14, 24], [4.4, 24], [3.8, 14]], { inflate: 4 }); s.line(V, 6, -1.4, 13, -0.8, 24, { onRamp: V }); s.line(V, 6, 4, 13, 4.6, 24, { onRamp: V }); s.tone(-1.1, -12, 18, 13, 18, { onRamp: V }); s.tone(-1.1, -12, 22, 13, 22, { onRamp: V }); }
        s.stampOn(head(id, eye, mouth, 0, K, wear === 'shades' ? 'sun' : glass, d.man ? beardLv(wear) : 0, wear === 'cute'), 0, 0);
        if (d.rod) ITEM.fishRod(s, 0, 0, 0.12, 1);
        if (wear && !(d.man && (wear === 'shades' || beardLv(wear)))) { if (wear === 'cute') Props.wear(s, 'cuteOn', 0, 0.6, 0.98); else Props.wear(s, wear, 0, 1, 0.9); }
        const c = s.bake();
        if (d.track) Txt.draw(c.getContext('2d'), '아빠', 38, 67, { font: 'b', align: 'center', color: d.track, line: id === 'dad' ? '#173A80' : '#FFF6C8' });
        portCache.set(key, c);
        return c;
    }

    // ---------- 무기와 소품 ----------
    // 모두 손 위치(h)를 축으로 각도 a(0=오른쪽, -90도=위)만큼 돌려 그린다
    const turn = (h, a, k = 1) => { const c = Math.cos(a), n = Math.sin(a); return (x, y, q) => [h[0] + (x * c - y * n) * k, h[1] + (x * n + y * c) * k, q]; };
    const ITEM = {
        // 사인검: 은빛 양날 + 금빛 번개 상감 + 붉은 술
        sword(s, h, a) {
            const t = turn(h, a), B = ramp('#CFE0F4', { contrast: 1.15 }), L = ramp('#FFD84A'), R = ramp('#D8344A');
            const g0 = t(-5, 0), g1 = t(3, 0);
            s.limb(ramp('#5A3A6A'), g0[0], g0[1], 1.4, g1[0], g1[1], 1.4, { ao: 0.3 });
            s.blob(B, [t(4, -2.6), t(24, -2.2), t(29.5, 0, 1), t(24, 2.2), t(4, 2.6)], { inflate: 2.4, ao: 0.4 });
            for (let i = 6; i < 25; i += 3) { const q = t(i, (i / 3 | 0) % 2 ? -0.8 : 0.8), e = t(i + 3, (i / 3 | 0) % 2 ? 0.8 : -0.8); s.line(L, 5, q[0], q[1], e[0], e[1], { onRamp: B }); }
            s.limb(GOLD, ...t(3.4, -4).slice(0, 2), 1.5, ...t(3.4, 4).slice(0, 2), 1.5, { ao: 0.4 });
            s.ball(R, ...t(3.4, 0).slice(0, 2), 1.5, 1.5);
            const e = t(-6, 0); s.ball(GOLD, e[0], e[1], 1.6); s.line(R, 4, e[0], e[1] + 1, e[0] - 2, e[1] + 6); s.line(R, 3, e[0] + 1, e[1] + 1, e[0] - 1, e[1] + 6);
        },
        // 곡도: 긴 자루 + 옥빛 초승달 날
        glaive(s, h, a) {
            const t = turn(h, a), J = ramp('#4FD8B4', { contrast: 1.1 }), P = ramp('#7A4C34');
            s.limb(P, ...t(-13, 0).slice(0, 2), 1.4, ...t(17, 0).slice(0, 2), 1.4, { ao: 0.3 });
            for (const k of [-10, 5]) s.limb(GOLD, ...t(k, 0).slice(0, 2), 1.7, ...t(k + 2, 0).slice(0, 2), 1.7, { ao: 0 });
            s.blob(J, [t(16, 1.6), t(19, -5.6), t(28, -7.4), t(35, -4.4, 1), t(30, 1.4), t(23, 4.2), t(20, 7, 1), t(18.6, 3)], { inflate: 3.2, ao: 0.5 });
            const c0 = t(21, -3.6), c1 = t(30, -4.8); s.line(J, 6, c0[0], c0[1], c1[0], c1[1], { onRamp: J });
            s.ball(GOLD, ...t(16.6, 0).slice(0, 2), 2.5); s.ball(ramp('#E8485A'), ...t(16.6, 0).slice(0, 2), 1.2);
        },
        // 신검: 보랏빛 날개 가드
        holy(s, h, a) {
            const t = turn(h, a), V = ramp('#C08CFF', { contrast: 1.1 });
            s.limb(ramp('#8A4A9A'), ...t(-4, 0).slice(0, 2), 1.3, ...t(3, 0).slice(0, 2), 1.3, { ao: 0.3 });
            s.blob(V, [t(4, -2), t(20, -2.6), t(27, 0, 1), t(20, 2.6), t(4, 2)], { inflate: 2.2, ao: 0.4 });
            const c0 = t(5, 0), c1 = t(23, 0); s.line(WHITE, 6, c0[0], c0[1], c1[0], c1[1], { onRamp: V });
            s.blob(GOLD, [t(2, 0), t(5.6, -6.4, 1), t(5, -1), t(5, 1), t(5.6, 6.4, 1)], { inflate: 2, ao: 0.4 }); s.ball(ramp('#FF6AA8'), ...t(4, 0).slice(0, 2), 1.5);
        },
        // 버블 물총
        watergun(s, h, a) {
            const t = turn(h, a), C = ramp('#38C8F0'), Y = ramp('#FFD23E'), P = ramp('#FF7EB0');
            s.limb(Y, ...t(0, 0).slice(0, 2), 1.9, ...t(-1.4, 4.2).slice(0, 2), 1.7, { ao: 0.3 });
            s.blob(C, [t(-5, -5.4), t(9, -5.4), t(10, -1.4), t(-4, 0.4)], { inflate: 3, ao: 0.4 });
            s.ball(P, ...t(-1, -8).slice(0, 2), 4.6, 3.4, { rot: a, ao: 0.6 });
            const q = t(-2.4, -9.4); s.dot(WHITE, 6, q[0], q[1]); s.dot(WHITE, 6, q[0] + 1, q[1]);
            s.limb(Y, ...t(10, -3.4).slice(0, 2), 1.9, ...t(14.4, -3.4).slice(0, 2), 1.5, { ao: 0.4 });
            const m = t(16, -3.4); s.ball(P, m[0], m[1], 1.8);
            const l0 = t(-3, -2.6), l1 = t(7, -2.6); s.line(WHITE, 5, l0[0], l0[1], l1[0], l1[1], { onRamp: C });
        },
        // 셰이크핸드 라켓. face: 'purple' | 'pink'
        paddle(s, h, a, face = 'purple') {
            const t = turn(h, a), R = ramp(face === 'pink' ? '#FF6FA6' : '#9450E0'), W = ramp('#D79A5A');
            s.limb(W, ...t(-3.4, 0).slice(0, 2), 1.5, ...t(3.4, 0).slice(0, 2), 1.7, { ao: 0.3 });
            const g = t(-2, 0), g2 = t(2, 0); s.line(ramp('#8A4A2A'), 3, g[0], g[1], g2[0], g2[1], { on: 1 });
            const c = t(9.6, 0); s.ball(W, c[0], c[1], 7, 6.4, { rot: a, ao: 0.5, flat: 0.8 }); s.ball(R, c[0], c[1], 6.2, 5.6, { rot: a, ao: 0, flat: 0.72 });
            const l0 = t(4.4, -4), l1 = t(4.4, 4); s.line(W, 5, l0[0], l0[1], l1[0], l1[1], { onRamp: R });
            const p = t(11, -3); s.dot(R, 6, p[0], p[1]); s.dot(R, 6, p[0] + 1, p[1]); s.dot(R, 5, p[0] + 2, p[1] + 1);
        },
        // 옆에서 본 라켓 (공 튀기기)
        paddleFlat(s, h, face = 'purple', dy = 0) {
            const R = ramp(face === 'pink' ? '#FF6FA6' : '#9450E0'), W = ramp('#D79A5A'), x = h[0], y = h[1] + dy;
            s.limb(W, x - 1, y, 1.4, x + 5, y - 0.4, 1.4, { ao: 0.3 });
            s.ball(W, x + 11, y - 0.2, 7.4, 2.7, { ao: 0.4 }); s.ball(R, x + 11, y - 1, 7, 2.3, { ao: 0 });
            s.dot(R, 6, x + 9, y - 2); s.dot(R, 6, x + 10, y - 2);
        },
        ballDot(s, x, y) { const O = ramp('#FFF6E6', { contrast: 0.8 }); s.ball(O, x, y, 2.6, 2.6, { ao: 0 }); },
        // 곰인형
        bear(s, x, y, a = 0) {
            const F = ramp('#B07842'), M = ramp('#EBC899');
            const t = turn([x, y], a), at = (p, q) => t(p, q).slice(0, 2);
            s.limb(F, ...at(-2.4, 3), 1.9, ...at(-3.8, 6.2), 2, {}); s.limb(F, ...at(2.4, 3), 1.9, ...at(3.8, 6.2), 2, {});
            s.ball(F, ...at(0, 2), 4.2, 4.4, { rot: a }); s.ball(M, ...at(0.4, 2.6), 2.4, 2.6, { rot: a, ao: 0.2 });
            s.limb(F, ...at(-3.2, 0), 1.7, ...at(-5.4, 2.4), 1.7, {}); s.limb(F, ...at(3.2, 0), 1.7, ...at(5.4, 2.4), 1.7, {});
            s.ball(F, ...at(-3.6, -7.4), 1.9); s.ball(F, ...at(3.6, -7.4), 1.9); s.ball(F, ...at(0, -4), 5, 4.5, { rot: a }); s.ball(M, ...at(0.8, -2.8), 2.2, 1.7, { rot: a, ao: 0 });
            const e0 = t(-1.8, -4.8), e1 = t(2.4, -4.8), n = t(0.8, -3.2); s.dot(INK, 0, e0[0], e0[1]); s.dot(INK, 0, e1[0], e1[1]); s.dot(INK, 0, n[0], n[1]);
            const r = t(0, 0); s.dot(ramp('#E8485A'), 5, r[0] - 1, r[1]); s.dot(ramp('#E8485A'), 4, r[0], r[1]); s.dot(ramp('#E8485A'), 5, r[0] + 1, r[1]);
        },
        // 펼친 단어책
        book(s, x, y) {
            const C = ramp('#4C7FE0'), P = ramp('#FFF8EA', { contrast: 0.7 });
            s.blob(C, [[x - 7, y - 4, 1], [x, y - 2.4], [x + 7, y - 4, 1], [x + 7, y + 4, 1], [x, y + 5.4], [x - 7, y + 4, 1]], { inflate: 2 });
            s.blob(P, [[x - 6, y - 5, 1], [x, y - 3.4], [x, y + 3.6], [x - 6, y + 2, 1]], { inflate: 2, ao: 0 }); s.blob(P, [[x, y - 3.4], [x + 6, y - 5, 1], [x + 6, y + 2, 1], [x, y + 3.6]], { inflate: 2, ao: 0.6 });
            for (const k of [-3, -1, 1]) { s.line(C, 3, x - 5, y + k, x - 2, y + k + 0.7, { onRamp: P }); s.line(C, 3, x + 2, y + k + 0.7, x + 5, y + k, { onRamp: P }); }
        },
        // 머리띠에 꽂은 낚싯대와 파란 물고기
        fishRod(s, x, y, a, low) {
            const K2 = ramp('#34323F'), F = ramp('#6CB0F6', { contrast: 1.05 }), top = low ? -21.5 : -34;
            s.limb(K2, x, y - 16, 1, x, y + top + 6, 0.9, { ao: 0.3 }); s.limb(K2, x, y + top + 6, 0.9, x + 5.6, y + top, 0.6, { ao: 0 }); if (!low) s.line(K2, 6, x - 0.6, y - 18, x - 0.6, y + top + 8, { onRamp: K2 });
            const px = x + 6, py = y + top + 0.6, L = low ? 2.4 : 3.4, fx = px + Math.sin(a) * L, fy = py + Math.cos(a) * L, u = [Math.sin(a), Math.cos(a)], n = [u[1], -u[0]];
            const at = (p, q) => [fx + u[0] * p + n[0] * q, fy + u[1] * p + n[1] * q];
            s.line(WHITE, 5, px, py, fx, fy);
            s.blob(F, [[...at(6, 0)], [...at(10, -3), 1], [...at(8.6, 0)], [...at(10, 3), 1]], { inflate: 1.6, ao: 0.4 });
            s.ball(F, ...at(3.4, 0), 2.8, 4, { rot: -a, ao: 0.7 });
            const e = at(1.8, -1), h = at(3.4, 1); s.dot(INK, 0, e[0], e[1]); s.dot(F, 6, h[0], h[1]); s.dot(F, 6, h[0], h[1] + 1); const f0 = at(4.6, -1.4); s.dot(F, 2, f0[0], f0[1]);
        },
        // 아빠의 비밀 무기: 프라이팬. egg 1이면 탁구공 계란프라이가 익는다
        pan(s, h, a, egg) {
            const t = turn(h, a), K2 = ramp('#3A3C4E', { contrast: 1.1 }), W = ramp('#B0683A'), IN = ramp('#5A5E74');
            s.limb(W, ...t(-4, 0).slice(0, 2), 1.4, ...t(4, 0).slice(0, 2), 1.4, { ao: 0.3 }); s.ball(K2, ...t(12, 0).slice(0, 2), 8.4, 7.4, { rot: a, ao: 0.5, flat: 0.8 }); s.ball(IN, ...t(12, 0).slice(0, 2), 6.8, 5.8, { rot: a, ao: 0.6, flat: 0.8 });
            if (egg) { s.ball(WHITE, ...t(12, 0).slice(0, 2), 5.2, 4.4, { rot: a, ao: 0.3 }); s.ball(ramp('#FFB82E'), ...t(12.4, -0.4).slice(0, 2), 2.2, 2, { ao: 0.4 }); }
        },
        // 평평하게 든 프라이팬과 계란프라이
        panFlat(s, h, egg = 1) { const K2 = ramp('#3A3C4E', { contrast: 1.1 }), W = ramp('#B0683A'), x = h[0], y = h[1]; s.limb(W, x - 2, y, 1.3, x + 5, y - 0.4, 1.3, { ao: 0.3 }); s.ball(K2, x + 13, y, 8.6, 3, { ao: 0.4 }); if (egg) { s.ball(WHITE, x + 13, y - 1.6, 6.4, 1.9, { ao: 0.2 }); s.ball(ramp('#FFB82E'), x + 13, y - 3, 2.4, 1.8, { ao: 0.2 }); } },
        cup(s, x, y) { const C = ramp('#F4F6FC', { contrast: 0.8 }), G = ramp('#6CB85A'); s.blob(C, [[x - 3.4, y - 3.4, 1], [x + 3.4, y - 3.4, 1], [x + 2.6, y + 3, 1], [x - 2.6, y + 3, 1]], { inflate: 2.4, ao: 0.4 }); s.ball(G, x, y - 3.4, 2.8, 0.9, { ao: 0 }); },
        medal(s, x, y) { s.line(ramp('#E8485A'), 4, x - 2, y - 6, x, y - 1); s.line(ramp('#E8485A'), 3, x + 2, y - 6, x, y - 1); s.ball(GOLD, x, y + 1, 3, 3, { ao: 0.4 }); s.dot(GOLD, 6, x - 1, y); },
        mic(s, h, a) { const t = turn(h, a); s.limb(ramp('#5A5A70'), ...t(-2, 0).slice(0, 2), 1.1, ...t(4, 0).slice(0, 2), 1.4, {}); s.ball(ramp('#E8E8F4'), ...t(6, 0).slice(0, 2), 2.6); },
        marsh(s, h, a) { const t = turn(h, a); s.limb(ramp('#9A6A44'), ...t(0, 0).slice(0, 2), 0.8, ...t(15, 0).slice(0, 2), 0.7, { ao: 0 }); s.ball(ramp('#FFF1E0', { contrast: 0.7 }), ...t(16, 0).slice(0, 2), 2.8, 2.4); }
    };

    // ---------- 동작 ----------
    const TAU = Math.PI * 2, D = Math.PI / 180;
    const WEAPON = { jiyul: 'sword', seeun: 'glaive', harin: 'holy', choi: 'watergun' };
    // 걷기 다리: 디딘 발은 뒤로 밀리고, 드는 발은 앞으로 넘어간다
    function gait(t, S, H) {
        const f = a => { const c = Math.cos(a), s = Math.sin(a); return [c * S, -Math.max(0, -s) * H, s < 0 ? (c < 0 ? 0.5 : -0.25) * -s : 0]; };
        const a = t * TAU, p = f(a), q = f(a + Math.PI);
        return { ff: [p[0] - 1, p[1], p[2]], fb: [q[0] + 1.6, q[1], q[2]], by: Math.abs(Math.cos(a)) * 1.5 - 0.5, a };
    }
    const ACT = {
        idle: { n: 6, f: (t, id, i) => { const b = Math.sin(t * TAU) * 0.55; if (id === 'jiyul') return { by: b * 0.4, head: [0, Math.round(b * 0.7)], ff: [-3.4, 0], fb: [4.4, 0], hf: [-1.6, 6.6 + b * 0.3, 1], hb: [1.4, 6.4 + b * 0.3, -1], sway: Math.sin(t * TAU) * 0.6, eye: i === 5 ? 'blink' : 'n', mouth: 'smile' }; return { by: b * 0.5, head: [0, Math.round(b * 0.7)], hf: [-3, 9.8 + b * 0.4], hb: [3.4, 9.4 + b * 0.4], sway: Math.sin(t * TAU) * 0.5, eye: i === 5 ? 'blink' : 'n' }; } },
        walk: { n: 8, f: (t, id) => { const g = gait(t, 6.4, 4.4), c = Math.cos(g.a); return { ff: g.ff, fb: g.fb, by: g.by, lean: 1, hf: [-1 - c * 5, 8.6 - Math.abs(c) * 1.4, 1], hb: [2 + c * 5, 8.4 - Math.abs(c) * 1.4, 1], sway: -1.2 - Math.sin(g.a * 2) * 0.9, hairUp: Math.max(0, Math.sin(g.a * 2)) * 0.6, skirt: Math.sin(g.a * 2) * 1.1, head: [0, 0] }; } },
        run: { n: 8, f: (t, id) => { const g = gait(t, 8.4, 6.6), c = Math.cos(g.a); return { ff: g.ff, fb: g.fb, by: g.by - 1.4, lean: 2.4, hipX: -1, hf: [1 - c * 7, 5.4 - Math.abs(c) * 1, -1], hb: [2 + c * 7, 5.4 - Math.abs(c) * 1, -1], sway: -3.2 - Math.sin(g.a * 2), hairUp: 1.6, skirt: -1.6 + Math.sin(g.a * 2), mouth: 'open' }; } },
        // 무기 들고 이동 (게임 중 기본 자세)
        jump: { n: 1, f: () => ({ by: -1, ff: [-5, -3, 0.4], fb: [6, -5, -0.2], hf: [-7, -3, 1], hb: [8, -4, -1], sway: 1, hairUp: 4, eye: 'happy', mouth: 'big' }) },
        cheer: { n: 6, f: t => { const j = Math.abs(Math.sin(t * Math.PI)); return { by: -j * 1.2, ff: [-2.4, -j * 5], fb: [3.4, -j * 5], hf: [-6, -8 - j, 1], hb: [8, -8 - j, -1], eye: 'happy', mouth: 'big', hairUp: j * 2, armFOver: true }; } },
        hurt: { n: 1, f: () => ({ by: 0.6, lean: -3, ff: [-5, 0], fb: [5, -2, -0.3], hf: [-6, 3, 1], hb: [9, 2, -1], eye: 'sad', mouth: 'open', sway: 2, hairUp: 1, head: [-1, 0] }) },
        wow: { n: 2, f: (t, id, i) => ({ by: -i * 0.6, ff: [-3, 0], fb: [4, 0], hf: [-5, 1.6, 1], hb: [8, 1.6, -1], eye: 'wow', mouth: 'o', hairUp: 1.5, lean: -1 }) },
        talk: { n: 4, f: (t, id, i) => ({ hf: [-3, 9.6], hb: [8 + (i % 2), 3 - (i % 2) * 1.5, -1], mouth: i % 2 ? 'open' : 'n', head: [0, i % 2 ? -1 : 0] }) },
        fist: { n: 4, f: (t, id, i) => ({ ff: [-3.4, 0], fb: [4, 0], hf: [3, 3 + (i % 2) * 0.6, -1], hb: [9, -5 - (i % 2), -1], eye: 'angry', mouth: 'grit', lean: 0.6, sway: -1.4, hairUp: 0.6 + (i % 2) * 0.6 }) },
        crouch: { n: 1, f: () => ({ by: 6, lean: 3, ff: [-4, 0], fb: [5, 0], hf: [8, 11, 1], hb: [6, 11, 1], head: [2, 3] }) },
        sit: { n: 4, f: (t, id) => { const b = Math.sin(t * TAU) * 0.5; return { by: 9.4, hipX: -3, ff: [8, 0, -0.1], fb: [11, -1, -0.1], hf: [9, 3 + b, 1], hb: [9, 4 + b, 1], head: [0, Math.round(b)], eye: t > 0.7 ? 'happy' : 'n', mouth: 'smile', itemFront: (s, h) => ITEM.marsh(s, h, -0.35) }; } },
        // 아이돌 안무 8박
        dance: { n: 8, f: (t, id, i) => {
            const P = [
                { hf: [-4, 7], hb: [6, 6, -1], by: 1.6, ff: [-3, 0], fb: [4, 0] },
                { hf: [-8, -5, 1], hb: [6, 7], by: 0, ff: [-3, 0], fb: [5, 0], lean: 1 },
                { hf: [-6, 4, 1], hb: [9, -7, -1], by: -0.6, ff: [-4, 0], fb: [6, -3, -0.4], lean: 1.4, eye: 'happy' },
                { hf: [4, 2, -1], hb: [9, -7, -1], by: 1, ff: [-2, 0], fb: [4, 0], lean: 0, eye: 'happy' },
                { hf: [-7, -7, 1], hb: [8, -7, -1], by: -1.8, ff: [-3, -6, 0.3], fb: [5, -5, -0.1], eye: 'happy', mouth: 'big', hairUp: 3 },
                { hf: [-6, 5, 1], hb: [7, 5, -1], by: 2.2, ff: [-5, 0], fb: [6, 0] },
                { hf: [5, 1, -1], hb: [3, 1, -1], by: 0.6, ff: [-2, 0], fb: [6, -4, -0.3], lean: -1.4, eye: 'blink' },
                { hf: [6, -1, -1], hb: [10, -1, -1], by: 0, ff: [-3, 0], fb: [4, 0], lean: 1, mouth: 'open' }
            ][i];
            return { mouth: 'smile', sway: Math.sin(t * TAU) * 2.6, skirt: Math.cos(t * TAU) * 1.8, armFOver: P.hf[1] < 0, ...P };
        } },
        // 아빠의 흥: 냠냠, 어깨춤, 찌르기, 하트, 만세, 점프, 브이, 개다리
        groove: { n: 8, f: (t, id, i) => {
            const P = [
                { hf: [-7, 6, 1], hb: [5, -5, -1], by: 1.4, ff: [-4, 0], fb: [5, 0], lean: 0.6, eye: 'happy', mouth: 'o', armBOver: true },
                { hf: [-8, -4, 1], hb: [9, 6, -1], by: 0, ff: [-4, 0], fb: [6, 0], lean: -1.6, eye: 'happy', mouth: 'big' },
                { hf: [-6, 7, 1], hb: [10, -10, -1], by: 0.4, ff: [-7, 0, 0.1], fb: [7, 0], lean: 1.8, eye: 'n', mouth: 'open' },
                { hf: [6, -9, -1], hb: [2, -10, 1], by: 1.6, ff: [-5, 0], fb: [6, 0], lean: 0, eye: 'happy', mouth: 'smile', armBOver: true },
                { hf: [-9, -9, 1], hb: [10, -9, -1], by: 0, ff: [-5, 0], fb: [6, 0], lean: 0, eye: 'happy', mouth: 'big' },
                { hf: [-10, -8, 1], hb: [11, -8, -1], by: -2, ff: [-6, -8, 0.5], fb: [7, -8, -0.4], lean: 0, eye: 'happy', mouth: 'big' },
                { hf: [-7, 6, 1], hb: [9, -7, -1], by: 2.4, ff: [-7, 0], fb: [8, 0], lean: -1, eye: 'n', mouth: 'smile' },
                { hf: [-9, 3, 1], hb: [10, 3, -1], by: 3.4, ff: [-3, 0], fb: [4, 0], lean: 0, eye: 'happy', mouth: 'big' }
            ][i];
            return { armFOver: P.hf[1] < 0, sway: Math.sin(t * TAU) * 2, ...P };
        } },
        // 프라이팬으로 받기 / 계란프라이 자랑 / 냠냠
        pan: { n: 7, f: (t, id, i) => { const q = ACT.smash.f(t, id, i), a = [-150, -165, -140, -70, 8, 40, 60][i]; return { ...q, itemFront: (s, h) => ITEM.pan(s, h, a * D, 0) }; } },
        egg: { n: 2, f: (t, id, i) => ({ ff: [-4, 0], fb: [5, 0], by: i, hb: [9, 1.6 + i, -1], hf: [-4, 8, 1], armBOver: true, eye: 'happy', mouth: 'big', itemMid: (s, h) => ITEM.panFlat(s, h) }) },
        eat: { n: 4, f: (t, id, i) => ({ by: i % 2 ? 0.8 : 0, ff: [-4, 0], fb: [5, 0], hf: [-5, 7, 1], hb: [6, i % 2 ? -4 : -5, -1], armBOver: true, eye: 'happy', mouth: i % 2 ? 'o' : 'line', head: [0, i % 2] }) },
        // 엉덩이를 쑥 내민 서브 자세
        booty: { n: 4, f: (t, id, i) => ({ by: 2.6 + (i % 2), lean: 4.6, hipX: -4, ff: [-3, 0], fb: [4, 0], hf: [10, 4, -1], hb: [9, 5, -1], armFOver: true, eye: i < 2 ? 'blink' : 'happy', mouth: i < 2 ? 'line' : 'grit' }) },
        // 느긋하게 차 마시기
        tea: { n: 4, f: (t, id, i) => ({ by: 13, hipX: -3, ff: [9, 0, -0.1], fb: [12, -1, -0.1], hf: [5, i > 1 ? -3 : 2, -1], hb: [4, 5, -1], armFOver: true, eye: 'blink', mouth: i > 1 ? 'o' : 'smile', itemFront: (s, h) => ITEM.cup(s, h[0] + 3, h[1] - 1) }) },
        // 안경 찾아 더듬더듬
        grope: { n: 4, f: (t, id, i) => ({ by: 9, lean: 6.4, hipX: -5, ff: [-9, 0, 0.6], fb: [-4, 0, 0.5], hf: [9 + (i % 2) * 4, 13, 1], hb: [14 - (i % 2) * 4, 13, 1], head: [3, 4], eye: 'blink', mouth: i % 2 ? 'open' : 'o', glass: 'off' }) },
        // 두 손 모아 엉엉
        weep: { n: 4, f: (t, id, i) => ({ by: 1.4 + (i % 2) * 0.6, ff: [-3, 0], fb: [4, 0], hf: [5, -4, -1], hb: [4, -4, -1], armFOver: true, armBOver: true, head: [0, 1 + (i % 2)], eye: 'happy', mouth: 'big' }) },
        // 애교: 두 손을 볼에
        aegyo: { n: 4, f: (t, id, i) => { const k = i < 2 ? 1 : -1; return { by: 0.6 + (i % 2), lean: k * 2, ff: [-3, 0], fb: [k > 0 ? 7 : 4, k > 0 ? -6 : 0, k > 0 ? -0.6 : 0], hf: [-3, -7, 1], hb: [6, -7, -1], armFOver: true, armBOver: true, eye: 'happy', mouth: i % 2 ? 'smile' : 'big', sway: k * 2 }; } },
        // 배 잡고 데굴데굴 웃기
        laugh: { n: 4, f: (t, id, i) => ({ by: 1.6 + (i % 2) * 1.2, lean: -2 + (i % 2), ff: [-4, 0], fb: [5, 0], hf: [3, 6, -1], hb: [1, 6, 1], armFOver: true, head: [-1, -(i % 2)], eye: 'happy', mouth: 'big', hairUp: i % 2 }) },
        // 멍하니 풀이 죽음
        sad: { n: 2, f: (t, id, i) => ({ by: 1.4, lean: 1.4, head: [1, 2 + i], ff: [-3, 0], fb: [4, 0], hf: [0, 10], hb: [4, 10], eye: 'sad', mouth: 'sad' }) },
        // 라켓 스매시
        smash: { n: 7, f: (t, id, i) => {
            const A = [[-7, 0, -150], [-9, -4, -165], [-8, -7, -140], [4, -9, -70], [10, 1, 8], [9, 5, 40], [4, 7, 60]][i];
            const l = [-1, -2, -1.4, 1.6, 3, 2.6, 1.4][i];
            return { ff: i < 3 ? [-4, 0] : [-6, 0, 0.3], fb: i < 3 ? [3, -1.5] : [7, 0], lean: l, by: i === 2 ? -1 : i > 3 ? 1.4 : 0.4, hf: [A[0], A[1], A[1] < 0 ? 1 : -1], hb: i < 3 ? [8, 0, -1] : [-2, 5, 1], armFOver: true, eye: i > 2 ? 'angry' : 'n', mouth: i > 2 ? 'open' : 'line', sway: i < 3 ? 1.6 : -3, hairUp: i > 2 ? 1.6 : 0, skirt: i < 3 ? 0.6 : -1.6, itemFront: (s, h) => ITEM.paddle(s, h, A[2] * D, i > 3 ? 'pink' : 'purple') };
        } },
        ready: { n: 6, f: (t, id) => { const b = Math.sin(t * TAU); return { by: 1.4 + b * 0.5, ff: [-4.4, 0], fb: [5, 0], lean: 1.4, hf: [-2, 8 + b * 0.5, -1], hb: [10.6, 2 + b * 0.5, -1], sway: b * 0.6, itemMid: (s, h) => ITEM.paddle(s, h, -52 * D, 'purple') }; } },
        // 캐릭터별 공격
        attack: { n: 7, f: (t, id, i) => {
            if (id === 'choi') {
                const k = [0, 0, -2.4, -3, -2, -1, 0][i];
                return { ff: [-4, 0], fb: [5, 0], lean: 0.8 + k * 0.4, hf: [9 + k, 6.6, -1], hb: [7 + k, 7, -1], armFOver: true, eye: i > 1 && i < 5 ? 'happy' : 'n', mouth: 'open', sway: -k * 0.4, hairUp: -k * 0.4, itemFront: (s, h) => ITEM.watergun(s, h, (-4 + k * 2.4) * D) };
            }
            // 12시에서 3시까지만 휘두른다
            const ang = [-98, -102, -90, -52, -12, 0, 0][i], K = id === 'harin' ? 'holy' : WEAPON[id];
            const h2 = [[10, -4], [9.4, -5], [10, -4], [11, -1], [11.4, 2], [11.4, 3], [11, 3]][i];
            const l = [-1.4, -2, -1, 1.4, 3, 3, 2][i];
            return { ff: i < 3 ? [-4, 0] : [-6.4, 0, 0.35], fb: i < 3 ? [3, -1] : [7, 0], by: i === 1 ? 1 : i > 3 ? 1.6 : 0, lean: l, hf: [11, h2[1] + 5, -1], hb: [h2[0], h2[1], -1], eye: i > 1 ? 'angry' : 'n', mouth: i > 2 ? 'big' : 'grit', sway: i < 3 ? 1.8 : -3.4, hairUp: i > 2 ? 1.8 : 0, skirt: i < 3 ? 0.8 : -1.8, itemMid: (s, h) => ITEM[K](s, h, ang * D) };
        } },
        // 타이틀 시그니처
        sigBall: { n: 16, f: (t, id, i) => {
            const g = gait((i % 8) / 8, 6, 4), half = i % 8, face = i < 8 ? 'purple' : 'pink', hit = half < 1 ? -1.6 : half < 2 ? -0.8 : 0;
            const h = Math.sin((half / 8) * Math.PI) * 17;
            return { ff: g.ff, fb: g.fb, by: g.by, lean: 0.6, hf: [2 - Math.cos(g.a) * 4, 8], hb: [9.6, 4.6 + hit, -1], sway: -1 - Math.sin(g.a * 2) * 0.8, eye: half > 5 ? 'happy' : 'n', mouth: 'smile', head: [0, 0], itemMid: (s, q) => { ITEM.paddleFlat(s, [q[0] + 1, q[1]], face); ITEM.ballDot(s, q[0] + 13, q[1] - 6 - h); } };
        } },
        sigStudy: { n: 8, f: (t, id, i) => { const g = gait(t, 5, 3.4); return { ff: g.ff, fb: g.fb, by: g.by, lean: 0.2, hf: [7, 5.6, -1], hb: [9, 4.4, -1], armFOver: true, sway: -0.8 - Math.sin(g.a * 2) * 0.6, eye: i % 8 < 3 ? 'blink' : 'n', mouth: i % 2 ? 'open' : 'o', skirt: Math.sin(g.a * 2) * 0.8, itemMid: (s, h) => ITEM.book(s, h[0] + 2, h[1] - 1),
            itemFront: (s, h, hx, hy) => { const Y = ramp('#FFC83A'); s.limb(Y, hx - 11, hy + 3, 0.9, hx - 3, hy - 0.6, 0.9, { ao: 0.6 }); s.dot(PINK, 4, hx - 12, hy + 3); s.dot(INK, 1, hx - 2, hy - 1); } }; } },
        sigBear: { n: 8, f: t => { const g = gait(t, 6, 4); return { ff: g.ff, fb: g.fb, by: g.by, hf: [7, 6, -1], hb: [7, 5, -1], armFOver: true, sway: -1 - Math.sin(g.a * 2) * 0.6, mouth: 'smile', skirt: Math.sin(g.a * 2), itemMid: (s, h) => ITEM.bear(s, h[0] + 1.4, h[1] - 0.6, 0.12) }; } },
        mic: { n: 8, f: (t, id, i) => { const q = ACT.dance.f(t, id, i); return { ...q, hf: [7, -1.4, -1], armFOver: true, itemFront: (s, h) => ITEM.mic(s, h, -110 * D), mouth: i % 2 ? 'big' : 'open' }; } },
        medal: { n: 6, f: t => { const q = ACT.cheer.f(t); return { ...q, itemChest: (s, c) => ITEM.medal(s, c[0] + 1, c[1] + 7) }; } }
    };

    // 같은 인물의 다른 모습(변신). gfx-shark.js가 register로 등록하고, 게임과 장면은 id만 바꿔 쓴다
    const looks = {};
    function register(id, info, weapon, L) { CAST[id] = info; WEAPON[id] = weapon; looks[id] = L; }

    const cache = new Map();
    // frame(id, 동작, 프레임번호) -> 구워진 스프라이트. o: 자세 덮어쓰기, o.K: K배로 세밀하게
    function frame(id, act, i = 0, o) {
        if (looks[id]) return looks[id].frame(act, i, o);
        const A = ACT[act];
        i = ((Math.floor(i) % A.n) + A.n) % A.n;
        const key = id + act + i + (o ? JSON.stringify(o) : '');
        let c = cache.get(key);
        if (!c) {
            const p = { ...A.f(i / A.n, id, i), ...(o || {}) };
            if (cache.size > 900) cache.clear();
            cache.set(key, c = body(id, { W: 104, H: 104, OX: 46, OY: 96, ...p }).bake());
        }
        return c;
    }
    const frames = (act, id) => looks[id] ? looks[id].frames(act) : ACT[act].n;
    // 소품만 따로 굽기
    const propCache = new Map();
    function prop(kind, a = 0, extra) {
        const key = kind + a.toFixed(2) + (extra || '');
        let c = propCache.get(key);
        if (!c) {
            const s = new Sculpt(84, 84, 42, 42);
            if (kind === 'bear') ITEM.bear(s, 0, 0, a); else if (kind === 'book') ITEM.book(s, 0, 0); else if (kind === 'medal') ITEM.medal(s, 0, 0);
            else ITEM[kind](s, [0, 0], a, extra);
            propCache.set(key, c = s.bake());
        }
        return c;
    }

    // 다른 동작에 걷는 다리만 붙일 때 쓴다
    const legs = (act, i, id) => { if (looks[id]) return looks[id].legs(act, i); const p = ACT[act].f((i % 8) / 8, '', i); return { ff: p.ff, fb: p.fb }; };

    return { register, legs, CAST, WEAPON, ITEM, body, head, portrait, frame, frames, prop, joint, SKIN, WHITE, INK, GOLD };
})();
