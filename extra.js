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
    const card = lessonCard((i + 1) + '. ' + l.q, 'shamail-' + i);
    card.appendChild(lessonBox('الجواب', [l.a]));
    if (l.words.length) card.appendChild(lessonBox('معاني المفردات', l.words));
    card.appendChild(lessonBox('الشرح', [l.sharh]));
    return card;
}
function openShamail() {
    const list = $('shamail-list');
    list.innerHTML = '';
    shamailItems.forEach((l, i) => list.appendChild(shamailCard(l, i)));
    switchTab('shamail-index');
}
function openVideos() {
    const list = $('videos-list');
    list.innerHTML = '';
    if (!videoItems.length) list.appendChild(makeEl('p', 'muted-center', 'ستضاف الدروس قريباً بإذن الله.'));
    videoItems.forEach((v, i) => {
        const item = listItem(i, v.title, 'a');
        const hint = makeEl('span', 'yt-hint');
        hint.innerHTML = '<svg viewBox="0 0 24 17" aria-hidden="true"><rect width="24" height="17" rx="4" fill="#f00"/><path d="M9.5 4.5v8l7-4z" fill="#fff"/></svg>';
        hint.append('شاهد مباشرة على يوتيوب');
        item.querySelector('.lesson-title').appendChild(hint);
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
    return /Lesson$|Chapter$|SunanTopic$|^openShamail$|^openVideos$/.test(r.fn) || (r.fn === 'startStudy' && !['fiqh', 'sunan'].includes(r.args[0]));
}
/* آخر مكان وصل إليه الطالب في كل قسم */
const P_KEY = 'nabras_places';
const P_PARENT = { openTajweedLesson: 'openTajweedIndex', openQuranWordsLesson: 'openQuranWordsIndex', openSeerahLesson: 'openSeerahIndex',
    openFiqhChapter: 'openFiqhIndex', openSunanSection: 'openSunanIndex', openSunanTopic: 'openSunanIndex' };
const placeKey = r => P_PARENT[r.fn] || (r.fn === 'startStudy' ? 'study:' + r.args[0] : r.fn);
function savePlace(place) {
    const all = readStore(P_KEY, {});
    all[placeKey(place)] = place;
    writeStore(P_KEY, all);
}
function dropPlace(key) {
    const all = readStore(P_KEY, {});
    delete all[key];
    writeStore(P_KEY, all);
}
function track(route) {
    reading = null;
    if (!isReading(route)) return;
    const title = activeScreen().querySelector('.app-title');
    reading = { fn: route.fn, args: route.args, label: title ? title.innerText : '', scroll: 0 };
    // الدرس الفرعي يُحفظ فور فتحه، والصفحة الواحدة تُحفظ عند النزول فيها
    if (P_PARENT[route.fn]) savePlace(reading);
}
function askResume(key, place) {
    if (document.querySelector('.m-ask')) return;
    const back = makeEl('div', 'm-ask'), box = makeEl('div', 'm-ask-box'), btns = makeEl('div', 'm-ask-btns col');
    const go = makeEl('button', 'm-go', 'متابعة من حيث وصلت'), again = makeEl('button', 'm-no', 'البدء من جديد');
    go.onclick = () => {
        back.remove();
        if (P_PARENT[place.fn] && routeFns.includes(place.fn)) window[place.fn](...place.args);
        setTimeout(() => { activeScreen().scrollTop = place.scroll || 0; }, 120);
    };
    again.onclick = () => { back.remove(); dropPlace(key); activeScreen().scrollTop = 0; };
    btns.append(go, again);
    box.append(makeEl('h3', '', 'هل تود المتابعة إلى حيث وصلت؟'));
    if (place.label) box.appendChild(makeEl('p', '', place.label));
    box.appendChild(btns);
    back.appendChild(box);
    document.body.appendChild(back);
}
// نقرأ المكان المحفوظ قبل أن يفتح القسم، ثم نسأل بعد فتحه
document.addEventListener('click', e => {
    const card = e.target.closest && e.target.closest('.home-section-card, .section-item');
    if (!card) return;
    const call = /^(\w+)\((?:'([^']*)')?/.exec(card.getAttribute('onclick') || '');
    if (!call) return;
    const [, fn, arg] = call;
    const key = fn !== 'startStudy' ? fn : arg === 'fiqh' ? 'openFiqhIndex' : arg === 'sunan' ? 'openSunanIndex' : 'study:' + arg;
    const place = readStore(P_KEY, {})[key];
    if (!place || (!P_PARENT[place.fn] && !(place.scroll > 200))) return;
    setTimeout(() => { if (!document.querySelector('#home-screen.active')) askResume(key, place); }, 60);
}, true);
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
    if (reading) { reading.scroll = e.target.scrollTop; savePlace(reading); }
}, true);

