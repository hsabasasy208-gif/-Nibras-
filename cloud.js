/* حساب الطالب: الدخول بالاسم ورمز من 4 أرقام، وحفظ التقدم على الإنترنت. التطبيق يعمل كاملاً بدونه */
const SB_URL = 'https://gukbuainylbbmmhfzopy.supabase.co';
const SB_KEY = 'sb_publishable_SQae_ogNxpujI-XBknTb_g_25Jjdzuw';
const C_KEYS = ['nabras_rihla', 'nabras_stars', 'nabras_mistakes', 'nabras_username', 'nabras_fajr', 'nabras_days'];
const C_ACC = 'nabras_account';

/* حساب مشرف الإعلانات: الخادم وحده يتحقق من كلمته، ولا تُكتب في التطبيق أبداً */
const C_ADMIN = 'يحيى النعسان';
const cNorm = n => String(n || '').trim().replace(/[\u064B-\u0652\u0640]/g, '').replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا');
const cIsAdminName = n => cNorm(n) === cNorm(C_ADMIN);
/* كلمة غير الأربعة أرقام لا يقبلها الخادم إلا لحساب المشرف */
function cAdminAcc() {
    const a = readStore(C_ACC, null);
    return a && !a.stale && cIsAdminName(a.name) && !/^\d{4}$/.test(a.pin) ? a : null;
}
/* خانة الرمز تقبل كلمة طويلة عند كتابة اسم المشرف فقط */
function cPinMode(name, pin) {
    const hint = pin.placeholder;
    const set = () => {
        const admin = cIsAdminName(name.value);
        if (admin) { pin.removeAttribute('maxlength'); pin.inputMode = 'text'; pin.placeholder = 'كلمة المرور'; }
        else { pin.maxLength = 4; pin.inputMode = 'numeric'; pin.placeholder = hint; }
    };
    pin.autocapitalize = 'off'; pin.spellcheck = false;
    name.addEventListener('input', set);
    set();
}

const cSnap = () => { const o = {}; C_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v !== null) o[k] = v; }); return o; };
const cText = o => JSON.stringify(C_KEYS.map(k => o[k] ?? null));
function cApply(data) {
    C_KEYS.forEach(k => { if (typeof data[k] === 'string') localStorage.setItem(k, data[k]); else localStorage.removeItem(k); });
}
async function cCall(action, acc, data) {
    const res = await fetch(SB_URL + '/rest/v1/rpc/nib_api', {
        method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_action: action, p_name: acc.name, p_pin: acc.pin, p_data: data || null, p_rev: acc.rev ?? null })
    });
    if (!res.ok) throw new Error('server ' + res.status);
    return res.json();
}

