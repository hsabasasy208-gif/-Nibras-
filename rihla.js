/* التحديات: مراحل وفوانيس ونجوم وألقاب وهمة يومية وشهادات. التقدم محفوظ على جهاز الطالب. */
const R_KEY = 'nabras_rihla';
const R_SIZE = 10;
const rSections = [
    { id: 'aqeedah', name: 'العقيدة والقيم الإيمانية', items: () => aqeedahData, make: it => makeQaQuestion(it, aqeedahData, 'aqeedah'), study: it => [it.q, it.options[it.a]] },
    { id: 'sahaba', name: 'الصحابة والصحابيات', items: () => sahabaItems, make: it => makeQaQuestion(it, sahabaItems, 'sahaba'), study: it => [it.q, it.options[it.a]] },
    { id: 'seerah', name: 'السيرة النبوية', items: () => seerahEntries, make: it => makeSeerahQuestion(it) },
    { id: 'fiqh', name: 'الفقه الحنفي والعبادات', items: () => fiqhEntries, make: it => makeFiqhQuestion(it) },
    { id: 'hadith', name: 'الأحاديث النبوية', items: () => wordEntries, make: it => makeWordQuestion(it) },
    { id: 'sunan', name: 'السنن والآداب', items: () => sunanEntries, make: it => makeSunanQuestion(it) },
    { id: 'tajweed', name: 'علم التجويد', items: () => tajweedQuiz, make: it => ({ q: it.q, options: it.options.slice(), a: 0, category: 'tajweed' }) },
    { id: 'quran_words', name: 'مفردات القرآن الكريم', items: () => quranWordEntries, make: it => makeQuranWordQuestion(it) },
    { id: 'shamail', name: 'الشمائل النبوية', items: () => shamailItems, make: it => rShamail(it), study: it => [it.q, it.a] }
];
function rShamail(it) {
    const others = shuffle(shamailItems.filter(o => o.a !== it.a).slice())
        .sort((x, y) => Math.abs(x.a.length - it.a.length) - Math.abs(y.a.length - it.a.length)).slice(0, 12);
    return { q: it.q, options: [it.a].concat(shuffle(others).slice(0, 3).map(o => o.a)), a: 0, category: 'shamail' };
}
/* تقسيم ثابت إلى مراحل، والباقي القليل يُضم للمرحلة الأخيرة */
function rStages(sec) {
    const all = sec.items(), out = [];
    for (let i = 0; i < all.length; i += R_SIZE) out.push(all.slice(i, i + R_SIZE));
    if (out.length > 1 && out[out.length - 1].length < 5) { const tail = out.pop(); out[out.length - 1] = out[out.length - 1].concat(tail); }
    return out;
}
let rMemory = null;
function rLoad() { const s = rMemory || readStore(R_KEY, {}); s.stars = s.stars || {}; return s; }
function rSave(s) { rMemory = s; writeStore(R_KEY, s); }
const rDone = (s, id) => Object.keys(s.stars[id] || {}).length;
const rTotal = s => rSections.reduce((n, x) => n + rDone(s, x.id), 0);
const rStarTotal = s => Object.values(s.stars).reduce((n, m) => n + Object.values(m).reduce((a, b) => a + b, 0), 0);
/* الأوسمة: نسبة من أعلى نقاط ممكنة */
const R_RANKS = [0, .10, .20, .32, .45, .58, .72, .85, .97];
const rMax = sec => sec.items().length * 10;
const rMaxAll = () => rSections.reduce((n, x) => n + rMax(x), 0);
const rPoints = (s, id) => { const d = (s.sc || {})[id]; return d ? Math.max(0, Object.keys(d.m).length * 10 - d.pen - (d.abs || 0)) : 0; };
const rAllPoints = s => rSections.reduce((n, x) => n + rPoints(s, x.id), 0);
const rLevel = (points, max) => R_RANKS.reduce((lv, r, i) => points >= Math.ceil(r * max) ? i : lv, 0);
const rDay = offset => { const d = new Date(); d.setDate(d.getDate() + (offset || 0)); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const rStreak = s => (s.last === rDay() || s.last === rDay(-1)) ? (s.streak || 0) : 0;

let rSec = null, rIndex = 0, rActive = false, rStartLevel = 0;

function rButton(text, fn, cls) { const b = makeEl('button', cls || 'hero-btn quiz-btn', text); b.onclick = fn; return b; }
function rRankBox(points, max, heading) {
    const lv = rLevel(points, max), box = makeEl('div', 'r-rank');
        const info = makeEl('div', 'r-info');
    if (heading) info.appendChild(makeEl('h4', '', heading));
    info.appendChild(makeEl('div', 'r-title', 'الوسام ' + (lv + 1) + ' من ' + R_RANKS.length));
    const next = R_RANKS[lv + 1];
    info.appendChild(makeEl('p', '', points + ' نقطة' + (next ? ' — باقي ' + (Math.ceil(next * max) - points) + ' للوسام التالي' : ' — أعلى وسام')));
    const bar = makeEl('div', 'r-bar'), fill = makeEl('i');
    const lo = Math.ceil(R_RANKS[lv] * max), hi = next ? Math.ceil(next * max) : lo;
    fill.style.width = (next ? (points - lo) / (hi - lo) * 100 : 100) + '%';
    bar.appendChild(fill); info.appendChild(bar);
    box.appendChild(rMedal(lv)); box.appendChild(info);
    return box;
}
const rOpen = new Set(); // الخانات المفتوحة تبقى مفتوحة عند الرجوع
function rFold(box, id, head) {
    box.classList.add('acc');
    box.classList.toggle('open', rOpen.has(id));
    head.classList.add('acc-head');
    head.addEventListener('click', () => {
        const open = !box.classList.contains('open');
        box.parentNode.querySelectorAll(':scope > .acc.open').forEach(x => x.classList.remove('open'));
        rOpen.clear();
        if (open) { box.classList.add('open'); rOpen.add(id); }
    });
}
function renderHome() {
    const s = rLoad(), box = $('rihla-body');
    box.innerHTML = '';
    const mine = makeEl('div', 'acc-box'), rank = rRankBox(rAllPoints(s), rMaxAll(), 'وسامك العام');
    mine.append(rank, rStrip(rLevel(rAllPoints(s), rMaxAll())));
    rFold(mine, 'mine', rank);
    box.appendChild(mine);
    box.appendChild(makeEl('div', 'r-top', '🏮 ' + rTotal(s) + ' فانوس   ⭐ ' + rStarTotal(s) + '   🔥 ' + rStreak(s) + ' يوم'));
    box.appendChild(rMission());
    const all = makeEl('div', 'acc-box'), title = makeEl('div', 'acc-title', '🏆 التحدي الشامل');
    all.append(title, rButton('ابدأ التحدي الشامل', () => startQuiz('all')));
    rFold(all, 'all', title);
    box.appendChild(all);
    rSections.forEach(sec => {
        const count = rStages(sec).length;
        if (!count) return;
        const done = rDone(s, sec.id);
        const card = rRankBox(rPoints(s, sec.id), rMax(sec), sec.name);
        card.querySelector('.r-info').appendChild(makeEl('p', '', done + ' من ' + count + ' فانوس'));
        card.onclick = () => { rSec = sec; renderMap(); switchTab('rihla-map'); };
        all.appendChild(card);
    });
}
function renderMap() {
    if (!rSec) return;
    const s = rLoad(), grid = $('rihla-stages'), got = s.stars[rSec.id] || {};
    $('rihla-map-title').innerText = rSec.name;
    $('rihla-map-rank').innerHTML = '';
    $('rihla-map-rank').appendChild(rRankBox(rPoints(s, rSec.id), rMax(rSec), 'وسامك في هذا القسم'));
    $('rihla-map-rank').appendChild(makeEl('p', 'muted-center', 'الصواب +10 والخطأ −5. تحتاج 8 من 10 لتضيء الفانوس.'));
    grid.innerHTML = '';
    rStages(rSec).forEach((items, i) => {
        const open = i === 0 || got[i - 1] || got[i];
        const b = makeEl('button', 'r-stage' + (got[i] ? ' lit' : '') + (open ? '' : ' locked'));
        b.appendChild(makeEl('span', 'r-lamp', open ? '🏮' : '🔒'));
        b.appendChild(makeEl('b', '', 'المرحلة ' + (i + 1)));
        b.appendChild(makeEl('small', '', got[i] ? '⭐'.repeat(got[i]) : ''));
        b.disabled = !open;
        b.onclick = () => { rIndex = i; rStartStage(); };
        grid.appendChild(b);
    });
}
/* المشتتات: أقرب أجوبة القسم شبهاً بالصحيح، مع استبعاد ما يكاد يطابقه */
const rClean = t => norm(t).replace(/[^\u0621-\u064A0-9٠-٩ ]/g, ' ').replace(/\s+/g, ' ').trim();
const rPools = {};
function rPool(id) {
    if (rPools[id]) return rPools[id];
    const get = {
        aqeedah: () => aqeedahData.map(x => [plainText(x.options[x.a])]),
        sahaba: () => sahabaItems.map(x => [plainText(x.options[x.a])]),
        seerah: () => seerahEntries.map(x => [x.answer, x.sectionIndex]),
        fiqh: () => fiqhEntries.map(x => [x.answer, x.sectionTitle]),
        sunan: () => sunanEntries.map(x => [plainText(x.title), x.sectionTitle, x.topicTitle]),
        hadith: () => wordEntries.map(x => [x.m, null, x.w]),
        quran_words: () => quranWordEntries.map(x => [x.meaning, x.surah, x.word]),
        shamail: () => shamailItems.map(x => [x.a])
    }[id];
    if (!get) return null;
    return rPools[id] = get().filter(x => x[0]).map(x => { const c = rClean(x[0]); return { t: x[0], c: c, w: new Set(c.split(' ')), g: x[1], skip: x[2] }; });
}
function rHarden(q) {
    const pool = rPool(q.category);
    if (!pool) return q;
    const right = q.options[q.a], c = rClean(right), words = new Set(c.split(' ')), seen = new Set([c]), ranked = [];
    pool.forEach(o => {
        if (!o.c || seen.has(o.c) || (o.skip && q.q.includes('«' + o.skip + '»'))) return;
        if ((' ' + o.c + ' ').includes(' ' + c + ' ') || (' ' + c + ' ').includes(' ' + o.c + ' ')) return;
        let same = 0; o.w.forEach(w => { if (words.has(w)) same++; });
        const jac = same / (words.size + o.w.size - same);
        if (jac >= .75) return;
        seen.add(o.c);
        const length = 1 - Math.abs(o.c.length - c.length) / Math.max(o.c.length, c.length);
        const start = o.c.split(' ')[0] === c.split(' ')[0] ? 1.5 : 0;
        ranked.push({ t: o.t, s: jac * 5 + length * 2 + start + (o.g !== undefined && q.context && o.g === q.context ? 1 : 0) });
    });
    if (ranked.length < 3) return q;
    ranked.sort((x, y) => y.s - x.s);
    const picks = shuffle(ranked.slice(0, 5)).slice(0, 3).map(x => x.t);
    return { q: q.q, context: q.context, options: [right].concat(picks), a: 0, category: q.category };
}
function rStartStage() {
    rActive = true;
    rStartLevel = rLevel(rPoints(rLoad(), rSec.id), rMax(rSec));
    currentCategory = 'rihla';
    currentQuestions = shuffle(rStages(rSec)[rIndex].map(x => rHarden(rSec.make(x))));
    currentQuestion = 0; correctCount = 0; wrongCount = 0;
    $('quiz-title').innerText = 'المرحلة ' + (rIndex + 1);
    updateScoreTracker();
    switchTab('quiz');
    loadQuestion();
}

const rBaseFinish = finishQuiz;
finishQuiz = function () {
    rBaseFinish();
    const inStage = rActive && currentCategory === 'rihla';
    $('rihla-back').style.display = inStage ? '' : 'none';
    if (!inStage) return;
    const ratio = correctCount / currentQuestions.length;
    const stars = ratio >= 1 ? 3 : ratio >= 0.9 ? 2 : ratio >= 0.8 ? 1 : 0;
    const s = rLoad();
    if (stars) {
        s.stars[rSec.id] = s.stars[rSec.id] || {};
        s.stars[rSec.id][rIndex] = Math.max(stars, s.stars[rSec.id][rIndex] || 0);
    }
    rSave(s);
    $('result-title').innerText = stars ? 'أضأت الفانوس! ' + '⭐'.repeat(stars) : 'قريب جداً، حاول مرة أخرى';
    const lv = rLevel(rPoints(s, rSec.id), rMax(rSec));
    const change = lv > rStartLevel ? '🎉 ترقية! حصلت على وسام جديد' : lv < rStartLevel ? 'نزل وسامك درجة' : 'وسامك ثابت';
    $('result-msg').innerText = change + ' (' + rPoints(s, rSec.id) + ' نقطة)' + (stars ? '' : '\nتحتاج 8 من 10 على الأقل.');
    $('result-icon').innerText = stars ? '🏮' : '💪';
};
const rBaseRestart = restartQuiz;
restartQuiz = () => currentCategory === 'rihla' ? rStartStage() : rBaseRestart();

/* النقاط: +10 لكل سؤال يُتقن لأول مرة، −5 للخطأ، ويُسترد المخصوم تدريجياً بالإجابات الصحيحة */
const rBaseCheck = checkAnswer;
checkAnswer = function (isCorrect, btn) {
    if (!canAnswer) return;
    const inStage = rActive && currentCategory === 'rihla', q = currentQuestions[currentQuestion];
    rBaseCheck(isCorrect, btn);
    if (!inStage) return;
    const s = rLoad();
    s.sc = s.sc || {};
    const d = s.sc[rSec.id] = s.sc[rSec.id] || { m: {}, pen: 0 };
    rToday(s);
    if (isCorrect) { s.today.n++; d.abs = Math.max(0, (d.abs || 0) - R_BACK); }
    // الشعلة تحسب الأيام التي أتم فيها الطالب مهمة اليوم
    if (s.today.n >= R_GOAL && s.last !== rDay()) {
        s.streak = rStreak(s) + 1; s.last = rDay();
        const day = rDate(rDay()) / 86400000, n = s.streak;
        s.fdays = (s.fdays || []).concat(day).slice(-60);
        const days = s.fdays;
        setTimeout(() => showFlame('quiz', n, days, day), 900);
    }
    const key = q.q + '|' + (q.context || '') + '|' + q.options[q.a], before = rPoints(s, rSec.id);
    if (!isCorrect) d.pen = Math.min(d.pen + 5, Object.keys(d.m).length * 10);
    else if (!d.m[key]) d.m[key] = 1;
    else d.pen = Math.max(0, d.pen - 2);
    rSave(s);
    const diff = rPoints(s, rSec.id) - before;
    if (diff) $('feedback').append(diff > 0 ? '  (+' + diff + ')' : '  (−' + (-diff) + ' نقاط)');
};
const rBaseExit = exitQuiz;
exitQuiz = function () {
    const inStage = rActive && currentCategory === 'rihla';
    rBaseExit();
    if (inStage) { renderMap(); switchTab('rihla-map'); } else openRihla();
};

function rStar(g, x, y, r) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r;
        g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    g.closePath(); g.fill();
}
function rGold(g, y1, y2) {
    const gr = g.createLinearGradient(0, y1, 0, y2);
    gr.addColorStop(0, '#fff1b8'); gr.addColorStop(.5, '#e0b04a'); gr.addColorStop(1, '#9c6b17');
    return gr;
}
/* تسعة أوسمة إسلامية: برونزي ثم فضي ثم ذهبي ثم ملكي */
const R_METALS = [['#fff0e0', '#f0a666', '#a8602c'], ['#ffffff', '#dbe9f4', '#8aa0b4'], ['#fffbe0', '#ffd24d', '#c08a12']];
function rMetal(g, y, r, m) {
    const gr = g.createLinearGradient(0, y - r, 0, y + r);
    gr.addColorStop(0, m[0]); gr.addColorStop(.5, m[1]); gr.addColorStop(1, m[2]);
    return gr;
}
/* نجمة ثمانية: مربعان متقاطعان */
function rOcta(g, x, y, r, inner) {
    g.beginPath();
    for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8 - Math.PI / 2, k = i % 2 ? r * (inner || .77) : r;
        g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    g.closePath();
}
function rCrescent(g, x, y, r, fill) {
    g.save(); g.fillStyle = fill; g.beginPath();
    g.arc(x, y, r, -0.608, Math.PI + 0.608, false);
    g.arc(x, y - r * .35, r * .85, Math.PI + 0.263, -0.263, true);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = r * .03; g.stroke();
    g.fillStyle = '#fff6cf';
    for (let i = 0; i < 9; i++) rDot(g, x + Math.cos(.35 + i * .3) * r * .8, y + Math.sin(.35 + i * .3) * r * .8, r * .032);
    g.restore();
}
function rDot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
function rGem(g, x, y, r, color) {
    g.save();
    g.fillStyle = '#8f5f10'; rDot(g, x, y, r * 1.3);
    const gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.35, color); gr.addColorStop(1, '#3a0610');
    g.fillStyle = gr; rDot(g, x, y, r);
    g.restore();
}
/* نجمة مشطوفة: كل رأس نصف فاتح ونصف غامق */
function rFacetStar(g, x, y, r, gem) {
    g.save();
    const pt = (i, k) => { const a = -Math.PI / 2 + i * Math.PI / 5; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; };
    for (let i = 0; i < 10; i++) {
        const p = pt(i, i % 2 ? r * .44 : r), q = pt(i + 1, i % 2 ? r : r * .44);
        g.fillStyle = i % 2 ? '#c98a14' : '#fff0a8';
        g.beginPath(); g.moveTo(x, y); g.lineTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.closePath(); g.fill();
    }
    g.strokeStyle = '#fffbe6'; g.lineWidth = r * .03; g.beginPath();
    for (let i = 0; i < 10; i++) { const p = pt(i, i % 2 ? r * .44 : r); g.lineTo(p[0], p[1]); }
    g.closePath(); g.stroke();
    if (gem) rGem(g, x, y, r * .17, gem);
    g.restore();
}
/* سيف معقوف: نصل محزّز ومقبض ملفوف وجوهرة */
function rSword(g, x, y, r, angle) {
    g.save(); g.translate(x, y); g.rotate(angle);
    const blade = g.createLinearGradient(-r * .1, 0, r * .18, 0);
    blade.addColorStop(0, '#ffffff'); blade.addColorStop(.45, '#eef6fb'); blade.addColorStop(.55, '#8ea3b3'); blade.addColorStop(1, '#dbe6ee');
    g.fillStyle = blade; g.strokeStyle = '#ffd766'; g.lineWidth = r * .022;
    g.beginPath();
    g.moveTo(-r * .065, r * .24);
    g.quadraticCurveTo(-r * .105, -r * .3, r * .22, -r * .77);
    g.quadraticCurveTo(r * .15, -r * .34, r * .075, r * .24);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#5f7787'; g.lineWidth = r * .016;
    g.beginPath(); g.moveTo(0, r * .18); g.quadraticCurveTo(-r * .025, -r * .25, r * .14, -r * .58); g.stroke();
    const gold = rMetal(g, r * .38, r * .22, R_METALS[2]);
    g.fillStyle = gold; g.strokeStyle = gold; g.lineWidth = r * .055; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-r * .19, r * .21); g.quadraticCurveTo(0, r * .33, r * .19, r * .21); g.stroke();
    rDot(g, -r * .19, r * .205, r * .038); rDot(g, r * .19, r * .205, r * .038);
    g.fillRect(-r * .045, r * .29, r * .09, r * .21);
    g.strokeStyle = '#6e4708'; g.lineWidth = r * .016;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-r * .045, r * (.33 + i * .045)); g.lineTo(r * .045, r * (.31 + i * .045)); g.stroke(); }
    rDot(g, 0, r * .545, r * .07);
    rGem(g, 0, r * .545, r * .033, '#d8243a');
    g.restore();
}
/* قبة مضلّعة بهلال، ومئذنتان بشرفات، ونوافذ مقوّسة */
function rDome(g, x, y, r, fill) {
    g.save();
    const shape = () => {
        g.beginPath();
        g.moveTo(x - r * .34, y + r * .16);
        g.bezierCurveTo(x - r * .46, y - r * .14, x - r * .1, y - r * .2, x, y - r * .4);
        g.bezierCurveTo(x + r * .1, y - r * .2, x + r * .46, y - r * .14, x + r * .34, y + r * .16);
        g.closePath();
    };
    const green = g.createLinearGradient(x - r * .4, 0, x + r * .4, 0);
    green.addColorStop(0, '#0c6b45'); green.addColorStop(.38, '#5fe0a0'); green.addColorStop(1, '#07512f');
    g.fillStyle = green; shape(); g.fill();
    g.strokeStyle = '#ffe28a'; g.lineWidth = r * .014;
    [-.22, -.11, 0, .11, .22].forEach(k => { g.beginPath(); g.moveTo(x, y - r * .4); g.quadraticCurveTo(x + k * r * 2.1, y - r * .14, x + k * r * 1.35, y + r * .16); g.stroke(); });
    g.lineWidth = r * .026; shape(); g.stroke();
    g.fillStyle = fill; g.fillRect(x - r * .012, y - r * .48, r * .024, r * .09);
    rCrescent(g, x, y - r * .52, r * .065, fill);
    g.fillStyle = fill;
    g.fillRect(x - r * .4, y + r * .16, r * .8, r * .23); g.fillRect(x - r * .43, y + r * .39, r * .86, r * .045);
    [-1, 1].forEach(s => {
        const mx = x + s * r * .47;
        g.fillStyle = fill; g.fillRect(mx - r * .032, y - r * .16, r * .064, r * .57);
        g.fillRect(mx - r * .058, y - r * .02, r * .116, r * .028); g.fillRect(mx - r * .058, y - r * .17, r * .116, r * .028);
        g.beginPath(); g.moveTo(mx - r * .045, y - r * .17); g.lineTo(mx, y - r * .29); g.lineTo(mx + r * .045, y - r * .17); g.fill();
        rDot(g, mx, y - r * .31, r * .022);
    });
    g.fillStyle = '#fff3bd';
    for (let i = -4; i <= 4; i++) rDot(g, x + i * r * .085, y + r * .192, r * .016);
    g.fillStyle = '#083b33';
    [-.26, -.13, 0, .13, .26].forEach(dx => {
        const w = dx ? r * .04 : r * .055, top = dx ? r * .29 : r * .265;
        g.beginPath(); g.arc(x + dx * r, y + top, w, Math.PI, 0); g.lineTo(x + dx * r + w, y + r * .39); g.lineTo(x + dx * r - w, y + r * .39); g.fill();
    });
    g.restore();
}
/* زخرفة خلف الشعار تزداد مع المستوى */
function rOrnament(g, x, y, r, lv) {
    g.save(); g.strokeStyle = 'rgba(255,230,150,.55)'; g.fillStyle = '#ffe7a0'; g.lineWidth = r * .008;
    if (lv >= 4) for (let i = 0; i < 48; i++) {
        const a = i * Math.PI / 24, k = i % 2 ? .46 : .55;
        g.beginPath(); g.moveTo(x + Math.cos(a) * r * .2, y + Math.sin(a) * r * .2); g.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); g.stroke();
    }
    if (lv >= 2) { rOcta(g, x, y, r * .56); g.stroke(); }
    if (lv >= 6) for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        g.beginPath(); g.ellipse(x + Math.cos(a) * r * .47, y + Math.sin(a) * r * .47, r * .11, r * .045, a, 0, Math.PI * 2); g.stroke();
    }
    const beads = 8 + lv * 4;
    for (let i = 0; i < beads; i++) { const a = i * Math.PI * 2 / beads - Math.PI / 2; rDot(g, x + Math.cos(a) * r * .575, y + Math.sin(a) * r * .575, r * .017); }
    g.restore();
}
function rEmblem(g, x, y, r, lv) {
    const gold = rMetal(g, y, r * .6, R_METALS[2]);
    const pair = (cy, size, angle) => [1, -1].forEach(s => { g.save(); g.translate(x, 0); g.scale(s, 1); rSword(g, 0, cy, size, angle); g.restore(); });
    if (lv === 0) rFacetStar(g, x, y + r * .02, r * .42);
    else if (lv === 1) { rCrescent(g, x, y + r * .02, r * .47, gold); rFacetStar(g, x, y - r * .08, r * .23, '#d8243a'); }
    else if (lv === 2) { rSword(g, x, y + r * .05, r * .84, Math.PI / 7); rFacetStar(g, x - r * .25, y - r * .2, r * .13); }
    else if (lv === 3) { pair(y + r * .05, r * .8, Math.PI / 4.5); rGem(g, x, y + r * .11, r * .065, '#1fae6c'); }
    else if (lv === 4) { pair(y + r * .09, r * .76, Math.PI / 4.5); rFacetStar(g, x, y - r * .31, r * .22, '#d8243a'); rGem(g, x, y + r * .15, r * .06, '#1f7fd8'); }
    else {
        if (lv >= 6) pair(y - r * .02, r * .96, Math.PI / 3.5);
        rDome(g, x, y + r * .07, lv >= 6 ? r * .86 : r * 1.02, gold);
        if (lv >= 7) [-1, 0, 1].forEach(i => rFacetStar(g, x + i * r * .2, y - r * (i ? .43 : .5), r * (i ? .07 : .1)));
    }
}
/* نقش بارز: الشعار يُرسم على طبقة منفصلة ثم يُرفع بظل وحافة مضيئة */
function rRaised(g, x, y, r, lv) {
    const layer = () => { const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = g.canvas.height; return c; };
    const art = layer(), a = art.getContext('2d');
    a.setTransform(g.getTransform()); rEmblem(a, x, y, r, lv);
    const tint = color => {
        const c = layer(), t = c.getContext('2d');
        t.drawImage(art, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = color; t.fillRect(0, 0, c.width, c.height);
        return c;
    };
    const dark = tint('#03222a'), light = tint('#fffbe0'), unit = g.getTransform().a * r;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = .4; g.drawImage(dark, unit * .035, unit * .06);
    g.globalAlpha = 1; for (let i = 3; i > 0; i--) g.drawImage(dark, 0, unit * .011 * i);
    g.drawImage(light, -unit * .008, -unit * .012);
    g.drawImage(art, 0, 0);
    g.restore();
}
function rFace(g, x, y, r, lv) {
    g.save();
    const metal = R_METALS[lv < 2 ? 0 : lv < 4 ? 1 : 2], m = rMetal(g, y, r, metal);
    const gold = rMetal(g, y, r, R_METALS[2]);
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = r * .14; g.shadowOffsetY = r * .06;
    if (lv >= 7) { /* أشعة */
        g.fillStyle = gold;
        for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8 + Math.PI / 16;
            g.beginPath(); g.moveTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2);
            g.lineTo(x + Math.cos(a - .14) * r * .8, y + Math.sin(a - .14) * r * .8);
            g.lineTo(x + Math.cos(a + .14) * r * .8, y + Math.sin(a + .14) * r * .8); g.fill();
        }
    }
    g.fillStyle = m; rOcta(g, x, y, r); g.fill();
    g.shadowColor = 'transparent';
    const green = g.createRadialGradient(x, y - r * .3, r * .1, x, y, r * .8);
    green.addColorStop(0, lv >= 8 ? '#3fdcae' : '#35c3d0'); green.addColorStop(1, lv >= 8 ? '#0b7a5c' : '#0f6978');
    g.beginPath(); g.arc(x, y, r * .7, 0, Math.PI * 2); g.fillStyle = green; g.fill();
    g.lineWidth = r * .06; g.strokeStyle = gold; g.stroke();
    g.beginPath(); g.arc(x, y, r * .62, 0, Math.PI * 2); g.lineWidth = r * .018; g.stroke();
    rOrnament(g, x, y, r, lv);
    rRaised(g, x, y, r, lv);
    if (lv >= 6) { /* إكليل */
        g.fillStyle = gold;
        [-1, 1].forEach(s => {
            for (let i = 0; i < 6; i++) {
                const a = Math.PI / 2 + s * (.25 + i * .25);
                g.beginPath();
                g.ellipse(x + Math.cos(a) * r * .84, y + Math.sin(a) * r * .84, r * .13, r * .052, a + s * 1.15, 0, Math.PI * 2);
                g.fill();
            }
        });
    }
    if (lv >= 8) { /* تاج الهلال وأحجار كريمة */
        g.fillStyle = '#c62f3b';
        [0, 2, 4, 6].forEach(i => { const a = i * Math.PI / 4; if (i !== 6) { g.beginPath(); g.arc(x + Math.cos(a) * r * .85, y + Math.sin(a) * r * .85, r * .065, 0, Math.PI * 2); g.fill(); } });
        rCrescent(g, x, y - r * .98, r * .26, gold); g.fillStyle = gold; rStar(g, x, y - r * 1.06, r * .12);
    }
    g.restore();
}
/* المجسّم: سماكة معدنية ثم وجوه مشطوفة ثم لمعة زجاجية */
function rBadge(g, x, y, r, lv) {
    const metal = R_METALS[lv < 2 ? 0 : lv < 4 ? 1 : 2];
    g.save();
    g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = r * .08; g.shadowOffsetY = r * .06;
    g.fillStyle = metal[2]; rOcta(g, x, y + r * .12, r); g.fill();
    g.shadowColor = 'transparent';
    for (let i = 9; i > 0; i--) {
        g.fillStyle = i % 3 ? metal[2] : metal[1];
        rOcta(g, x, y + i * r * .012, r); g.fill();
    }
    g.restore();
    rFace(g, x, y, r, lv);
    g.save();
    g.lineJoin = 'miter';
    rOcta(g, x, y, r); g.strokeStyle = metal[2]; g.lineWidth = r * .035; g.stroke();
    rOcta(g, x, y, r * .955); g.strokeStyle = '#fff'; g.lineWidth = r * .016; g.stroke();
    g.restore();
    g.save();
    rOcta(g, x, y, r); g.moveTo(x + r * .73, y); g.arc(x, y, r * .73, 0, Math.PI * 2); g.clip('evenodd');
    for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8 - Math.PI / 2;
        g.fillStyle = i % 2 ? 'rgba(120,60,0,.10)' : 'rgba(255,255,255,.45)';
        g.beginPath(); g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1);
        g.lineTo(x + Math.cos(a + Math.PI / 8) * r * 1.1, y + Math.sin(a + Math.PI / 8) * r * 1.1);
        g.fill();
    }
    g.restore();
    g.save();
    g.beginPath(); g.arc(x, y, r * .68, 0, Math.PI * 2); g.clip();
    const gloss = g.createLinearGradient(0, y - r * .7, 0, y);
    gloss.addColorStop(0, 'rgba(255,255,255,.42)'); gloss.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gloss; g.beginPath(); g.ellipse(x, y - r * .36, r * .56, r * .34, 0, 0, Math.PI * 2); g.fill();
    g.restore();
}
/* وسام على الشاشة: البريق مقصوص على شكل الوسام نفسه */
/* كل وسام يُرسم مرة واحدة فقط ثم يُعاد استعماله، حتى تفتح الصفحة فوراً */
const rImages = [];
function rUrl(lv) {
    if (rImages[lv]) return rImages[lv];
    const cv = document.createElement('canvas'); cv.width = 330; cv.height = 330;
    const g = cv.getContext('2d'); g.scale(1.5, 1.5);
    rBadge(g, 110, 112, 80, lv);
    return rImages[lv] = cv.toDataURL();
}
function rMedal(lv, locked) {
    const wrap = makeEl('span', 'r-medal' + (locked ? ' locked' : ''));
    const spin = makeEl('span', 'r-spin');
    const img = document.createElement('img'); img.src = rUrl(lv); img.alt = 'وسام';
    spin.appendChild(img);
    if (!locked) {
        const shine = makeEl('i', 'r-shine');
        const url = 'url(' + rUrl(lv) + ')';
        shine.style.webkitMaskImage = url; shine.style.maskImage = url;
        spin.appendChild(shine);
    }
    wrap.appendChild(spin);
    if (locked) wrap.appendChild(makeEl('span', 'r-lock', '🔒'));
    return wrap;
}
/* تجهيز الأوسمة واحداً واحداً بعد فتح التطبيق */
setTimeout(function warm(i) { i = i || 0; if (i < 9) { rUrl(i); setTimeout(warm, 120, i + 1); } }, 1500);
function rStrip(current) {
    const box = makeEl('div', 'r-strip');
    for (let i = 0; i < 9; i++) box.appendChild(rMedal(i, i > current));
    return box;
}