/* زر الرجوع داخل التطبيق يرجع إلى الشاشة السابقة نفسها وفي المكان نفسه */
document.addEventListener('click', e => {
    const back = e.target.closest && e.target.closest('.back-btn');
    if (!back || pos === 0) return;
    e.preventDefault();
    e.stopPropagation();
    history.back();
}, true);

history.replaceState({ pos: 0 }, '');
// مكان القراءة المحفوظ من النسخة السابقة
const oldLast = readStore('nabras_last', null);
if (oldLast) { savePlace(oldLast); localStorage.removeItem('nabras_last'); }
changeZoom(0);
updateMistakesCount();

/* رمز ﷺ لا يظهر على بعض الموبايلات، فنكتبه كاملاً أينما ظهر */
const SALAWAT = /\s*(?:\(\s*)?\uFDFA(?:\s*\))?/g;
function spellSalawat(node) {
    if (node.nodeType === 3) {
        if (node.nodeValue.includes('\uFDFA')) node.nodeValue = node.nodeValue.replace(SALAWAT, ' (صلى الله عليه وسلم)');
        return;
    }
    if (node.nodeType !== 1 || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
    node.childNodes.forEach(spellSalawat);
}
spellSalawat(document.body);
new MutationObserver(list => list.forEach(m => {
    if (m.type === 'characterData') spellSalawat(m.target); else m.addedNodes.forEach(spellSalawat);
})).observe(document.body, { childList: true, subtree: true, characterData: true });

/* المدن المعروفة */
const F_CITIES = [['حلب', 36.20, 37.16], ['دمشق', 33.51, 36.29], ['حمص', 34.73, 36.72], ['حماة', 35.13, 36.75], ['إدلب', 35.93, 36.63], ['إعزاز', 36.59, 37.05], ['الباب', 36.37, 37.51], ['اللاذقية', 35.52, 35.79], ['طرطوس', 34.89, 35.89], ['الرقة', 35.95, 39.01], ['دير الزور', 35.34, 40.14], ['الحسكة', 36.50, 40.75], ['درعا', 32.62, 36.10], ['السويداء', 32.71, 36.57], ['إسطنبول', 41.01, 28.98], ['غازي عنتاب', 37.06, 37.38]];
function fCity(loc) {
    if (!loc) return null;
    let best = null, min = 1;
    F_CITIES.forEach(([n, lat, lng]) => { const d = Math.hypot(loc.lat - lat, (loc.lng - lng) * Math.cos(lat * Math.PI / 180)); if (d < min) { min = d; best = n; } });
    return best || 'منطقة أخرى';
}

// أُلغي اختيار المحافظة: وقت الأذان التلقائي يُحسب على حلب للجميع
{ const c = F_CITIES[0]; writeStore('nabras_loc', { name: c[0], lat: c[1], lng: c[2] }); }

/* أيقونات مرسومة: قفل وتسجيل ونسخ بخط متوهج، ومسجد بإطار هندسي */
let fIconN = 0;
function fIcon(name, size) {
    const id = 'fi' + (++fIconN), url = 'url(#' + id + ')';
    const line = d => '<path d="' + d + '" fill="none" stroke="' + url + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    const dots = '<g fill="none" stroke="#35f0c0" stroke-width="1.8" stroke-linecap="round"><path d="M6 10h5M8.5 7.5v5"/><circle cx="42" cy="37" r="2"/><path d="M5 40h6"/></g>';
    let art;
    if (name === 'mosque') {
        let ring = '';
        for (let i = 0; i < 2; i++) ring += '<rect x="9" y="9" width="30" height="30" rx="2" transform="rotate(' + i * 45 + ' 24 24)"/>';
        art = '<g fill="none" stroke="#e8c877" stroke-width=".9" opacity=".8">' + ring + '<circle cx="24" cy="24" r="21.5"/></g>' +
            '<g fill="' + url + '"><path d="M24 13c7 4 10 8 9 14H15c-1-6 2-10 9-14z"/><path d="M14 28h20v11h-4v-4q0-4-3-5-3 1-3 5v4h0v-4q0-4-3-5-3 1-3 5v4h-4z"/>' +
            '<path d="M8 18l2-4 2 4v21H8zM36 18l2-4 2 4v21h-4z"/></g>' +
            '<path d="M25.5 5.5a3.6 3.6 0 1 0 2 6.2 3 3 0 1 1-2-6.2z" fill="#f3d488"/>';
    } else if (name === 'gear') {
        art = line('M24 17a7 7 0 1 0 .01 0') + line('M21 6h6l1 5 4 2 4-3 4 4-3 4 2 4 5 1v6l-5 1-2 4 3 4-4 4-4-3-4 2-1 5h-6l-1-5-4-2-4 3-4-4 3-4-2-4-5-1v-6l5-1 2-4-3-4 4-4 4 3 4-2z');
    } else if (name === 'lock') {
        art = line('M15 21v-6a9 9 0 0 1 18 0v6M11 24q0-3 3-3h20q3 0 3 3v14q0 3-3 3H14q-3 0-3-3z') + line('M24 29a2.6 2.6 0 1 0 .01 0M24 34v3') + dots;
    } else if (name === 'join') {
        art = line('M20 9a7.5 7.5 0 1 0 .01 0M7 40q0-13 13-13t13 13') + line('M37 17v12M31 23h12');
    } else if (name === 'city') {
        art = line('M24 5c-8 0-13 6-13 13 0 9 13 19 13 19s13-10 13-19c0-7-5-13-13-13z') + line('M24 13a5 5 0 1 0 .01 0M12 43h24');
    } else if (name === 'telegram') {
        art = line('M42 8L6 22l12 5 3 13 7-9 10 8zM18 27l24-19L25 32');
    } else if (name === 'whatsapp') {
        art = line('M8 41l3-9a17 17 0 1 1 6 6z') + line('M18 17c-1 8 6 15 13 14l2-4-6-3-2 3q-5-2-7-7l3-2-2-5z');
    } else if (name === 'leave') {
        art = line('M20 8H11q-3 0-3 3v26q0 3 3 3h9') + line('M20 24h22M33 15l9 9-9 9');
    } else if (name === 'trash') {
        art = line('M9 13h30M19 13V8h10v5M13 13l2 26q0 3 3 3h12q3 0 3-3l2-26') + line('M20 21v13M28 21v13');
    } else if (name === 'user') {
        art = line('M24 8a8.5 8.5 0 1 0 .01 0M9 41q0-14 15-14t15 14');
    } else if (name === 'refresh') {
        art = line('M39 20a16 16 0 0 0-29-3M9 28a16 16 0 0 0 29 3') + line('M9 7v11h11M39 41V30H28');
    } else if (name === 'star') {
        art = line('M24 6l5.500 12 13 1.500-9.500 9 2.500 13L24 35l-11.500 6.500 2.500-13-9.500-9 13-1.500z');
    } else if (name === 'book') {
        art = line('M24 12q-8-6-18-3v28q10-3 18 3 8-6 18-3V9q-10-3-18 3v28');
    } else if (name === 'trophy') {
        art = line('M15 8h18v10a9 9 0 0 1-18 0zM15 12H8q0 10 9 11M33 12h7q0 10-9 11M24 27v8M16 41h16M19 35h10');
    } else if (name === 'cloud') {
        art = line('M14 37a9 9 0 0 1-1-18 12 12 0 0 1 23-2 10 10 0 0 1-1 20z') + line('M18 28l5 5 9-10');
    } else if (name === 'clock') {
        art = line('M24 7a17 17 0 1 0 .01 0M24 14v11l8 5');
    } else if (name === 'copy') {
        art = line('M18 17q0-3 3-3h15q3 0 3 3v21q0 3-3 3H21q-3 0-3-3z') + line('M31 8H13q-3 0-3 3v23') + line('M24 24h9M24 31h9');
    } else {
        art = line('M24 7a17 17 0 1 0 .01 0') + line('M16 24.5l6 6 11-12') + dots;
    }
    const red = name === 'leave' || name === 'trash';
    const stops = name === 'mosque' ? ['#6ff5c8', '#0fae86'] : red ? ['#ff5a5a', '#ffa08a'] : ['#2bff9a', '#27b7ff'];
    const span = makeEl('span', 'f-ic' + (name === 'mosque' ? ' mq' : red ? ' rd' : ''));
    span.style.width = span.style.height = size + 'px';
    span.innerHTML = '<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="8" y1="44" x2="42" y2="6">' +
        '<stop offset="0" stop-color="' + stops[0] + '"/><stop offset="1" stop-color="' + stops[1] + '"/></linearGradient></defs>' + art + '</svg>';
    return span;
}


/* زر تثبيت التطبيق: يظهر لمن فتح الرابط من المتصفح */
(function () {
    const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone || window.Capacitor;
    if (installed) return;
    const bar = document.createElement('div'); bar.className = 'pwa-bar';
    bar.innerHTML = '<button type="button" class="pwa-btn"><img src="icon.png" alt=""><span>قم بتثبيت التطبيق</span></button>' +
        '<button type="button" class="pwa-x" aria-label="إغلاق">×</button><p class="pwa-help" hidden></p>';
    const help = bar.querySelector('.pwa-help');
    bar.querySelector('.pwa-x').onclick = () => bar.remove();
    bar.querySelector('.pwa-btn').onclick = async () => {
        const ask = window.nibInstall;
        if (ask) {
            window.nibInstall = null;
            ask.prompt();
            const choice = await ask.userChoice;
            if (choice.outcome === 'accepted') bar.remove();
            return;
        }
        // المتصفحات التي لا تعرض نافذة التثبيت: نشرح الطريقة
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        help.textContent = ios ? 'في متصفح Safari: اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية».'
            : 'افتح الرابط في متصفح Chrome، ثم اضغط القائمة ⋮ واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».';
        help.hidden = false;
    };
    window.addEventListener('appinstalled', () => bar.remove());
    document.body.appendChild(bar);
})();

/* خانات الإعدادات مطوية: يظهر محتواها عند الضغط على عنوانها */
(function () {
    const settings = document.getElementById('settings-screen');
    settings.addEventListener('click', e => {
        const head = e.target.closest('.c-card > .c-head');
        if (!head) return;
        const card = head.parentNode, open = !card.classList.contains('open');
        settings.querySelectorAll('.c-card.open').forEach(x => x.classList.remove('open'));
        card.classList.toggle('open', open);
    });
    document.getElementById('nav-settings').addEventListener('click', () => settings.querySelectorAll('.c-card.open').forEach(x => x.classList.remove('open')));
})();

// لا تظهر قائمة «نسخ / تنزيل» عند الضغط المطوّل، إلا في خانات الكتابة
document.addEventListener('contextmenu', e => { if (!(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); });

/* مشغّل صوت الحديث: زر تشغيل وإيقاف، وشريط للتقديم والتأخير */
const listenAll = [];
function listenStop() { listenAll.forEach(a => a.pause()); }
function listenButton(src) {
    const icon = d => '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + d + '</svg>';
    const PLAY = icon('<path d="M8 5.500v13a1 1 0 0 0 1.500.9l10-6.500a1 1 0 0 0 0-1.700l-10-6.500A1 1 0 0 0 8 5.500z"/>');
    const PAUSE = icon('<rect x="6.500" y="5" width="4" height="14" rx="1.200"/><rect x="13.500" y="5" width="4" height="14" rx="1.200"/>');
    const box = makeEl('div', 'player'), bar = makeEl('input', 'player-bar'), times = makeEl('div', 'player-times');
    const now = makeEl('span', '', '0:00'), total = makeEl('span', '', '--:--'), button = makeEl('button', 'player-btn');
    bar.type = 'range'; bar.min = 0; bar.max = 1000; bar.value = 0; bar.setAttribute('aria-label', 'موضع الصوت');
    button.type = 'button';
    times.append(now, total);
    box.append(makeEl('small', '', 'استمع للحديث'), bar, times, button);

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = src;
    listenAll.push(audio);
    let dragging = false, wanted = null; // موضع اختاره الطالب قبل أن يجهز الصوت
    const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
    const fill = () => bar.style.setProperty('--p', (bar.value / 10) + '%');
    const state = () => {
        button.innerHTML = audio.paused ? PLAY : PAUSE;
        button.setAttribute('aria-label', audio.paused ? 'تشغيل' : 'إيقاف');
    };
    const move = () => {
        if (dragging || !isFinite(audio.duration)) return;
        bar.value = audio.currentTime / audio.duration * 1000;
        now.textContent = clock(audio.currentTime);
        fill();
    };
    const seek = () => {
        if (wanted === null || !isFinite(audio.duration)) return;
        audio.currentTime = wanted * audio.duration;
        wanted = null;
    };
    audio.onloadedmetadata = () => { total.textContent = clock(audio.duration); seek(); };
    audio.ontimeupdate = move;
    audio.onplay = audio.onpause = state;
    audio.onended = () => { audio.currentTime = 0; state(); move(); };
    bar.oninput = () => {
        dragging = true;
        fill();
        if (isFinite(audio.duration)) now.textContent = clock(bar.value / 1000 * audio.duration);
    };
    bar.onchange = () => { dragging = false; wanted = bar.value / 1000; seek(); };
    button.onclick = () => {
        if (!audio.paused) return audio.pause();
        listenStop();
        if (audio.error) audio.load(); // أعد المحاولة إن فشل التحميل سابقاً
        audio.play().catch(state);
    };
    state(); fill();
    return box;
}
new MutationObserver(() => { if (!$('study-screen').classList.contains('active')) listenStop(); })
    .observe($('study-screen'), { attributes: true, attributeFilter: ['class'] });

/* زر «نسخ» أسفل الحديث: ينسخ النص من البيانات كما هو بتشكيله */
function copyButton(text) {
    const button = makeEl('button', 'copy-btn'), label = makeEl('span', '', 'نسخ');
    button.type = 'button';
    button.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/></svg>';
    button.appendChild(label);
    const old = () => {
        const area = makeEl('textarea');
        area.value = text; area.readOnly = true; area.style.cssText = 'position:fixed;top:0;opacity:0';
        document.body.appendChild(area); area.select();
        const ok = document.execCommand('copy');
        area.remove();
        return ok;
    };
    let timer;
    const say = ok => {
        label.textContent = ok ? 'تم النسخ ✓' : 'لم يُنسخ';
        clearTimeout(timer); timer = setTimeout(() => { label.textContent = 'نسخ'; }, 1800);
    };
    button.onclick = () => {
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => say(true), () => say(old()));
        else say(old());
    };
    return button;
}
