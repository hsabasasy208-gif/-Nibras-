/* بانر المراكز الثلاثة: أوسمة ذهبي وفضي وبرونزي مع اسم الطالب تحتها */
const podiumWing = '<svg viewBox="0 0 64 22" aria-hidden="true"><g fill="#f3cf6a"><path d="M63 3H4l9 4h50zM63 10H18l9 4h36zM63 17H34l8 4h21z"/></g></svg>';
const podiumStar = '<svg viewBox="0 0 120 16" aria-hidden="true"><g stroke="#e9c264" stroke-width="1.2" fill="none"><path d="M2 5h38l5 4h5M8 9h28M118 5H80l-5 4h-5M112 9H84"/></g><path d="M60 0l2.2 5 5.3.5-4 3.6 1.2 5.3L60 11.6l-4.7 2.8 1.2-5.3-4-3.6 5.3-.5z" fill="#ffdf85"/></svg>';
/* rows مرتبة من الخادم: {n الاسم، r المرتبة، p الرصيد، me} */
function podium(rows, unit, title) {
    const top = rows.filter(x => x.p > 0 && x.r <= 3).slice(0, 3);
    if (!top.length) return null;
    const banner = makeEl('div', 'pd-banner pd-royal'), line = makeEl('div', 'pd-line');
    // الأول في الوسط، والثاني عن يساره، والثالث عن يمينه
    [1, 0, 2].forEach(i => {
        const x = top[i], cell = makeEl('div', 'pd-cell' + (i === 0 ? ' pd-first' : ''));
        if (x) {
            cell.classList.add('pd-m' + x.r);
            const badge = makeEl('div', 'pd-badge');
            const img = makeEl('img'); img.src = 'ic-pd' + x.r + '.webp'; img.alt = 'المركز ' + x.r;
            badge.append(img, makeEl('i', 'pd-spark'), makeEl('i', 'pd-spark two'), makeEl('i', 'pd-spark three'));
            const card = makeEl('div', 'pd-card');
            card.appendChild(makeEl('b', '', x.n + (x.me ? ' (أنت)' : '')));
            cell.append(badge, card, makeEl('span', '', x.p + ' ' + unit));
        }
        line.appendChild(cell);
    });
    const head = makeEl('div', 'pd-head'), star = makeEl('div', 'pd-crest'), name = makeEl('div', 'pd-title');
    star.innerHTML = podiumStar;
    const left = makeEl('i'), right = makeEl('i', 'pd-flip');
    left.innerHTML = right.innerHTML = podiumWing;
    name.append(right, makeEl('h3', '', title), left);
    head.append(star, name);
    banner.append(head, line);
    return banner;
}
