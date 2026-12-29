// ============================================================
// gfx-world.js - 배경: 스테이지 20곳 + 컷씬 무대
//  층 구성: 하늘/벽(고정) → 원경(0.25배) → 중경(0.6배) → 바닥(1배, 원근 타일)
//  층 하나를 가로 반복되는 큰 도트 그림으로 구워 두고 스크롤만 한다.
// ============================================================
'use strict';

const World = (() => {
    const { ramp, Sculpt, clamp, lerp, makeCanvas, hash, bayer, mixHex, gradCanvas } = GFX;
    const WHITE = ramp('#F6F4FA', { contrast: 0.8 }), INK = ramp('#2A1A2E'), GOLD = ramp('#F6B72E');
    const mod = (a, n) => ((a % n) + n) % n;

    // ---------- 층 화가: 좌표 (x, y), y=0 이 바닥선이고 위가 음수 ----------
    // 배경은 옆으로 반복된다. 양 끝에 여백을 두고 그린 뒤, 넘친 부분을 반대쪽 끝에 이어 붙인다
    const EDGE = 64;
    function fold(src, w) {
        const out = new Sculpt(w, src.h, 0, src.oy); out.ramps = src.ramps;
        for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
            const i = y * src.w + x; if (src.rid[i] < 0) continue;
            const j = y * w + mod(x - src.ox, w); if (out.rid[j] >= 0 && out.stamp[j] > src.stamp[i]) continue;   // 나중에 그린 것이 앞
            out.rid[j] = src.rid[i]; out.lev[j] = src.lev[i]; out.glow[j] = src.glow[i]; out.stamp[j] = src.stamp[i];
        }
        return out;
    }
    class Layer {
        constructor(w, h) { this.w = w; this.h = h; this.s = new Sculpt(w + EDGE * 2, h, EDGE, h); this.post = []; }
        box(hex, x, y, w, h, o = {}) {
            const r = Array.isArray(hex) ? hex : ramp(hex), b = o.base === undefined ? 4 : o.base, k = o.flat ? 0 : 1, gr = o.grad === undefined ? 0.9 : o.grad;
            this.s._fill(r, x, y, x + w, y + h, (px, py) => {
                if (px < x || px > x + w || py < y || py > y + h) return null;
                let v = b + 0.4 - (py - y) / h * gr;
                if (k) { if (py < y + 1) v += 1.3; else if (py > y + h - 1) v -= 1.3; if (px < x + 1) v += 0.7; else if (px > x + w - 1) v -= 1.2; }
                return v;
            }, { ao: o.ao === undefined ? 0.7 : o.ao, tex: o.tex, edge: o.edge });
            return this;
        }
        wall(hex, tex, o = {}) { return this.box(hex, 0, -this.h, this.w, this.h, { flat: 1, ao: 0, grad: o.grad === undefined ? -0.7 : o.grad, tex, ...o }); }
        text(str, x, y, o) { this.post.push(g => Txt.draw(g, str, x, this.h + y, { align: 'center', ...o })); return this; }
        paint(f) { this.post.push(g => { g.save(); g.translate(0, this.h); f(g); g.restore(); }); return this; }
        bake(o) { const c = fold(this.s, this.w).bake({ dither: 0.5, ...o }); const g = c.getContext('2d'); this.post.forEach(f => f(g)); return c; }

        // ----- 가구와 소품 -----
        window(x, y, w, h, o = {}) {
            const fr = o.frame || '#F2F0F4', G = ramp(o.glass || '#8CCBF2', { contrast: 0.8 });
            this.box(fr, x - 2, y - 2, w + 4, h + 4); this.box(G, x, y, w, h, { flat: 1, grad: -1.4, tex: (px, py) => (mod(px + py - x, 26) < 5 ? 0.9 : 0) + (mod(px + py - x - 8, 26) < 2 ? 0.7 : 0) });
            if (o.cross !== 0) { this.box(fr, x + (w >> 1) - 1, y, 2, h, { ao: 0.6 }); if (h > 18) this.box(fr, x, y + (h >> 1) - 1, w, 2, { ao: 0.6 }); }
            if (o.sill !== 0) this.box(fr, x - 4, y + h + 2, w + 8, 3);
            return this;
        }
        shelf(x, y, w, h, rows, hex, fill) {
            this.box(hex, x, y, w, h); const rh = h / rows;
            for (let i = 0; i < rows; i++) {
                const ty = Math.round(y + i * rh) + 2, bh = Math.round(rh) - 4;
                this.box(mixHexRamp(hex, 0.45), x + 2, ty, w - 4, bh, { flat: 1, grad: -1, ao: 0, base: 3 });
                fill(x + 3, ty + bh, w - 6, bh, i);
            }
            return this;
        }
        books(x, y, w, h, seed) {
            const C = ['#D8484E', '#3F7FD0', '#E8B23A', '#4FA868', '#8C5AC8', '#E07A3A', '#3AA8A8', '#C8587E', '#5A5F88']; let cx = x, i = 0;
            while (cx < x + w - 3) {
                const r = hash(i, seed), bw = 3 + Math.floor(hash(i, seed, 1) * 3), bh = Math.round(h * (0.66 + r * 0.28));
                if (hash(i, seed, 4) < 0.07) { cx += 3; i++; continue; }
                const w1 = Math.min(bw, x + w - cx);
                this.box(C[Math.floor(hash(i, seed, 2) * C.length)], cx, y - bh, w1, bh, { ao: 0.3, grad: 0.6 });
                if (w1 > 3) { this.s.line(GOLD, 5, cx + 1, y - bh + 2, cx + w1 - 2, y - bh + 2); this.s.line(GOLD, 4, cx + 1, y - 3, cx + w1 - 2, y - 3); }
                cx += bw; i++;
            }
            return this;
        }
        goods(x, y, w, h, seed, kinds) {
            const P = ['#F0566A', '#4BA3F0', '#FFC83A', '#6CC860', '#B07AF0', '#FF9A4A', '#F28AC0', '#4CD0C8']; let cx = x + 1, i = 0;
            while (cx < x + w - 6) {
                const c = ramp(P[Math.floor(hash(i >> 1, seed, 2) * P.length)]), k = kinds[Math.floor(hash(i >> 1, seed, 3) * kinds.length)], bh = Math.min(h - 2, 9 + Math.floor(hash(i >> 1, seed, 5) * 5));
                if (k === 'box') { this.box(c, cx, y - bh, 7, bh, { ao: 0.4 }); this.box(WHITE, cx + 1, y - bh + 3, 5, 3, { flat: 1, ao: 0 }); cx += 8; }
                else if (k === 'can') { this.box(c, cx, y - bh + 2, 6, bh - 2, { ao: 0.4 }); this.s.line(WHITE, 5, cx, y - bh + 2, cx + 5, y - bh + 2); this.s.line(WHITE, 5, cx, y - 1, cx + 5, y - 1); cx += 7; }
                else if (k === 'jar') { this.s.ball(c, cx + 3.5, y - 4.5, 4, 4.6, { ao: 0.4 }); this.box('#F2EEF4', cx + 1, y - 11, 5, 3, { ao: 0.3 }); cx += 9; }
                else if (k === 'round') { this.s.ball(c, cx + 3.5, y - 3.6, 3.8, 3.7, { ao: 0.6 }); cx += 7; }
                else if (k === 'bread') { this.s.ball(ramp('#E09A4A'), cx + 5, y - 3.4, 5.6, 3.6, { ao: 0.6 }); this.s.tone(1.3, cx + 3, y - 6, cx + 4, y - 3); this.s.tone(1.3, cx + 6, y - 6, cx + 7, y - 3); cx += 12; }
                else if (k === 'loaf') { this.s.blob(ramp('#C87A34'), [[cx, y, 1], [cx, y - 6], [cx + 5, y - 10], [cx + 10, y - 6], [cx + 10, y, 1]], { inflate: 3, ao: 0.5 }); cx += 12; }
                else if (k === 'cake') { this.box('#FFF0E0', cx, y - 7, 11, 7, { ao: 0.5 }); this.box(c, cx, y - 9, 11, 3, { ao: 0.2 }); this.s.ball(ramp('#E8364A'), cx + 5.5, y - 10.4, 2, 2, { ao: 0.4 }); cx += 13; }
                else if (k === 'pencil') { for (let q = 0; q < 3; q++) { this.box(ramp(P[(i + q) % P.length]), cx + q * 3, y - bh, 2, bh, { ao: 0.2 }); this.s.dot(INK, 1, cx + q * 3, y - bh - 1); } cx += 10; }
                else if (k === 'flask') { this.s.blob(ramp('#DDEEF6', { contrast: 0.8 }), [[cx + 3, y - 12, 1], [cx + 7, y - 12, 1], [cx + 7, y - 8], [cx + 11, y - 1], [cx, y - 1], [cx + 3, y - 8]], { inflate: 2, ao: 0.4 }); this.s.blob(c, [[cx + 2.6, y - 6, 1], [cx + 7.6, y - 6, 1], [cx + 10, y - 1.4], [cx + 1, y - 1.4]], { inflate: 2, ao: 0 }); cx += 13; }
                i++; if (i > 200) break;
            }
            return this;
        }
        tree(x, h, hex = '#4FA04A', seed = 1) {
            const G = ramp(hex, { contrast: 1.15 }), T = ramp('#8A5A3C'), s = this.s;
            s.limb(T, x - 1, 1, h * 0.07 + 1.4, x, -h * 0.5, h * 0.05 + 1); s.limb(T, x, -h * 0.34, 1.4, x + h * 0.16, -h * 0.55, 1);
            const R = h * 0.25; for (const [dx, dy, k] of [[-0.24, -0.5, 0.8], [0.26, -0.52, 0.82], [-0.32, -0.68, 0.74], [0.32, -0.7, 0.76], [0, -0.6, 1], [-0.12, -0.84, 0.76], [0.14, -0.82, 0.74]]) s.ball(G, x + dx * h, dy * h, R * k * 1.1, R * k, { ao: 0.5, tex: leafTex });
            return this;
        }
        bush(x, w, hex = '#4C9A48', flower) {
            const G = ramp(hex, { contrast: 1.15 }), n = Math.max(2, Math.round(w / 9));
            for (let i = 0; i < n; i++) this.s.ball(G, x + (i + 0.5) / n * w, -5 - hash(i, x) * 3, w / n * 0.82, 7 + hash(i, x, 1) * 3, { ao: 0.5, tex: leafTex });
            if (flower) for (let i = 0; i < w / 6; i++) { const fx = x + hash(i, x, 5) * w, fy = -4 - hash(i, x, 6) * 9, F = ramp(flower); this.s.dot(F, 5, fx, fy); this.s.dot(F, 4, fx + 1, fy); this.s.dot(F, 3, fx, fy + 1); }
            return this;
        }
        plant(x, hex = '#D8704A') { const G = ramp('#4FA85A'), s = this.s; for (const [dx, dy, r] of [[-8, -26, -0.7], [8, -26, 0.7], [-4, -33, -0.3], [5, -33, 0.3], [0, -24, 0]]) s.ball(G, x + dx, dy, 3, 8.6, { rot: r, ao: 0.7 }); s.blob(ramp(hex), [[x - 8, -15, 1], [x + 8, -15, 1], [x + 6, 0, 1], [x - 6, 0, 1]], { inflate: 4 }); this.box(hex, x - 9, -17, 18, 4); return this; }
        lampPost(x, h, on) { const M = ramp('#4A5474'); this.box(M, x - 3, -5, 7, 5); this.box(M, x - 1, -h, 3, h - 4); this.box(M, x - 5, -h - 1, 11, 2); this.s.ball(ramp(on ? '#FFE48A' : '#E8EEF8'), x + 0.5, -h - 6, 5, 5.4, { lift: on ? 1.4 : 0 }); this.box(M, x - 3, -h - 13, 7, 2); return this; }
        bench(x) { const W = '#B4744A'; for (const k of [2, 27]) this.box('#4A5070', x + k, -9, 3, 9); for (let i = 0; i < 3; i++) this.box(W, x, -20 + i * 4, 32, 3); this.box(W, x - 1, -9, 34, 3); return this; }
        frame(x, y, w, h, kind) {
            this.box(GOLD, x - 3, y - 3, w + 6, h + 6, { edge: 0.6 }); this.box('#EFE6D6', x, y, w, h, { flat: 1 }); const s = this.s, cut = (a, b) => a > x && a < x + w && b > y && b < y + h, o = { ao: 0, cut };
            if (kind === 0) { this.box('#6A8EE0', x, y, w, h * 0.6, { flat: 1, grad: -1.6 }); s.ball(ramp('#FFD85A'), x + w * 0.72, y + h * 0.28, 4, 4, o); s.ball(ramp('#4F8A5A'), x + w * 0.3, y + h * 1.02, w * 0.5, h * 0.52, o); s.ball(ramp('#3A7058'), x + w * 0.85, y + h * 1.05, w * 0.42, h * 0.42, o); }
            else if (kind === 1) { this.box('#8A3A5A', x, y, w, h, { flat: 1 }); s.ball(ramp('#4A2C3A'), x + w / 2, y + h * 0.42, w * 0.25, h * 0.3, o); s.ball(ramp('#FFD3AE'), x + w / 2, y + h * 0.44, w * 0.18, h * 0.22, o); s.ball(ramp('#3A5A8A'), x + w / 2, y + h * 1.05, w * 0.4, h * 0.36, o); }
            else if (kind === 2) { ['#E8485A', '#FFC83A', '#4BA3F0', '#F6F4FA', '#2A2A3E'].forEach((c, i) => this.box(c, x + [0, w * 0.4, 0, w * 0.4, w * 0.75][i], y + [0, 0, h * 0.55, h * 0.35, h * 0.35][i], [w * 0.4, w * 0.6, w * 0.4, w * 0.35, w * 0.25][i], [h * 0.55, h * 0.35, h * 0.45, h * 0.65, h * 0.65][i], { flat: 1, ao: 0, edge: 2 })); }
            else { this.box('#24305E', x, y, w, h, { flat: 1 }); for (let i = 0; i < 5; i++) { const cx = x + 4 + hash(i, x) * (w - 8), cy = y + 4 + hash(i, x, 2) * h * 0.5; s.ball(GOLD, cx, cy, 2.4, 2.4, o); } s.ball(ramp('#2F5A4A'), x + w * 0.4, y + h * 1.05, w * 0.6, h * 0.36, o); }
            return this;
        }
        column(x, w, h, hex = '#E4DCD0') { this.s._fill(ramp(hex, { contrast: 0.9 }), x, -h, x + w, 0, (px, py) => px < x || px > x + w ? null : 2.3 + 3 * Math.sin(clamp((px - x) / w * 1.1 + 0.18, 0, 1) * Math.PI) - (mod(px - x, 5) < 1 ? 0.9 : 0), {}); this.box(hex, x - 3, -h, w + 6, 6); this.box(hex, x - 5, -h - 4, w + 10, 5); this.box(hex, x - 4, -6, w + 8, 6); return this; }
        desk(x, w = 26, hex = '#D09A5E') { this.box('#7A86A4', x + 2, -14, 2, 14); this.box('#7A86A4', x + w - 4, -14, 2, 14); this.box(hex, x, -17, w, 4); this.box(hex, x + 2, -13, w - 4, 4, { base: 2.6 }); return this; }
        counter(x, w, h, hex, top = '#F6F0E6') { this.box(hex, x, -h, w, h); for (let i = 0; i < w - 14; i += 20) this.box(hex, x + 4 + i, -h + 8, 15, h - 13, { base: 3.3, edge: 0.6 }); this.box(top, x - 3, -h - 3, w + 6, 5); return this; }

        // 건물. style: brick|plaster|glass|panel
        building(x, w, h, o) {
            const wall = ramp(o.wall, { contrast: o.contrast || 1 }), seed = o.seed || x, trim = o.trim || '#F4EDE2', s = this.s;
            const tex = o.style === 'brick' ? (px, py) => (mod(py, 5) === 0 ? -0.75 : mod(px + (Math.floor(py / 5) & 1) * 5, 10) === 0 ? -0.6 : hash(Math.floor((px + (Math.floor(py / 5) & 1) * 5) / 10), Math.floor(py / 5), seed) * 0.7 - 0.35)
                : o.style === 'panel' ? (px, py) => (mod(px - x, 16) === 0 || mod(py, 14) === 0 ? -0.8 : 0) : (px, py) => (hash(px >> 1, py >> 1, seed) < 0.04 ? -0.5 : 0);
            this.box(wall, x, -h, w, h, { tex, grad: 0.5 });
            const shop = o.shop ? 40 : 0, cw = o.win || 12, ch = o.winH || 14, gx = o.gapX || 9, gy = o.gapY || 12;
            const n = Math.floor((w - 8 + gx) / (cw + gx)), x0 = x + Math.round((w - (n * (cw + gx) - gx)) / 2);
            for (let yy = -h + 10; yy + ch < -shop - 10; yy += ch + gy) for (let i = 0; i < n; i++) {
                const wx = x0 + i * (cw + gx), on = o.lit !== undefined && hash(i, yy, seed) < o.lit;
                this.box(trim, wx - 1, yy - 1, cw + 2, ch + 2, { ao: 0.5 });
                this.box(ramp(on ? '#FFDF82' : o.glass || '#6FA6D8', { contrast: 0.9 }), wx, yy, cw, ch, { flat: 1, ao: 0, grad: on ? 0.4 : -1.6, base: on ? 5 : 3.6, tex: on ? null : (px, py) => mod(px + py, 15) < 3 ? 1 : 0 });
                if (o.cross !== 0) this.box(trim, wx + (cw >> 1), yy, 1, ch, { flat: 1, ao: 0 });
                if (o.balcony) { this.box(trim, wx - 3, yy + ch - 3, cw + 6, 2); for (let q = 0; q < cw + 6; q += 3) this.box(trim, wx - 3 + q, yy + ch - 1, 1, 5, { flat: 1, ao: 0 }); this.box(trim, wx - 3, yy + ch + 4, cw + 6, 2, { ao: 0.9 }); if (hash(i, yy, 9) < 0.3) s.ball(ramp('#5AAE5A'), wx + 2 + hash(i, yy, 3) * 8, yy + ch - 4, 3, 2.4); }
            }
            // 옥상
            if (o.roof === 'tile') { const R = ramp(o.roofHex || '#C8503E'); s.blob(R, [[x - 6, -h + 3, 1], [x + 6, -h - 17, 1], [x + w - 6, -h - 17, 1], [x + w + 6, -h + 3, 1]], { sharp: 1, inflate: 4, tex: (px, py) => mod(py, 5) === 0 ? -1.1 : mod(px + (Math.floor(py / 5) & 1) * 3, 6) === 0 ? -0.6 : 0 }); this.box(trim, x - 7, -h + 2, w + 14, 3); }
            else { this.box(o.cap || trim, x - 3, -h - 4, w + 6, 6); if (o.tank) { this.box('#8A94B0', x + w * 0.62, -h - 20, 15, 15); this.s.ball(ramp('#8A94B0'), x + w * 0.62 + 7.5, -h - 20, 8, 3); } if (o.ant) { this.box('#6A7290', x + w * 0.2, -h - 30, 2, 27); this.box('#6A7290', x + w * 0.2 - 5, -h - 24, 12, 1, { flat: 1 }); this.box('#6A7290', x + w * 0.2 - 3, -h - 19, 8, 1, { flat: 1 }); s.ball(ramp('#FF5A5A'), x + w * 0.2 + 1, -h - 31, 2, 2); } }
            if (o.shop) {
                const A = o.shop;
                this.box(trim, x, -42, w, 3); this.box(ramp('#7CC4EC', { contrast: 0.85 }), x + 6, -30, w - 34, 24, { base: 4, grad: -1.4, edge: 1.4, tex: (px, py) => mod(px + py, 30) < 6 ? 1 : 0 }); this.box(trim, x + 4, -6, w - 30, 6);
                const dx = x + w - 23; this.box(o.door || '#8A5232', dx, -31, 17, 31, { edge: 0.8 }); this.box('#BFE4F8', dx + 3, -28, 11, 14, { flat: 1, grad: -1.4 }); s.ball(GOLD, dx + 13, -11, 1.4);
                for (let i = 0; i * 8 < w + 4; i++) { const c = i % 2 ? '#FFF6EA' : A, ww = Math.min(8, w + 4 - i * 8); this.box(c, x - 2 + i * 8, -42, ww, 9, { ao: i % 2 ? 0.8 : 0.8 }); s.ball(ramp(c), x + 2 + i * 8, -33, 4, 2.6, { ao: 0.8, cut: (px, py) => py > -34 && px < x - 2 + i * 8 + ww }); }
            } else if (o.entry) { const dx = x + w / 2 - 11; this.box(trim, dx - 3, -34, 28, 34); this.box(o.door || '#6A4A3A', dx, -30, 22, 30, { edge: 0.7 }); this.box('#BFE4F8', dx + 2, -27, 8, 14, { flat: 1 }); this.box('#BFE4F8', dx + 12, -27, 8, 14, { flat: 1 }); this.box(trim, dx - 6, -38, 34, 5); }
            if (o.sign) { const tw = Txt.width(o.sign, 'b') + 16, sx = x + w / 2, sy = o.signY || (o.shop ? -62 : -h + 6); this.box(o.signHex || '#2A2444', sx - tw / 2 - 2, sy - 2, tw + 4, 21, { edge: 0 }); this.box(GOLD, sx - tw / 2 - 2, sy - 2, tw + 4, 2); this.box(GOLD, sx - tw / 2 - 2, sy + 17, tw + 4, 2, { ao: 0.4 }); this.text(o.sign, sx, sy + 2, { font: 'b', color: Txt.GOLD, line: '#3A1408' }); }
            return this;
        }
    }
    const leafTex = (x, y) => { const q = hash(x >> 1, y >> 1); return q < 0.16 ? -1.1 : q > 0.86 ? 0.95 : 0; };
    const mixCache = {};
    function mixHexRamp(hex, t) { const k = hex + t; if (mixCache[k]) return mixCache[k]; const c = GFX.mix(GFX.hexToRgb(hex), [24, 14, 40], t); return mixCache[k] = ramp('#' + c.map(v => v.toString(16).padStart(2, '0')).join('')); }

    // ---------- 바닥 ----------
    function bakeFloor(kind, W, H) {
        const o = FLOORS[kind], [c, g] = makeCanvas(W, H), im = g.createImageData(W, H), A = ramp(o.a, { contrast: 0.9 }), B = ramp(o.b || o.a, { contrast: 0.9 }), L = o.line ? ramp(o.line) : null;
        const rows = []; let y = 0, st = o.row || 11; while (y < H) { rows.push(y); y += st; st *= 1.13; } rows.push(H + 99);
        for (let py = 0; py < H; py++) {
            let ri = 0; while (rows[ri + 1] <= py) ri++;
            const top = py - rows[ri], d = py / H;
            for (let px = 0; px < W; px++) {
                const tw = o.tile || 32, sx = px + Math.round(py * (o.slant === undefined ? 0.55 : o.slant)) + (o.stagger && ri % 2 ? tw / 2 : 0), ti = Math.floor(sx / tw), tx = mod(sx, tw), tk = mod(ti, W / tw);
                let r = A, v = 3.5 + d * 1.0;
                if (py < 7) v -= (7 - py) * 0.2;                                // 벽 밑 그늘
                if (o.kind === 'check') { if ((ti + ri) & 1) r = B; if (top === 0) v -= 0.7; else if (top === 1) v += 0.5; if (tx === 0) v -= 0.6; v += hash(tk, ri) * 0.4 - 0.2; if (o.shine && mod(sx + py * 0.5, 96) < 16) v += 0.55; }
                else if (o.kind === 'wood') { if (hash(tk, ri, 3) > 0.55) r = B; v += hash(tk, ri) * 0.7 - 0.35; if (top === 0) v -= 1; else if (top === 1) v += 0.5; if (tx === 0) v -= 0.9; if (hash(Math.floor(px / 7), py, 2) < 0.12) v -= 0.5; if (o.shine && mod(px + py * 0.6, 128) < 18) v += 0.6; }
                else if (o.kind === 'grass') { const q = hash(px >> 1, py, 1); v += Math.sin(px / W * GFX_TAU * 3 + py * 0.18) * 0.35; if (q < 0.1) v += 1; else if (q > 0.9) v -= 0.9; if (o.path && py > H * 0.22 && py < H * 0.92) { r = B; v = 4 + d * 0.5 + (hash(px >> 1, py >> 1, 4) < 0.1 ? -0.9 : 0) + (hash(px >> 2, py >> 1, 6) > 0.93 ? 0.8 : 0); if (py < H * 0.22 + 2 + hash(px >> 2, 1) * 2) { r = A; v = 2.6; } if (py > H * 0.92 - 2 - hash(px >> 2, 2) * 2) { r = A; v = 5; } } }
                else if (o.kind === 'sand') { v += Math.sin(px / W * GFX_TAU * 5 + Math.sin(py * 0.24) * 2.6) * 0.45; const q = hash(px, py, 1); if (q < 0.045) v -= 1; else if (q > 0.96) v += 1;  }
                else if (o.kind === 'dirt') { const q = hash(px >> 1, py >> 1, 1); if (q < 0.07) v -= 0.9; else if (q > 0.95) v += 0.9; }
                if (L && o.lanes) for (const k of o.lanes) if (Math.abs(py - H * k) < 1.2) { r = L; v = 4.6; }
                if (L && o.arc) { const dx = mod(px - W / 2, W) > W / 2 ? mod(px - W / 2, W) - W : mod(px - W / 2, W), q = Math.hypot(dx / 58, (py - H * 0.5) / (H * 0.32)); if (Math.abs(q - 1) < 0.03) { r = L; v = 4.6; } if (Math.abs(dx + (py - H * 0.5) * -0.5) < 1.2) { r = L; v = 4.6; } }
                const q = r[clamp(Math.round(v + bayer(px, py) * 0.55), 0, 6)], k = (py * W + px) * 4;
                im.data[k] = q[0]; im.data[k + 1] = q[1]; im.data[k + 2] = q[2]; im.data[k + 3] = 255;
            }
        }
        g.putImageData(im, 0, 0);
        return c;
    }
    const GFX_TAU = Math.PI * 2;
    const FLOORS = {
        pave: { kind: 'check', a: '#CFC4B6', b: '#C2B6A9', tile: 32 }, wood: { kind: 'wood', a: '#D09A60', b: '#C08A52', tile: 64, stagger: 1, row: 7 }, darkwood: { kind: 'wood', a: '#9A5E42', b: '#8A5038', tile: 64, stagger: 1, row: 7, shine: 1 },
        pastel: { kind: 'check', a: '#FBE3EC', b: '#CDE8F6', tile: 32 }, slime: { kind: 'check', a: '#F2A8DC', b: '#C88CF0', tile: 32, shine: 1 }, slime2: { kind: 'check', a: '#6CD8C0', b: '#4AA8D0', tile: 32, shine: 1 }, slime3: { kind: 'check', a: '#F6BE5A', b: '#F08A5A', tile: 32, shine: 1 }, slime4: { kind: 'check', a: '#6A4AB8', b: '#3E2E86', tile: 32, shine: 1 },
        white: { kind: 'check', a: '#EEF2F6', b: '#DCE6EE', tile: 32, shine: 1 }, mint: { kind: 'check', a: '#E8F6F0', b: '#BFE6DA', tile: 32, shine: 1 }, marble: { kind: 'check', a: '#F0E8DE', b: '#8C5A62', tile: 32, shine: 1 }, stone: { kind: 'check', a: '#D8CEBE', b: '#C4B8A6', tile: 64, shine: 1 },
        deep: { kind: 'check', a: '#3E6CA8', b: '#345C96', tile: 32, shine: 1 }, terra: { kind: 'check', a: '#E8A878', b: '#D8905E', tile: 32 }, teal: { kind: 'check', a: '#D6E6E8', b: '#A8C8D0', tile: 32, shine: 1 },
        park: { kind: 'grass', a: '#6CB84E', b: '#E0C490', path: 1 }, grass: { kind: 'grass', a: '#64B04A' }, night: { kind: 'grass', a: '#3E6E58' }, sand: { kind: 'sand', a: '#F2D69A', b: '#F0A0A8' }, track: { kind: 'dirt', a: '#D8865A', line: '#FFF6EA', lanes: [0.2, 0.42, 0.66, 0.92] },
        court: { kind: 'wood', a: '#E0A862', b: '#D69C56', tile: 64, stagger: 1, row: 7, shine: 1, line: '#FFFFFF', arc: 1, lanes: [0.1] }, stage: { kind: 'wood', a: '#5A3E8A', b: '#4E3478', tile: 64, stagger: 1, row: 7, shine: 1 }, pink: { kind: 'wood', a: '#F6C8D4', b: '#F0B8C8', tile: 64, stagger: 1, row: 7, shine: 1 },
        asphalt: { kind: 'dirt', a: '#8A8898', line: '#FFF2C0', lanes: [] }, cloud: { kind: 'sand', a: '#D8CCF6', b: '#FFFFFF' }, moon: { kind: 'sand', a: '#B4BACE', b: '#8E96B4' }, seabed: { kind: 'sand', a: '#D8C68E', b: '#B49A6A' }, dusk: { kind: 'check', a: '#B08A8E', b: '#A47C84', tile: 32 }, arena: { kind: 'check', a: '#C8485A', b: '#BE3E52', tile: 64, shine: 1 }
    };

    // ---------- 구름 ----------
    const cloudCache = {};
    function cloud(i, hex = '#FFFFFF') {
        const k = i + hex; if (cloudCache[k]) return cloudCache[k];
        const r = GFX.rng(i + 3), w = 60 + r() * 50, s = new Sculpt(130, 46, 65, 36), C = ramp(hex, { contrast: 0.62 }), n = 0;
        const cut = (x, y) => y < 1, R = w * 0.17;
        s.ball(C, 0, -2, w * 0.5, 7, { ao: 0, flat: 0.5, cut });
        for (const [px, py, pr] of [[-0.3, -5, 0.8], [0.32, -4, 0.72], [-0.08 + r() * 0.06, -11, 1.15], [0.17, -8, 0.9]]) s.ball(C, px * w, py, R * pr, R * pr * 0.86, { ao: 0, flat: 0.45, lift: 0.3, cut });
        return cloudCache[k] = s.bake({ outline: false, dither: 0.7 });
    }

    // ---------- 스테이지 ----------
    // far/mid: 층 그리기 함수(L, 폭). sky: 그라데이션
    const city = (L, W, hexes, o = {}) => { let x = 0, i = 0; while (x < W - 20) { const w = 40 + Math.floor(hash(i, 1, o.seed || 0) * 34), h = (o.min || 44) + Math.floor(hash(i, 2, o.seed || 0) * (o.var || 46)); L.building(x, Math.min(w, W - x), h, { wall: hexes[i % hexes.length], style: 'panel', win: 6, winH: 7, gapX: 5, gapY: 6, cross: 0, seed: i + 1, tank: hash(i, 4) > 0.6, ant: hash(i, 5) > 0.7, lit: o.lit, glass: o.glass }); x += w + Math.floor(hash(i, 3) * 6); i++; } };
    const hills = (L, W, hex, h, n = 4) => { const G = ramp(hex); for (let i = 0; i < n; i++) for (const d of [0, -W, W]) L.s.ball(G, (i + 0.5) * W / n + d + hash(i, 8) * 30, 4, W / n * 0.8, h * (0.7 + hash(i, 9) * 0.4), { ao: 0.4, tex: leafTex }); };
    const DAY = [[0, '#4F9FE8'], [0.55, '#A5DAF8'], [1, '#E8F7FA']], CLEAR = { day: DAY };
    const wains = (L, W, hex, h) => { L.box(hex, 0, -h, W, h, { grad: 0.4, tex: (x, y) => mod(x, 18) === 0 ? -1 : mod(x, 18) === 1 ? 0.7 : 0 }); L.box(hex, 0, -h - 3, W, 4); L.box(hex, 0, -5, W, 5, { base: 3 }); };
    const stripes = (n, k = 0.35) => (x, y) => mod(Math.floor(x / n), 2) ? k : 0;
    const dots = (n, k = 0.8) => (x, y) => { const a = mod(x + (Math.floor(y / n) & 1) * n / 2, n) - n / 2, b = mod(y, n) - n / 2; return a * a + b * b < 5 ? k : 0; };

    function slimeCafe(pal) {
        return {
            wall: (L, W) => {
                L.wall(pal.wall, dots(22, 0.8)); const S = ramp(pal.slime, { contrast: 0.95 }), s = L.s, H = L.h;
                L.box(pal.trim, 0, -H, W, 9, { ao: 0 });
                for (let i = 0; i < W; i += 15) { const d = 8 + hash(i, 4, pal.seed) * 26; s.limb(S, i + 7, -H + 6, 7.6, i + 7, -H + 6 + d, 4.6, { ao: 0.8 }); s.ball(S, i + 7, -H + 8 + d, 5.4, 5.6, { ao: 0.6 }); s.tone(1.8, i + 4.4, -H + 10, i + 4.4, -H + 6 + d); }
                wains(L, W, pal.trim, 20);
                for (const x of [24, 214]) L.shelf(x, -78, 96, 42, 2, pal.wood, (a, b, w, h, i) => L.goods(a, b, w, h, i + x + pal.seed, ['jar', 'jar', 'cake']));
                L.window(142, -82, 48, 40, { glass: pal.glass }); L.window(332, -82, 48, 40, { glass: pal.glass });
                L.counter(20, 118, 26, pal.counter); for (const x of [36, 62, 88, 114]) { s.ball(ramp(['#7CE8A0', '#FF9AC8', '#FFD85A', '#8AC8FF'][(x / 26 | 0) % 4]), x, -35, 9, 8, { cut: (a, b) => b < -29 }); s.dot(INK, 0, x - 3, -35); s.dot(INK, 0, x + 2, -35); s.dot(WHITE, 6, x - 4, -39); s.dot(WHITE, 6, x - 3, -39); s.line(INK, 0, x - 1, -33, x, -33); }
                for (const x of [232, 296]) { L.box(pal.wood, x + 12, -18, 4, 18); s.ball(ramp(pal.table), x + 14, -19, 20, 4); L.goods(x + 6, -21, 18, 14, x, ['cake']); }
                L.plant(356, pal.counter);
            }
        };
    }
    const THEMES = {
        apartment: { sky: DAY, floor: 'pave', far: (L, W) => city(L, W, ['#B8C4DC', '#C8D0E4', '#AEBCD8']), farTint: ['#A8D8F4', 0.45], mid: (L, W) => {
            L.building(10, 92, 128, { wall: '#F0DCC0', trim: '#FFFFFF', win: 14, winH: 13, gapX: 14, gapY: 13, balcony: 1, tank: 1, seed: 2 }); L.building(150, 92, 142, { wall: '#E8B49A', trim: '#FFFFFF', win: 14, winH: 13, gapX: 14, gapY: 13, balcony: 1, ant: 1, seed: 5 }); L.building(292, 78, 118, { wall: '#CFE0D8', trim: '#FFFFFF', win: 14, winH: 13, gapX: 14, gapY: 13, balcony: 1, tank: 1, seed: 8 });
            L.tree(126, 62); L.tree(266, 70, '#6AAE46'); L.tree(388, 58, '#4FA04A'); L.bush(0, 44, '#4C9A48', '#FF9AC0'); L.bush(170, 60, '#58A24A', '#FFE36B'); L.bush(300, 60); L.lampPost(110, 50); L.bench(214); L.lampPost(284, 50);
        } },
        classroom: { floor: 'wood', wall: (L, W) => {
            L.wall('#F6E9C8'); wains(L, W, '#A9C98E', 22);
            L.box('#A86A40', 112, -98, 140, 62); L.box('#2F6B52', 116, -94, 132, 54, { grad: -0.5, tex: (x, y) => hash(x >> 2, y >> 1) < 0.06 ? 0.6 : 0 }); L.box('#A86A40', 122, -37, 120, 4); L.box('#FFFFFF', 140, -39, 9, 2); L.box('#FFC0D0', 154, -39, 8, 2);
            L.text('ABC', 150, -88, { font: 'l', color: '#F4FAF4' }); L.text('Apple', 210, -86, { font: 'r', color: '#FFE9A0' }); L.text('Hello!', 182, -62, { font: 'b', color: '#CDEEFF' }); L.s.ball(ramp('#E84A4A'), 230, -58, 6, 6, { ao: 0 }); L.s.line(ramp('#6CC24A'), 4, 230, -64, 233, -67);
            L.window(18, -98, 34, 46); L.window(62, -98, 34, 46); L.window(268, -98, 34, 46); L.window(312, -98, 34, 46);
            L.s.ball(WHITE, 368, -92, 11, 11); L.s.ball(ramp('#3A4468'), 368, -92, 12.4, 12.4, { under: 1 }); L.s.line(INK, 0, 368, -92, 368, -99); L.s.line(INK, 0, 368, -92, 373, -90);
            for (const x of [14, 62, 262, 310, 358]) { L.desk(x); L.books(x + 4, -17, 14, 10, x); }
        } },
        library: { floor: 'darkwood', wall: (L, W) => {
            L.wall('#7A4A3E', stripes(12)); L.box('#4E2C2A', 0, -L.h, W, 10);
            for (const x of [6, 104, 246]) L.shelf(x, -112, 90, 112, 5, '#8E5636', (a, b, w, h, i) => L.books(a, b, w, h, x + i * 7));
            L.window(208, -104, 26, 58, { frame: '#C89A5E', glass: '#FFE3A0' }); L.box('#A86A40', 200, -16, 42, 16); L.books(206, -16, 28, 13, 77); L.plant(352, '#4C6EA0'); L.window(346, -104, 26, 52, { frame: '#C89A5E', glass: '#FFE3A0' });
            for (const x of [194, 336, 378]) { L.box('#6A3E2C', x, -L.h, 3, 30); L.s.ball(ramp('#4FAE7A'), x + 1.5, -L.h + 33, 10, 7, { cut: (a, b) => b < -L.h + 35 }); L.s.ball(ramp('#FFE9A0'), x + 1.5, -L.h + 36, 4, 3, { lift: 1.5 }); }
            for (const k of [0, 14]) L.box('#C88A4E', 150 + k, -96, 2, 96); for (let y = -88; y < 0; y += 12) L.box('#C88A4E', 150, y, 16, 2);
        } },
        stationery: { floor: 'pastel', wall: (L, W) => {
            L.wall('#CFE9F8', dots(20, 0.8)); wains(L, W, '#FFB6CE', 18);
            for (const x of [8, 112, 292]) L.shelf(x, -88, 92, 74, 3, '#FFF2E4', (a, b, w, h, i) => L.goods(a, b, w, h, x + i, ['pencil', 'box', 'jar', 'pencil']));
            const Y = ramp('#FFC83A'); L.box(Y, 222, -104, 16, 84, { tex: (x) => x === 227 || x === 233 ? -0.8 : 0 }); L.s.blob(ramp('#F4D2A8'), [[222, -104, 1], [238, -104, 1], [230, -122, 1]], { inflate: 3 }); L.s.ball(INK, 230, -118, 2.4, 3.4); L.box('#B8C0D4', 221, -28, 18, 6); L.box('#FF8FB0', 221, -22, 18, 22);
            L.box('#4BA3F0', 246, -66, 36, 48); L.box('#FFFFFF', 250, -60, 28, 12, { flat: 1 }); for (let i = 0; i < 9; i++) L.box('#E8ECF4', 244, -64 + i * 5, 4, 2); L.text('NOTE', 264, -60, { font: 'b', color: '#2A4A8A' });
            L.counter(118, 80, 20, '#8FD8C8'); L.goods(124, -23, 68, 14, 4, ['pencil', 'jar']);
        } },
        supermarket: { floor: 'white', wall: (L, W) => {
            L.wall('#F2F6F2', (x, y) => mod(y, 16) === 0 ? -0.5 : 0); L.box('#E8485A', 0, -L.h, W, 16); L.box('#FFD23E', 0, -L.h + 16, W, 4);
            for (const x of [6, 116]) L.shelf(x, -84, 102, 84, 4, '#8FA4C8', (a, b, w, h, i) => L.goods(a, b, w, h, x + i, ['box', 'can', 'can', 'box']));
            L.box('#D8E6F2', 228, -92, 74, 92); for (const k of [0, 36]) { L.box('#9ADCF6', 232 + k, -86, 31, 74, { base: 4.6, grad: -0.8, edge: 1 }); for (let i = 0; i < 3; i++) L.goods(234 + k, -62 + i * 24, 27, 18, i + k, ['can', 'jar']); }
            for (const x of [310, 350]) { L.box('#B07A46', x, -20, 36, 20, { tex: (a, b) => mod(b, 7) === 0 ? -1 : 0 }); for (let i = 0; i < 9; i++) L.s.ball(ramp(x === 310 ? '#F0483E' : '#FF9A2E'), x + 5 + (i % 5) * 6.6, -22 - (i > 4 ? 6 : 0), 4, 4); }
            for (const [t, x, c] of [['FRUIT', 348, '#4FAE5A'], ['MILK', 265, '#4BA3F0'], ['SNACK', 60, '#F0793A'], ['CEREAL', 168, '#B05AE0']]) { L.box(c, x - 28, -114, 56, 18); L.text(t, x, -112, { font: 'b', color: '#FFFFFF' }); }
        } },
        park: { sky: DAY, floor: 'park', far: (L, W) => { hills(L, W, '#8CC8A0', 54, 4); hills(L, W, '#78BC82', 34, 5); }, farTint: ['#BFE6F4', 0.35], mid: (L, W) => {
            L.tree(28, 96); L.tree(96, 78, '#6AAE46'); L.tree(330, 104, '#4FA04A'); L.tree(392, 82, '#7CB84A');
            const S = ramp('#D6D8E4'); L.s.ball(S, 212, -6, 44, 9); L.box(S, 208, -40, 8, 34); L.s.ball(S, 212, -38, 20, 5); L.s.ball(ramp('#7CD0F6'), 212, -9, 38, 5, { ao: 0 }); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) L.s.ball(ramp('#C8F0FF'), 212 + k * (3 + i * 4.6), -56 + i * i * 1.9, 2.4, 3.4, { ao: 0 }); L.s.ball(ramp('#E8FAFF'), 212, -58, 3, 4);
            L.bench(120); L.bench(270); L.lampPost(160, 58); L.lampPost(312, 58); L.bush(48, 40, '#58A24A', '#FF8FB0'); L.bush(236, 30, '#58A24A', '#FFE36B'); L.bush(350, 34, '#4C9A48', '#FFFFFF');
        } },
        hospital: { floor: 'mint', wall: (L, W) => {
            L.wall('#EDF6F4'); L.box('#7CCFBE', 0, -40, W, 5); wains(L, W, '#D2EAE4', 16);
            L.box('#FFFFFF', 170, -112, 54, 40); L.box('#E8485A', 191, -107, 12, 30, { flat: 1 }); L.box('#E8485A', 182, -98, 30, 12, { flat: 1, ao: 0 });
            for (const x of [18, 252]) { L.box('#C8D4E0', x, -104, 100, 3); L.box('#A8DCF0', x + 2, -101, 24, 84, { tex: stripes(4, 0.9), grad: 0.4 }); L.box('#B8C4D4', x + 34, -12, 3, 12); L.box('#B8C4D4', x + 88, -12, 3, 12); L.box('#FFFFFF', x + 32, -24, 62, 12); L.box('#7CCFBE', x + 52, -26, 42, 13); L.s.ball(WHITE, x + 42, -27, 9, 5); L.box('#B8C4D4', x + 28, -36, 4, 30); L.box('#46507A', x + 62, -78, 34, 25); L.box('#1E3A3E', x + 65, -75, 28, 19, { flat: 1 }); const G = ramp('#6CF0A0'); L.s.line(G, 5, x + 66, -66, x + 73, -66); L.s.line(G, 6, x + 73, -66, x + 76, -72); L.s.line(G, 6, x + 76, -72, x + 80, -60); L.s.line(G, 5, x + 80, -60, x + 83, -66); L.s.line(G, 5, x + 83, -66, x + 92, -66); }
            L.window(130, -104, 32, 44, { glass: '#A8DCF8' }); L.window(362, -104, 30, 44, { glass: '#A8DCF8' }); L.plant(150, '#F2F2F6'); L.plant(238, '#F2F2F6'); L.shelf(176, -56, 44, 56, 3, '#DCE6EE', (a, b, w, h, i) => L.goods(a, b, w, h, i + 40, ['jar', 'can', 'box']));
        } },
        artmuseum: { floor: 'marble', wall: (L, W) => {
            L.wall('#A83E54', (x, y) => { const a = mod(x, 24) - 12, b = mod(y + (Math.floor(x / 24) & 1) * 12, 24) - 12; return Math.abs(Math.abs(a) + Math.abs(b) - 6) < 0.8 ? 0.6 : 0; }); L.box('#F0E2C8', 0, -L.h, W, 12); L.box(GOLD, 0, -L.h + 12, W, 3); wains(L, W, '#6E2A3C', 20);
            L.frame(24, -100, 56, 44, 0); L.frame(98, -104, 36, 50, 1); L.frame(196, -98, 50, 42, 2); L.frame(264, -104, 60, 50, 3); L.frame(344, -98, 36, 42, 1);
            for (const x of [150, 334]) { L.box('#E8E0D4', x, -28, 28, 28); L.box('#F2ECE2', x - 3, -31, 34, 5); const S = ramp('#F2EEE8', { contrast: 0.85 }); L.s.ball(S, x + 14, -40, 10, 8); L.s.limb(S, x + 14, -48, 3, x + 14, -52, 3); L.s.ball(S, x + 14, -58, 7, 8); L.s.ball(S, x + 14, -64, 7.6, 4); }
            for (const x of [60, 84, 236, 260]) { L.box(GOLD, x, -18, 3, 18); L.s.ball(GOLD, x + 1.5, -19, 2.6); } const R = ramp('#D8344A'); for (const x of [61, 237]) { L.s.limb(R, x, -16, 1.2, x + 12, -11, 1.4); L.s.limb(R, x + 12, -11, 1.4, x + 24, -16, 1.2); }
        } },
        aquarium: { floor: 'deep', wall: (L, W) => {
            L.wall('#1E3A6E'); for (const x of [10, 208]) {
                L.box('#4A6CA8', x - 5, -L.h + 14, 186, L.h - 32); const Q = ramp('#2E9AD8', { contrast: 1.1 }); L.box(Q, x, -L.h + 19, 176, L.h - 42, { flat: 1, grad: 2.4, base: 4.6, tex: (a, b) => mod(a + b * 0.6, 58) < 13 && b < -46 ? 0.9 : 0 });
                const s = L.s, base = -24; for (let i = 0; i < 7; i++) { const c = ['#FF6A8A', '#FF9A4A', '#B46AF0', '#FFD25A'][i % 4], cx = x + 12 + i * 25; if (i % 2) { for (const k of [-1, 0, 1]) { s.limb(ramp(c), cx, base, 2, cx + k * 7, base - 17 - (k ? 0 : 6), 2.2); s.ball(ramp(c), cx + k * 7, base - 18 - (k ? 0 : 6), 3, 3); } } else { const G = ramp('#4FC07A'); for (let j = 0; j < 5; j++) s.ball(G, cx + Math.sin(j * 1.2) * 3, base - 3 - j * 7, 2.4, 5, { rot: Math.sin(j) * 0.4 }); } s.ball(ramp('#8A8AA8'), cx + 11, base, 8, 5, { cut: (a, b) => b < base + 2 }); }
                L.box('#F0D8A0', x, base, 176, 3, { ao: 0 });
                const fish = (fx, fy, k, c, f) => { const F = ramp(c); s.blob(F, [[fx + f * 7 * k, fy, 1], [fx + f * 13 * k, fy - 5 * k, 1], [fx + f * 11 * k, fy], [fx + f * 13 * k, fy + 5 * k, 1]], { inflate: 2 }); s.ball(F, fx, fy, 9 * k, 5.6 * k); s.blob(F, [[fx - 2 * k, fy - 4 * k, 1], [fx + 3 * k, fy - 9 * k, 1], [fx + 4 * k, fy - 4 * k, 1]], { inflate: 2 }); s.tone(1.6, fx - k, fy - 4 * k, fx - k, fy + 4 * k); s.ball(WHITE, fx - f * 5 * k, fy - k, 1.9 * k, 2 * k); s.dot(INK, 0, fx - f * 5.6 * k, fy - k); };
                fish(x + 40, -96, 1, '#FF8A3A', 1); fish(x + 86, -72, 1.5, '#FFD23E', -1); fish(x + 138, -102, 0.8, '#FF6A9A', 1); fish(x + 150, -64, 1.1, '#6AE0D0', 1);
                for (let i = 0; i < 9; i++) s.ball(ramp('#D8F6FF'), x + 14 + hash(i, x) * 150, -44 - hash(i, x, 2) * 60, 1.8, 1.8, { ao: 0, lift: 1 });
            }
            L.box('#16294E', 0, -14, W, 14);
        } },
        bakery: { floor: 'terra', wall: (L, W) => {
            L.wall('#FFE4BE', stripes(14, 0.5)); wains(L, W, '#C8845A', 20);
            for (let i = 0; i * 12 < W; i++) { L.box(i % 2 ? '#FFF6EA' : '#E8604A', i * 12, -L.h, 12, 14, { ao: 0.6 }); L.s.ball(ramp(i % 2 ? '#FFF6EA' : '#E8604A'), i * 12 + 6, -L.h + 13, 6, 4, { ao: 0.6 }); }
            for (const x of [10, 256]) L.shelf(x, -92, 104, 58, 3, '#A8683E', (a, b, w, h, i) => L.goods(a, b, w, h, x + i, ['bread', 'loaf', 'bread']));
            L.box('#B8584A', 132, -104, 104, 104, { tex: (px, py) => mod(py, 7) === 0 ? -0.8 : mod(px + (Math.floor(py / 7) & 1) * 7, 14) === 0 ? -0.7 : 0 }); L.s.ball(ramp('#4A2A2E'), 184, -46, 36, 32, { cut: (a, b) => b < -30, ao: 0.8 }); L.s.ball(ramp('#FF8A2A'), 184, -32, 25, 14, { cut: (a, b) => b < -30, ao: 0, lift: 1 }); L.s.ball(ramp('#FFE05A'), 184, -31, 13, 9, { cut: (a, b) => b < -30, ao: 0, lift: 1.5 }); L.box('#8A3E36', 142, -30, 84, 6);
            L.counter(24, 88, 24, '#E8A060', '#FFF4E0'); L.goods(30, -27, 76, 14, 5, ['cake', 'cake', 'bread']); L.counter(268, 88, 24, '#E8A060', '#FFF4E0'); L.goods(274, -27, 76, 14, 9, ['loaf', 'cake', 'bread']);
            L.box('#5A3A2E', 366, -86, 26, 40); L.text('빵', 379, -82, { font: 'b', color: '#FFE9B0' }); L.text('BREAD', 184, -98, { font: 'b', color: Txt.GOLD, line: '#4A1A10' });
        } },
        bookstore: { floor: 'wood', wall: (L, W) => {
            L.wall('#E8F0DC', dots(26, 0.5)); L.box('#3E7A6A', 0, -L.h, W, 14); wains(L, W, '#7ABCA4', 16);
            for (const x of [8, 304]) L.shelf(x, -98, 82, 98, 4, '#D8A468', (a, b, w, h, i) => L.books(a, b, w, h, x + i * 3)); L.shelf(106, -58, 84, 58, 2, '#D8A468', (a, b, w, h, i) => L.books(a, b, w, h, 50 + i));
            L.frame(114, -102, 28, 34, 0); L.frame(156, -102, 28, 34, 3); L.window(210, -100, 74, 46, { frame: '#D8A468' });
            L.box('#C88A4E', 208, -22, 78, 22); for (let i = 0; i < 6; i++) { L.box(['#E8485A', '#4BA3F0', '#FFC83A'][i % 3], 212 + i * 12, -26 - (i % 3) * 3, 10, 4 + (i % 3) * 3, { tex: (a, b) => mod(b, 3) === 0 ? -1 : 0 }); }
            L.box('#E8485A', 224, -50, 44, 17); L.box('#A8683E', 244, -33, 3, 6); L.text('BEST', 246, -48, { font: 'b', color: '#FFFFFF' });
        } },
        field: { sky: DAY, floor: 'track', far: (L, W) => hills(L, W, '#7CBC8A', 46, 5), farTint: ['#BFE6F4', 0.3], mid: (L, W) => {
            L.building(70, 210, 88, { wall: '#F2D8B0', trim: '#FFFFFF', win: 16, winH: 15, gapX: 9, gapY: 11, entry: 1, seed: 3 }); L.box('#C8503E', 146, -118, 58, 30); L.box('#FFFFFF', 163, -114, 24, 22, { flat: 1 }); L.s.line(INK, 0, 175, -103, 175, -110); L.s.line(INK, 0, 175, -103, 180, -101); L.box('#C8503E', 142, -122, 66, 5);
            L.tree(28, 74); L.tree(310, 80, '#6AAE46'); L.tree(384, 70); L.bush(286, 40); L.box('#D8DEEA', 48, -108, 3, 108); L.box('#FFFFFF', 22, -106, 26, 17, { grad: 0.2 }); L.s.ball(ramp('#E8485A'), 35, -98, 4.4, 4.4, { ao: 0, cut: (a, b) => b < -98 }); L.s.ball(ramp('#3F6FD0'), 35, -98, 4.4, 4.4, { ao: 0, cut: (a, b) => b >= -98 });
            L.box('#FFFFFF', 316, -40, 3, 40); L.box('#FFFFFF', 372, -40, 3, 40); L.box('#FFFFFF', 316, -42, 59, 3);
        } },
        sciencelab: { floor: 'teal', wall: (L, W) => {
            L.wall('#D4EAEC', (x, y) => mod(x, 24) === 0 || mod(y, 18) === 0 ? -0.5 : 0); wains(L, W, '#6FA6B4', 16);
            L.box('#FFFFFF', 128, -110, 116, 60); const C = ['#FF8A8A', '#FFC86A', '#8AD8A0', '#8AC0FF', '#C8A0FF']; for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) if (r > 1 || c < 2 || c > 7) L.box(C[(c * 5 / 12) | 0], 133 + c * 9, -105 + r * 10, 8, 9, { ao: 0 });
            for (const x of [8, 262]) L.shelf(x, -100, 104, 60, 3, '#8AA8C0', (a, b, w, h, i) => L.goods(a, b, w, h, x + i, ['flask', 'jar', 'flask']));
            for (const x of [12, 136, 268]) { L.counter(x, 96, 24, '#4E7C94', '#2F4458'); L.goods(x + 8, -27, 50, 16, x + 3, ['flask']); L.box('#3A4468', x + 72, -44, 4, 18); L.s.limb(ramp('#3A4468'), x + 74, -44, 2.6, x + 82, -36, 2.6); L.box('#3A4468', x + 68, -29, 18, 3); }
            const B = ramp('#F4F0E2'); L.s.ball(B, 382, -88, 7, 8); L.s.dot(INK, 0, 379, -88); L.s.dot(INK, 0, 380, -88); L.s.dot(INK, 0, 384, -88); L.s.dot(INK, 0, 385, -88); L.s.line(INK, 1, 380, -83, 384, -83); L.s.limb(B, 382, -78, 1.4, 382, -44, 1.6); for (let i = 0; i < 4; i++) L.s.limb(B, 375 + i, -72 + i * 6, 1.3, 389 - i, -72 + i * 6, 1.3); L.s.limb(B, 376, -42, 2, 388, -42, 2); for (const k of [-1, 1]) { L.s.limb(B, 382 + k * 4, -40, 1.6, 382 + k * 4, -4, 1.4); L.s.limb(B, 382 + k * 8, -72, 1.4, 382 + k * 11, -46, 1.2); }
        } },
        gym: { floor: 'court', wall: (L, W) => {
            L.wall('#E8C48A', (x, y) => mod(x, 10) === 0 ? -0.7 : hash(Math.floor(x / 10), y >> 3) * 0.4 - 0.2); L.box('#C8503E', 0, -34, W, 34, { tex: (x) => mod(x, 26) === 0 ? -1 : 0 }); L.box('#FFFFFF', 0, -36, W, 3);
            for (const x of [20, 214, 330]) L.window(x, -118, 56, 26, { frame: '#F6EEDC' });
            L.box('#6A7290', 142, -60, 4, 60); L.box('#FFFFFF', 112, -112, 62, 42); L.box('#E8485A', 131, -98, 24, 18, { flat: 1 }); L.box('#FFFFFF', 133, -96, 20, 14, { flat: 1, ao: 0 }); L.box('#FF7A2A', 130, -76, 27, 3); for (let i = 0; i < 6; i++) { L.s.line(WHITE, 5, 131 + i * 5, -73, 134 + i * 3.8, -60); L.s.line(WHITE, 4, 156 - i * 5, -73, 152 - i * 3.8, -60); }
            for (const [c, x] of [['#3F6FD0', 296], ['#4FAE5A', 90]]) { L.s.blob(ramp(c), [[x - 13, -122, 1], [x + 13, -122, 1], [x + 13, -88, 1], [x, -80, 1], [x - 13, -88, 1]], { sharp: 1, inflate: 2 }); Mobs.star(L.s, GOLD, x, -104, 8); }
            for (let i = 0; i < 5; i++) L.s.ball(ramp('#F0883A'), 222 + i * 13, -8, 7, 7, { tex: (x, y) => mod(x - 222 - i * 13, 14) === 0 || y === -8 ? -1.6 : 0 }); L.box('#8A94B0', 214, -4, 68, 4); L.box('#4BA3F0', 312, -16, 66, 16, { tex: (x, y) => mod(y, 8) === 0 ? -1 : 0 });
        } },
        museum: { floor: 'stone', wall: (L, W) => {
            L.wall('#D8C8A8', (x, y) => mod(y, 20) === 0 || mod(x + (Math.floor(y / 20) & 1) * 20, 40) === 0 ? -0.6 : 0); L.box('#A88A60', 0, -L.h, W, 12); wains(L, W, '#A88A60', 12);
            for (const x of [2, 200, 372]) L.column(x, 20, 118);
            // 공룡 뼈
            const B = ramp('#FFF6DC', { contrast: 0.95 }), s = L.s; L.box('#8A6A4A', 36, -12, 156, 12); s.limb(B, 44, -60, 1.4, 86, -46, 3); s.limb(B, 86, -46, 3.4, 128, -50, 3.4); s.limb(B, 128, -50, 3.2, 150, -78, 2.6); for (let i = 0; i < 7; i++) { s.limb(B, 90 + i * 6, -46, 1.4, 88 + i * 6, -28 + Math.abs(i - 3) * 1.6, 1); } for (const [x, k] of [[92, 1], [122, 1]]) { s.limb(B, x, -40, 2.6, x + 5 * k, -26, 2); s.limb(B, x + 5 * k, -26, 2, x + 1, -13, 2); s.limb(B, x + 1, -13, 1.8, x + 9, -13, 1.4); }
            s.blob(B, [[144, -92], [158, -97], [178, -90], [184, -82], [178, -78], [160, -76], [146, -80]], { inflate: 5 }); s.ball(INK, 157, -88, 3.4, 3.4, { ao: 0 }); for (let i = 0; i < 6; i++) s.blob(WHITE, [[162 + i * 3.4, -78, 1], [165 + i * 3.4, -78, 1], [163.6 + i * 3.4, -73.6, 1]], { inflate: 1 }); s.limb(B, 158, -74, 2, 176, -70, 1.6);
            for (const [x, c] of [[236, '#4C7FC0'], [282, '#C85A3E'], [328, '#4FA070']]) { L.box('#8A6A4A', x, -30, 28, 30); L.box('#A88460', x - 2, -33, 32, 5); const V = ramp(c); s.blob(V, [[x + 9, -62, 1], [x + 19, -62, 1], [x + 18, -56], [x + 24, -48], [x + 19, -35], [x + 9, -35], [x + 4, -48], [x + 10, -56]], { inflate: 6 }); s.line(GOLD, 5, x + 5, -50, x + 23, -50, { on: 1 }); s.line(GOLD, 4, x + 6, -45, x + 22, -45, { on: 1 }); }
            L.frame(246, -110, 84, 34, 0);
        } },
        beach: { sky: [[0, '#3E9CE8'], [0.5, '#8ED8F6'], [1, '#FFF0D8']], floor: 'sand', sea: 1, mid: (L, W) => {
            const palm = (x, h, k) => { const T = ramp('#B4804E'), G = ramp('#3FAE5E', { contrast: 1.15 }), s = L.s; let px = x, py = 0; for (let i = 1; i <= 8; i++) { const t = i / 8, nx = x + k * Math.sin(t * 1.5) * 18, ny = -h * t; s.limb(T, px, py, 4.2 - t * 1.6, nx, ny, 4 - t * 1.6, { ao: 0.7 }); px = nx; py = ny; } for (const a of [-2.7, -2.1, -0.4, -1.1, 0.2, 3.1]) { const ex = px + Math.cos(a) * 27, ey = py + Math.sin(a) * 13 + 7; s.blob(G, [[px, py - 2], [(px + ex) / 2, (py + ey) / 2 - 9], [ex, ey, 1], [(px + ex) / 2, (py + ey) / 2 - 2], [px, py + 3]], { inflate: 3, ao: 0.5 }); } s.ball(ramp('#8A5232'), px - 3, py + 3, 3.4, 3.4); s.ball(ramp('#8A5232'), px + 3, py + 4, 3.4, 3.4); };
            palm(40, 88, 1); palm(300, 98, -1); palm(376, 78, 1);
            const s = L.s, um = (x, c) => { s.limb(ramp('#F2EEE4'), x, 0, 1.4, x + 4, -52, 1.4); for (let i = -3; i <= 3; i++) s.ball(ramp(i % 2 ? '#FFFFFF' : c), x + 4 + i * 7.4, -44, 7.6, 14, { cut: (a, b) => b < -43 + Math.abs(i) * 0.4 && Math.hypot((a - x - 4) / 28, (b + 42) / 17) < 1, ao: 0.4 }); s.ball(ramp(c), x + 4, -60, 2, 2); }; um(130, '#F0483E'); um(228, '#3F8FE8');
            L.box('#FFE36B', 150, -7, 34, 7, { tex: stripes(6, -1) }); s.ball(ramp('#F0483E'), 262, -8, 8, 8, { ao: 0.5 }); s.tone(2, 258, -13, 258, -4); s.tone(2, 266, -13, 266, -4);
            const K = ramp('#EFC47E'); L.box(K, 188, -16, 32, 16); for (const x of [186, 200, 214]) { L.box(K, x, -26, 8, 26); for (let i = 0; i < 3; i++) L.box(K, x + i * 3, -28, 2, 3); } L.s.line(ramp('#E8485A'), 4, 204, -28, 204, -36); L.box('#E8485A', 205, -36, 6, 4);
        } },
        slimecafe5: { floor: 'slime', ...slimeCafe({ seed: 1, wall: '#FFD0E8', trim: '#F08CC4', slime: '#7CE8A0', glass: '#A8E0FF', wood: '#FFF2F8', counter: '#C88CF0', table: '#FFFFFF' }) },
        slimecafe10: { floor: 'slime2', ...slimeCafe({ seed: 2, wall: '#BFF0E4', trim: '#4CC0B0', slime: '#B884F8', glass: '#FFE0A0', wood: '#F2FFFA', counter: '#4A9AD8', table: '#FFFFFF' }) },
        slimecafe15: { floor: 'slime3', ...slimeCafe({ seed: 3, wall: '#FFE8B0', trim: '#F0924A', slime: '#FF7AA0', glass: '#FFB88A', wood: '#FFF8E6', counter: '#E0604A', table: '#FFFFFF' }) },
        slimecafe20: { floor: 'slime4', ...slimeCafe({ seed: 4, wall: '#3A2A70', trim: '#7A4AC8', slime: '#4AE0F0', glass: '#FF6AB8', wood: '#5A44A0', counter: '#C83A8A', table: '#8A6AE0' }) }
    };
    const STAGES = [null, ['아파트', 'apartment', 8], ['학교 교실', 'classroom', 8], ['도서관', 'library', 9], ['문구점', 'stationery', 9], ['슬라임 카페', 'slimecafe5', 10], ['마트', 'supermarket', 10], ['공원', 'park', 11], ['병원', 'hospital', 11], ['미술관', 'artmuseum', 12], ['슬라임 카페', 'slimecafe10', 12], ['수족관', 'aquarium', 13], ['빵집', 'bakery', 13], ['서점', 'bookstore', 13], ['운동장', 'field', 13], ['슬라임 카페', 'slimecafe15', 13], ['과학실', 'sciencelab', 13], ['체육관', 'gym', 13], ['박물관', 'museum', 13], ['해변', 'beach', 13], ['슬라임 카페', 'slimecafe20', 13]];

    // ---------- 컷씬 무대 ----------
    const streetMid = lit => (L, W) => {
        L.building(6, 118, 96, { wall: '#C8604A', trim: '#FFF0DC', style: 'brick', roof: 'tile', roofHex: '#3F6FA8', shop: '#E8485A', sign: '탁구장', signY: -66, seed: 4, winH: 13, lit });
        L.tree(146, 66); L.lampPost(166, 56, lit); L.building(184, 74, 120, { wall: '#EAD2AA', trim: '#FFFFFF', win: 13, winH: 14, gapX: 11, balcony: 1, entry: 1, tank: 1, seed: 7, lit }); L.building(262, 84, 82, { wall: '#7CB4A4', trim: '#FFF6E6', shop: '#4FAE8A', roof: 'tile', roofHex: '#B8583E', seed: 9, lit });
        L.bush(348, 26, '#4C9A48', '#FF9AC0'); L.tree(386, 78, '#6AAE46'); L.building(412, 90, 108, { wall: '#D8A8B4', trim: '#FFFFFF', shop: '#F0A03A', style: 'brick', tank: 1, seed: 12, lit }); L.lampPost(516, 56, lit); L.building(534, 90, 88, { wall: '#9AAED8', trim: '#FFFFFF', entry: 1, ant: 1, seed: 15, lit });
    };
    const SETS = {
        street: { W: 640, sky: DAY, floor: 'pave', far: (L, W) => city(L, W, ['#A8BCDC', '#B8C8E4', '#9CB2D8'], { min: 66, var: 56 }), farTint: ['#A8D8F4', 0.42], mid: streetMid(), clouds: '#FFFFFF' },
        streetRed: { W: 640, sky: [[0, '#4A1E5A'], [0.45, '#C8405A'], [0.8, '#FF9A5A'], [1, '#FFD88A']], floor: 'pave', far: (L, W) => city(L, W, ['#7A4A78', '#8A5480'], { min: 66, var: 56, lit: 0.3 }), farTint: ['#E0605A', 0.35], mid: streetMid(0.55), tint: ['#8A2A5A', 0.26], clouds: '#E87A6A' },
        streetDark: { W: 640, sky: [[0, '#120A2E'], [0.5, '#4A1E78'], [1, '#B040A0']], floor: 'pave', far: (L, W) => city(L, W, ['#4A3A78', '#54407E'], { min: 66, var: 56, lit: 0.35 }), farTint: ['#5A2A88', 0.4], mid: streetMid(0.6), tint: ['#2A1258', 0.42], stars: 1, clouds: '#6A3A98' },
dusk: { W: 640, stars: 0.6, sky: [[0, '#2A2468'], [0.3, '#7A3A8E'], [0.58, '#E05A7A'], [0.8, '#FF9A5A'], [1, '#FFD98A']], floor: 'dusk', bigSun: 1, clouds: '#FFB08A', far: (L, W) => city(L, W, ['#7A4A88', '#8A5690', '#6E4480'], { min: 40, var: 52, lit: 0.45 }), farTint: ['#C8587E', 0.4], tint: ['#5A2A6E', 0.3], mid: (L, W) => {
            const s = L.s; for (const [x, w] of [[0, 60], [96, 70], [230, 54], [330, 80], [470, 60], [560, 70]]) L.bush(x, w, '#4C8A5A'); L.tree(78, 58, '#4F8A56'); L.tree(212, 66, '#5C9450'); L.tree(440, 62, '#4F8A56'); L.tree(618, 56, '#5C9450'); L.lampPost(170, 44, 1); L.lampPost(310, 44, 1); L.lampPost(540, 44, 1); L.bench(270); L.bench(390);
        } },
        heaven: { W: 520, sky: [[0, '#160E3E'], [0.4, '#3A2C86'], [0.75, '#8A5AC0'], [1, '#F0B0D8']], floor: 'cloud', stars: 2, clouds: '#9A7AD0', mid: (L, W) => { const C = ramp('#EADFFF', { contrast: 0.7 }); for (let i = 0; i < 22; i++) for (const d of [0, -W, W]) L.s.ball(C, i * 24 + d + hash(i, 5) * 12, 2, 20 + hash(i, 6) * 12, 13 + hash(i, 7) * 15, { ao: 0, flat: 0.5 }); } },
                base: { W: 560, clouds: '#5A5C9C', sky: [[0, '#101638'], [0.5, '#34408A'], [0.85, '#8A64B0'], [1, '#F0A08A']], floor: 'grass', stars: 1, far: (L, W) => { hills(L, W, '#4A5A8A', 62, 4); hills(L, W, '#3E4C7C', 40, 5); }, farTint: ['#4A4A8A', 0.35], tint: ['#1E1E58', 0.16], mid: (L, W) => {
            L.building(24, 176, 104, { wall: '#6E8456', trim: '#B8C48A', style: 'panel', win: 15, winH: 13, gapX: 12, gapY: 12, lit: 0.7, sign: '제니스 저항군 기지', signY: -66, seed: 6, cap: '#4E6240', ant: 1, entry: 1, door: '#8A5232' });
            const s = L.s, M = ramp('#A8B4C8'); L.box(M, 168, -116, 4, 14); s.ball(M, 172, -124, 15, 12, { rot: -0.6 }); s.ball(ramp('#D8E2F0'), 175, -126, 11, 8, { rot: -0.6, ao: 0 }); s.limb(M, 172, -122, 1.2, 186, -136, 1.2); s.ball(ramp('#FF5A5A'), 187, -137, 2.4);
            for (const x of [0, 208]) for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) s.ball(ramp('#D0B47C'), x + 8 + i * 13 + r * 6.5, -4 - r * 7, 8, 4.6, { flat: 0.3 });
            L.tree(290, 82, '#3F8A5A'); L.tree(338, 100, '#4A9A5E'); L.lampPost(262, 58, 1); L.lampPost(400, 58, 1); L.bush(360, 44, '#3E7E50'); L.box('#8A6A42', 430, -20, 24, 20, { tex: (x, y) => mod(y, 7) === 0 ? -1 : 0 }); L.box('#8A6A42', 456, -16, 20, 16, { edge: 0.6 }); L.box('#8A6A42', 440, -36, 20, 16, { edge: 0.6 }); L.tree(520, 88, '#3F8A5A');
        } },
        room: { W: 480, floor: 'pink', wall: (L, W, peace) => {
            L.wall('#FFFAFC', null, { grad: 0, base: 5 }); for (let x = 0; x < W; x += 24) { L.box('#FFD3E2', x, -L.h, 9, L.h, { flat: 1, ao: 0, grad: 0, base: 5, edge: 2 }); L.box('#FFE6EF', x + 15, -L.h, 2, L.h, { flat: 1, ao: 0, grad: 0, base: 5, edge: 2 }); } const s = L.s, P = ramp('#FF8FB8'), H = ramp('#FF6E9E');
            for (let i = 0; i < W; i += 24) s.map(['.a.a.', 'abbbb', 'bbbbb', '.bbb.', '..c..'], i + 8, -L.h + 6, { a: [H, 6], b: [H, 4], c: [H, 3] }); L.box('#FFB8D0', 0, -L.h + 14, W, 3); L.box('#FFFFFF', 0, -7, W, 7); L.box('#FFC4D8', 0, -9, W, 2);
            // 아침 창문
            L.box('#FFFFFF', 68, -124, 104, 72, { ao: 0.9 }); L.box(ramp('#7CC8F4', { contrast: 0.8 }), 72, -120, 96, 64, { flat: 1, grad: -2, base: 3.8 }); s.ball(ramp('#FFD64A'), 92, -104, 10, 10, { ao: 0, lift: 1 }); for (const [x, y] of [[98, -66], [144, -72]]) for (const [dx, dy, r] of [[-9, 0, 5], [8, 0, 5], [-1, -3, 7]]) s.ball(ramp('#FFFFFF', { contrast: 0.5 }), x + dx, y + dy, r, r * 0.8, { ao: 0, lift: 0.4, flat: 0.5, cut: (a, b) => a > 72 && a < 168 && b < y + 2 });
            if (!peace) { const M = ramp('#8E96B8'); s.ball(ramp('#5AE0E8'), 140, -104, 5, 5.6, { ao: 0, cut: (a, b) => b < -102 }); s.ball(M, 140, -101, 13, 3.4, { ao: 0 }); } L.box('#FFFFFF', 118, -120, 4, 64); L.box('#FFFFFF', 72, -90, 96, 3); L.box('#FFE6EE', 62, -52, 116, 5);
            for (const k of [0, 1]) { const x = k ? 160 : 56; s.blob(P, [[x, -130, 1], [x + 24, -130, 1], [x + (k ? 24 : 18), -86], [x + (k ? 26 : 16), -46, 1], [x + (k ? 8 : -2), -46, 1], [x + (k ? 6 : 0), -86]], { inflate: 4, tex: (px) => mod(px, 6) === 0 ? -1 : 0 }); } L.box('#FFFFFF', 50, -133, 140, 5); s.ball(GOLD, 49, -131, 3.4); s.ball(GOLD, 191, -131, 3.4);
            // 침대
            L.box('#E8749E', 296, -58, 10, 58); L.box('#E8749E', 408, -40, 9, 40); L.box('#FFFFFF', 304, -30, 106, 14); s.ball(WHITE, 326, -34, 17, 8); s.blob(P, [[340, -33], [374, -37], [408, -33], [411, -14, 1], [336, -14, 1]], { inflate: 5, tex: (px, y) => mod(px + y, 16) < 5 ? 0.9 : 0 }); L.box('#E8749E', 298, -16, 118, 8); s.map(['.aa.aa.', 'abbbbbb', 'bbbbbbb', '.bbbbb.', '..bbb..', '...c...'], 370, -30, { a: [H, 6], b: [H, 3], c: [H, 2] }); const F = ramp('#B07842'); s.ball(F, 318, -46, 7, 6); s.ball(F, 312, -51, 2.6); s.ball(F, 324, -51, 2.6); s.dot(INK, 0, 316, -47); s.dot(INK, 0, 320, -47); s.dot(INK, 0, 318, -45);
            // 책상, 거울, 액자
            L.shelf(214, -96, 58, 28, 1, '#FFFFFF', (a, b, w, h) => { L.books(a, b, 26, h, 9); L.goods(a + 28, b, 24, h, 3, ['jar']); }); L.box('#FFFFFF', 210, -30, 64, 5); L.box('#FFFFFF', 212, -25, 4, 25); L.box('#FFFFFF', 268, -25, 4, 25); L.box('#FFD0E0', 246, -25, 22, 20); s.ball(GOLD, 257, -16, 1.4); s.ball(ramp('#FFD0E0'), 226, -47, 13, 16); s.ball(ramp('#C8ECFA', { contrast: 0.8 }), 226, -47, 10, 13, { ao: 0.6 });
            L.frame(436, -112, 32, 26, 3); L.plant(452, '#FF9AC0'); L.plant(20, '#FF9AC0'); L.text('PING PONG', 350, -106, { font: 'b', color: ['#FF9AC8', '#FF5A94'], line: '#FFFFFF' });
        } },
        arena: { W: 480, floor: 'arena', wall: (L, W) => {
            L.wall('#2A2C5E', null, { grad: 1.2 }); const s = L.s, C = ['#F0566A', '#4BA3F0', '#FFC83A', '#6CC860', '#B07AF0', '#F2F2F8'], K = ['#FFD3AE', '#F0BC94', '#E0A47C'], Hh = ['#2A2030', '#5A3222', '#33232E', '#6E452E'];
            for (let r = 0; r < 6; r++) { const y = -L.h + 34 + r * 15; L.box('#4A4E8C', 0, y + 6, W, 13, { base: 3 }); for (let i = 0; i < W / 13; i++) { const x = i * 13 + (r % 2) * 6 + 5, q = hash(i, r, 5); s.ball(ramp(C[Math.floor(q * 6)]), x, y + 7, 5, 5, { ao: 0.3 }); s.ball(ramp(Hh[Math.floor(hash(i, r, 6) * 4)]), x, y - 1.4, 3.7, 3.8, { ao: 0.2 }); s.ball(ramp(K[Math.floor(hash(i, r, 7) * 3)]), x, y, 3, 2.8, { ao: 0 }); if (hash(i, r, 8) > 0.8) { s.limb(ramp(K[0]), x + 4, y + 5, 1.1, x + 6, y - 5, 1.2, { ao: 0.2 }); } } }
            L.box('#E8485A', 0, -26, W, 26); L.box('#FFFFFF', 0, -28, W, 3); for (let i = 0; i < W; i += 120) { L.box('#FFFFFF', i + 14, -20, 92, 14, { flat: 1, ao: 0.4 }); L.text(['ZENITH', 'PING PONG', 'ABC CUP', 'ENGLISH'][(i / 120) % 4], i + 60, -20, { font: 'b', color: ['#2A3A8A', '#C0344A', '#2A7A4A', '#7A3AB0'][(i / 120) % 4] }); }
        } },
        club: { W: 560, sky: DAY, floor: 'pave', far: (L, W) => city(L, W, ['#A8BCDC', '#B8C8E4'], { min: 60, var: 50 }), farTint: ['#A8D8F4', 0.42], clouds: '#FFFFFF', mid: (L, W) => { L.building(18, 212, 104, { wall: '#D0785A', trim: '#FFF0DC', style: 'brick', shop: '#F0A03A', sign: '크림이 탁구&잉글리시 클럽', signY: -68, roof: 'tile', roofHex: '#5A7AC8', seed: 4, win: 15, winH: 14, gapX: 13 }); L.tree(256, 80); L.bush(272, 40, '#58A24A', '#FF9AC0'); L.lampPost(326, 58); L.building(352, 86, 116, { wall: '#EAD2AA', trim: '#FFFFFF', balcony: 1, win: 13, gapX: 11, entry: 1, seed: 7 }); L.tree(470, 88, '#6AAE46'); L.bush(488, 50, '#4C9A48', '#FFE36B'); } },
        camp: { W: 560, sky: [[0, '#070A26'], [0.55, '#1C2A66'], [1, '#3E5A98']], floor: 'night', stars: 2, moon: 1, far: (L, W) => { hills(L, W, '#24386E', 66, 4); hills(L, W, '#1E3060', 44, 5); }, farTint: ['#1A2458', 0.3], tint: ['#101846', 0.4], mid: (L, W) => {
            const s = L.s, pine = (x, h) => { const G = ramp('#3A7A5A', { contrast: 1.15 }); L.box('#7A5238', x - 3, -10, 6, 10); for (let i = 0; i < 4; i++) { const t = i / 4, w = h * 0.3 * (1 - t * 0.7), y = -8 - h * 0.23 * i; s.blob(G, [[x - w, y, 1], [x - w * 0.3, y - h * 0.2], [x, y - h * 0.36, 1], [x + w * 0.3, y - h * 0.2], [x + w, y, 1], [x, y + 3]], { inflate: 5, tex: leafTex }); } };
            pine(18, 96); pine(62, 118); pine(520, 112); pine(478, 90); pine(270, 84); pine(306, 104); pine(420, 80);
            const T = ramp('#E8904A'); s.blob(T, [[104, 0, 1], [148, -56, 1], [198, 0, 1]], { sharp: 1, inflate: 8 }); s.blob(ramp('#FFD890'), [[134, 0, 1], [148, -40, 1], [164, 0, 1]], { sharp: 1, inflate: 4, lift: 0.8 }); s.blob(T, [[134, 0, 1], [148, -40, 1], [142, 0, 1]], { sharp: 1, inflate: 3, lift: -0.6 }); s.line(ramp('#8A5A3C'), 3, 148, -56, 148, -62);
            L.box('#8A5A3C', 356, -34, 4, 34); L.box('#8A5A3C', 402, -34, 4, 34); L.box('#B4804E', 340, -56, 82, 24, { tex: (x, y) => mod(y, 8) === 0 ? -1 : 0 }); L.text('솔뜰 캠핑장', 381, -52, { font: 'b', color: Txt.GOLD, line: '#3A1408' });
        } },
        idol: { W: 480, floor: 'stage', wall: (L, W) => {
            L.wall('#1E1448', null, { grad: -1.6 }); const s = L.s; for (let i = 0; i < W; i += 40) { L.box('#4A3A8A', i, -L.h, 4, L.h, { base: 2.4 }); }
            L.box('#14102E', 96, -112, 288, 92); L.box(ramp('#5A2A9A', { contrast: 1.2 }), 100, -108, 280, 84, { flat: 1, grad: -1.8, tex: (x, y) => mod(x, 4) === 0 || mod(y, 4) === 0 ? -0.6 : 0 }); Mobs.star(s, ramp('#FF7AC0'), 140, -72, 17); Mobs.star(s, ramp('#6AE0F8'), 340, -72, 17);
            for (const x of [20, 408]) { for (let r = 0; r < 3; r++) { L.box('#2A2A40', x, -30 - r * 31, 52, 30, { edge: 0.6 }); for (const k of [15, 37]) { s.ball(ramp('#4A4A68'), x + k, -15 - r * 31, 10, 10); s.ball(ramp('#22223A'), x + k, -15 - r * 31, 6, 6, { ao: 1 }); } } } L.box(GOLD, 0, -4, W, 4);
        } }
    };
    // 엔딩에만 나오는 곳: 달나라, 바닷속, 구름 위
    SETS.moon = { W: 560, stars: 2.4, sky: [[0, '#04051A'], [0.6, '#12133A'], [1, '#2C2C60']], floor: 'moon', clouds: 0, mid: (L, W) => {
        const s = L.s, M = ramp('#A8AEC6'), E = ramp('#3E8EE8', { contrast: 1.1 }), G = ramp('#5AC068'); for (const [x, w, h] of [[30, 60, 26], [130, 80, 18], [262, 70, 30], [380, 90, 20], [500, 60, 28]]) s.ball(M, x, 2, w, h, { ao: 0.4 });
        for (const [x, y, r] of [[60, -14, 7], [22, -8, 5], [276, -18, 8], [236, -8, 5], [392, -9, 6], [510, -14, 7], [140, -8, 5]]) { s.ball(ramp('#8C92AE'), x, y, r, r * 0.45, { ao: 0.9 }); s.tone(1.2, x - r, y + r * 0.45, x + r, y + r * 0.45, { onRamp: M }); }
        s.ball(E, 96, -88, 25, 25, { ao: 0 }); for (const [x, y, a, b, q] of [[86, -98, 9, 6, 0.4], [104, -84, 8, 10, -0.3], [92, -74, 7, 4, 0], [112, -102, 5, 4, 0]]) s.ball(G, x, y, a, b, { rot: q, ao: 0, onRamp: E, cut: (u, v) => Math.hypot(u - 96, v + 88) < 24 }); for (const [x, y, a] of [[84, -86, 9], [106, -94, 7], [98, -70, 8]]) s.ball(WHITE, x, y, a, 1.8, { ao: 0, cut: (u, v) => Math.hypot(u - 96, v + 88) < 24 });
    } };
    SETS.sea = { W: 520, sky: [[0, '#5AC8E8'], [0.35, '#2A8AD0'], [1, '#123E8A']], floor: 'seabed', clouds: 0, tint: ['#1E5AA8', 0.2], mid: (L, W) => {
        const s = L.s, R = ramp('#5A6A9A'); for (const [x, w, h] of [[20, 50, 40], [250, 60, 30], [470, 56, 44]]) s.ball(R, x, 2, w, h, { ao: 0.6 });
        const coral = (x, c, k) => { const C = ramp(c); for (const q of [-1, 0, 1]) { s.limb(C, x, -2, 3 * k, x + q * 10 * k, (-22 - (q ? 0 : 10)) * k, 3 * k); s.ball(C, x + q * 10 * k, (-23 - (q ? 0 : 10)) * k, 4.4 * k, 4.4 * k); s.limb(C, x + q * 6 * k, -14 * k, 2.2 * k, x + q * 15 * k, -18 * k, 2.2 * k); } }; coral(62, '#FF6A8A', 1.1); coral(206, '#FFB04A', 0.9); coral(330, '#B46AF0', 1.2); coral(436, '#FF7AB8', 1);
        const weed = (x, n) => { const G = ramp('#3FA86A'); for (let j = 0; j < n; j++) s.ball(G, x + Math.sin(j * 1.1) * 4, -4 - j * 9, 3.2, 6.4, { rot: Math.sin(j) * 0.4 }); }; weed(96, 8); weed(108, 6); weed(170, 7); weed(286, 9); weed(298, 6); weed(384, 8); weed(500, 7);
        L.box('#D8C8A0', 130, -46, 12, 46); L.box('#EADCB8', 126, -50, 20, 6); L.box('#D8C8A0', 226, -30, 12, 30); L.text('ABC', 180, -20, { font: 'b', color: ['#FFE9A0', '#D8A84A'], line: '#3A2A4A' });
    } };