let cBusy = false, cNote = '';
/* علامة صح زجاجية لامعة */
let cBadgeN = 0;
function cBadge(size) {
    const id = 'cb' + (++cBadgeN), span = makeEl('span', 'c-badge');
    const pts = [];
    for (let i = 0; i < 120; i++) { const a = i / 120 * 2 * Math.PI, r = 21.5 + 1.9 * Math.cos(10 * a); pts.push((24 + r * Math.cos(a)).toFixed(2) + ',' + (24 + r * Math.sin(a)).toFixed(2)); }
    span.style.width = span.style.height = size + 'px';
    span.innerHTML = '<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true"><defs>' +
        '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fe7a8"/><stop offset=".55" stop-color="#1fbf6b"/><stop offset="1" stop-color="#0b8f55"/></linearGradient>' +
        '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient></defs>' +
        '<polygon points="' + pts.join(' ') + '" fill="url(#' + id + ')" stroke="#fff" stroke-opacity=".75" stroke-width="1.2"/>' +
        '<ellipse cx="24" cy="15" rx="15" ry="9" fill="url(#' + id + 'g)"/>' +
        '<path d="M15 25l6.5 6.500L34 18.500" fill="none" stroke="#fff" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return span;
}
const C_SAVED = 'تقدمك محفوظ';
function cMsg(el) { el.textContent = cNote; if (cNote === C_SAVED) el.prepend(cBadge(22)); }
/* يرفع التغييرات. يرجع true إذا صار كل شي محفوظاً */
async function cSync(check) {
    const acc = readStore(C_ACC, null);
    if (!acc || cBusy || acc.stale) return false;
    if (typeof fStudy === 'function') fStudy();
    const snap = cSnap(), changed = cText(snap) !== acc.sent;
    if (!changed && !check) return true;
    cBusy = true;
    try {
        if (changed) { acc.w = Date.now() + '-' + Math.random(); writeStore(C_ACC, Object.assign({}, acc)); }
        const r = await cCall(changed ? 'save' : 'login', acc, changed ? Object.assign({ _w: acc.w, _t: rAllPoints(rLoad()), _s: readStore('nabras_days', []) }, snap) : null);
        if (r.status === 'ok' && changed) { acc.rev = r.rev; acc.sent = cText(snap); }
        else if (r.status === 'conflict' || (r.status === 'ok' && r.rev !== acc.rev)) {
            acc.rev = r.rev;
            if (r.data._w && r.data._w === acc.w) acc.sent = cText(r.data);       // وصل الحفظ السابق ولم يصلنا الرد
            else {                                                                 // تقدم أحدث من جهاز آخر
                cApply(r.data); acc.sent = cText(r.data); writeStore(C_ACC, acc); location.reload(); return true;
            }
        } else if (r.status === 'bad') {
            // تغير الرمز من موبايل آخر: نطلب الرمز الجديد بدل تكرار المحاولة حتى لا يُقفل الحساب
            acc.stale = true; writeStore(C_ACC, acc); cNote = ''; cRedraw(); return false;
        } else if (r.status !== 'ok') { cNote = 'تعذّر الحفظ، سجّل خروجك ثم ادخل من جديد'; cRender(); return false; }
        writeStore(C_ACC, acc);
        cNote = C_SAVED; cRender();
        return cText(cSnap()) === acc.sent;
    } catch (e) {
        cNote = 'سيُحفظ تقدمك عند عودة الإنترنت'; cRender();
        return false;
    } finally { cBusy = false; }
}

async function cEnter(action, pre = 'c') {
    const name = $(pre + '-name').value.trim().replace(/\s+/g, ' ');
    const admin = cIsAdminName(name), raw = $(pre + '-pin').value.trim();
    const pin = admin ? raw : cDigits(raw);
    const say = t => { $(pre + '-msg').textContent = t; };
    if (name.length < 2 || !(admin ? pin.length >= 4 : /^\d{4}$/.test(pin))) return say(admin ? 'اكتب كلمة المرور' : 'اكتب اسمك الثلاثي ورمزاً من 4 أرقام');
    const grid = pre === 'g' && document.querySelector('.c-gate .city-grid');
    if (grid && !grid.dataset.city) return say('اختر مدينتك');
    say('لحظة...');
    try {
        const local = cSnap();
        local.nabras_username = name;
        local._t = rAllPoints(rLoad());
        const r = await cCall(action, { name, pin }, action === 'new' ? local : null);
        const msg = {
            taken: 'هذا الاسم مسجّل، اضغط «دخول» أو أضف اسم العائلة', none: 'لا يوجد حساب بهذا الاسم، اضغط «حساب جديد»',
            bad: 'الرمز غير صحيح', locked: 'محاولات كثيرة، انتظر ربع ساعة', invalid: 'تأكد من الاسم والرمز'
        }[r.status];
        if (r.status !== 'ok') return say(msg || 'تعذّر الدخول');
        const data = Object.keys(r.data).length ? r.data : local;
        cApply(data);
        if (grid) saveCity(grid.dataset.city);
        writeStore(C_ACC, { name, pin, rev: r.rev, sent: cText(data) });
        try { sessionStorage.setItem('nabras_welcome', action); } catch (e) {}
        location.reload();
    } catch (e) { say('تعذّر الاتصال، تأكد من الإنترنت'); cShowSkip(); }
}

