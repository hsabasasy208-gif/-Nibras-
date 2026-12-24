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

async function cEnter(action) {
    const name = $('c-name').value.trim().replace(/\s+/g, ' ');
    const pin = $('c-pin').value.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const say = t => { $('c-msg').textContent = t; };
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
        box.appendChild(makeEl('h2', '', 'أهلاً بك 👋'));
        box.appendChild(makeEl('p', '', 'سجّل دخولك لتبدأ ويُحفظ تقدمك'));
        const next = card.nextSibling;
        box.appendChild(card);
        const skip = rButton('المتابعة الآن والتسجيل لاحقاً', () => { settings.insertBefore(card, next); o.remove(); }, 'c-skip');
        skip.id = 'c-skip'; skip.style.display = 'none';
        box.appendChild(skip);
        if (!navigator.onLine) skip.style.display = '';
    }

    if (welcome) {
        const [o, box] = overlay('c-done');
        box.appendChild(cBadge(92));
        box.appendChild(makeEl('h2', '', welcome === 'new' ? 'تم إنشاء حسابك الجديد بنجاح' : 'تم تسجيل الدخول بنجاح'));
        box.appendChild(rButton('متابعة', () => o.remove()));
    } else if (!readStore(C_ACC, null) && !readStore('nabras_intro', false)) {
        const [o, box] = overlay('c-intro');
        box.appendChild(makeEl('h2', '', 'نِبراسُ الفتى المُسلم'));
        [['📚', 'كل العلوم الشرعية في مكان واحد', 'العقيدة، السيرة، الصحابة، الفقه الحنفي، الحديث، السنن، التجويد، مفردات القرآن والشمائل'],
         ['🏮', 'تعلّم وتحدَّ', 'مراحل وفوانيس ونجوم وأوسمة ومهمة يومية'],
         ['🎬', 'دروس مرئية', 'شاهد الدروس مباشرة على يوتيوب'],
         ['🔍', 'سهل وسريع', 'ابحث عن أي كلمة، وكبّر الخط، واقرأ بالوضع الليلي'],
         ['📴', 'يعمل بدون إنترنت', 'ويُحفظ تقدمك باسمك عند الاتصال']].forEach(([icon, title, text]) => {
            const row = makeEl('div', 'c-feat'), info = makeEl('div');
            info.append(makeEl('h4', '', title), makeEl('p', '', text));
            row.append(makeEl('span', '', icon), info);
            box.appendChild(row);
        });
        box.appendChild(rButton('ابدأ الآن', () => { writeStore('nabras_intro', true); gate(); o.remove(); }));
    } else gate();
})();
