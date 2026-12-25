/* رجال الفجر: تسجيل الحضور من الأذان إلى 20 دقيقة بعده، ونجمة الالتزام */
const F_MINUTES = 20;
const F_CITIES = [['حلب', 36.20, 37.16], ['دمشق', 33.51, 36.29], ['حمص', 34.73, 36.72], ['حماة', 35.13, 36.75], ['إدلب', 35.93, 36.63], ['إعزاز', 36.59, 37.05], ['الباب', 36.37, 37.51], ['اللاذقية', 35.52, 35.79], ['طرطوس', 34.89, 35.89], ['الرقة', 35.95, 39.01], ['دير الزور', 35.34, 40.14], ['الحسكة', 36.50, 40.75], ['درعا', 32.62, 36.10], ['السويداء', 32.71, 36.57], ['إسطنبول', 41.01, 28.98], ['غازي عنتاب', 37.06, 37.38]];

/* وقت أذان الفجر فلكياً: زاوية 19.5 في سوريا و18 خارجها */
function fajrTime(date, lat, lng) {
    const rad = Math.PI / 180, day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const D = day / 86400000 + 2440587.5 + (4 - lng / 15) / 24 - 2451545;
    const g = (357.529 + .98560028 * D) * rad, q = (280.459 + .98564736 * D) % 360;
    const L = (q + 1.915 * Math.sin(g) + .020 * Math.sin(2 * g)) * rad, e = (23.439 - .00000036 * D) * rad;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad / 15, decl = Math.asin(Math.sin(e) * Math.sin(L));
    const eqt = ((q / 15 - ra) % 24 + 36) % 24 - 12;
    const syria = lat > 32 && lat < 37.4 && lng > 35.5 && lng < 42.5 && !(lat > 36.8 && lng < 39);
    const h = Math.acos((-Math.sin((syria ? 19.5 : 18) * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl))) / rad / 15;
    return day + (12 - lng / 15 - eqt - h) * 3600000;
}
const fDay = t => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000; };
/* عدد أيام الالتزام: غياب يومين متتاليين يصفّر العدد */
function fStreak(days, today) {
    let n = 0, prev = null;
    [...new Set(days)].sort((a, b) => a - b).forEach(d => { if (prev !== null && d - prev >= 3) n = 0; n++; prev = d; });
    return prev === null || today - prev >= 3 ? 0 : n;
}