function cRedraw() { const box = $('account-card'); if (box) { box.dataset.user = '?'; cRender(); } }
const cDigits = v => v.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const cPinInput = hint => {
    const i = makeEl('input', 'name-input pin-input'); i.type = 'password'; i.inputMode = 'numeric'; i.maxLength = 4; i.placeholder = hint; i.autocomplete = 'off';
    return i;
};
const C_PIN_WHY = { bad: 'الرمز القديم غير صحيح', locked: 'محاولات كثيرة، انتظر ربع ساعة', invalid: 'الرمز 4 أرقام', none: 'الحساب غير موجود' };
/* يغيّر الرمز على الخادم أولاً ثم على الموبايل */
async function cChangePin(oldPin, newPin) {
    while (cBusy) await new Promise(ok => setTimeout(ok, 200));
    cBusy = true;
    try {
        const acc = readStore(C_ACC, null);
        const r = await fqRpc('nib_pin', { p_name: acc.name, p_old: oldPin, p_new: newPin });
        if (r.status !== 'ok') return C_PIN_WHY[r.status] || 'لم يتغير الرمز، حاول مرة أخرى';
        const now = readStore(C_ACC, acc); now.pin = newPin; delete now.stale; writeStore(C_ACC, now);
        await fqNewPin(now.name, newPin).catch(() => {});
        return '';
    } catch (e) {
        return /^server/.test((e && e.message) || '') ? 'تغيير الرمز لسا غير مفعّل على الخادم' : 'تأكد من الإنترنت وحاول مرة أخرى';
    } finally { cBusy = false; }
}
function cPinForm(box) {
    const open = rButton('تغيير الرمز السري', () => {
        open.remove();
        const old = cPinInput('الرمز القديم'), neu = cPinInput('الرمز الجديد (4 أرقام)'), again = cPinInput('أعد كتابة الرمز الجديد'), msg = makeEl('p', 'c-msg');
        const save = rButton('حفظ الرمز الجديد', async () => {
            const a = cDigits(old.value), b = cDigits(neu.value);
            if (!/^\d{4}$/.test(a)) { msg.textContent = 'اكتب الرمز القديم'; return; }
            if (!/^\d{4}$/.test(b)) { msg.textContent = 'الرمز الجديد يجب أن يكون 4 أرقام'; return; }
            if (b !== cDigits(again.value)) { msg.textContent = 'الرمزان الجديدان غير متطابقين'; return; }
            save.disabled = true; msg.textContent = 'لحظة...';
            const why = await cChangePin(a, b);
            save.disabled = false;
            if (why) { msg.textContent = why; return; }
            old.value = neu.value = again.value = '';
            msg.textContent = 'تم تغيير الرمز السري'; msg.prepend(cBadge(22));
        });
        save.prepend(fIcon('check', 34));
        box.append(old, neu, again, save, msg);
    });
    open.prepend(fIcon('lock', 34));
    box.appendChild(open);
}
/* بعد تغيير الرمز من موبايل آخر */
function cStaleForm(box) {
    const pin = cPinInput('الرمز الجديد'), msg = makeEl('p', 'c-msg', 'تغيّر رمزك من موبايل آخر، اكتب الرمز الجديد');
    const admin = cIsAdminName(readStore(C_ACC, {}).name);
    if (admin) { pin.removeAttribute('maxlength'); pin.inputMode = 'text'; pin.placeholder = 'كلمة المرور الجديدة'; pin.autocapitalize = 'off'; }
    box.append(msg, pin, rButton('تأكيد', async () => {
        const acc = readStore(C_ACC, null), v = admin ? pin.value.trim() : cDigits(pin.value);
        try {
            const r = await cCall('login', { name: acc.name, pin: v });
            if (r.status !== 'ok') { msg.textContent = r.status === 'bad' ? 'الرمز غير صحيح' : C_PIN_WHY[r.status] || 'تعذّر الدخول'; return; }
            acc.pin = v; delete acc.stale; writeStore(C_ACC, acc);
            await fqNewPin(acc.name, v).catch(() => {});
            cRedraw(); cSync(true);
        } catch (e) { msg.textContent = 'تأكد من الإنترنت وحاول مرة أخرى'; }
    }));
}

