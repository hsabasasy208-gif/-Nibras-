/* بانر المراكز الثلاثة: أوسمة ذهبي وفضي وبرونزي مع اسم الطالب تحتها */
let podiumN = 0;
function podiumBadge(place) {
    const [light, main, dark] = [['#fff3a6', '#ffbe0b', '#a85f00'], ['#ffffff', '#c3ccd8', '#66748a'], ['#ffd2a1', '#d9823b', '#7c3f12']][place - 1];
    const id = 'pd' + (++podiumN);
    const shield = 'M60 27 L90 39 V70 C90 90 77 103 60 112 C43 103 30 90 30 70 V39 Z';
    const wing = 'M34 44 L6 34 L17 50 L5 54 L20 66 L10 74 L34 84 Z';
    return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + light + '"/><stop offset=".45" stop-color="' + main + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
        '<clipPath id="' + id + 'c"><path d="' + shield + '"/></clipPath></defs>' +
        '<g fill="url(#' + id + 'g)" stroke="' + dark + '" stroke-width="1.5" stroke-linejoin="round">' +
        '<path d="' + wing + '"/><path d="' + wing + '" transform="matrix(-1 0 0 1 120 0)"/>' +
        '<path d="M40 27 L37 8 L50 17 L60 4 L70 17 L83 8 L80 27 L60 21 Z"/><path d="' + shield + '"/></g>' +
        '<path d="M60 36 L82 45 V70 C82 85 72 95 60 102 C48 95 38 85 38 70 V45 Z" fill="' + dark + '" opacity=".35" stroke="' + light + '" stroke-width="2"/>' +
        '<text x="60" y="83" text-anchor="middle" font-family="Arial,sans-serif" font-size="40" font-weight="900" fill="#fff" stroke="' + dark + '" stroke-width="2" paint-order="stroke">' + place + '</text>' +
        (place === 1 ? '<g clip-path="url(#' + id + 'c)"><rect class="pd-shine" x="-30" y="0" width="22" height="140" fill="#fff" opacity=".75"/></g>' +
            '<path class="pd-spark" d="M99 14 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" fill="#fff"/><path class="pd-spark two" d="M20 92 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 Z" fill="#fff"/>' : '') +
        '</svg>';
}
/* rows مرتبة من الخادم: {n الاسم، r المرتبة، p الرصيد، me} */
function podium(rows, unit, title) {
    const top = rows.filter(x => x.p > 0 && x.r <= 3).slice(0, 3);
    if (!top.length) return null;
    const banner = makeEl('div', 'pd-banner'), line = makeEl('div', 'pd-line');
    // الأول في الوسط، والثاني عن يساره، والثالث عن يمينه
    [1, 0, 2].forEach(i => {
        const x = top[i], cell = makeEl('div', 'pd-cell' + (i === 0 ? ' pd-first' : ''));
        if (x) {
            const badge = makeEl('div', 'pd-badge pd-' + x.r);
            badge.innerHTML = podiumBadge(x.r);
            cell.append(badge, makeEl('b', '', x.n + (x.me ? ' (أنت)' : '')), makeEl('span', '', x.p + ' ' + unit));
        }
        line.appendChild(cell);
    });
    banner.append(makeEl('h3', '', title), line);
    return banner;
}
