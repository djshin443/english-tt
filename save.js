// ============================================================
// 이어하기 저장: 진행 중인 한 판을 이 브라우저(localStorage)에 기억한다
// 저장할 수 없는 환경이거나 기록이 깨졌으면 저장이 없는 것으로 본다
// ============================================================
const Save = (() => {
    const KEY = 'pingpong-hunter-j.save', VER = 1, TEAM_IDS = ['jiyul', 'seeun', 'harin', 'choi'];
    let last = '';                                       // 지금 저장된 내용 (같은 내용은 다시 쓰지 않는다)
    const num = (v, a, b, d) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d;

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
            return { stage, words, hero, energy, magic, slips: magic ? num(s.slips, 0, 2, 0) : 0, clean: s.clean !== false, got: changed ? 0 : num(s.got, 0, words[at].word.length, 0), hp: num(s.hp, 0, 99, 0), score: num(s.score, 0, 1e9, 0), cleared: num(s.cleared, 0, 20, 0), credits: num(s.credits, 0, 8, 8) };
        } catch (e) { return null; }
    }
    function write(s) {
        const text = JSON.stringify({ v: VER, ...s, words: s.words.map(w => [w.word, w.meaning]) }); if (text === last) return;
        try { localStorage.setItem(KEY, text); last = text; } catch (e) { /* 저장 불가 */ }
    }
    function clear() { last = ''; try { localStorage.removeItem(KEY); } catch (e) { /* 저장 불가 */ } }
    function load() { try { last = localStorage.getItem(KEY) || ''; } catch (e) { last = ''; } if (last && !parse(last)) last = ''; return get(); }
    const get = () => last ? parse(last) : null;
    return { load, get, write, clear, has: () => !!last };
})();
