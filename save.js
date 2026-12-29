// ============================================================
// 이어하기 저장: 진행 중인 한 판을 이 브라우저(localStorage)에 기억한다
// 저장할 수 없는 환경이거나 기록이 깨졌으면 저장이 없는 것으로 본다
// ============================================================
const Save = (() => {
    const KEY = 'pingpong-hunter-j.save', VER = 1, TEAM_IDS = ['jiyul', 'seeun', 'harin', 'choi'], LOOKS = [...TEAM_IDS, 'shark'], ENDS = LOOKS.flatMap(id => ['', '-perfect', '-gold', '-retry'].map(g => id + g)), KEY2 = 'pingpong-hunter-j.endings';
    let last = '';                                       // 지금 저장된 내용 (같은 내용은 다시 쓰지 않는다)
    const num = (v, a, b, d) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d;

    // 끈 순간의 화면. x는 화면 px, y는 바닥 깊이(0 안쪽 ~ 1 앞쪽)라서 화면 크기가 달라져도 바닥 위에 놓인다
    function field(f) {
        if (!f || !Array.isArray(f.p)) return null;
        const real = (v, a, b, d) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d, X = v => real(v, -60, 4000, 0), K = v => real(v, 0, 1, 0.5);
        const list = (a, n, fn) => (Array.isArray(a) ? a : []).filter(Array.isArray).slice(0, n).map(fn), abc = a => (Array.isArray(a) ? a : []).filter(o => Array.isArray(o) && /^[A-Z]$/.test(o[0]));
        return {
            p: [X(f.p[0]), K(f.p[1])], s: real(f.s, 0, 1e7, 0), t: num(f.t, 0, 1e7, 0), lane: num(f.lane, 0, 3, 1),
            mobs: list(abc(f.mobs), 16, o => [o[0], X(o[1]), K(o[2]), real(o[3], 0.35, 0.8, 0.5)]), cards: list(abc(f.cards), 12, o => [o[0], X(o[1]), K(o[2])]),
            potions: list(f.potions, 6, o => [X(o[0]), K(o[1])]), poisons: list(f.poisons, 2, o => [X(o[0]), K(o[1])]),
            quiz: Array.isArray(f.quiz) && f.quiz.length === 4 && f.quiz.every(o => Array.isArray(o) && typeof o[0] === 'string' && o[0].length < 30) && f.quiz.filter(o => o[1]).length === 1 ? f.quiz.map(o => [o[0], o[1] ? 1 : 0, o[2] ? 1 : 0]) : null,
            boss: Array.isArray(f.boss) ? { x: X(f.boss[0]), k: K(f.boss[1]), dir: f.boss[2] < 0 ? -1 : 1, t: num(f.boss[3], 0, 1e7, 0), atk: num(f.boss[4], 0, 1e7, 0), balls: list(f.boss[5], 6, o => [X(o[0]), K(o[1]), real(o[2], -0.55, 0.55, 0)]) } : null
        };
    }
    // 읽은 값을 게임이 받을 수 있는 범위로 맞춘다. 단어는 [단어, 뜻]으로 저장하고 단어장에서 다시 찾는다
    function parse(text) {
        try {
            const s = JSON.parse(text); if (!s || s.v !== VER || !Array.isArray(s.words) || !s.words.length || !Number.isFinite(s.stage)) return null;
            const stage = num(s.stage, 1, 21, 1), used = new Set(s.words.map(w => String(w && w[0])));
            let changed = false; const at = (stage - 1) % s.words.length;
            const words = s.words.map((w, i) => {
                const hit = WORD_DATABASE.find(d => w && d.word === w[0] && d.meaning === w[1]); if (hit) return hit;
                if (i === at) changed = true; const free = WORD_DATABASE.find(d => !used.has(d.word)) || WORD_DATABASE[0]; used.add(free.word); return free;      // 단어장에서 빠진 단어
            });
            const hero = TEAM_IDS.includes(s.hero) ? s.hero : 'jiyul', energy = {};
            for (const id of TEAM_IDS) energy[id] = num(s.energy && s.energy[id], id === hero ? 0 : 1, 10, 10);
            const magic = s.magic === true;
            return { stage, words, hero, energy, magic, finish: LOOKS.includes(s.finish) ? s.finish : '', slips: magic ? num(s.slips, 0, 2, 0) : 0, clean: s.clean !== false, miss: num(s.miss, 0, 9999, 1), got: changed ? 0 : num(s.got, 0, words[at].word.length, 0), hp: num(s.hp, 0, 99, 0), score: num(s.score, 0, 1e9, 0), cleared: num(s.cleared, 0, 20, 0), credits: num(s.credits, 0, 8, 8), field: changed ? null : field(s.field) };
        } catch (e) { return null; }
    }
    function write(s) {
        const text = JSON.stringify({ v: VER, ...s, words: s.words.map(w => [w.word, w.meaning]) }); if (text === last) return;
        try { localStorage.setItem(KEY, text); last = text; } catch (e) { /* 저장 불가 */ }
    }
    function clear() { last = ''; try { localStorage.removeItem(KEY); } catch (e) { /* 저장 불가 */ } }
    function load() { try { last = localStorage.getItem(KEY) || ''; } catch (e) { last = ''; } if (last && !parse(last)) last = ''; return get(); }
    // 지금까지 본 엔딩. 새로 시작해도 지워지지 않는다
    let ends = null;
    function seen() { if (!ends) { try { const a = JSON.parse(localStorage.getItem(KEY2) || '[]'); ends = ENDS.filter(id => Array.isArray(a) && a.includes(id)); } catch (e) { ends = []; } } return ends; }
    function see(id) {                                   // 처음 보는 엔딩이면 true
        if (!ENDS.includes(id) || seen().includes(id)) return false;
        ends = ENDS.filter(q => q === id || ends.includes(q)); try { localStorage.setItem(KEY2, JSON.stringify(ends)); } catch (e) { /* 저장 불가 */ } return true;
    }
    const get = () => last ? parse(last) : null;
    return { load, get, write, clear, has: () => !!last, seen, see };
})();
