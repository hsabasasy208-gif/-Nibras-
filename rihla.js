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
function renderHome() {
    const s = rLoad(), box = $('rihla-body');
    box.innerHTML = '';
    box.appendChild(rRankBox(rAllPoints(s), rMaxAll(), 'وسامك العام'));
    box.appendChild(makeEl('div', 'r-top', '🏮 ' + rTotal(s) + ' فانوس   ⭐ ' + rStarTotal(s) + '   🔥 ' + rStreak(s) + ' يوم'));
    box.appendChild(rMission());
    box.appendChild(rStrip(rLevel(rAllPoints(s), rMaxAll())));
    box.appendChild(rButton('🏆 التحدي الشامل', () => startQuiz('all')));
    rSections.forEach(sec => {
        const count = rStages(sec).length;
        if (!count) return;
        const done = rDone(s, sec.id);
        const card = rRankBox(rPoints(s, sec.id), rMax(sec), sec.name);
        card.querySelector('.r-info').appendChild(makeEl('p', '', done + ' من ' + count + ' فانوس'));
        card.onclick = () => { rSec = sec; renderMap(); switchTab('rihla-map'); };
        box.appendChild(card);
        if (done >= count) box.appendChild(rButton('🎓 شهادة إتمام ' + sec.name, () => rCard(sec)));
    });
    box.appendChild(rButton('📤 بطاقة وسامي', () => rCard(null)));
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
function rStartStage() {
    rActive = true;
    rStartLevel = rLevel(rPoints(rLoad(), rSec.id), rMax(rSec));
    currentCategory = 'rihla';
    currentQuestions = shuffle(rStages(rSec)[rIndex].map(rSec.make));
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
    const key = q.q + '|' + (q.context || '') + '|' + q.options[q.a], before = rPoints(s, rSec.id);
    if (!isCorrect) d.pen = Math.min(d.pen + 5, Object.keys(d.m).length * 10);
    else if (!d.m[key]) d.m[key] = 1;
    else d.pen = Math.max(0, d.pen - 2);
    rSave(s);
    const diff = rPoints(s, rSec.id) - before;
    if (diff) $('feedback').innerText += diff > 0 ? '  (+' + diff + ')' : '  (−' + (-diff) + ' نقاط)';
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
const R_METALS = [['#f3c9a0', '#c07c45', '#6e3f1c'], ['#ffffff', '#b9c6cf', '#66757f'], ['#fff1b8', '#e0b04a', '#8f5f10']];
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
    g.closePath(); g.fill(); g.restore();
}
/* سيف معقوف بمقبض ذهبي */
function rSword(g, x, y, r, angle) {
    g.save(); g.translate(x, y); g.rotate(angle);
    const blade = g.createLinearGradient(-r * .1, 0, r * .15, 0);
    blade.addColorStop(0, '#ffffff'); blade.addColorStop(1, '#93a6b3');
    g.fillStyle = blade; g.strokeStyle = '#e9bd55'; g.lineWidth = r * .022;
    g.beginPath();
    g.moveTo(-r * .055, r * .24);
    g.quadraticCurveTo(-r * .09, -r * .3, r * .2, -r * .74);
    g.quadraticCurveTo(r * .13, -r * .34, r * .065, r * .24);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = rMetal(g, r * .38, r * .2, R_METALS[2]);
    g.fillRect(-r * .17, r * .23, r * .34, r * .065);
    g.fillRect(-r * .04, r * .29, r * .08, r * .2);
    g.beginPath(); g.arc(0, r * .53, r * .065, 0, Math.PI * 2); g.fill();
    g.restore();
}
function rDome(g, x, y, r, fill) {
    g.save(); g.fillStyle = fill;
    g.beginPath();
    g.moveTo(x - r * .34, y + r * .16);
    g.bezierCurveTo(x - r * .46, y - r * .14, x - r * .1, y - r * .2, x, y - r * .4);
    g.bezierCurveTo(x + r * .1, y - r * .2, x + r * .46, y - r * .14, x + r * .34, y + r * .16);
    g.fill();
    g.fillRect(x - r * .4, y + r * .18, r * .8, r * .2);
    [-1, 1].forEach(s => { g.fillRect(x + s * r * .46 - r * .035, y - r * .14, r * .07, r * .52); rStar(g, x + s * r * .46, y - r * .2, r * .07); });
    g.fillStyle = '#0a3a40';
    [-.22, 0, .22].forEach(dx => { g.beginPath(); g.arc(x + dx * r, y + r * .29, r * .055, Math.PI, 0); g.rect(x + dx * r - r * .055, y + r * .29, r * .11, r * .09); g.fill(); });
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
    green.addColorStop(0, lv >= 8 ? '#1d8f6f' : '#19707a'); green.addColorStop(1, lv >= 8 ? '#05382b' : '#072a33');
    g.beginPath(); g.arc(x, y, r * .7, 0, Math.PI * 2); g.fillStyle = green; g.fill();
    g.lineWidth = r * .06; g.strokeStyle = gold; g.stroke();
    g.beginPath(); g.arc(x, y, r * .62, 0, Math.PI * 2); g.lineWidth = r * .018; g.stroke();
    g.fillStyle = m;
    if (lv === 0) rStar(g, x, y, r * .34);
    else if (lv === 1) { rCrescent(g, x, y - r * .02, r * .4, m); rStar(g, x, y - r * .1, r * .2); }
    else if (lv === 2) rSword(g, x, y + r * .06, r * .82, Math.PI / 7);
    else if (lv <= 4) {
        rSword(g, x, y + r * .06, r * .78, Math.PI / 4.5);
        g.save(); g.translate(x, 0); g.scale(-1, 1); rSword(g, 0, y + r * .06, r * .78, Math.PI / 4.5); g.restore();
        if (lv === 4) { g.fillStyle = gold; rStar(g, x, y - r * .36, r * .16); }
    } else {
        if (lv >= 6) {
            rSword(g, x, y, r * .95, Math.PI / 3.6);
            g.save(); g.translate(x, 0); g.scale(-1, 1); rSword(g, 0, y, r * .95, Math.PI / 3.6); g.restore();
        }
        rDome(g, x, y + r * .04, lv >= 6 ? r * .82 : r, gold);
    }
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
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = r * .18; g.shadowOffsetY = r * .12;
    g.fillStyle = metal[2]; rOcta(g, x, y + r * .12, r); g.fill();
    g.shadowColor = 'transparent';
    for (let i = 9; i > 0; i--) {
        g.fillStyle = i % 3 ? metal[2] : metal[1];
        rOcta(g, x, y + i * r * .012, r); g.fill();
    }
    g.restore();
    rFace(g, x, y, r, lv);
    g.save();
    rOcta(g, x, y, r); g.moveTo(x + r * .73, y); g.arc(x, y, r * .73, 0, Math.PI * 2); g.clip('evenodd');
    for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8 - Math.PI / 2;
        g.fillStyle = i % 2 ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.30)';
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
function rMedal(lv, locked) {
    const wrap = makeEl('span', 'r-medal' + (locked ? ' locked' : ''));
    const spin = makeEl('span', 'r-spin');
    const cv = document.createElement('canvas'); cv.width = 220; cv.height = 220;
    rBadge(cv.getContext('2d'), 110, 112, 80, lv);
    spin.appendChild(cv);
    if (!locked) {
        const shine = makeEl('i', 'r-shine');
        const url = 'url(' + cv.toDataURL() + ')';
        shine.style.webkitMaskImage = url; shine.style.maskImage = url;
        spin.appendChild(shine);
    }
    wrap.appendChild(spin);
    return wrap;
}
function rStrip(current) {
    const box = makeEl('div', 'r-strip');
    for (let i = 0; i < 9; i++) box.appendChild(rMedal(i, i > current));
    return box;
}

/* البطاقة الفاخرة والشهادة: صورة يرسلها الطالب */
function rCard(sec) {
    const s = rLoad();
    const name = (readRawName() || '').trim();
    if (!name) { alert('اكتب اسمك أولاً في خانة «اسمي» بالإعدادات.'); switchTab('settings'); return; }
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1500;
    const g = c.getContext('2d');
    const bg = g.createRadialGradient(540, 450, 50, 540, 750, 1100);
    bg.addColorStop(0, '#12525a'); bg.addColorStop(.55, '#0a2f37'); bg.addColorStop(1, '#04161b');
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1500);
    g.fillStyle = 'rgba(255,220,140,.06)';
    for (let y = 100; y < 1450; y += 130) for (let x = 100; x < 1050; x += 130) rStar(g, x, y, 34);
    const gold = rGold(g, 0, 1500);
    g.strokeStyle = gold; g.lineWidth = 16; g.strokeRect(28, 28, 1024, 1444);
    g.lineWidth = 3; g.strokeRect(54, 54, 972, 1392);
    g.fillStyle = gold;
    [[54, 54], [1026, 54], [54, 1446], [1026, 1446]].forEach(p => rStar(g, p[0], p[1], 40));
    g.textAlign = 'center'; g.direction = 'rtl';
    const line = (t, x, y, size, color, width) => { g.fillStyle = color || '#f7efd8'; g.font = '800 ' + size + 'px Cairo, sans-serif'; g.fillText(t, x, y, width || 900); };
    const points = sec ? rPoints(s, sec.id) : rAllPoints(s);
    const lv = rLevel(points, sec ? rMax(sec) : rMaxAll());
    line('نِبراسُ الفتى المُسلم', 540, 155, 60, rGold(g, 100, 170));
    line(sec ? '✦  شهادة إتمام  ✦' : '✦  بطاقة الشرف  ✦', 540, 235, 40);
    rBadge(g, 540, 450, 150, lv);
    line(name, 540, 720, 82, rGold(g, 650, 740));
    
    if (sec) {
        line('أتمّ بحمد الله جميع مراحل', 540, 960, 46);
        line(sec.name, 540, 1055, 64, rGold(g, 1000, 1075));
        line(points + ' نقطة', 540, 1170, 48);
    } else {
        [['النقاط', points], ['الفوانيس', rTotal(s)], ['أيام متتالية', rStreak(s)]].forEach((it, i) => {
            const x = 820 - i * 280;
            g.strokeStyle = gold; g.lineWidth = 3; g.strokeRect(x - 125, 865, 250, 140);
            line(String(it[1]), x, 935, 56, '#ffe39a', 230); line(it[0], x, 985, 30, '#f7efd8', 230);
        });
        const medals = rSections.filter(x => rPoints(s, x.id) > 0);
        if (medals.length) line('أوسمة الأقسام', 540, 1070, 36, '#ffe39a');
        medals.forEach((x, i) => {
            const row = Math.floor(i / 5), inRow = Math.min(5, medals.length - row * 5);
            const cx = 540 + ((inRow - 1) / 2 - i % 5) * 190, cy = 1155 + row * 140;
            rBadge(g, cx, cy, 45, rLevel(rPoints(s, x.id), rMax(x)));
            line(x.name.split(' ').slice(0, 2).join(' '), cx, cy + 75, 24, '#f7efd8', 175);
        });
    }
    line(new Date().toLocaleDateString('ar-SY'), 540, 1425, 32, '#cdbb8a');
    c.toBlob(async blob => {
        const file = new File([blob], 'nibras.png', { type: 'image/png' });
        try {
            if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
        } catch (e) { if (e.name === 'AbortError') return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'nibras.png';
        document.body.appendChild(a); a.click(); a.remove();
    });
}
function readRawName() { try { return localStorage.getItem('nabras_username') || $('user-name-input').value; } catch (e) { return $('user-name-input').value; } }
/* الغياب والمهمة اليومية: كل يوم غياب ينقص 5 نقاط من كل قسم بدأه الطالب (بحد 10 أيام للمرة)، وكل إجابة صحيحة تسترد 5 */
const R_LOSS = 5, R_BACK = 5, R_GOAL = 20;
const rDate = key => { const p = key.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); };
function rToday(s) {
    if (!s.today || s.today.d !== rDay()) s.today = { d: rDay(), n: 0 };
    if (s.last !== rDay()) { s.streak = rStreak(s) + 1; s.last = rDay(); }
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
        rMessage('حافظ على شعلتك 🔥', 'لك ' + s.streak + ' يوم متتالٍ. أجب اليوم حتى لا تنطفئ.');
        s.greet = rDay(); rSave(s);
    }
}
function rMission() {
    const s = rLoad(), n = s.today && s.today.d === rDay() ? s.today.n : 0;
    const box = makeEl('div', 'r-sec');
    box.appendChild(makeEl('h4', '', n >= R_GOAL ? '✅ أتممت مهمة اليوم، بارك الله فيك' : '🎯 مهمة اليوم: ' + R_GOAL + ' إجابة صحيحة'));
    box.appendChild(makeEl('p', '', Math.min(n, R_GOAL) + ' من ' + R_GOAL + ' — الغياب ينقص من نقاطك'));
    const bar = makeEl('div', 'r-bar'), fill = makeEl('i');
    fill.style.width = Math.min(100, n / R_GOAL * 100) + '%';
    bar.appendChild(fill); box.appendChild(bar);
    return box;
}
setTimeout(rGreet, 3600);
document.addEventListener('visibilitychange', () => { if (!document.hidden && activeScreen().id !== 'quiz-screen') rGreet(); });

function openRihla() { rAbsence(); renderHome(); switchTab('rihla'); }
window.addEventListener('popstate', () => { renderHome(); renderMap(); });