/* نافذة تأكيد بنمط التطبيق بدل رسالة المتصفح؛ بدون no تظهر بزر واحد */
function cAsk(icon, title, text, yes, no) {
    return new Promise(done => {
        if (document.querySelector('.q-back')) return done(false);
        const back = makeEl('div', 'q-back'), box = makeEl('div', 'q-box'), btns = makeEl('div', 'q-btns');
        const button = (cls, path, label, value) => {
            const b = makeEl('button', cls), mark = makeEl('i'); b.type = 'button';
            mark.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
            b.append(mark, makeEl('span', '', label));
            b.onclick = () => { back.remove(); done(value); };
            return b;
        };
        btns.appendChild(button('q-yes', 'M5 13l4 4L19 7', yes, true));
        if (no) btns.appendChild(button('q-no', 'M7 7l10 10M17 7L7 17', no, false));
        box.append(fIcon(icon, 72), makeEl('h3', '', title), makeEl('p', '', text), btns);
        back.appendChild(box);
        back.onclick = e => { if (e.target === back) { back.remove(); done(false); } };
        document.body.appendChild(back);
    });
}

async function cLogout() {
    if (!await cAsk('leave', 'تسجيل الخروج', 'هل تريد تسجيل الخروج من الحساب؟', 'خروج', 'إلغاء')) return;
    if (!readStore(C_ACC, {}).stale && !await cSync(false)) return cAsk('cloud', 'لا يوجد اتصال', 'شغّل الإنترنت أولاً حتى يُحفظ تقدمك قبل الخروج', 'حسناً');
    C_KEYS.concat(C_ACC).forEach(k => localStorage.removeItem(k));
    location.reload();
}

function cHead(icon, text) {
    const h = makeEl('h4', 'c-head');
    h.append(fIcon(icon, 38), makeEl('span', '', text));
    return h;
}
function cRender() {
    const box = $('account-card');
    if (!box) return;
    const acc = readStore(C_ACC, null);
    if (box.dataset.user === (acc ? acc.name : '') ) { if (acc) cMsg($('c-msg')); return; }
    box.dataset.user = acc ? acc.name : '';
    box.innerHTML = '';
    const msg = makeEl('p', 'c-msg'); msg.id = 'c-msg';
    if (acc) cMsg(msg);
    if (acc) {
        box.appendChild(cHead('lock', 'الحساب وكلمة المرور'));
        const who = makeEl('p', 'c-who'); who.append(fIcon('user', 30), makeEl('b', '', acc.name));
        box.appendChild(who);
        if (acc.stale) cStaleForm(box); else { box.appendChild(msg); if (!cAdminAcc()) cPinForm(box); }
        const out = rButton('تسجيل الخروج', cLogout);
        out.prepend(fIcon('leave', 34));
        box.appendChild(out);
        return;
    }
    box.appendChild(cHead('lock', 'الحساب وكلمة المرور'));
    const name = makeEl('input', 'name-input'); name.id = 'c-name'; name.placeholder = 'الاسم الثلاثي';
    name.value = localStorage.getItem('nabras_username') || '';
    const pin = makeEl('input', 'name-input'); pin.id = 'c-pin'; pin.placeholder = 'رمز سري من 4 أرقام';
    cPinMode(name, pin);
    box.append(name, pin, rButton('دخول', () => cEnter('login')), rButton('حساب جديد', () => cEnter('new')), msg);
}

(function () {
    const settings = $('settings-screen'), first = settings.querySelector('.settings-card');
    const card = makeEl('div', 'settings-card c-card'); card.id = 'account-card'; card.dataset.user = '?';
    settings.insertBefore(card, first);
    cRender();
    cSync(true);
    setInterval(() => cSync(false), 15000);
    window.addEventListener('online', () => cSync(true));
    document.addEventListener('visibilitychange', () => cSync(document.visibilityState === 'visible'));
})();

/* الإعدادات العامة: خانة واحدة تجمع الوقت وحجم الخط والمدينة */
(function () {
    const group = makeEl('div', 'settings-card c-card'); group.id = 'general-card';
    const zoom = $('zoom-card'); zoom.className = 'sub-card zoom-row';
    group.append(cHead('gear', 'الإعدادات العامة'), zoom);
    $('account-card').before(group);
})();

