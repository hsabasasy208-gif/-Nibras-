/* الواجهة الرئيسية: أزرار الزاوية، الإعلانات، المتصدرون، الأيقونات الأربع، ولوحة النشر */
(function () {
    const home = $('home-screen'), grid = home.querySelector('.home-sections-grid');
    const svg = (d, size) => '<svg width="' + size + '" height="' + size + '" viewBox="0 0 48 48" fill="none" stroke="#0b7f7a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
    const teeth = [];
    for (let i = 0; i < 8; i++) [[-.2, 15], [-.13, 20], [.13, 20], [.2, 15]].forEach(([off, r]) => {
        const a = (i + off) * Math.PI / 4;
        teeth.push((24 + r * Math.cos(a)).toFixed(1) + ',' + (24 + r * Math.sin(a)).toFixed(1));
    });
    const ART = {
        gear: '<polygon points="' + teeth.join(' ') + '" fill="#f8dd8e"/><circle cx="24" cy="24" r="6.5" fill="#fff"/>',
        search: '<circle cx="21" cy="21" r="12" fill="#f8dd8e"/><path d="M30 30l10 10"/>',
        horn: '<path d="M9 20v9h8l18 10V9L17 20z" fill="#f8dd8e"/><path d="M40 19q4 5 0 11"/>',
        book: '<path d="M24 13q-8-7-18-3v27q10-3 18 3 8-6 18-3V10q-10-4-18 3z" fill="#f8dd8e"/><path d="M24 13v27"/>',
        cup: '<path d="M15 8h18v11a9 9 0 0 1-18 0z" fill="#f8dd8e"/><path d="M15 12H8q0 10 9 11M33 12h7q0 10-9 11M24 28v7M16 41h16"/>',
        mosque: '<path d="M24 9c9 5 12 10 11 17H13c-1-7 2-12 11-17z" fill="#f8dd8e"/><path d="M11 26h26v15H11zM6 41h36M21 41v-6a3 3 0 0 1 6 0v6"/>',
        video: '<rect x="7" y="10" width="34" height="25" rx="6" fill="#f8dd8e"/><path d="M20 17l11 5.5L20 28z" fill="#fff"/><path d="M15 41h18M24 35v6"/>'
    };
    const button = (cls, html, label, go) => {
        const b = makeEl('button', cls); b.type = 'button';
        b.innerHTML = html;
        if (label) b.setAttribute('aria-label', label);
        b.onclick = go;
        return b;
    };
    const backButton = () => button('back-btn', '<i class="fa-solid fa-arrow-right"></i> رجوع', '', () => switchTab('home'));
    const newScreen = (id, title) => {
        const s = makeEl('div', 'screen'); s.id = id + '-screen';
        const header = makeEl('div', 'header'); header.appendChild(makeEl('div', 'app-title', title));
        s.append(backButton(), header);
        $('settings-screen').before(s);
        return s;
    };

    // الأيقونات التسع كما هي داخل «الدروس الشرعية»، والدروس المرئية صارت أيقونة خارجية
    const videos = grid.querySelector('.home-section-card[onclick="openVideos()"]');
    if (videos) videos.remove();
    newScreen('lessons', 'الدروس الشرعية').appendChild(grid);
    // لا يوجد شريط سفلي، فنضيف زر رجوع للإعدادات والبحث
    ['settings', 'search'].forEach(id => $(id + '-screen').prepend(backButton()));

    /* الأعلى: الترحيب وأزرار الزاوية */
    const top = makeEl('div', 'hb-top'), hello = makeEl('div', 'hb-hello'), btns = makeEl('div', 'hb-btns');
    hello.append($('welcome-msg'), makeEl('p', '', 'نِبراسُ الفتى المُسلم'));
    const horn = button('hb-btn hb-glass', svg(ART.horn, 28), 'نشر الإعلانات', () => { switchTab('ads'); drawPanel(); loadAds(true); });
    btns.append(horn,
        button('hb-btn hb-glass', svg(ART.search, 27), 'البحث', () => $('nav-search').click()),
        button('hb-btn hb-glass', svg(ART.gear, 30), 'الإعدادات', () => $('nav-settings').click()));
    top.append(hello, btns);

    /* عارض يتبدل تلقائياً، ويمكن سحبه بالإصبع */
    function slider(box, dots, seconds) {
        let at = 0, x0 = null, moved = false, since = Date.now();
        const show = i => {
            const items = [...box.children], n = items.length;
            at = n ? (i + n) % n : 0;
            items.forEach((s, k) => { if (s.hidden !== (k !== at)) s.hidden = k !== at; });
            dots.innerHTML = '';
            if (n > 1) items.forEach((s, k) => dots.appendChild(makeEl('i', k === at ? 'on' : '')));
            since = Date.now();
        };
        box.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; });
        box.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) { moved = true; show(at + (e.clientX > x0 ? 1 : -1)); } x0 = null; });
        box.addEventListener('click', e => { if (moved) { e.stopPropagation(); moved = false; } }, true);
        setInterval(() => { if (!document.hidden && home.classList.contains('active') && Date.now() - since >= seconds * 1000) show(at + 1); }, 1000);
        return { show: () => show(at), first: () => show(0) };
    }

    /* الإعلانات: تظهر فوق المتصدرين وتختفي إذا حُذفت كلها */
    const adsWrap = makeEl('div', 'hb-ads'), adsBox = makeEl('div', 'hb-pod'), adsDots = makeEl('div', 'hb-dots');
    adsBox.style.marginBottom = '0';
    adsWrap.append(adsBox, adsDots);
    const ads = slider(adsBox, adsDots, 5);
    const savedAds = () => readStore('nabras_ads', []);
    const picture = a => {
        const card = makeEl('div', 'hb-ad'), img = makeEl('img');
        img.src = a.img; img.alt = a.cap || 'إعلان';
        card.appendChild(img);
        if (a.cap) card.appendChild(makeEl('p', '', a.cap));
        return card;
    };
    let adsDrawn = null;
    function drawAds() {
        const list = savedAds(), key = list.map(a => a.id).join(',');
        adsWrap.hidden = !list.length;
        if (key === adsDrawn) return;
        adsDrawn = key;
        adsBox.innerHTML = '';
        list.forEach(a => { const s = makeEl('div', 'hb-slide'); s.appendChild(picture(a)); adsBox.appendChild(s); });
        ads.first();
    }
    let adsAsked = 0, adsTurn = 0;
    async function loadAds(force) {
        if (!force && Date.now() - adsAsked < 30000) return;
        adsAsked = Date.now();
        const turn = ++adsTurn;
        try {
            const old = savedAds();
            const r = await fqRpc('nib_ads', { p_have: old.map(a => a.id) });
            if (turn !== adsTurn || r.status !== 'ok') return;
            // الصور المحفوظة على الموبايل لا تُحمَّل مرة ثانية
            const list = r.rows.map(a => ({ id: a.id, cap: a.cap, img: a.img || (old.find(o => o.id === a.id) || {}).img })).filter(a => a.img);
            writeStore('nabras_ads', list);
            drawAds(); drawList();
        } catch (e) { /* بدون إنترنت: تبقى الإعلانات المحفوظة */ }
    }

    /* المتصدرون: التحديات ثم رجال الفجر، بالتبديل */
    const podBox = makeEl('div', 'hb-pod'), podDots = makeEl('div', 'hb-dots');
    const one = makeEl('div', 'hb-slide'), two = makeEl('div', 'hb-slide');
    one.appendChild(window.nibChamps.el);
    two.onclick = () => openFajr();
    podBox.append(one, two);
    const pods = slider(podBox, podDots, 4);
    function drawFajr() {
        const acc = readStore('nabras_account', null), saved = readStore('nabras_fboard', null);
        const mine = acc && saved && saved.n === acc.name ? saved : null;
        two.innerHTML = '';
        const rows = mine ? mine.rows : [];
        const banner = podium(rows, 'يوم', 'أبطال رجال الفجر');
        if (banner) { two.appendChild(banner); return; }
        const empty = makeEl('div', 'pd-banner');
        empty.append(makeEl('h3', '', 'أبطال رجال الفجر'), makeEl('p', '', mine && mine.joined ? 'كن أول رجال الفجر في حملتك 🌟' : 'أنشئ حملة أو انضم إليها لترى أبطالها 🌟'));
        two.appendChild(empty);
    }
    let fajrAsked = 0;
    async function loadFajr() {
        const acc = readStore('nabras_account', null);
        if (!acc || acc.stale || Date.now() - fajrAsked < 30000) return;
        fajrAsked = Date.now();
        try {
            const r = await fqRpc('nib_mosque', { p_name: acc.name, p_pin: acc.pin, p_action: 'mine', p_arg: null, p_city: fCity(readStore('nabras_loc', null)) });
            if (r.status !== 'ok') return;
            const rows = (r.mosque ? r.rows : []).filter(x => x.r <= 3).map(x => ({ n: x.n, r: x.r, p: x.c, me: x.me }));
            writeStore('nabras_fboard', { n: acc.name, joined: !!r.mosque, rows });
            drawFajr();
        } catch (e) {}
    }

    /* الأيقونات الأربع */
    const tiles = makeEl('div', 'hb-grid');
    [['book', 'الدروس الشرعية', () => switchTab('lessons')], ['cup', 'التحديات', () => openRihla()],
        ['mosque', 'رجال الفجر', () => openFajr()], ['video', 'الدروس المرئية', () => openVideos()]].forEach(([art, label, go]) => {
        const tile = button('hb-tile hb-glass', '', '', go), ic = makeEl('span', 'hb-ic');
        ic.innerHTML = svg(ART[art], 46);
        tile.append(ic, makeEl('span', '', label));
        tiles.appendChild(tile);
    });
    home.prepend(top, adsWrap, podBox, podDots, tiles);

    /* لوحة النشر: لحساب المشرف وحده، والخادم يتحقق في كل عملية */
    const panel = newScreen('ads', 'نشر الإعلانات'), form = makeEl('div', 'ad-card'), published = makeEl('div');
    panel.append(form, published);
    const WHY = { bad: 'كلمة المرور غير صحيحة', locked: 'محاولات كثيرة، انتظر ربع ساعة', denied: 'هذه اللوحة لحساب المشرف فقط', none: 'هذه اللوحة لحساب المشرف فقط', full: 'وصلت للحد الأقصى (8 إعلانات)، احذف إعلاناً أولاً', image: 'الصورة غير مناسبة، اختر صورة أخرى' };
    const why = e => /^server/.test((e && e.message) || '') ? 'النشر غير مفعّل على الخادم بعد (الصق كود الإعلانات في Supabase)' : 'تأكد من الإنترنت وحاول مرة أخرى';
    // تصغير الصورة على الموبايل قبل رفعها
    function shrink(file) {
        return new Promise((ok, no) => {
            const url = URL.createObjectURL(file), img = new Image();
            img.onload = () => {
                let width = 1000, quality = .82, data = '';
                const canvas = document.createElement('canvas');
                for (let i = 0; i < 8; i++) {
                    const k = Math.min(1, width / img.width, width / img.height);
                    canvas.width = Math.max(1, Math.round(img.width * k)); canvas.height = Math.max(1, Math.round(img.height * k));
                    const c = canvas.getContext('2d');
                    c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
                    c.drawImage(img, 0, 0, canvas.width, canvas.height);
                    data = canvas.toDataURL('image/jpeg', quality);
                    if (data.length < 250000) break;
                    width = Math.round(width * .85); quality = Math.max(.6, quality - .05);
                }
                URL.revokeObjectURL(url);
                ok(data);
            };
            img.onerror = () => { URL.revokeObjectURL(url); no(new Error('image')); };
            img.src = url;
        });
    }
    function drawPanel() {
        form.innerHTML = '';
        if (!cAdminAcc()) return;
        let data = '';
        const file = makeEl('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        const pick = rButton('📷 اختيار صورة', () => file.click(), 'm-copy'), preview = makeEl('div');
        const caption = makeEl('input', 'name-input'), msg = makeEl('p', 'f-note');
        caption.placeholder = 'النص أسفل الصورة (اختياري)'; caption.maxLength = 120;
        file.onchange = async () => {
            if (!file.files[0]) return;
            msg.textContent = '';
            try {
                data = await shrink(file.files[0]);
                preview.replaceChildren(picture({ img: data }));
                pick.textContent = '📷 تغيير الصورة';
            } catch (e) { msg.textContent = WHY.image; }
        };
        const send = rButton('+ نشر الإعلان', async () => {
            const acc = cAdminAcc();
            if (!acc) return;
            if (!data) { msg.textContent = 'اختر صورة أولاً'; return; }
            send.disabled = true; msg.textContent = 'لحظة...';
            try {
                const r = await fqRpc('nib_ad_add', { p_name: acc.name, p_pin: acc.pin, p_img: data, p_cap: caption.value.trim() });
                if (r.status !== 'ok') { msg.textContent = WHY[r.status] || 'لم يُنشر الإعلان'; return; }
                await loadAds(true);
                drawPanel();
                form.appendChild(makeEl('p', 'f-done', 'تم نشر الإعلان ✓'));
            } catch (e) { msg.textContent = why(e); }
            finally { send.disabled = false; }
        }, 'hero-btn quiz-btn');
        form.append(makeEl('h3', '', 'إعلان جديد'), file, pick, preview, caption, send, msg);
        drawList();
    }
    function drawList() {
        published.innerHTML = '';
        if (!cAdminAcc()) return;
        const list = savedAds();
        const card = makeEl('div', 'ad-card');
        card.appendChild(makeEl('h3', '', 'الإعلانات المنشورة'));
        if (!list.length) card.appendChild(makeEl('p', 'f-text', 'لا توجد إعلانات حالياً'));
        list.forEach(a => {
            const msg = makeEl('p', 'f-note');
            const del = button('m-out', '', '', async () => {
                const acc = cAdminAcc();
                if (!acc || !confirm('حذف هذا الإعلان؟')) return;
                del.disabled = true;
                try {
                    const r = await fqRpc('nib_ad_del', { p_name: acc.name, p_pin: acc.pin, p_id: a.id });
                    if (r.status !== 'ok') { msg.textContent = WHY[r.status] || 'لم يُحذف'; del.disabled = false; return; }
                    writeStore('nabras_ads', savedAds().filter(x => x.id !== a.id));
                    drawAds(); drawList(); loadAds(true);
                } catch (e) { msg.textContent = why(e); del.disabled = false; }
            });
            del.textContent = '🗑 حذف';
            card.append(picture(a), del, msg);
        });
        published.appendChild(card);
    }

    function refresh() {
        horn.hidden = !cAdminAcc();
        if (!home.classList.contains('active')) return;
        window.nibChamps.update();
        drawFajr(); pods.show(); drawAds();
        loadAds(); loadFajr();
    }
    new MutationObserver(refresh).observe(home, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    window.addEventListener('online', () => { adsAsked = fajrAsked = 0; refresh(); });
    setInterval(refresh, 30000);
    refresh();
})();