/* النجمة تتطور بالشكل واللون حتى 40 يوماً */
let fStarN = 0;
/* [من يوم، رؤوس النجمة، لون فاتح، لون غامق، الإطار، عدد اللمعات] */
const F_LEVELS = [[40, 8, '#fff9d6', '#f0ab00', 2, 4], [30, 8, '#f3e8ff', '#7c3aed', 2, 3], [21, 6, '#d1fae5', '#059669', 1, 3], [14, 6, '#dbeafe', '#2563eb', 1, 2], [7, 5, '#ffedd5', '#c2702c', 1, 1], [1, 5, '#ffffff', '#8ea2b8', 0, 1], [0, 5, '#f4f6f8', '#bcc5ce', 0, 0]];
function fStar(n, size) {
    const [, pts, c1, c2, ring, sparks] = F_LEVELS.find(x => n >= x[0]);
    const id = 'fs' + (++fStarN), inner = pts === 5 ? 9.5 : pts === 6 ? 11 : 12.5;
    const at = (i, r) => { const a = i * Math.PI / pts - Math.PI / 2; return (30 + r * Math.cos(a)).toFixed(2) + ',' + (30 + r * Math.sin(a)).toFixed(2); };
    const outline = [], facets = [];
    for (let i = 0; i < pts * 2; i++) {
        outline.push(at(i, i % 2 ? inner : 22));
        // أوجه متناوبة تعطي شكل الجوهرة المقطوعة
        facets.push('<polygon points="30,30 ' + at(i, i % 2 ? inner : 22) + ' ' + at(i + 1, (i + 1) % 2 ? inner : 22) + '" fill="' + (i % 2 ? '#fff' : c2) + '" opacity="' + (i % 2 ? .28 : .22) + '"/>');
    }
    const grad = (name, stops, extra) => '<linearGradient id="' + id + name + '" ' + (extra || 'x1="0" y1="0" x2="1" y2="1"') + '>' + stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + s[2] + '"/>').join('') + '</linearGradient>';
    let deco = '';
    if (ring) deco += '<circle cx="30" cy="30" r="26" fill="none" stroke="' + c2 + '" stroke-width="1.3" opacity=".75"/>';
    if (ring === 2) for (let i = 0; i < pts * 2; i++) { const p = at(i + (i % 2 ? 0 : 1), 26).split(','); deco += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.5" fill="' + c1 + '" stroke="' + c2 + '" stroke-width=".8"/>'; }
    const spots = [[47, 11, 5], [11, 45, 3.6], [12, 13, 3], [49, 46, 2.8]];
    let twinkles = '';
    spots.slice(0, sparks).forEach(([x, y, r], i) => {
        twinkles += '<path class="f-tw" style="animation-delay:' + i * .45 + 's;transform-origin:' + x + 'px ' + y + 'px" d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'z" fill="#fff" stroke="' + c2 + '" stroke-width=".5"/>';
    });
    const span = makeEl('span', 'f-star' + (n === 0 ? ' dim' : n >= 21 ? ' top' : ''));
    span.style.width = span.style.height = size + 'px';
    span.style.setProperty('--glow', c2);
    span.innerHTML = '<svg viewBox="0 0 60 60" width="100%" height="100%" aria-hidden="true"><defs>' +
        grad('b', [[0, c1, 1], [.5, c2, .72], [1, c2, 1]]) + grad('g', [[0, '#fff', .95], [1, '#fff', 0]], 'x1="0" y1="0" x2="0" y2="1"') +
        grad('s', [[0, '#fff', 0], [.5, '#fff', .9], [1, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="0"') +
        '<radialGradient id="' + id + 'h"><stop offset="0" stop-color="' + c1 + '" stop-opacity=".9"/><stop offset="1" stop-color="' + c2 + '" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="' + id + 'c"><polygon points="' + outline.join(' ') + '"/></clipPath></defs>' +
        (n ? '<circle cx="30" cy="30" r="29" fill="url(#' + id + 'h)" opacity=".55"/>' : '') + deco +
        '<polygon points="' + outline.join(' ') + '" fill="url(#' + id + 'b)"/>' + facets.join('') +
        '<g clip-path="url(#' + id + 'c)"><ellipse cx="27" cy="17" rx="21" ry="13" fill="url(#' + id + 'g)" opacity=".75"/>' +
        (n >= 7 ? '<rect class="f-sweep" x="-22" y="0" width="14" height="60" fill="url(#' + id + 's)"/>' : '') + '</g>' +
        '<polygon points="' + outline.join(' ') + '" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round" opacity=".9"/>' +
        '<polygon points="' + outline.join(' ') + '" fill="none" stroke="' + c2 + '" stroke-width=".9" stroke-linejoin="round"/>' +
        '<circle cx="30" cy="30" r="5.6" fill="url(#' + id + 'b)" stroke="#fff" stroke-width="1.3"/><ellipse cx="28.6" cy="28" rx="2.6" ry="1.7" fill="#fff" opacity=".9"/>' +
        twinkles + '</svg>';
    return span;
}
/* عبارة تشجيع حسب المستوى، وكم بقي للنجمة التالية */
function fCheer(n) {
    const text = n >= 40 ? 'ما شاء الله! أنت من رجال الفجر، اثبت على ما أنت عليه' : n >= 30 ? 'اقتربت من القمة، لا تترك ما بدأت' : n >= 21 ? 'همة عالية! صار الفجر من عاداتك' :
        n >= 14 ? 'رائع! ثباتك يكبر يوماً بعد يوم' : n >= 7 ? 'أسبوع من النور، بارك الله فيك' : n >= 1 ? 'بداية مباركة، وأحب العمل إلى الله أدومه' : 'كل فجر فرصة جديدة، ابدأ من اليوم';
    const next = [1, 7, 14, 21, 30, 40].find(x => x > n);
    const box = makeEl('div', 'f-cheer');
    box.appendChild(makeEl('b', '', text));
    if (next) box.appendChild(makeEl('span', '', next - n === 1 ? 'يوم واحد يفصلك عن النجمة التالية' : next - n === 2 ? 'يومان يفصلانك عن النجمة التالية' : 'باقي ' + (next - n) + (next - n <= 10 ? ' أيام' : ' يوماً') + ' للنجمة التالية'));
    return box;
}

let fSynced = false;
const fNow = () => Date.now() + (readStore('nabras_off', 0) || 0);
async function fTime() {
    try {
        const t0 = Date.now();
        const server = await Promise.race([fqRpc('nib_now', {}), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 5000))]);
        if (typeof server !== 'number') return;
        writeStore('nabras_off', Math.round(server - (t0 + Date.now()) / 2));
        writeStore('nabras_seen', server);
        fSynced = true;
    } catch (e) { fSynced = false; }
}
function fUpload() {
    fqFlush().catch(() => {});
    if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then(r => r.sync && r.sync.register('fajr')).catch(() => {});
}
/* يوم أجاب فيه الطالب على التحديات */
function fStudy() {
    const s = rLoad();
    if (!s.today || !s.today.n || s.today.d !== rDay()) return;
    const days = readStore('nabras_days', []), d = fDay(fNow());
    if (!days.includes(d)) writeStore('nabras_days', days.concat(d).slice(-200));
}

(function () {
    const screen = makeEl('div', 'screen'); screen.id = 'rihla-fajr-screen';
    const back = makeEl('button', 'back-btn'); back.append(makeEl('i', 'fa-solid fa-arrow-right'), ' رجوع');
    back.onclick = () => openRihla();
    const header = makeEl('div', 'header'); header.appendChild(makeEl('div', 'app-title', 'رجال الفجر'));
    const mine = makeEl('div'), list = makeEl('div');
    screen.append(back, header, mine, makeEl('h4', 'f-head', 'الأكثر التزاماً'), list);
    $('settings-screen').before(screen);
    let note = '';

    async function checkIn(btn) {
        btn.disabled = true;
        if (navigator.onLine) await fTime();
        const acc = readStore('nabras_account', null), loc = readStore('nabras_loc', null), now = fNow();
        if (now < (readStore('nabras_seen', 0) || 0) - 120000) { note = 'ساعة الموبايل غير صحيحة، اضبطها أو شغّل الإنترنت'; return draw(); }
        const start = fajrTime(new Date(now), loc.lat, loc.lng);
        if (now < start || now > start + F_MINUTES * 60000) return draw();
        const day = fDay(now), days = readStore('nabras_fajr', []);
        writeStore('nabras_seen', now);
        if (!days.includes(day)) {
            writeStore('nabras_fajr', days.concat(day).slice(-200));
            await fqAdd({ id: acc.name + '|' + day, name: acc.name, pin: acc.pin, day, at: Math.round(now), off: !(navigator.onLine && fSynced) });
            fUpload();
        }
        note = ''; draw();
    }

    function pickPlace(box) {
        box.appendChild(makeEl('p', 'f-text', 'يحتاج التطبيق إلى إذن الموقع ليعرف وقت أذان الفجر عندك. اضغط «سماح» عندما يُطلب منك'));
        const msg = makeEl('p', 'f-text');
        const ask = rButton('📍 السماح بتحديد موقعي', () => {
            msg.textContent = 'لحظة...';
            const fail = err => {
                msg.textContent = (!err ? 'موبايلك لا يدعم تحديد الموقع' : err.code === 1 ? 'إذن الموقع مرفوض، فعّله من إعدادات المتصفح لهذا التطبيق' :
                    err.code === 2 ? 'شغّل «الموقع GPS» من أعلى الشاشة ثم حاول مرة أخرى' : 'تأخر تحديد الموقع، تأكد من تشغيل GPS وحاول مرة أخرى') + '، أو اختر مدينتك';
            };
            if (!navigator.geolocation) return fail();
            navigator.geolocation.getCurrentPosition(p => { writeStore('nabras_loc', { lat: p.coords.latitude, lng: p.coords.longitude, name: 'موقعك' }); draw(); }, fail, { timeout: 30000, maximumAge: 3600000 });
        });
        ask.classList.add('f-ask');
        box.appendChild(ask);
        const select = makeEl('select', 'name-input f-city');
        select.appendChild(new Option('أو اختر مدينتك', ''));
        F_CITIES.forEach((c, i) => select.appendChild(new Option(c[0], i)));
        select.onchange = () => { const c = F_CITIES[select.value]; if (!c) return; writeStore('nabras_loc', { name: c[0], lat: c[1], lng: c[2] }); draw(); };
        box.append(select, msg);
    }

    function draw() {
        mine.innerHTML = '';
        const box = makeEl('div', 'f-card'), acc = readStore('nabras_account', null), loc = readStore('nabras_loc', null);
        mine.appendChild(box);
        if (!acc) { box.appendChild(makeEl('p', 'f-text', 'سجّل دخولك من الإعدادات لتشارك')); box.appendChild(rButton('الذهاب إلى الإعدادات', () => switchTab('settings'))); return; }
        if (!loc) return pickPlace(box);
        const now = fNow(), today = fDay(now), days = readStore('nabras_fajr', []), n = fStreak(days, today);
        const start = fajrTime(new Date(now), loc.lat, loc.lng), end = start + F_MINUTES * 60000;
        const clock = t => new Date(t).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
        box.append(fStar(n, 130), makeEl('h3', '', n + ' يوم التزام'), fCheer(n), makeEl('p', 'f-text', 'أذان الفجر اليوم (' + loc.name + '): ' + clock(start)));
        if (days.includes(today)) { const done = makeEl('p', 'f-done', 'سُجّل حضورك اليوم، تقبّل الله'); done.prepend(cBadge(30)); box.appendChild(done); }
        else {
            const open = now >= start && now <= end;
            const btn = rButton(open ? '🕌 سجّل حضوري' : now < start ? '🔒 يفتح التسجيل عند الأذان' : '🔒 أُغلق التسجيل لهذا اليوم', () => checkIn(btn), 'hero-btn quiz-btn f-btn');
            btn.disabled = !open;
            box.appendChild(btn);
            if (open) box.appendChild(makeEl('p', 'f-text', 'يُغلق الساعة ' + clock(end)));
        }
        if (note) box.appendChild(makeEl('p', 'f-note', note));
        const change = makeEl('button', 'c-skip', 'تغيير المكان');
        change.onclick = () => { localStorage.removeItem('nabras_loc'); draw(); };
        box.appendChild(change);
    }

    async function ranking() {
        const acc = readStore('nabras_account', null), say = t => { list.innerHTML = ''; list.appendChild(makeEl('p', 'muted-center', t)); };
        if (!acc) return say('');
        say('لحظة...');
        try {
            await fqFlush();
            const r = await fqRpc('nib_fajr_board', { p_name: acc.name, p_pin: acc.pin });
            if (r.status !== 'ok') return say('القائمة غير متاحة حالياً');
            const all = [...new Set(readStore('nabras_fajr', []).concat(r.days || []))].sort((a, b) => a - b).slice(-200);
            writeStore('nabras_fajr', all); draw();
            if (!r.rows.length) return say('كن أول رجال الفجر 🌟');
            list.innerHTML = '';
            r.rows.forEach(x => {
                const row = makeEl('div', 'bd-row' + (x.me ? ' bd-me' : ''));
                row.append(makeEl('span', 'bd-rank', String(x.r)), fStar(x.c, 34), makeEl('b', '', x.n + (x.me ? ' (أنت)' : '')), makeEl('span', 'bd-pts', x.c + ' يوم'));
                list.appendChild(row);
            });
        } catch (e) {
            const m = /^server (\d+)/.exec((e && e.message) || '');
            if (m) say('القائمة لسا مو مفعّلة على الخادم (رمز ' + m[1] + '). تسجيلك محفوظ');
            else say('تعذّر الوصول للخادم. جرّب بدون VPN. تسجيلك محفوظ وسيُرفع تلقائياً');
        }
    }

    const oldHome = renderHome;
    renderHome = function () {
        oldHome();
        $('rihla-body').prepend(rButton('🕌 رجال الفجر', () => { note = ''; switchTab('rihla-fajr'); draw(); ranking(); const ask = mine.querySelector('.f-ask'); if (ask) ask.click(); }, 'hero-btn quiz-btn f-open'));
    };
    const active = () => screen.classList.contains('active');
    setInterval(() => { fStudy(); if (active() && !(document.activeElement && document.activeElement.tagName === 'SELECT')) draw(); }, 15000);
    window.addEventListener('online', () => { fTime().then(fUpload); if (active()) ranking(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { fTime(); fUpload(); if (active()) draw(); } });
    window.addEventListener('popstate', () => { if (active()) { draw(); ranking(); } });
    fTime(); fUpload(); fStudy();
})();
