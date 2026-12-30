/* خانة الإشعارات: رسائل المالك (نص وصور وفيديو) وإشعارات خارج التطبيق */
(function () {
    const K = window.nibKit, home = $('home-screen');
    const PUSH_URL = 'https://nibras-push.alzahiriya.workers.dev';
    const VAPID = 'BPieD0FdfOe1whm2aCLCh9dqQj4IJ5Y07hmZdYM96rnlTRIP8iunHAOTvRZPqu4J6KjNytGL9uSfKvO-SfpJ5CQ';
    const saved = () => readStore('nabras_msgs', []);
    const seen = () => readStore('nabras_msg_seen', 0);

    const screen = K.newScreen('inbox', 'الإشعارات');
    const permit = makeEl('div', 'ad-card'), form = makeEl('div', 'ad-card'), list = makeEl('div');
    screen.append(permit, form, list);

    const bell = K.button('hb-btn hb-glass hb-bell', K.svg('<path d="M12 34h24l-3-5v-9a9 9 0 0 0-18 0v9z" fill="#f8dd8e"/><path d="M20 39q4 4 8 0"/>', 29), 'الإشعارات', () => openInbox());
    const badge = makeEl('em');
    bell.appendChild(badge);
    K.btns.insertBefore(bell, K.horn.nextSibling);
    function drawBadge() {
        const n = saved().filter(m => m.id > seen()).length;
        badge.textContent = n > 9 ? '9+' : String(n);
        badge.hidden = !n;
    }

    let freshAbove = seen();
    function openInbox() {
        freshAbove = seen();
        switchTab('inbox');
        drawPermit(); drawForm(); read(); load(true);
    }
    function read() {
        const top = saved()[0];
        if (top) writeStore('nabras_msg_seen', top.id);
        drawList(); drawBadge();
    }

    let drawn = null;
    function drawList() {
        const msgs = saved(), owner = !!cAdminAcc();
        const key = owner + ':' + freshAbove + ':' + msgs.map(m => m.id + (m.img ? 'i' : '')).join(',');
        if (key === drawn) return; // لا نقطع فيديو شغالاً بإعادة الرسم
        drawn = key;
        list.innerHTML = '';
        if (!msgs.length) { const c = makeEl('div', 'ad-card'); c.appendChild(makeEl('p', 'f-text', 'لا توجد إشعارات حتى الآن')); list.appendChild(c); return; }
        msgs.forEach(m => {
            const card = makeEl('div', 'ad-card msg-card'), head = makeEl('div', 'msg-head');
            head.appendChild(makeEl('small', '', new Date(m.at).toLocaleString('ar-SY-u-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })));
            if (m.id > freshAbove) head.appendChild(makeEl('b', '', 'جديد'));
            card.appendChild(head);
            if (m.body) card.appendChild(makeEl('p', 'msg-body', m.body));
            if (m.img) {
                const media = K.picture({ img: m.img, v: m.v, r: m.r }, true);
                media.classList.add('msg-media');
                const video = media.querySelector('video');
                if (video) { video.muted = false; video.preload = 'none'; }
                card.appendChild(media);
            }
            if (owner) card.appendChild(deleteButton(m));
            list.appendChild(card);
        });
    }
    function deleteButton(m) {
        const del = K.button('ad-del', '', 'حذف الرسالة', async () => {
            const acc = cAdminAcc();
            if (!acc || !await cAsk('trash', 'حذف الرسالة', 'هل تريد حذف هذه الرسالة؟', 'حذف', 'إلغاء')) return;
            del.disabled = true;
            try {
                const r = await fqRpc('nib_msg_del', { p_name: acc.name, p_pin: acc.pin, p_id: m.id });
                if (r.status !== 'ok') { del.disabled = false; return; }
                if (r.video) K.storage('DELETE', r.video).catch(() => {});
                writeStore('nabras_msgs', saved().filter(x => x.id !== m.id));
                drawList(); drawBadge();
            } catch (e) { del.disabled = false; }
        });
        del.append(fIcon('trash', 34), makeEl('span', '', 'حذف'));
        return del;
    }

    let asked = 0;
    async function load(force) {
        if (!force && Date.now() - asked < 45000) return;
        asked = Date.now();
        try {
            const old = saved();
            const r = await fqRpc('nib_msgs', { p_have: old.filter(m => m.img).map(m => m.id) });
            if (r.status !== 'ok') return;
            // نحفظ آخر 8 صور فقط حتى لا تمتلئ ذاكرة التطبيق
            let pictures = 0;
            const msgs = r.rows.map(m => Object.assign(m, { img: m.img || (old.find(o => o.id === m.id) || {}).img || null }));
            writeStore('nabras_msgs', msgs.map(m => m.img && ++pictures > 8 ? Object.assign({}, m, { img: null }) : m));
            if (screen.classList.contains('active')) read(); else drawBadge();
        } catch (e) { /* بدون إنترنت: تبقى الرسائل المحفوظة */ }
    }

    /* الإشعارات خارج التطبيق */
    const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const keyBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let linked = false;
    async function subscribe() {
        if (!canPush || Notification.permission !== 'granted') return false;
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) });
        const r = await fqRpc('nib_push_sub', { p_endpoint: sub.endpoint });
        linked = r.status === 'ok';
        return linked;
    }
    async function allow() {
        try {
            await Notification.requestPermission();
            await subscribe();
        } catch (e) {}
        drawPermit();
    }
    function drawPermit() {
        permit.innerHTML = '';
        permit.hidden = false;
        const note = t => permit.appendChild(makeEl('p', 'f-text', t));
        if (!canPush) return note('هذا المتصفح لا يدعم الإشعارات، افتح التطبيق من Chrome أو ثبّته على الموبايل');
        if (Notification.permission === 'denied') return note('الإشعارات ممنوعة. فعّلها من إعدادات الموبايل ← التطبيقات ← نبراس أو Chrome ← الإشعارات');
        if (Notification.permission === 'granted' && linked) { permit.hidden = true; return; }
        note('فعّل الإشعارات لتصلك الرسائل ولو كان التطبيق مغلقاً');
        permit.appendChild(rButton('🔔 تفعيل الإشعارات', allow, 'hero-btn quiz-btn'));
    }
    // سؤال واحد فقط على الرئيسية، بعد أن تختفي النوافذ الأخرى
    function offer() {
        if (!canPush || !navigator.onLine || Notification.permission !== 'default' || readStore('nabras_push_asked', false)) return;
        if (document.hidden || !home.classList.contains('active') || !readStore('nabras_account', null) || document.querySelector('.q-back,.fl-full')) return;
        writeStore('nabras_push_asked', true);
        cAsk('cloud', 'تفعيل الإشعارات', 'لتصلك الرسائل الجديدة ولو كان التطبيق مغلقاً', 'سماح', 'لاحقاً').then(yes => { if (yes) allow(); });
    }

    /* لوحة الإرسال: للمالك وحده */
    let formFor = null;
    function drawForm() {
        const owner = cAdminAcc();
        form.hidden = !owner;
        if (!owner) { form.innerHTML = ''; formFor = null; return; }
        if (formFor === owner.name && form.childNodes.length) return; // لا نمسح ما يكتبه
        formFor = owner.name;
        form.innerHTML = '';
        let data = '', clip = null;
        const text = makeEl('textarea', 'name-input msg-text'); text.placeholder = 'اكتب رسالتك للمستخدمين...'; text.maxLength = 1000; text.rows = 4;
        const file = makeEl('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        const movie = makeEl('input'); movie.type = 'file'; movie.accept = 'video/mp4,video/webm'; movie.hidden = true;
        const preview = makeEl('div'), msg = makeEl('p', 'f-note'), done = makeEl('p', 'f-done');
        const pick = rButton('📷 إضافة صورة', () => file.click(), 'm-copy');
        const pickMovie = rButton('🎬 إضافة فيديو', () => movie.click(), 'm-copy');
        const drop = rButton('✕ إزالة المرفق', () => clear(), 'm-copy');
        const row = makeEl('div', 'msg-row'); row.append(pick, pickMovie, drop);
        drop.hidden = true;
        function clear() { data = ''; clip = null; preview.innerHTML = ''; drop.hidden = true; }
        file.onchange = async () => {
            const chosen = file.files[0];
            if (!chosen) return;
            file.value = ''; msg.textContent = '';
            try {
                const picked = await K.shrink(chosen);
                clear(); data = picked; drop.hidden = false;
                preview.appendChild(K.picture({ img: data }));
            } catch (e) { msg.textContent = K.WHY.image; }
        };
        movie.onchange = async () => {
            const chosen = movie.files[0];
            if (!chosen) return;
            movie.value = '';
            if (!/^video\/(mp4|webm)$/.test(chosen.type)) { msg.textContent = 'اختر فيديو بصيغة MP4'; return; }
            if (chosen.size > K.MAX_VIDEO) { msg.textContent = 'الفيديو كبير (' + Math.round(chosen.size / 1048576) + ' ميغا)، الحد 15 ميغا'; return; }
            msg.textContent = 'لحظة...';
            try {
                const info = await K.probe(chosen);
                clear(); clip = { file: chosen, ratio: info.ratio }; data = info.poster; drop.hidden = false;
                const media = K.picture({ img: data, v: 'x', r: info.ratio }, true);
                media.querySelector('video').src = URL.createObjectURL(chosen);
                preview.appendChild(media);
                msg.textContent = '';
            } catch (e) { msg.textContent = 'هذا الفيديو لا يعمل على الموبايل، جرّب فيديو MP4 آخر'; }
        };
        // يرسل التنبيه على دفعات حتى يصل لكل الأجهزة
        async function notify(acc) {
            let after = '', total = 0;
            do {
                const r = await fetch(PUSH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: acc.name, pin: acc.pin, after }) }).then(x => x.json());
                if (r.status !== 'ok') throw new Error('push');
                total += r.sent; after = r.next;
            } while (after);
            return total;
        }
        const send = rButton('إرسال للجميع', async () => {
            const acc = cAdminAcc(), body = text.value.trim();
            if (!acc) return;
            done.textContent = ''; msg.textContent = '';
            if (!body && !data) { msg.textContent = 'اكتب رسالة أو أضف صورة أو فيديو'; return; }
            send.disabled = true; msg.textContent = 'لحظة...';
            try {
                let path = null;
                if (clip) {
                    const t = await fqRpc('nib_msg_ticket', { p_name: acc.name, p_pin: acc.pin, p_ext: clip.file.type === 'video/webm' ? 'webm' : 'mp4' });
                    if (t.status !== 'ok') { msg.textContent = K.WHY[t.status] || 'لم تُرسل'; return; }
                    msg.textContent = 'جاري رفع الفيديو... لا تغلق الصفحة';
                    const up = await K.storage('POST', t.path, clip.file, clip.file.type);
                    if (!up.ok) { msg.textContent = 'لم يُرفع الفيديو (' + up.status + ')'; return; }
                    path = t.path;
                }
                const r = await fqRpc('nib_msg_add', { p_name: acc.name, p_pin: acc.pin, p_body: body, p_img: data || null, p_video: path, p_ratio: clip ? clip.ratio : null });
                if (r.status !== 'ok') { msg.textContent = K.WHY[r.status] || 'لم تُرسل'; return; }
                text.value = ''; clear();
                await load(true);
                try {
                    const n = await notify(acc);
                    msg.textContent = ''; done.textContent = 'تم الإرسال ✓ وصل الإشعار إلى ' + n + ' جهاز';
                } catch (e) { msg.textContent = 'حُفظت الرسالة بالإشعارات، لكن تعذّر إرسال التنبيه'; }
            } catch (e) {
                msg.textContent = /^server 404/.test(e.message || '') ? 'الإرسال غير مفعّل بعد (الصق كود الإشعارات في Supabase)' : 'تأكد من الإنترنت وحاول مرة أخرى';
            } finally { send.disabled = false; }
        }, 'hero-btn quiz-btn');
        form.append(makeEl('h3', '', 'إرسال رسالة'), text, file, movie, row, preview, send, msg, done);
    }

    function refresh() {
        drawBadge();
        if (document.hidden) return;
        load();
        if (screen.classList.contains('active')) { drawForm(); drawList(); }
        else screen.querySelectorAll('video').forEach(v => v.pause());
        offer();
    }
    new MutationObserver(refresh).observe(screen, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(refresh).observe(home, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    window.addEventListener('online', () => { asked = 0; refresh(); subscribe().catch(() => {}); });
    setInterval(refresh, 8000);
    // فتح التطبيق من الإشعار
    if (location.hash === '#inbox') { history.replaceState(null, '', location.pathname); setTimeout(openInbox, 300); }
    if (canPush) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'nib-inbox') { openInbox(); } });
    subscribe().catch(() => {});
    refresh();
})();

