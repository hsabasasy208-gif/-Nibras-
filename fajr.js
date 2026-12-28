/* رجال الفجر: تسجيل الحضور من الأذان إلى 20 دقيقة بعده، ونجمة الالتزام */
const F_MINUTES = 20;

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
/* وقت التسجيل: ما يحدده صاحب الحملة، وإلا من الأذان إلى 20 دقيقة بعده */
function fWindow(now, loc) {
    const acc = readStore('nabras_account', null), w = readStore('nabras_win', null);
    if (acc && w && w.n === acc.name) {
        const at = min => new Date(now).setHours(0, min, 0, 0);
        return { start: at(w.from), end: at(w.to) + 59999, custom: true };
    }
    const start = fajrTime(new Date(now), loc.lat, loc.lng);
    return { start, end: start + F_MINUTES * 60000 };
}
/* يبقى معروفاً على الموبايل أن صاحب الحساب منشئ حملة */
function fOwn(acc, q) {
    if (q && q.owner) writeStore('nabras_own', { n: acc.name, from: q.from, to: q.to });
    else localStorage.removeItem('nabras_own');
    if (window.fTimeSetting) fTimeSetting();
}
/* يجلب وقت الحملة الحالي حتى يفتح الزر ويغلق في موعده تلقائياً */
async function fWinSync() {
    const acc = readStore('nabras_account', null);
    if (!acc || acc.stale || !navigator.onLine) return;
    try {
        const r = await fqRpc('nib_mosque', { p_name: acc.name, p_pin: acc.pin, p_action: 'mine', p_arg: null, p_city: fCity(readStore('nabras_loc', null)) });
        if (r.status !== 'ok') return;
        const q = r.mosque;
        if (q && q.from != null) writeStore('nabras_win', { n: acc.name, from: q.from, to: q.to });
        else localStorage.removeItem('nabras_win');
        fOwn(acc, q);
    } catch (e) {}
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
    back.onclick = () => switchTab('home');
    const header = makeEl('div', 'header'); header.appendChild(makeEl('div', 'app-title', 'رجال الفجر'));
    const mine = makeEl('div'), camp = makeEl('div'), tabs = makeEl('div', 'm-tabs'), list = makeEl('div');
    screen.append(back, header, mine, camp, tabs, list);
    $('settings-screen').before(screen);
    let note = '';

    // مرة واحدة في اليوم، سواء سجل الطالب بنفسه أو سجله المعلم
    function flame(day) {
        const name = readStore('nabras_account', {}).name, key = name + '|' + day, days = readStore('nabras_fajr', []);
        if (readStore('nabras_flame', '') === key) return;
        writeStore('nabras_flame', key);
        showFlame('fajr', fStreak(days, day), days, day);
    }

    async function checkIn(btn) {
        btn.disabled = true;
        if (navigator.onLine) await fTime();
        const acc = readStore('nabras_account', null), loc = readStore('nabras_loc', null), now = fNow();
        if (now < (readStore('nabras_seen', 0) || 0) - 120000) { note = 'ساعة الموبايل غير صحيحة، اضبطها أو شغّل الإنترنت'; return draw(); }
        const { start, end } = fWindow(now, loc);
        if (now < start || now > end) return draw();
        const day = fDay(now), days = readStore('nabras_fajr', []);
        writeStore('nabras_seen', now);
        if (!days.includes(day)) {
            writeStore('nabras_fajr', days.concat(day).slice(-200));
            await fqAdd({ id: acc.name + '|' + day, name: acc.name, pin: acc.pin, day, at: Math.round(now), off: !(navigator.onLine && fSynced) });
            fUpload();
            flame(day);
        }
        note = ''; draw();
    }

    function draw() {
        mine.innerHTML = '';
        const box = makeEl('div', 'f-card'), acc = readStore('nabras_account', null), loc = readStore('nabras_loc', null);
        mine.appendChild(box);
        if (!acc) { box.appendChild(makeEl('p', 'f-text', 'سجّل دخولك من الإعدادات لتشارك')); box.appendChild(rButton('الذهاب إلى الإعدادات', () => switchTab('settings'))); return; }
        if (!loc) {
            const go = rButton('اختيار المدينة من الإعدادات', () => switchTab('settings'));
            go.prepend(fIcon('city', 34));
            box.append(makeEl('p', 'f-text', 'اختر مدينتك ليعرف التطبيق وقت أذان الفجر عندك'), go);
            return;
        }
        const now = fNow(), today = fDay(now), days = readStore('nabras_fajr', []), n = fStreak(days, today);
        const { start, end, custom } = fWindow(now, loc);
        const clock = t => new Date(t).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
        box.append(fStar(n, 120), makeEl('h3', '', n + ' يوم التزام'), fCheer(n), makeEl('p', 'f-text', 'أذان الفجر اليوم (' + loc.name + '): ' + clock(fajrTime(new Date(now), loc.lat, loc.lng))));
        if (custom) box.appendChild(makeEl('p', 'f-text', 'وقت التسجيل في حملتك: من ' + clock(start) + ' إلى ' + clock(end)));
        if (days.includes(today)) { const done = makeEl('p', 'f-done', 'سُجّل حضورك اليوم، تقبّل الله'); done.prepend(cBadge(30)); box.appendChild(done); }
        else {
            const open = now >= start && now <= end;
            const btn = rButton(open ? 'سجّل حضوري' : now < start ? (custom ? 'لم يبدأ وقت التسجيل بعد' : 'يفتح التسجيل عند الأذان') : 'أُغلق التسجيل لهذا اليوم', () => checkIn(btn), 'hero-btn quiz-btn f-btn');
            btn.prepend(fIcon(open ? 'check' : 'lock', 34));
            btn.disabled = !open;
            box.appendChild(btn);
            if (open) box.appendChild(makeEl('p', 'f-text', 'يُغلق الساعة ' + clock(end)));
        }
        const me = my && my.mosque && my.rows.find(x => x.me);
        if (me) box.querySelector('h3').after(makeEl('p', 'm-rank', 'ترتيبك في الحملة: ' + me.r + ' من ' + my.rows.length));
        if (note) box.appendChild(makeEl('p', 'f-note', note));
    }

    /* حملات المساجد وقوائم الترتيب */
    let tab = 'mine', my = null, form = '', asked = 0;
    const acc = () => readStore('nabras_account', null);
    const say = t => { list.innerHTML = ''; if (t) list.appendChild(makeEl('p', 'muted-center', t)); };
    const call = (action, arg) => fqRpc('nib_mosque', { p_name: acc().name, p_pin: acc().pin, p_action: action, p_arg: arg || null, p_city: fCity(readStore('nabras_loc', null)) });
    function fail(e) {
        const m = /^server (\d+)/.exec((e && e.message) || '');
        say(m ? 'الحملات لسا مو مفعّلة على الخادم (رمز ' + m[1] + '). تسجيلك محفوظ' : 'تعذّر الوصول للخادم. جرّب بدون VPN. تسجيلك محفوظ وسيُرفع تلقائياً');
    }

    function rows(data, unit, owner) {
        list.innerHTML = '';
        data.forEach(x => {
            const row = makeEl('div', 'bd-row' + (x.me ? ' bd-me' : ''));
            const name = makeEl('b', '', x.n + (x.me && !x.city ? ' (أنت)' : ''));
            if (x.city) name.appendChild(makeEl('small', 'm-sub', x.city + ' · الأعضاء: ' + x.k));
            row.append(makeEl('span', 'bd-rank', String(x.r)), x.city ? fIcon('mosque', 40) : fStar(x.c, 34), name, makeEl('span', 'bd-pts', x.c + ' ' + unit));
            if (owner && x.in !== undefined) {
                // حضور يسجله المعلم؛ يمكنه التراجع عما سجله هو فقط
                const here = makeEl('button', 'm-here' + (x.in ? ' on' : ''), x.in ? '✓ حاضر' : 'حضور');
                here.disabled = x.in && !x.t;
                here.onclick = () => { if (!x.in || confirm('إلغاء حضور «' + x.n + '» لهذا اليوم؟')) { here.disabled = true; act(x.in ? 'unmark' : 'mark', x.n, note2); } };
                row.appendChild(here);
            }
            if (owner && !x.me) holdToKick(row, x.n);
            list.appendChild(row);
        });
    }

    const note2 = makeEl('p', 'f-note');

    // إزالة مشارك: ضغطة مطوّلة على اسمه ثم تأكيد
    function holdToKick(row, name) {
        let timer = 0, x0 = 0, y0 = 0;
        const stop = () => clearTimeout(timer);
        row.classList.add('m-hold');
        row.addEventListener('pointerdown', e => {
            stop();
            if (e.target.closest('button')) return;
            x0 = e.clientX; y0 = e.clientY;
            timer = setTimeout(() => askKick(name), 600);
        });
        row.addEventListener('pointermove', e => { if (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10) stop(); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => row.addEventListener(t, stop));
        row.addEventListener('contextmenu', e => e.preventDefault());
    }
    function askKick(name) {
        if (document.querySelector('.m-ask')) return;
        const back = makeEl('div', 'm-ask'), box = makeEl('div', 'm-ask-box'), btns = makeEl('div', 'm-ask-btns');
        const yes = makeEl('button', 'm-yes', 'نعم'), no = makeEl('button', 'm-no', 'لا');
        yes.onclick = () => { back.remove(); act('kick', name, note2); };
        no.onclick = () => back.remove();
        btns.append(yes, no);
        box.append(makeEl('h3', '', 'هل تريد إزالة هذا المشارك؟'), makeEl('p', '', name), btns);
        back.appendChild(box);
        document.body.appendChild(back);
    }
    async function keep(r) {
        const queued = (await fqAll()).map(x => x.day), today = fDay(fNow());
        my = r;
        const q = r.mosque;
        if (q && q.from != null) writeStore('nabras_win', { n: acc().name, from: q.from, to: q.to });
        else localStorage.removeItem('nabras_win');
        fOwn(acc(), q);
        // إذا ألغى المعلم حضور اليوم يُحذف من الموبايل أيضاً
        const gone = !(r.days || []).includes(today) && !queued.includes(today);
        const all = [...new Set(readStore('nabras_fajr', []).filter(d => !(gone && d === today)).concat(r.days || []))].sort((a, b) => a - b).slice(-200);
        writeStore('nabras_fajr', all); draw();
        if (all.includes(today) && !queued.includes(today) && active()) flame(today);
    }

    const WHY = { denied: 'هذه العملية لصاحب الحملة فقط', badtime: 'وقت «إلى» يجب أن يكون بعد وقت «من»', nocode: 'الكود غير صحيح، تأكد منه', wait: 'محاولات خاطئة كثيرة، انتظر ربع ساعة', member: 'أنت منضم إلى حملة من قبل', invalid: 'اكتب اسم المسجد (3 أحرف على الأقل)' };
    async function act(action, arg, msg) {
        msg.textContent = 'لحظة...';
        note2.textContent = '';
        try {
            const r = await call(action, arg);
            if (r.status !== 'ok') { msg.textContent = WHY[r.status] || 'لم تنجح العملية، حاول مرة أخرى'; return; }
            msg.textContent = ''; await keep(r); form = ''; tab = 'mine'; drawCamp(); drawList();
        } catch (e) { msg.textContent = 'تعذّر الوصول للخادم، تأكد من الإنترنت وحاول مرة أخرى'; }
    }

    // خانة الوقت في الإعدادات: تظهر لمنشئ الحملة فقط
    const setting = makeEl('div', 'settings-card c-card t-card'), body = makeEl('div', 't-body'), now = makeEl('p', 'f-text'), tmsg = makeEl('p', 'f-note');
    const head = makeEl('button', 't-head');
    head.append(cHead('clock', 'وقت تسجيل الحضور'), now);
    head.onclick = () => { body.hidden = !body.hidden; };
    body.hidden = true;
    setting.append(head, body);
    $('account-card').before(setting);
    const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const mins = v => v ? Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5)) : null;
    let drawn = '';
    window.fTimeSetting = function () {
        const o = readStore('nabras_own', null), a = acc();
        setting.style.display = o && a && o.n === a.name ? '' : 'none';
        const key = JSON.stringify(o);
        if (!o || key === drawn) return;
        drawn = key;
        now.textContent = o.from == null ? 'الآن: تلقائي (من الأذان إلى 20 دقيقة بعده)' : 'من ' + hm(o.from) + ' إلى ' + hm(o.to);
        body.innerHTML = ''; tmsg.textContent = '';
        const line = makeEl('div', 'm-times');
        const [from, to] = [['من', o.from], ['إلى', o.to]].map(([label, v]) => {
            const wrap = makeEl('label', '', label), input = makeEl('input', 'name-input');
            input.type = 'time';
            if (v != null) input.value = hm(v);
            wrap.appendChild(input); line.appendChild(wrap);
            return input;
        });
        const save = rButton('حفظ الوقت', () => {
            if (!from.value || !to.value) { tmsg.textContent = 'اختر وقت «من» و«إلى»'; return; }
            act('time', mins(from.value) + '-' + mins(to.value), tmsg);
        }, 'hero-btn quiz-btn');
        body.append(makeEl('p', 'f-text', 'يظهر زر التسجيل للأعضاء في هذا الوقت كل يوم'), line, save);
        if (o.from != null) {
            const auto = makeEl('button', 'c-skip', 'العودة إلى الوقت التلقائي (حسب الأذان)');
            auto.onclick = () => act('time', '', tmsg);
            body.appendChild(auto);
        }
        body.appendChild(tmsg);
    };
    fTimeSetting();
    $('nav-settings').addEventListener('click', () => { body.hidden = true; fTimeSetting(); fWinSync(); });

    function drawCamp() {
        camp.innerHTML = '';
        // المنضم يرى نجمته وزر الحضور أولاً، وغير المنضم يرى الإنشاء والانضمام أولاً
        if (my && my.mosque) screen.insertBefore(mine, camp); else screen.insertBefore(camp, mine);
        screen.insertBefore(champs, my && my.mosque ? mine : camp);
        drawChamps();
        if (!my) return;
        const msg = makeEl('p', 'f-note');
        if (my.mosque) {
            const q = my.mosque, card = makeEl('div', 'f-card m-card'), top = makeEl('div', 'm-strip'), bottom = makeEl('div', 'm-strip');
            const copy = rButton('نسخ الكود', () => { navigator.clipboard && navigator.clipboard.writeText(q.code).then(() => { copy.textContent = 'تم النسخ ✓'; }); }, 'm-copy');
            const leave = makeEl('button', 'm-out');
            leave.append(fIcon(q.owner ? 'trash' : 'leave', 26), makeEl('span', '', q.owner ? 'حذف الحملة' : 'مغادرة الحملة'));
            leave.onclick = () => { if (confirm(q.owner ? 'حذف «' + q.name + '» نهائياً؟ سيختفي من كل القوائم ومن عند جميع الأعضاء' : 'هل تريد مغادرة حملة «' + q.name + '»؟')) act(q.owner ? 'delete' : 'leave', null, msg); };
            copy.prepend(fIcon('copy', 26));
            top.append(fIcon('mosque', 40), makeEl('h3', '', q.name), leave);
            bottom.append(makeEl('span', '', 'كود الانضمام'), makeEl('div', 'm-code', q.code), copy);
            card.append(top, bottom, msg);
            camp.appendChild(card);
            return;
        }
        const pair = makeEl('div', 'm-pair');
        [['create', 'إنشاء حملة لمسجدي'], ['join', 'الانضمام لحملة']].forEach(([id, label]) => {
            const b = makeEl('button', 'm-btn' + (form === id ? ' on' : ''));
            b.append(fIcon(id === 'create' ? 'mosque' : 'join', 40), makeEl('span', '', label));
            b.onclick = () => { form = form === id ? '' : id; drawCamp(); };
            pair.appendChild(b);
        });
        camp.appendChild(pair);
        if (!form) return;
        const card = makeEl('div', 'f-card'), input = makeEl('input', 'name-input f-city'), join = form === 'join';
        input.placeholder = join ? 'اكتب الكود (6 أرقام)' : 'اسم المسجد';
        input.maxLength = join ? 6 : 50;
        if (join) input.inputMode = 'numeric';
        const go = rButton(join ? 'انضمام' : 'إنشاء الحملة', () => {
            const v = join ? input.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim() : input.value.trim();
            if (!join && !readStore('nabras_loc', null)) { msg.textContent = 'اختر مدينتك من الإعدادات أولاً'; return; }
            act(form, v, msg);
        }, 'hero-btn quiz-btn');
        card.append(input, go, msg);
        camp.appendChild(card);
    }

    const champs = makeEl('div');
    function drawChamps() {
        champs.innerHTML = '';
        if (!my || !my.mosque) return;
        const banner = podium(my.rows.map(x => ({ n: x.n, r: x.r, p: x.c, me: x.me })), 'يوم', 'أبطال رجال الفجر');
        if (banner) champs.appendChild(banner);
    }
    async function drawList() {
        tabs.innerHTML = '';
        drawChamps();
        if (!my) return;
        const q = my.mosque;
        const items = !q ? [['mine', 'مسجدي'], ['region', 'منطقتي'], ['all', 'المساجد']] :
            q.owner ? [['mine', 'حملة مسجدي'], ['near', 'المساجد حولي']] : [['mine', 'مسجدي'], ['near', 'المساجد حولي'], ['all', 'المساجد']];
        if (!items.some(x => x[0] === tab)) tab = 'mine';
        items.forEach(([id, label]) => {
            const b = makeEl('button', 'm-tab' + (tab === id ? ' on' : ''), label);
            b.onclick = () => { tab = id; drawList(); };
            tabs.appendChild(b);
        });
        const turn = ++asked, want = tab;
        if (want === 'mine') {
            if (!my.mosque) return say('أنشئ حملة أو انضم إلى حملة لترى ترتيب مسجدك');
            rows(my.rows, 'يوم', q.owner);
            if (q.owner) {
                list.prepend(makeEl('p', 'muted-center', 'الحاضرون اليوم: ' + my.rows.filter(x => x.in).length + ' من ' + my.rows.length + '، ومن لم يُسجَّل يُعدّ غائباً'), note2);
            }
            return;
        }
        if (want === 'region' && !readStore('nabras_loc', null)) return say('اختر مدينتك من الإعدادات لترى ترتيب منطقتك');
        say('لحظة...');
        try {
            const r = await call(want);
            if (turn !== asked) return;
            if (r.status !== 'ok') return say('القائمة غير متاحة حالياً');
            const mosques = want === 'all' || want === 'near';
            if (!r.rows.length) return say(mosques ? 'لا توجد حملات بعد، كن أول مسجد 🌟' : 'كن أول رجال الفجر 🌟');
            rows(r.rows, mosques ? 'نقطة' : 'يوم');
            if (mosques) list.prepend(makeEl('p', 'muted-center', 'نقاط المسجد = مجموع أيام التزام أفضل 10 أعضاء'));
        } catch (e) { if (turn === asked) fail(e); }
    }

    async function ranking() {
        if (!acc() || acc().stale) { my = null; drawCamp(); tabs.innerHTML = ''; return say(''); }
        if (!my) say('لحظة...');
        try {
            await fqFlush();
            const r = await call('mine');
            if (r.status !== 'ok') return say('القائمة غير متاحة حالياً');
            await keep(r);
            note2.textContent = '';
            // لا نمسح خانة يكتب فيها الطالب
            if (!(document.activeElement && camp.contains(document.activeElement))) drawCamp();
            drawList();
        } catch (e) { my = null; drawCamp(); tabs.innerHTML = ''; fail(e); }
    }

    window.openFajr = function () { note = ''; switchTab('rihla-fajr'); my = null; form = ''; tab = 'mine'; drawCamp(); tabs.innerHTML = ''; draw(); ranking(); };
    const active = () => screen.classList.contains('active');
    const busy = () => document.activeElement && document.activeElement.tagName === 'SELECT';
    // حالة الزر: قبل الوقت أو أثناءه أو بعده، مع رقم اليوم
    function phase() {
        const loc = readStore('nabras_loc', null);
        if (!loc) return '';
        const now = fNow(), w = fWindow(now, loc);
        return fDay(now) + (now < w.start ? 'a' : now <= w.end ? 'b' : 'c');
    }
    let last = '';
    setInterval(() => { const p = phase(); if (p !== last && active() && !busy()) { last = p; draw(); } }, 1000);
    setInterval(() => { fStudy(); if (active() && !busy()) draw(); }, 15000);
    setInterval(() => { if (active() && !document.hidden) fWinSync(); }, 30000);
    window.addEventListener('online', () => { fTime().then(fUpload); fWinSync(); if (active()) ranking(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { fTime(); fUpload(); fWinSync(); if (active()) draw(); } });
    window.addEventListener('popstate', () => { if (active()) { draw(); ranking(); } });
    fTime(); fUpload(); fStudy(); fWinSync();
})();
