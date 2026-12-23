/* إضافات نبراس: الشمائل، الدروس المرئية، عدد أسئلة التحدي، الأخطاء، متابعة القراءة، حجم الخط، زر الرجوع */
const shamailItems = (typeof shamailData !== 'undefined') ? shamailData : [];
const videoItems = (typeof videosData !== 'undefined') ? videosData : [];
const $ = id => document.getElementById(id);

function readStore(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; } }
function writeStore(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }

/* ---------- الشمائل والدروس المرئية ---------- */
function listItem(index, title, tag) {
    const item = makeEl(tag || 'div', 'lesson-item');
    item.appendChild(makeEl('div', 'lesson-number', String(index + 1)));
    item.appendChild(makeEl('div', 'lesson-title', title));
    return item;
}
function shamailCard(l, i) {
    const card = makeEl('div', 'study-card shamail-card');
    card.id = 'shamail-' + i;
    card.appendChild(makeEl('h4', 'sh-q', (i + 1) + '. ' + l.q));
    card.appendChild(makeEl('div', 'sh-a', l.a));
    if (l.words.length) {
        const box = makeEl('div', 'sh-words');
        box.appendChild(makeEl('div', 'sh-label', 'معاني المفردات'));
        l.words.forEach(([w, m]) => {
            const row = makeEl('div', 'sh-row');
            row.appendChild(makeEl('b', '', w + ': '));
            row.appendChild(makeEl('span', '', m));
            box.appendChild(row);
        });
        card.appendChild(box);
    }
    const s = makeEl('div', 'sh-sharh');
    s.appendChild(makeEl('b', '', 'الشرح: '));
    s.appendChild(makeEl('span', '', l.sharh));
    card.appendChild(s);
    return card;
}
function openShamail() {
    const list = $('shamail-list');
    list.innerHTML = '';
    if (typeof shamailNote !== 'undefined') list.appendChild(makeEl('p', 'muted-center sh-note', shamailNote));
    shamailItems.forEach((l, i) => list.appendChild(shamailCard(l, i)));
    switchTab('shamail-index');
}
function openVideos() {
    const list = $('videos-list');
    list.innerHTML = '';
    if (!videoItems.length) list.appendChild(makeEl('p', 'muted-center', 'ستضاف الدروس قريباً بإذن الله.'));
    videoItems.forEach((v, i) => {
        const item = listItem(i, v.title, 'a');
        if (/^https?:\/\//.test(v.url)) { item.href = v.url; item.target = '_blank'; item.rel = 'noopener'; }
        list.appendChild(item);
    });
    switchTab('videos');
}

const baseSearch = performSearch;
performSearch = function (query) {
    baseSearch(query);
    const qy = norm((query || '').trim());
    if (!qy) return;
    const found = [];
    shamailItems.forEach((l, i) => { if (matches(qy, l.q, l.a, l.sharh, l.words.flat().join(' '))) found.push(['الشمائل النبوية', l.q, () => { openShamail(); setTimeout(() => $('shamail-' + i).scrollIntoView(), 150); }]); });
    videoItems.forEach(v => { if (matches(qy, v.title)) found.push(['الدروس المرئية', v.title, () => openVideos()]); });
    if (!found.length) return;
    const box = $('search-results');
    if (!box.querySelector('.search-result-item')) box.innerHTML = '';
    found.reverse().forEach(([tag, title, go]) => {
        const card = makeEl('div', 'search-result-item clickable');
        card.appendChild(makeEl('span', 'result-tag', tag));
        card.appendChild(makeEl('h4', '', title));
        card.onclick = go;
        box.prepend(card);
    });
};

/* ---------- عدد أسئلة التحدي ومراجعة الأخطاء ---------- */
let quizLimit = 0;
const baseBuild = buildChallenge;
buildChallenge = function (category, limit) {
    if (category === 'mistakes') return shuffle(readStore('nabras_mistakes', []).slice());
    return baseBuild(category, limit || quizLimit || undefined);
};

function closeSheet() { document.querySelectorAll('.sheet').forEach(s => s.remove()); }
const baseStartQuiz = startQuiz;
function runQuiz(category, limit) {
    quizLimit = limit;
    baseStartQuizRoute(category);
}
function baseStartQuizRoute(category) {
    baseStartQuiz(category);
    if (category === 'mistakes') $('quiz-title').innerText = 'مراجعة أخطائي';
}
startQuiz = function (category) {
    if (category === 'all' || category === 'mistakes') return runQuiz(category, 0);
    closeSheet();
    const sheet = makeEl('div', 'sheet');
    const box = makeEl('div');
    box.appendChild(makeEl('h3', '', 'كم سؤالاً تريد؟'));
    [10, 20, 50, 0].forEach(n => {
        const b = makeEl('button', 'hero-btn', n ? n + ' سؤالاً' : 'كل الأسئلة');
        b.onclick = () => { closeSheet(); runQuiz(category, n); };
        box.appendChild(b);
    });
    sheet.appendChild(box);
    sheet.onclick = e => { if (e.target === sheet) closeSheet(); };
    $('main-app').appendChild(sheet);
};
restartQuiz = () => runQuiz(currentCategory, quizLimit);

function updateMistakesCount() { setText('mistakes-count', readStore('nabras_mistakes', []).length + ' سؤالاً'); }
function openMistakes() {
    if (!readStore('nabras_mistakes', []).length) { alert('لا توجد أخطاء محفوظة، أحسنت!'); return; }
    startQuiz('mistakes');
}
const baseCheck = checkAnswer;
checkAnswer = function (isCorrect, btn) {
    if (!canAnswer) return;
    const q = currentQuestions[currentQuestion];
    const same = m => m.q === q.q && m.context === q.context && m.options[m.a] === q.options[q.a];
    let list = readStore('nabras_mistakes', []).filter(m => !same(m));
    if (!isCorrect) list = [q].concat(list).slice(0, 200);
    writeStore('nabras_mistakes', list);
    updateMistakesCount();
    baseCheck(isCorrect, btn);
};

/* ---------- حجم الخط ---------- */
function changeZoom(step) {
    let z = Number(readStore('nabras_zoom', 1)) || 1;
    z = Math.min(1.5, Math.max(0.9, Math.round((z + step) * 10) / 10));
    writeStore('nabras_zoom', z);
    document.documentElement.style.setProperty('--text-zoom', z);
    setText('zoom-value', Math.round(z * 100) + '%');
}

/* ---------- زر الرجوع ومتابعة القراءة ---------- */
const routeFns = ['switchTab', 'startStudy', 'openTajweedIndex', 'openTajweedLesson', 'openQuranWordsIndex', 'openQuranWordsLesson',
    'openSeerahIndex', 'openSeerahLesson', 'openFiqhIndex', 'openFiqhChapter', 'openSunanIndex', 'openSunanSection', 'openSunanTopic',
    'openShamail', 'openVideos'];
const original = {};
let stack = [{ fn: 'switchTab', args: ['home'], scroll: 0 }];
let pos = 0, depth = 0, reading = null;
const sameRoute = (a, b) => a.fn === b.fn && JSON.stringify(a.args) === JSON.stringify(b.args);
const isQuiz = r => r.fn === 'switchTab' && (r.args[0] === 'quiz' || r.args[0] === 'result');
const activeScreen = () => document.querySelector('.screen.active');

function isReading(r) {
    return /Lesson$|Chapter$|SunanTopic$|^openShamail$/.test(r.fn) || (r.fn === 'startStudy' && !['fiqh', 'sunan'].includes(r.args[0]));
}
function showContinue() {
    const last = readStore('nabras_last', null);
    const btn = $('continue-btn');
    btn.style.display = last ? '' : 'none';
    if (last) btn.textContent = 'تابع القراءة: ' + last.label;
}
function continueReading() {
    const last = readStore('nabras_last', null);
    if (!last || !routeFns.includes(last.fn)) return;
    window[last.fn](...last.args);
    setTimeout(() => { activeScreen().scrollTop = last.scroll || 0; }, 80);
}
function track(route) {
    reading = null;
    if (route.fn === 'switchTab' && route.args[0] === 'home') showContinue();
    if (!isReading(route)) return;
    const title = activeScreen().querySelector('.app-title');
    reading = { fn: route.fn, args: route.args, label: title ? title.innerText : '', scroll: 0 };
    writeStore('nabras_last', reading);
}
function record(route) {
    if (sameRoute(route, stack[pos])) return;
    stack[pos].scroll = stack[pos].lastScroll || 0;
    if (pos > 0 && sameRoute(route, stack[pos - 1])) { history.back(); return; }
    const replace = route.args[0] === 'result';
    if (!replace) pos++;
    stack.length = pos;
    stack[pos] = route;
    history[replace ? 'replaceState' : 'pushState']({ pos: pos }, '');
}
routeFns.forEach(name => {
    original[name] = window[name];
    window[name] = function (...args) {
        depth++;
        try { original[name](...args); } finally { depth--; }
        if (depth === 0) {
            const route = { fn: name, args: args };
            record(route);
            track(route);
        }
    };
});
window.addEventListener('popstate', e => {
    closeSheet();
    clearTimeout(advanceTimeout);
    pos = (e.state && e.state.pos) || 0;
    const route = stack[pos] || stack[0];
    if (isQuiz(route) && pos > 0) { history.back(); return; }
    depth++;
    try { original[route.fn](...route.args); } finally { depth--; }
    track(route);
    setTimeout(() => { activeScreen().scrollTop = route.scroll || 0; }, 80);
});
document.addEventListener('scroll', e => {
    if (!e.target.classList || !e.target.classList.contains('screen') || !e.target.classList.contains('active')) return;
    stack[pos].lastScroll = e.target.scrollTop;
    if (reading) { reading.scroll = e.target.scrollTop; writeStore('nabras_last', reading); }
}, true);

history.replaceState({ pos: 0 }, '');
changeZoom(0);
updateMistakesCount();
showContinue();