/* الغياب والمهمة اليومية: كل يوم غياب ينقص 5 نقاط من كل قسم بدأه الطالب (بحد 10 أيام للمرة)، وكل إجابة صحيحة تسترد 5 */
const R_LOSS = 5, R_BACK = 5, R_GOAL = 20;
const rDate = key => { const p = key.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); };
function rToday(s) {
    if (!s.today || s.today.d !== rDay()) s.today = { d: rDay(), n: 0 };
    s.from = rDay();
}
function rAbsence() {
    const s = rLoad();
    if (!s.from) return 0;
    const missed = Math.round((rDate(rDay(-1)) - rDate(s.from)) / 86400000);
    if (missed <= 0) return 0;
    let lost = 0;
    Object.keys(s.sc || {}).forEach(id => {
        const d = s.sc[id], before = rPoints(s, id);
        d.abs = (d.abs || 0) + Math.min(before, R_LOSS * Math.min(missed, 10));
        lost += before - rPoints(s, id);
    });
    s.from = rDay(-1);
    rSave(s);
    return lost;
}
function rMessage(title, text) {
    closeSheet();
    const sheet = makeEl('div', 'sheet'), box = makeEl('div', 'r-msg');
    box.appendChild(makeEl('h3', '', title));
    box.appendChild(makeEl('p', '', text));
    box.appendChild(rButton('هيا بنا', () => { closeSheet(); openRihla(); }));
    box.appendChild(rButton('لاحقاً', closeSheet));
    sheet.appendChild(box);
    $('main-app').appendChild(sheet);
}
function rGreet() {
    const lost = rAbsence(), s = rLoad();
    if (lost > 0) rMessage('اشتقنا إليك 🏮', 'بسبب الغياب نقصت ' + lost + ' نقطة. كل إجابة صحيحة تسترد لك 5 نقاط.');
    else if (s.streak && s.last === rDay(-1) && s.greet !== rDay()) {
        rMessage('حافظ على شعلتك 🔥', 'لك ' + s.streak + ' يوم متتالٍ. أتمم مهمة اليوم حتى لا تنطفئ.');
        s.greet = rDay(); rSave(s);
    }
}
function rMission() {
    const s = rLoad(), n = s.today && s.today.d === rDay() ? s.today.n : 0;
    const box = makeEl('div', 'r-sec');
    const head = makeEl('h4', '', n >= R_GOAL ? 'أتممت مهمة اليوم، بارك الله فيك' : '🎯 مهمة اليوم: ' + R_GOAL + ' إجابة صحيحة');
    if (n >= R_GOAL && typeof cBadge === 'function') head.prepend(cBadge(22), ' ');
    box.appendChild(head);
    box.appendChild(makeEl('p', '', Math.min(n, R_GOAL) + ' من ' + R_GOAL + ' — الغياب ينقص من نقاطك'));
    const bar = makeEl('div', 'r-bar'), fill = makeEl('i');
    fill.style.width = Math.min(100, n / R_GOAL * 100) + '%';
    bar.appendChild(fill); box.appendChild(bar);
    return box;
}
setTimeout(rGreet, 3600);
document.addEventListener('visibilitychange', () => { if (!document.hidden && activeScreen().id !== 'quiz-screen') rGreet(); });

function openRihla() { rAbsence(); renderHome(); switchTab('rihla'); }
window.addEventListener('popstate', () => { const id = activeScreen().id; if (id === 'rihla-screen') renderHome(); if (id === 'rihla-map-screen') renderMap(); });