/* التحديث التلقائي، ورسالة «شغّل الإنترنت» */
(function () {
    const home = $('home-screen');

    // رسالة عند دخول التطبيق بلا إنترنت
    let told = false;
    async function connected() {
        if (!navigator.onLine) return false;
        try {
            await Promise.race([fqRpc('nib_now', {}), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 8000))]);
            return true;
        } catch (e) { return /^server/.test(e.message || ''); }
    }
    connected().then(ok => {
        if (ok) return;
        const timer = setInterval(() => {
            const splash = $('splash-screen');
            if (splash && getComputedStyle(splash).visibility !== 'hidden' && getComputedStyle(splash).display !== 'none') return;
            if (told || document.querySelector('.q-back,.fl-full')) return;
            told = true; clearInterval(timer);
            cAsk('cloud', 'شغّل الإنترنت', 'لترى المتصدرين وأعضاء رجال الفجر والإعلانات والإشعارات الجديدة، ولتسجيل الصلاة، شغّل الإنترنت. الدروس تعمل بدونه', 'حسناً');
        }, 500);
        window.addEventListener('online', () => { told = true; clearInterval(timer); }, { once: true });
    });

    // آخر إصدار: نفحصه عند الفتح وعند عودة الإنترنت، ونطبقه من الرئيسية
    if (!('serviceWorker' in navigator)) return;
    const sw = navigator.serviceWorker, had = !!sw.controller;
    let ready = false, reloading = false;
    function apply() {
        if (!ready || reloading || !home.classList.contains('active') || document.querySelector('.q-back,.fl-full')) return;
        reloading = true;
        location.reload();
    }
    sw.addEventListener('controllerchange', () => { if (had) { ready = true; apply(); } });
    new MutationObserver(apply).observe(home, { attributes: true, attributeFilter: ['class'] });
    setInterval(apply, 5000);
    const check = () => sw.ready.then(reg => reg.update()).catch(() => {});
    // والتطبيق مغلق: المتصفح يشغّل هذا حين يعود الإنترنت (إن كان يدعمه)
    const later = () => sw.ready.then(reg => reg.sync && reg.sync.register('update')).catch(() => {});
    window.addEventListener('offline', later);
    window.addEventListener('online', () => { check(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    if (!navigator.onLine) later(); else check();
    setInterval(check, 30 * 60 * 1000);
    sw.ready.then(reg => reg.periodicSync && reg.periodicSync.register('update', { minInterval: 6 * 3600 * 1000 })).catch(() => {});
})();