/* مدينتي: تغييرها مع زر حفظ وتأكيد */
(function () {
    const card = makeEl('div', 'sub-card');
    function show(done) {
        const loc = readStore('nabras_loc', null);
        card.innerHTML = '';
        const change = rButton('تغيير المدينة', () => {
            change.remove();
            const grid = cityGrid(loc && loc.name), msg = makeEl('p', 'c-msg');
            const save = rButton('حفظ المدينة', () => {
                const name = grid.dataset.city;
                if (!name) { msg.textContent = 'اختر مدينتك أولاً'; return; }
                if (!confirm('هل تريد حفظ «' + name + '» مدينةً لك؟')) return;
                saveCity(name);
                if (typeof fWinSync === 'function') fWinSync();
                show(true);
            });
            save.prepend(fIcon('check', 34));
            card.append(grid, save, msg);
        });
        change.prepend(fIcon('city', 34));
        card.appendChild(cHead('city', loc ? 'مدينتي: ' + loc.name : 'لم تختر مدينتك بعد'));
        if (done) { const ok = makeEl('p', 'c-msg', 'تم حفظ مدينتك'); ok.prepend(cBadge(22)); card.appendChild(ok); }
        card.appendChild(change);
    }
    show();
    $('general-card').appendChild(card);
    $('nav-settings').addEventListener('click', () => show());
})();

/* طلب نسخة من التطبيق */
(function () {
    const order = makeEl('div', 'settings-card c-card'), wa = makeEl('a', 'up-link up-whatsapp');
    wa.href = 'https://wa.me/963946720160?text=' + encodeURIComponent('السلام عليكم، أريد نسخة من تطبيق نِبراس');
    wa.target = '_blank'; wa.rel = 'noopener';
    wa.append(fIcon('whatsapp', 38), makeEl('span', '', 'واتساب'));
    order.append(cHead('whatsapp', 'اطلب نسخة من نِبراس الآن'), wa);
    $('account-card').after(order);
})();