// 하늘에서 내려다본 마을: 밭, 길, 강, 장난감만 한 집. 아래로 갈수록 가까워서 크다
    const townView = (W, H) => {
        const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = (h, x, y, w, k) => { g.fillStyle = h; for (const d of [0, -W, W]) g.fillRect(Math.round(x + d), Math.round(y), Math.round(w), Math.round(k)); };
        const F = ['#7CCB5E', '#92D66A', '#6ABB58', '#B4DC6E', '#E2D67A', '#84CE74', '#5FB05A'], rows = [0, 7, 16, 28, 44, 64, 90, 122, 160];
        for (let r = 0; r < rows.length - 1 && rows[r] < H; r++) { const y = rows[r], h = rows[r + 1] - y, n = Math.max(6, Math.round(W / (16 + r * 11))); for (let q = 0; q < n; q++) { const x = Math.round(q * W / n), w = Math.round((q + 1) * W / n) - x, a = hash(q, r, 41), C = F[Math.floor(a * F.length)]; R(C, x, y, w, h); if (hash(q, r, 42) > 0.45) for (let k = 2; k < h - 1; k += 3) R('rgba(30,90,40,0.13)', x + 1, y + k, w - 2, 1); R('#4E9E50', x, y, 1 + (r > 3), h); R('#4E9E50', x, y + h - 1, w, 1); } }
        const wave = (y0, a, f, ph) => x => y0 + Math.sin(x / W * GFX_TAU * f + ph) * a, river = wave(56, 7, 2, 0.6), road = wave(30, 3, 3, 2);
        for (let x = 0; x < W; x++) { R('#3E94DC', x, river(x) - 1, 1, 9); R('#6CC0F4', x, river(x), 1, 6); if (hash(x, 3, 43) > 0.86) R('#E6F8FF', x, river(x) + 1 + hash(x, 4) * 4, 3, 1); R('#C8BFA8', x, road(x), 1, 3); R('#F4EEDC', x, road(x), 1, 2); }
        const X = ['#F0604A', '#F09A3A', '#4A8AE0', '#D85A8A', '#8A6AD0'];
        for (let q = 0; q < 130; q++) { const k = hash(q, 1, 44), x = hash(q, 2, 44) * W, y = 5 + k * k * (H - 14), z = 1 + y / 34, near = Math.abs(y - river(x)) < 12 || Math.abs(y - road(x)) < 5; if (near) continue; const w = Math.round(3.4 * z), h = Math.round(2.2 * z);
            if (hash(q, 5, 44) > 0.52) { const C = X[Math.floor(hash(q, 6, 44) * 5)]; R('rgba(20,60,40,0.3)', x + 1, y + h, w + 1, 1); R('#FFF6E4', x, y, w, h); R('#D8C8B8', x + w - Math.max(1, w >> 2), y, Math.max(1, w >> 2), h); for (let v = 0; v < h; v++) R(C, x - 1 + v * 0.6, y - 1 - v, w + 2 - v * 1.2, 1); if (z > 2) { R('#6A4A3A', x + w * 0.4, y + h - 3, 2, 3); R('#5AA0DC', x + 1, y + 1, 2, 2); } }
            else for (let v = 0; v < 3; v++) { const m = Math.round(1.6 * z); R('#2F8048', x + v * m, y - (v % 2) * m * 0.5, m + 1, m + 1); R('#56B060', x + v * m, y - (v % 2) * m * 0.5, m, Math.max(1, m >> 1)); } }
        for (let y = 0; y < H; y++) { g.fillStyle = `rgba(214,238,255,${(0.62 * Math.pow(Math.max(0, 1 - y / 70), 1.4) + 0.05).toFixed(3)})`; g.fillRect(0, y, W, 1); }
        return c;
    };
    SETS.sky = { W: 560, sky: [[0, '#2F8CF0'], [0.6, '#8CD2FA'], [1, '#EAF8FF']], view: townView, low: 1, clouds: '#FFFFFF', far: (L, W) => { hills(L, W, '#8CC8D8', 26, 5); hills(L, W, '#86C8A8', 15, 7); }, farTint: ['#CDEBFF', 0.55] };
    SETS.roomPeace = { ...SETS.room, wall: (L, W) => SETS.room.wall(L, W, 1) };      // 엔딩: 창밖의 UFO가 사라진 초2의 방

    // ---------- 굽기 + 그리기 ----------
    const cache = new Map();
    function build(def, id, W, H, fy) {
        const key = [id, W, H, fy].join();
        const hit = cache.get(key); if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
        const LW = def.W || 400, h = fy, b = { LW, id };
        if (def.sky) b.sky = gradCanvas(W, fy + 2, def.sky, { steps: 26 });
        if (def.far) { const L = new Layer(LW, Math.min(h, 150)); def.far(L, LW); b.far = L.bake({ outline: false, tint: def.farTint[0], tintAmt: def.farTint[1] }); }
        const draw = def.wall || def.mid;
        if (draw) { const L = new Layer(LW, def.wall ? h : Math.min(h, 170)); draw(L, LW); b.mid = L.bake({ outline: !def.wall, tint: def.tint && def.tint[0], tintAmt: def.tint && def.tint[1] }); }
        b.floor = def.view ? def.view(LW, Math.max(8, H - fy)) : bakeFloor(def.floor, 256, Math.max(8, H - fy));
        if (def.tint) { const g = b.floor.getContext('2d'); g.globalAlpha = def.tint[1]; g.fillStyle = def.tint[0]; g.fillRect(0, 0, 256, H); g.globalAlpha = 1; }
        b.def = def; cache.set(key, b);
        while (cache.size > 5) cache.delete(cache.keys().next().value);
        return b;
    }
    function strip(g, c, scroll, y, W) { let x = -Math.round(mod(scroll, c.width)); for (; x < W; x += c.width) g.drawImage(c, x, y); }
    // 벽(실내)은 바닥과 붙어 있으므로 같은 속도로, 실외 건물은 바닥과 같은 속도로 스크롤해야 미끄러져 보이지 않는다
    function render(g, b, scroll, t, W, H, fy, o = {}) {
        const d = b.def;
        if (b.sky) {
            g.drawImage(b.sky, 0, 0);
            if (d.stars) for (let i = 0; i < 70 * d.stars; i++) { const x = Math.floor(hash(i, 1) * W), y = Math.floor(hash(i, 2) * fy * 0.75), tw = Math.sin(t * 0.05 + i * 1.7); g.fillStyle = hash(i, 3) > 0.8 ? '#FFE9B0' : '#FFFFFF'; g.globalAlpha = 0.45 + tw * 0.35; g.fillRect(x, y, 1, 1); if (hash(i, 4) > 0.93) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } } g.globalAlpha = 1;
            if (d.bigSun) { const sx = Math.round(W * 0.5), sy = fy - 16; GFX.light(g, sx, sy, 110, '#FFB05A', 0.75); g.fillStyle = '#FFE9A0'; for (let y = -34; y < 34; y++) { if (y > 2 && (y % 9) < Math.floor(y / 9) + 1) continue; const w = Math.round(Math.sqrt(34 * 34 - y * y)); g.fillStyle = y < -12 ? '#FFF3BE' : y < 8 ? '#FFE28A' : '#FFC46A'; g.fillRect(sx - w, sy + y, w * 2, 1); } }
            if (d.moon) { const mx = W - 74, my = 44; GFX.light(g, mx, my, 54, '#8AA0FF', 0.5); const m = moon(); g.drawImage(m, mx - 20, my - 20); }
            if (d.sky === DAY || d.sea) { GFX.light(g, W * 0.8, 34, 60, '#FFF0B0', 0.7); const s = sun(); g.drawImage(s, Math.round(W * 0.8) - 18, 16); }
            if (d.clouds !== 0 && !d.moon) for (let i = 0; i < 5; i++) { const c = cloud(i, d.clouds || '#FFFFFF'), sp = W + 160; const x = mod(i * 143 + t * (0.06 + i * 0.015) - scroll * 0.12, sp) - 80; GFX.spr(g, c, x, 34 + (i * 37) % Math.max(20, fy * 0.42)); }
        }
        if (d.sea) sea(g, scroll, t, W, fy);
        if (b.far) strip(g, b.far, scroll * 0.35, fy - b.far.height + 1, W);
        if (b.mid) strip(g, b.mid, scroll, fy - b.mid.height, W);
        strip(g, b.floor, scroll, fy, W);
        if (d.low) for (let i = 0; i < 4; i++) { const sp = W + 200; g.globalAlpha = 0.86; GFX.spr(g, cloud(i + 1, '#FFFFFF'), Math.round(mod(i * 190 + 60 - scroll * (0.7 + i * 0.25), sp) - 100), fy + 26 + (i * 41) % Math.max(24, H - fy - 20)); g.globalAlpha = 1; }       // 발아래로 지나가는 구름
        if (b.mid && !d.wall) { g.fillStyle = 'rgba(20,10,40,0.28)'; g.fillRect(0, fy, W, 2); }
    }
    let _sun, _moon;
    function sun() { if (!_sun) { const s = new Sculpt(37, 37, 18, 18); s.ball(ramp('#FFE27A', { contrast: 0.6 }), 0, 0, 13, 13, { flat: 0.6, lift: 0.8 }); _sun = s.bake({ outline: false }); } return _sun; }
    function moon() { if (!_moon) { const s = new Sculpt(41, 41, 20, 20), M = ramp('#FFF2C8', { contrast: 0.7 }); s.ball(M, 0, 0, 17, 17, { flat: 0.5, lift: 0.5 }); for (const [x, y, r] of [[-5, -4, 4], [6, 4, 3], [-2, 8, 2.4], [7, -7, 2]]) s.ball(M, x, y, r, r, { lift: -1.4, ao: 0, flat: 0.8 }); _moon = s.bake({ outline: false }); } return _moon; }
    function sea(g, scroll, t, W, fy) {
        const top = Math.round(fy * 0.62), C = ['#2E86D0', '#3A9ADA', '#4CB2E2', '#66C8E8', '#8ADCEC', '#B8EEF0'];
        for (let y = top; y < fy; y++) { const k = (y - top) / (fy - top); g.fillStyle = C[clamp(Math.floor(k * 6 + (y % 2 ? 0.3 : 0)), 0, 5)]; g.fillRect(0, y, W, 1); }
        g.fillStyle = '#FFFFFF';
        for (let i = 0; i < 46; i++) { const k = hash(i, 1), y = top + 2 + Math.floor(k * (fy - top - 6)), w = 3 + Math.floor(k * 12), x = mod(hash(i, 2) * W * 1.3 - scroll * (0.2 + k * 0.6) + Math.sin(t * 0.03 + i) * 5, W + 30) - 15; g.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.05 + i * 2); if (g.globalAlpha > 0.1) g.fillRect(Math.round(x), y, w, 1); }
        g.globalAlpha = 1; const e = Math.round(Math.sin(t * 0.025) * 2); g.fillStyle = '#F4FFFF'; for (let x = 0; x < W; x += 4) g.fillRect(x, fy - 4 + e + Math.round(Math.sin(x * 0.09 + t * 0.03 - scroll * 0.09)), 4, 2);
    }

    return {
        STAGES, SETS, THEMES, cloud,
        name: n => STAGES[n][0],
        // 이 스테이지에 나오는 몬스터 글자 수(A부터)
        letters: n => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0, STAGES[n][2]).split(''),
        stage(g, n, scroll, t, W, H, fy) { const k = STAGES[n][1]; render(g, build(THEMES[k], k, W, H, fy), scroll, t, W, H, fy); },
        set(g, id, scroll, t, W, H, fy) { render(g, build(SETS[id] || THEMES[id], 'set-' + id, W, H, fy), scroll, t, W, H, fy); },
        clear: () => cache.clear()
    };
})();
