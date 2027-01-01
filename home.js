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
        horn: '<path d="M9 20v9h8l18 10V9L17 20z" fill="#f8dd8e"/><path d="M40 19q4 5 0 11"/>'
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
    function slider(box, dots, seconds, hold, changed) {
        let at = 0, x0 = null, moved = false, since = Date.now();
        const show = i => {
            const items = [...box.children], n = items.length;
            at = n ? (i + n) % n : 0;
            items.forEach((s, k) => { if (s.hidden !== (k !== at)) s.hidden = k !== at; });
            dots.innerHTML = '';
            if (n > 1) items.forEach((s, k) => dots.appendChild(makeEl('i', k === at ? 'on' : '')));
            since = Date.now();
            if (changed) changed(items[at]);
        };
        box.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; });
        box.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) { moved = true; show(at + (e.clientX > x0 ? 1 : -1)); } x0 = null; });
        box.addEventListener('click', e => { if (moved) { e.stopPropagation(); moved = false; } }, true);
        setInterval(() => { const now = box.children[at];
            if (!document.hidden && home.classList.contains('active') && Date.now() - since >= seconds * 1000 && !(hold && now && hold(now))) show(at + 1); }, 1000);
        return { show: () => show(at), first: () => show(0), next: () => show(at + 1), current: () => box.children[at] };
    }

    /* الإعلانات: تظهر فوق المتصدرين وتختفي إذا حُذفت كلها */
    const adsWrap = makeEl('div', 'hb-ads'), adsBox = makeEl('div', 'hb-pod'), adsDots = makeEl('div', 'hb-dots');
    adsBox.style.marginBottom = '0';
    adsWrap.append(adsBox);
    /* فيديو الإعلان: يبدأ مكتوماً، وزر الصوت بجانب البانر */
    const VIDEO_URL = SB_URL + '/storage/v1/object/public/nib-ads/';
    const sound = button('hb-sound', '', 'تشغيل الصوت', e => { e.stopPropagation(); muted = !muted; playAds(); });
    let muted = true, inView = true;
    // سماعة بيضاء بثلاث موجات، وعند الكتم تظهر علامة ×
    const speaker = off => '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
        '<path d="M2 9h4l6-5v16l-6-5H2z" fill="#fff" stroke-width="1.4" stroke-linejoin="round"/>' +
        (off ? '<path d="M15.500 9l6 6M21.500 9l-6 6"/>' : '<path d="M14.800 9.500q1.500 2.500 0 5M17.600 7q3 5 0 10M20.400 4.500q4.400 7.500 0 15"/>') + '</svg>';
    function playAds() {
        const current = ads.current(), here = home.classList.contains('active') && !document.hidden;
        if (!here) muted = true;
        adsBox.querySelectorAll('video').forEach(v => {
            const mine = current && current.contains(v);
            v.muted = muted;
            v.loop = adsBox.children.length === 1;
            if (mine && here && inView) { const p = v.play(); if (p) p.catch(() => {}); }
            else v.pause();
        });
        // الزر في زاوية الفيديو الظاهر نفسه
        const card = current && current.querySelector('video') && current.querySelector('.hb-ad');
        sound.hidden = !card;
        if (card && sound.parentNode !== card) card.appendChild(sound);
        sound.innerHTML = speaker(muted);
        sound.setAttribute('aria-label', muted ? 'تشغيل الصوت' : 'كتم الصوت');
    }
    // ينتظر العارض حتى ينتهي الفيديو الشغال، ولا يعلق إن تعذر تشغيله
    const playing = slide => { const v = slide.querySelector('video'); return !!v && !v.paused && !v.ended && !v.error; };
    const ads = slider(adsBox, adsDots, 5, playing, () => playAds());
    const adsFoot = makeEl('div', 'hb-foot');
    adsFoot.append(adsDots);
    adsWrap.append(adsFoot);
    sound.hidden = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(list => { inView = list[0].intersectionRatio > .35; playAds(); }, { threshold: [0, .35, .7] }).observe(adsWrap);
    const savedAds = () => readStore('nabras_ads', []);
    const picture = (a, inList) => {
        const card = makeEl('div', 'hb-ad');
        if (a.v) {
            const video = makeEl('video');
            video.src = VIDEO_URL + a.v; video.poster = a.img; video.playsInline = true; video.preload = 'metadata';
            video.muted = true;
            if (inList) video.controls = true;
            else video.addEventListener('ended', () => ads.next());
            card.appendChild(video);
            // القالب يأخذ أبعاد الفيديو نفسه
            const ratio = Math.min(2.4, Math.max(.5, a.r || 16 / 9));
            card.classList.add('hb-ad-video');
            card.style.aspectRatio = String(ratio);
            card.style.maxWidth = Math.round(430 * ratio) + 'px';
        } else if (a.img) {
            const img = makeEl('img');
            img.src = a.img; img.alt = a.cap || 'إعلان';
            card.appendChild(img);
        } else card.classList.add('hb-ad-text');
        if (a.cap) card.appendChild(makeEl('p', '', a.cap));
        if (a.font) card.classList.add('ad-f-' + a.font);
        // الرابط لا يُكتب على الإعلان، يُفتح بالضغط عليه فقط
        if (/^https?:\/\//i.test(a.link || '') && !(inList && a.v)) {
            card.classList.add('hb-ad-link');
            card.addEventListener('click', () => window.open(a.link, '_blank', 'noopener'));
        }
        return card;
    };
    let adsDrawn = null;
    function drawAds() {
        const list = savedAds(), key = list.map(a => a.id).join(',');
        adsWrap.hidden = !list.length;
        if (key === adsDrawn) return playAds();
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
            const list = r.rows.map(a => ({ id: a.id, cap: a.cap, v: a.v || '', r: a.r || 0, link: a.link || '', font: a.font || '', img: a.img || (old.find(o => o.id === a.id) || {}).img || '' }))
                .filter(a => a.img || (!a.v && a.cap));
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
    [['ic-lessons.webp', 'الدروس الشرعية', () => switchTab('lessons')], ['ic-challenge.webp', 'التحديات', () => openRihla()],
        ['ic-fajr.svg', 'رجال الفجر', () => openFajr()], ['ic-video.webp', 'الدروس المرئية', () => openVideos()]].forEach(([art, label, go]) => {
        const tile = button('hb-tile hb-glass', '', '', go), ic = makeEl('span', 'hb-ic');
        const img = makeEl('img'); img.src = art; img.alt = '';
        ic.appendChild(img);
        tile.append(ic, makeEl('span', '', label));
        tiles.appendChild(tile);
    });
    home.prepend(top, adsWrap, podBox, podDots, tiles);

    /* لوحة النشر: لحساب المشرف وحده، والخادم يتحقق في كل عملية */
    const panel = newScreen('ads', 'نشر الإعلانات'), form = makeEl('div', 'ad-card'), published = makeEl('div');
    panel.append(form, published);
    const WHY = { bad: 'كلمة المرور غير صحيحة', locked: 'محاولات كثيرة، انتظر ربع ساعة', denied: 'هذه اللوحة لحساب المشرف فقط', none: 'هذه اللوحة لحساب المشرف فقط', full: 'وصلت للحد الأقصى (8 إعلانات)، احذف إعلاناً أولاً', image: 'الصورة غير مناسبة، اختر صورة أخرى', link: 'الرابط غير صحيح', empty: 'اختر صورة أو فيديو، أو اكتب نص الإعلان' };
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
    const MAX_VIDEO = 15 * 1024 * 1024;
    // صورة الغلاف وأبعاد الفيديو تؤخذ من الموبايل قبل الرفع
    function probe(file) {
        return new Promise((ok, no) => {
            const url = URL.createObjectURL(file), v = document.createElement('video');
            let done = false;
            const fail = () => { if (done) return; done = true; URL.revokeObjectURL(url); no(new Error('video')); };
            const grab = () => {
                if (done || !v.videoWidth) return fail();
                done = true;
                const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)), canvas = document.createElement('canvas');
                canvas.width = Math.round(v.videoWidth * k); canvas.height = Math.round(v.videoHeight * k);
                canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
                const poster = canvas.toDataURL('image/jpeg', .7), ratio = v.videoWidth / v.videoHeight;
                URL.revokeObjectURL(url);
                ok({ poster, ratio });
            };
            v.muted = true; v.playsInline = true; v.preload = 'auto';
            v.onloadeddata = () => { v.currentTime = Math.min(.5, (v.duration || 1) / 2); };
            v.onseeked = grab;
            v.onerror = fail;
            setTimeout(fail, 20000);
            v.src = url;
        });
    }
    const storage = (method, path, body, type) => fetch(SB_URL + '/storage/v1/object/nib-ads/' + path, {
        method, body, headers: Object.assign({ apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, type ? { 'Content-Type': type, 'cache-control': 'max-age=31536000' } : {})
    });
    const whyVideo = e => /^server 404/.test((e && e.message) || '') ? 'نشر الفيديو غير مفعّل بعد (الصق كود الفيديو في Supabase)' : /^upload/.test((e && e.message) || '') ? 'لم يُرفع الفيديو (' + e.message.slice(7) + ')' : why(e);
    const FONTS = [['', 'القاهرة'], ['amiri', 'أميري'], ['tajawal', 'تجوّل'], ['kufi', 'كوفي'], ['ruqaa', 'رقعة'], ['lalezar', 'لاله زار'], ['naskh', 'نسخ']];
    // «example.com» تصير «https://example.com»، والنص الذي ليس رابطاً يُرفض
    const fixLink = text => {
        let t = text.trim();
        if (!t) return '';
        if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
        return /^https?:\/\/[^\s\/<>"]+\.[^\s<>"]+$/i.test(t) && t.length <= 500 ? t : null;
    };
    // معاينة الإعلان بنفس شكله في الرئيسية
    function peek(draft, src) {
        const veil = makeEl('div', 'ad-peek'), box = makeEl('div', 'ad-card'), view = makeEl('div', 'hb-ads');
        const card = picture(draft), video = card.querySelector('video');
        if (video) {
            video.src = src; video.loop = true; video.autoplay = true;
        }
        view.appendChild(card);
        const close = rButton('إغلاق المعاينة', () => { if (video) video.pause(); veil.remove(); }, 'hero-btn quiz-btn');
        box.append(makeEl('h3', '', 'هكذا سيظهر الإعلان'), view);
        if (draft.link) box.appendChild(makeEl('p', 'f-note', 'اضغط على الإعلان لتجربة الرابط'));
        box.appendChild(close);
        veil.appendChild(box);
        $('ads-screen').appendChild(veil);
    }
    function drawPanel() {
        form.innerHTML = '';
        if (!cAdminAcc()) return;
        let data = '', clip = null;
        const file = makeEl('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        const movie = makeEl('input'); movie.type = 'file'; movie.accept = 'video/mp4,video/webm'; movie.hidden = true;
        const pickMovie = rButton('🎬 اختيار فيديو', () => movie.click(), 'm-copy');
        const pick = rButton('📷 اختيار صورة', () => file.click(), 'm-copy'), preview = makeEl('div');
        const caption = makeEl('input', 'name-input'), msg = makeEl('p', 'f-note');
        caption.placeholder = 'نص الإعلان (تحت الصورة أو لوحده)'; caption.maxLength = 120;
        const link = makeEl('input', 'name-input');
        link.type = 'url'; link.placeholder = 'رابط مخفي يفتح عند الضغط (اختياري)'; link.maxLength = 500; link.dir = 'auto';
        let font = '';
        const fonts = makeEl('div', 'ad-fonts');
        FONTS.forEach(([key, label]) => {
            const chip = button('m-copy' + (key ? ' ad-f-' + key : ' on'), '', '', () => {
                font = key;
                [...fonts.children].forEach(c => c.classList.toggle('on', c === chip));
            });
            chip.appendChild(makeEl('p', '', label));
            fonts.appendChild(chip);
        });
        const drop = rButton('✕ إزالة الصورة أو الفيديو (إعلان كتابة فقط)', () => {
            data = ''; clip = null; file.value = ''; preview.replaceChildren(); drop.hidden = true; msg.textContent = '';
            pick.textContent = '📷 اختيار صورة'; pickMovie.textContent = '🎬 اختيار فيديو';
        }, 'm-copy ad-drop');
        drop.hidden = true;
        // ما سيُنشر، أو null مع رسالة إن نقص شيء
        function draft() {
            const url = fixLink(link.value), cap = caption.value.trim();
            if (url === null) { msg.textContent = WHY.link; return null; }
            if (!data && !cap) { msg.textContent = WHY.empty; return null; }
            msg.textContent = '';
            return { img: data, cap, link: url, font, v: clip ? 'x' : '', r: clip ? clip.ratio : 0 };
        }
        let clipUrl = '';
        const look = rButton('👁 معاينة', () => { const d = draft(); if (d) peek(d, clipUrl); }, 'm-copy ad-look');
        file.onchange = async () => {
            if (!file.files[0]) return;
            msg.textContent = '';
            clip = null; pickMovie.textContent = '🎬 اختيار فيديو';
            try {
                data = await shrink(file.files[0]);
                preview.replaceChildren(picture({ img: data }));
                drop.hidden = false;
                pick.textContent = '📷 تغيير الصورة';
            } catch (e) { msg.textContent = WHY.image; }
        };
        movie.onchange = async () => {
            const chosen = movie.files[0];
            if (!chosen) return;
            movie.value = '';
            if (!/^video\/(mp4|webm)$/.test(chosen.type)) { msg.textContent = 'اختر فيديو بصيغة MP4'; return; }
            if (chosen.size > MAX_VIDEO) { msg.textContent = 'الفيديو كبير (' + Math.round(chosen.size / 1048576) + ' ميغا)، الحد 15 ميغا'; return; }
            msg.textContent = 'لحظة...';
            try {
                const info = await probe(chosen);
                clip = { file: chosen, ratio: info.ratio };
                data = info.poster;
                const video = picture({ img: data, v: 'x', r: info.ratio }, true);
                if (clipUrl) URL.revokeObjectURL(clipUrl);
                clipUrl = URL.createObjectURL(chosen);
                video.querySelector('video').src = clipUrl;
                drop.hidden = false;
                preview.replaceChildren(video);
                pickMovie.textContent = '🎬 تغيير الفيديو'; pick.textContent = '📷 اختيار صورة';
                msg.textContent = '';
            } catch (e) { msg.textContent = 'هذا الفيديو لا يعمل على الموبايل، جرّب فيديو MP4 آخر'; }
        };
        async function sendVideo(acc, d) {
            const t = await fqRpc('nib_ad_ticket', { p_name: acc.name, p_pin: acc.pin, p_ext: clip.file.type === 'video/webm' ? 'webm' : 'mp4' });
            if (t.status !== 'ok') return t;
            msg.textContent = 'جاري رفع الفيديو... لا تغلق الصفحة';
            const up = await storage('POST', t.path, clip.file, clip.file.type);
            if (!up.ok) throw new Error('upload ' + up.status);
            if (d.link || d.font) return post(acc, d, t.path);
            return fqRpc('nib_ad_video', { p_name: acc.name, p_pin: acc.pin, p_path: t.path, p_img: data, p_cap: d.cap, p_ratio: clip.ratio });
        }
        const post = (acc, d, path) => fqRpc('nib_ad_post', { p_name: acc.name, p_pin: acc.pin, p_img: d.img, p_cap: d.cap, p_link: d.link, p_font: d.font, p_path: path, p_ratio: d.r || 1.78 });
        const send = rButton('+ نشر الإعلان', async () => {
            const acc = cAdminAcc();
            if (!acc) return;
            const d = draft();
            if (!d) return;
            send.disabled = true; msg.textContent = 'لحظة...';
            try {
                const r = clip ? await sendVideo(acc, d) : d.link || d.font || !d.img ? await post(acc, d, '')
                    : await fqRpc('nib_ad_add', { p_name: acc.name, p_pin: acc.pin, p_img: d.img, p_cap: d.cap });
                if (r.status !== 'ok') { msg.textContent = WHY[r.status] || 'لم يُنشر الإعلان'; return; }
                await loadAds(true);
                drawPanel();
                form.appendChild(makeEl('p', 'f-done', 'تم نشر الإعلان ✓'));
            } catch (e) { msg.textContent = !clip && /^server 404/.test(e.message || '') ? 'الميزة غير مفعّلة بعد (الصق كود الإعلانات الجديد في Supabase)' : whyVideo(e); }
            finally { send.disabled = false; }
        }, 'hero-btn quiz-btn');
        form.append(makeEl('h3', '', 'إعلان جديد'), file, pick, movie, pickMovie, preview, drop, caption, makeEl('p', 'f-text', 'نوع الخط:'), fonts, link, look, send, msg);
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
            const del = button('ad-del', '', 'حذف الإعلان', async () => {
                const acc = cAdminAcc();
                if (!acc || !await cAsk('trash', 'حذف الإعلان', 'هل تريد حذف هذا الإعلان؟', 'حذف', 'إلغاء')) return;
                del.disabled = true;
                try {
                    const r = await fqRpc('nib_ad_del', { p_name: acc.name, p_pin: acc.pin, p_id: a.id });
                    if (r.status !== 'ok') { msg.textContent = WHY[r.status] || 'لم يُحذف'; del.disabled = false; return; }
                    if (r.video) storage('DELETE', r.video).catch(() => {});
                    writeStore('nabras_ads', savedAds().filter(x => x.id !== a.id));
                    drawAds(); drawList(); loadAds(true);
                } catch (e) { msg.textContent = why(e); del.disabled = false; }
            });
            del.append(fIcon('trash', 34), makeEl('span', '', 'حذف'));
            card.append(picture(a, true), del, msg);
        });
        published.appendChild(card);
    }

    /* خانة المستخدمين في الإعدادات: للمالك وحده، والخادم لا يعطي الأسماء لغيره */
    let users = null, usersAsked = 0;
    function drawUsers(note) {
        let card = $('users-card');
        if (!cAdminAcc()) { if (card) card.remove(); users = null; return; }
        if (!card) {
            card = makeEl('div', 'settings-card c-card'); card.id = 'users-card';
            $('general-card').before(card);
        }
        const open = card.classList.contains('open');
        card.innerHTML = '';
        card.classList.toggle('open', open);
        card.appendChild(cHead('user', users ? 'المستخدمون: ' + users.length : 'المستخدمون'));
        if (note) card.appendChild(makeEl('p', 'c-msg', note));
        if (!users) { if (!note) card.appendChild(makeEl('p', 'c-msg', 'لحظة...')); return; }
        const list = makeEl('ol', 'u-list');
        users.forEach((n, i) => { const li = makeEl('li'); li.append(makeEl('b', '', String(i + 1)), makeEl('span', '', n)); list.appendChild(li); });
        card.appendChild(list);
    }
    async function loadUsers() {
        drawUsers();
        const acc = cAdminAcc();
        if (!acc) return;
        const turn = ++usersAsked;
        try {
            const r = await fqRpc('nib_users', { p_name: acc.name, p_pin: acc.pin });
            if (turn !== usersAsked) return;
            if (r.status !== 'ok') return drawUsers(WHY[r.status] || 'تعذر جلب الأسماء');
            users = r.rows;
            drawUsers();
        } catch (e) {
            if (turn !== usersAsked) return;
            drawUsers(/^server 404/.test(e.message || '') ? 'الخانة غير مفعّلة بعد (الصق كود المستخدمين في Supabase)' : 'تأكد من الإنترنت وحاول مرة أخرى');
        }
    }
    $('nav-settings').addEventListener('click', loadUsers);
    // تختفي فور تسجيل الخروج
    new MutationObserver(() => { if (!cAdminAcc()) drawUsers(); }).observe($('account-card'), { childList: true });

    function refresh() {
        horn.hidden = !cAdminAcc();
        if (!home.classList.contains('active')) return playAds();
        window.nibChamps.update();
        drawFajr(); pods.show(); drawAds();
        loadAds(); loadFajr();
    }
    new MutationObserver(refresh).observe(home, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); else playAds(); });
    window.addEventListener('online', () => { adsAsked = fajrAsked = 0; refresh(); });
    setInterval(refresh, 30000);
    refresh();
    // أدوات تستعملها خانة الإشعارات (messages.js)
    window.nibKit = { svg, button, newScreen, picture, shrink, probe, storage, MAX_VIDEO, WHY, btns, horn };
})();