/* المقدمة ثم تسجيل الدخول قبل دخول التطبيق، ورسالة النجاح */
function cShowSkip() { const b = $('c-skip'); if (b) b.style.display = ''; }
(function () {
    const settings = $('settings-screen'), card = $('account-card');
    const overlay = cls => { const o = makeEl('div', 'c-full ' + cls), inner = makeEl('div', 'c-inner'); o.appendChild(inner); document.body.appendChild(o); return [o, inner]; };

    let welcome = null;
    try { welcome = sessionStorage.getItem('nabras_welcome'); sessionStorage.removeItem('nabras_welcome'); } catch (e) {}

    function gate() {
        if (readStore(C_ACC, null)) return;
        const [o, box] = overlay('c-gate');
        const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
        const title = makeEl('h2', 'g-title');
        const field = (id, icon, hint) => {
            const wrap = makeEl('label', 'g-field'), mark = fIcon(icon, 36), input = makeEl('input');
            input.id = id; input.placeholder = hint; input.autocomplete = 'off';
            wrap.append(mark, input);
            return [wrap, input];
        };
        const [nameBox, name] = field('g-name', 'user', 'الاسم الثلاثي');
        const [pinBox, pin] = field('g-pin', 'lock', 'الرمز السري (4 أرقام)');
        name.value = localStorage.getItem('nabras_username') || '';
        pin.type = 'password'; pin.inputMode = 'numeric'; pin.maxLength = 4;
        const eye = makeEl('button', 'g-eye'); eye.type = 'button'; eye.setAttribute('aria-label', 'إظهار الرمز');
        eye.innerHTML = svg('<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
        eye.onclick = () => { pin.type = pin.type === 'password' ? 'text' : 'password'; };
        pinBox.appendChild(eye);
        const note = makeEl('p', 'g-note'), msg = makeEl('p', 'g-msg'); msg.id = 'g-msg';
        let mode = 'login';
        const main = rButton('', () => cEnter(mode, 'g'), 'g-btn');
        const ask = makeEl('span'), swap = makeEl('button', 'g-link'); swap.type = 'button';
        const foot = makeEl('p', 'g-swap'); foot.append(ask, swap);
        const show = () => {
            const isNew = mode === 'new';
            title.textContent = main.textContent = isNew ? 'إنشاء حساب' : 'تسجيل الدخول';
            ask.textContent = isNew ? 'لديك حساب مسبقاً؟ ' : 'لا تملك حساباً مسبقاً؟ ';
            swap.textContent = isNew ? 'تسجيل الدخول' : 'إنشاء حساب';
            note.textContent = isNew ? 'احفظ رمزك السري ولا تخبر به أحداً' : 'هل نسيت الرمز؟ راجع معلمك';
            msg.textContent = '';
        };
        swap.onclick = () => { mode = mode === 'login' ? 'new' : 'login'; show(); };
        const skip = rButton('المتابعة الآن والتسجيل لاحقاً', () => o.remove(), 'c-skip');
        skip.id = 'c-skip'; skip.style.display = navigator.onLine ? 'none' : '';
        show();
        const cityNow = readStore('nabras_loc', null);
        cPinMode(name, pin);
        // أولاً: أيقونتان، حساب قديم أو حساب جديد
        const choose = makeEl('div', 'g-choose'), form = makeEl('div', 'g-form');
        const logo = makeEl('img', 'g-logo'); logo.src = 'icon-192.png'; logo.alt = '';
        const pick = (id, icon, label) => {
            const b = makeEl('button', 'g-pick'); b.type = 'button';
            b.append(fIcon(icon, 66), makeEl('span', '', label));
            b.onclick = () => { mode = id; show(); choose.hidden = true; form.hidden = false; };
            return b;
        };
        choose.append(logo, makeEl('h2', '', 'أهلاً بك في نِبراس'), pick('login', 'user', 'سجّل بحسابك القديم'), pick('new', 'join', 'التسجيل بحساب جديد'));
        const back = makeEl('button', 'g-link g-back', '→ رجوع'); back.type = 'button';
        back.onclick = () => { form.hidden = true; choose.hidden = false; };
        form.hidden = true;
        form.append(back, title, nameBox, pinBox, makeEl('p', 'g-city', 'اختر مدينتك'), cityGrid(cityNow && cityNow.name), note, msg, main, foot);
        box.append(choose, form, skip);
    }

    if (welcome) {
        const [o, box] = overlay('c-done');
        box.appendChild(cBadge(92));
        box.appendChild(makeEl('h2', '', welcome === 'new' ? 'تم إنشاء حسابك الجديد بنجاح' : 'تم تسجيل الدخول بنجاح'));
        box.appendChild(rButton('متابعة', () => o.remove()));
    } else if (!readStore(C_ACC, null) && !readStore('nabras_intro3', false)) {
        const [o, box] = overlay('c-intro');
        const steps = [
            ['مرحباً بك في نِبراس الفتى المسلم', 'رفيقك لتعلّم دينك بطريقة سهلة وممتعة', 'star'],
            ['كل العلوم الشرعية في مكان واحد', 'العقيدة والسيرة والصحابة والفقه الحنفي والحديث والسنن والتجويد ومفردات القرآن والشمائل، مع دروس مرئية', 'book'],
            ['تعلّم وتحدَّ', 'اجتز المراحل، واجمع النجوم والأوسمة، وأنجز مهمة كل يوم', 'trophy'],
            ['تقدمك محفوظ باسمك', 'سجّل دخولك لتحفظ تقدمك، وتعلّم حتى بدون إنترنت', 'cloud']
        ];
        const text = makeEl('div', 's-text'), title = makeEl('h2'), body = makeEl('p'), dots = makeEl('div', 's-dots');
        const mark = makeEl('div', 's-mark');
        text.append(mark, title, body);
        steps.forEach(() => dots.appendChild(makeEl('i')));
        let at = 0;
        const show = () => {
            title.textContent = steps[at][0]; body.textContent = steps[at][1];
            mark.replaceChildren(fIcon(steps[at][2], 96));
            [...dots.children].forEach((d, i) => d.classList.toggle('on', i === at));
            next.textContent = at === steps.length - 1 ? 'هيا بنا' : 'التالي';
            text.classList.remove('s-in'); void text.offsetWidth; text.classList.add('s-in');
        };
        const next = rButton('', () => {
            if (at < steps.length - 1) { at++; show(); return; }
            writeStore('nabras_intro3', true); gate(); o.remove();
        }, 'g-btn s-next');
        show();
        box.append(text, dots, next);
    } else gate();
})();

/* المتصدرون: ترتيب أسبوعي يتصفر كل جمعة */
(function () {
    const screen = makeEl('div', 'screen'); screen.id = 'rihla-board-screen';
    const back = makeEl('button', 'back-btn'); back.append(makeEl('i', 'fa-solid fa-arrow-right'), ' رجوع');
    back.onclick = () => openRihla();
    const header = makeEl('div', 'header'); header.appendChild(makeEl('div', 'app-title', 'المتصدرون'));
    const body = makeEl('div');
    screen.append(back, header, makeEl('p', 'muted-center', 'نقاط هذا الأسبوع، ويبدأ سباق جديد كل جمعة'), body);
    $('settings-screen').before(screen);
    const say = text => { body.innerHTML = ''; body.appendChild(makeEl('p', 'muted-center', text)); };

    async function load() {
        const acc = readStore(C_ACC, null);
        if (!acc || acc.stale) { say('سجّل دخولك من الإعدادات لتدخل المنافسة'); body.appendChild(rButton('الذهاب إلى الإعدادات', () => switchTab('settings'))); return; }
        say('لحظة...');
        try {
            await cSync(false);
            const res = await fetch(SB_URL + '/rest/v1/rpc/nib_board', {
                method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
                body: JSON.stringify({ p_name: acc.name, p_pin: acc.pin })
            });
            const r = await res.json();
            if (!res.ok || r.status !== 'ok') return say('القائمة غير متاحة حالياً، حاول لاحقاً');
            if (!r.rows.length) return say('لا أحد بعد هذا الأسبوع، كن أنت الأول! 🌟');
            body.innerHTML = '';
            const banner = podium(r.rows, 'نقطة', 'أبطال هذا الأسبوع');
            if (banner) body.appendChild(banner);
            r.rows.forEach(x => {
                const row = makeEl('div', 'bd-row' + (x.r <= 3 ? ' bd-' + x.r : '') + (x.me ? ' bd-me' : ''));
                row.append(makeEl('span', 'bd-rank', ['🥇', '🥈', '🥉'][x.r - 1] || String(x.r)), fStar(x.s || 0, 30), makeEl('b', '', x.n + (x.me ? ' (أنت)' : '')), makeEl('span', 'bd-pts', x.p + ' نقطة'));
                body.appendChild(row);
            });
        } catch (e) { say('المتصدرون يحتاجون إلى الإنترنت'); }
    }
    // بانر المراكز الثلاثة يظهر دائماً ويتحدث تلقائياً
    const champs = makeEl('div', 'champs');
    champs.onclick = () => { switchTab('rihla-board'); load(); };
    let asked = 0;
    function drawChamps() {
        const acc = readStore(C_ACC, null), saved = readStore('nabras_board', null);
        const rows = acc && saved && saved.n === acc.name && saved.week === week() ? saved.rows : [];
        champs.innerHTML = '';
        const banner = podium(rows, 'نقطة', 'المتصدرون هذا الأسبوع');
        if (banner) { banner.appendChild(makeEl('small', '', 'اضغط لعرض الترتيب كاملاً')); champs.appendChild(banner); return; }
        const empty = makeEl('div', 'pd-banner');
        empty.append(makeEl('h3', '', 'المتصدرون هذا الأسبوع'), makeEl('p', '', 'كن أنت أول المتصدرين 🌟'));
        champs.appendChild(empty);
    }
    // الأسبوع يبدأ يوم الجمعة
    function week() { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 2) % 7); return d.toDateString(); }
    async function refresh(force) {
        const acc = readStore(C_ACC, null);
        if (!acc || acc.stale || (!force && Date.now() - asked < 20000)) return;
        asked = Date.now();
        try {
            await cSync(false);
            const res = await fetch(SB_URL + '/rest/v1/rpc/nib_board', {
                method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
                body: JSON.stringify({ p_name: acc.name, p_pin: acc.pin })
            });
            const r = await res.json();
            if (!res.ok || r.status !== 'ok') return;
            writeStore('nabras_board', { n: acc.name, week: week(), rows: r.rows.filter(x => x.r <= 3 || x.me) });
            drawChamps();
        } catch (e) { /* بدون إنترنت: يبقى آخر ترتيب محفوظ */ }
    }
    setInterval(() => { if ($('home-screen').classList.contains('active')) refresh(); }, 30000);
    // البانر صار في الواجهة الرئيسية
    window.nibChamps = { el: champs, update: () => { drawChamps(); refresh(); } };
})();

