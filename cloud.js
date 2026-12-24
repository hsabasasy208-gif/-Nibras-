/* حساب الطالب: الدخول بالاسم ورمز من 4 أرقام، وحفظ التقدم على الإنترنت. التطبيق يعمل كاملاً بدونه */
const SB_URL = 'https://gukbuainylbbmmhfzopy.supabase.co';
const SB_KEY = 'sb_publishable_SQae_ogNxpujI-XBknTb_g_25Jjdzuw';
const C_KEYS = ['nabras_rihla', 'nabras_stars', 'nabras_mistakes', 'nabras_username'];
const C_ACC = 'nabras_account';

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
    if (!acc || cBusy) return false;
    const snap = cSnap(), changed = cText(snap) !== acc.sent;
    if (!changed && !check) return true;
    cBusy = true;
    try {
        if (changed) { acc.w = Date.now() + '-' + Math.random(); writeStore(C_ACC, Object.assign({}, acc)); }
        const r = await cCall(changed ? 'save' : 'login', acc, changed ? Object.assign({ _w: acc.w }, snap) : null);
        if (r.status === 'ok' && changed) { acc.rev = r.rev; acc.sent = cText(snap); }
        else if (r.status === 'conflict' || (r.status === 'ok' && r.rev !== acc.rev)) {
            acc.rev = r.rev;
            if (r.data._w && r.data._w === acc.w) acc.sent = cText(r.data);       // وصل الحفظ السابق ولم يصلنا الرد
            else {                                                                 // تقدم أحدث من جهاز آخر
                cApply(r.data); acc.sent = cText(r.data); writeStore(C_ACC, acc); location.reload(); return true;
            }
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
    const pin = $(pre + '-pin').value.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const say = t => { $(pre + '-msg').textContent = t; };
    if (name.length < 2 || !/^\d{4}$/.test(pin)) return say('اكتب اسمك الثلاثي ورمزاً من 4 أرقام');
    say('لحظة...');
    try {
        const local = cSnap();
        local.nabras_username = name;
        const r = await cCall(action, { name, pin }, action === 'new' ? local : null);
        const msg = {
            taken: 'هذا الاسم مسجّل، اضغط «دخول» أو أضف اسم العائلة', none: 'لا يوجد حساب بهذا الاسم، اضغط «حساب جديد»',
            bad: 'الرمز غير صحيح', locked: 'محاولات كثيرة، انتظر ربع ساعة', invalid: 'تأكد من الاسم والرمز'
        }[r.status];
        if (r.status !== 'ok') return say(msg || 'تعذّر الدخول');
        const data = Object.keys(r.data).length ? r.data : local;
        cApply(data);
        writeStore(C_ACC, { name, pin, rev: r.rev, sent: cText(data) });
        try { sessionStorage.setItem('nabras_welcome', action); } catch (e) {}
        location.reload();
    } catch (e) { say('تعذّر الاتصال، تأكد من الإنترنت'); cShowSkip(); }
}

async function cLogout() {
    if (!confirm('تسجيل الخروج من الحساب؟')) return;
    if (!await cSync(false)) return alert('شغّل الإنترنت أولاً حتى يُحفظ تقدمك قبل الخروج');
    C_KEYS.concat(C_ACC).forEach(k => localStorage.removeItem(k));
    location.reload();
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
        box.appendChild(makeEl('h4', '', '👤 ' + acc.name));
        box.appendChild(msg);
        box.appendChild(rButton('تسجيل الخروج', cLogout));
        return;
    }
    box.appendChild(makeEl('h4', '', '👤 حسابي (لحفظ تقدمك)'));
    const name = makeEl('input', 'name-input'); name.id = 'c-name'; name.placeholder = 'الاسم الثلاثي';
    name.value = localStorage.getItem('nabras_username') || '';
    const pin = makeEl('input', 'name-input'); pin.id = 'c-pin'; pin.placeholder = 'رمز سري من 4 أرقام';
    pin.inputMode = 'numeric'; pin.maxLength = 4;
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

/* قنوات تحديثات التطبيق */
(function () {
    const card = makeEl('div', 'settings-card c-card');
    card.appendChild(makeEl('h4', '', '🔄 قم بتحديث التطبيق عبر:'));
    [['واتساب', 'whatsapp', 'https://whatsapp.com/channel/0029VbEFfuyJENy4FSG84E1q'],
     ['تليجرام', 'telegram', 'https://t.me/Nibras136']].forEach(([label, id, url]) => {
        const a = makeEl('a', 'up-link up-' + id);
        a.href = url; a.target = '_blank'; a.rel = 'noopener';
        a.append(makeEl('i', 'fa-brands fa-' + id), makeEl('span', '', label));
        card.appendChild(a);
    });
    $('account-card').after(card);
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
        const logo = makeEl('img', 'g-logo'); logo.src = 'icon.png'; logo.alt = '';
        const title = makeEl('h2', 'g-title');
        const field = (id, icon, hint) => {
            const wrap = makeEl('label', 'g-field'), mark = makeEl('span', 'g-ico'), input = makeEl('input');
            mark.innerHTML = svg(icon); input.id = id; input.placeholder = hint; input.autocomplete = 'off';
            wrap.append(mark, input);
            return [wrap, input];
        };
        const [nameBox, name] = field('g-name', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.400 3.600-6 8-6s8 1.600 8 6"/>', 'الاسم الثلاثي');
        const [pinBox, pin] = field('g-pin', '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', 'الرمز السري (4 أرقام)');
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
        box.append(logo, title, nameBox, pinBox, note, msg, main, foot, skip);
    }

    if (welcome) {
        const [o, box] = overlay('c-done');
        box.appendChild(cBadge(92));
        box.appendChild(makeEl('h2', '', welcome === 'new' ? 'تم إنشاء حسابك الجديد بنجاح' : 'تم تسجيل الدخول بنجاح'));
        box.appendChild(rButton('متابعة', () => o.remove()));
    } else if (!readStore(C_ACC, null) && !readStore('nabras_intro2', false)) {
        const [o, box] = overlay('c-intro');
        const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
        const hero = makeEl('div', 'c-hero'), logo = makeEl('img', 'c-logo');
        logo.src = 'icon.png'; logo.alt = '';
        hero.append(logo, makeEl('h2', '', 'نِبراسُ الفتى المُسلم'), makeEl('p', '', 'رفيقك لتعلّم دينك بطريقة ممتعة'));
        const grid = makeEl('div', 'c-grid');
        [['c-wide f1', '<path d="M12 6c-2-1.500-5-2-9-1.500v14c4-.500 7 0 9 1.500 2-1.500 5-2 9-1.500v-14c-4-.500-7 0-9 1.500zM12 6v14"/>', 'كل العلوم الشرعية', 'العقيدة، السيرة، الصحابة، الفقه الحنفي، الحديث، السنن، التجويد، مفردات القرآن والشمائل'],
         ['f2', '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a4 4 0 0 0 4 5M16 6h4a4 4 0 0 1-4 5M12 13v4M8 20h8M10 17h4"/>', 'تحديات وأوسمة', 'مراحل ونجوم ومهمة يومية'],
         ['f3', '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>', 'دروس مرئية', 'على يوتيوب مباشرة'],
         ['f4', '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', 'بحث سريع', 'وخط كبير ووضع ليلي'],
         ['f5', '<path d="M7 18h10a4 4 0 0 0 .500-8 6 6 0 0 0-11.500 1.500A3.300 3.300 0 0 0 7 18zM9.500 14l2 2 3.500-3.500"/>', 'بدون إنترنت', 'وتقدمك محفوظ باسمك']].forEach(([cls, path, title, text]) => {
            const tile = makeEl('div', 'c-tile ' + cls), icon = makeEl('span', 'c-ico'), info = makeEl('div');
            icon.innerHTML = svg(path);
            info.append(makeEl('h4', '', title), makeEl('p', '', text));
            tile.append(icon, info);
            grid.appendChild(tile);
        });
        box.append(hero, grid, rButton('ابدأ رحلتك ←', () => { writeStore('nabras_intro2', true); gate(); o.remove(); }, 'hero-btn quiz-btn c-go'));
    } else gate();
})();