/* بانر الإنجاز أعلى الإعدادات: النقاط والنجوم والفوانيس */
(function () {
    const star = () => {
        let tri = '';
        const at = (i, r) => { const a = i * Math.PI / 5 - Math.PI / 2; return (30 + r * Math.cos(a)).toFixed(1) + ',' + (32 + r * Math.sin(a)).toFixed(1); };
        const tones = ['#fff07a', '#f0a000', '#ffd21f', '#d98c00', '#ffe04a', '#e89a00', '#ffc814', '#f7b500', '#ffea5c', '#ffb300'];
        for (let i = 0; i < 10; i++) tri += '<polygon points="30,32 ' + at(i, i % 2 ? 12.5 : 29) + ' ' + at(i + 1, i % 2 ? 29 : 12.5) + '" fill="' + tones[i] + '"/>';
        const edge = []; for (let i = 0; i < 10; i++) edge.push(at(i, i % 2 ? 12.5 : 29));
        return '<svg viewBox="0 0 60 62" aria-hidden="true">' + tri + '<polygon points="' + edge.join(' ') + '" fill="none" stroke="#ffcf33" stroke-width="2" stroke-linejoin="round"/></svg>';
    };
    const lantern = () => '<svg viewBox="0 0 60 62" aria-hidden="true">' +
        '<path d="M17 17C17 0 43 0 43 17" fill="none" stroke="#3a2a1c" stroke-width="2"/>' +
        '<path d="M20 18h-5l-5 30h7M40 18h5l5 30h-7" fill="none" stroke="#c96a1c" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M24 9h12l2 8H22z M19 17h22v5H19z" fill="#d9822b" stroke="#3a2a1c" stroke-width="1.2"/>' +
        '<path d="M22 22h16q7 12 0 24H22q-7-12 0-24z" fill="#cfeff0" stroke="#3a2a1c" stroke-width="1.5"/>' +
        '<path class="lt-flame" d="M30 27c7 8 6 15 0 16-6-1-7-8 0-16z" fill="#ff8a00"/><path class="lt-flame" d="M30 34c3 4 3 8 0 8s-3-4 0-8z" fill="#fff27a"/>' +
        '<path d="M19 46h22l2 5H17z M14 51h32l3 8H11z" fill="#c96a1c" stroke="#3a2a1c" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    const banner = makeEl('div', 'st-banner');
    const settings = $('settings-screen');
    settings.querySelector('.header').after(banner);
    function draw() {
        const s = rLoad();
        banner.innerHTML = '';
        const main = makeEl('div', 'st-points');
        main.append(makeEl('b', '', String(rAllPoints(s))), makeEl('span', '', 'نقطة من التحديات'), makeEl('small', '', '🔥 ' + rStreak(s) + ' يوم متتالي'));
        banner.appendChild(main);
        [[star, rStarTotal(s), 'نجمة'], [lantern, rTotal(s), 'فانوس']].forEach(([art, n, label]) => {
            const cell = makeEl('div', 'st-cell');
            cell.innerHTML = art();
            cell.append(makeEl('b', '', String(n)), makeEl('span', '', label));
            banner.appendChild(cell);
        });
    }
    draw();
    $('nav-settings').addEventListener('click', draw);
})();
