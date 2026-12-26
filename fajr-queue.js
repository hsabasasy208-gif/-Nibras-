/* طابور تسجيلات الفجر: يعمل داخل التطبيق وداخل sw.js حتى يُرفع التسجيل عند عودة الإنترنت */
const FQ_URL = 'https://gukbuainylbbmmhfzopy.supabase.co/rest/v1/rpc/';
const FQ_KEY = 'sb_publishable_SQae_ogNxpujI-XBknTb_g_25Jjdzuw';
function fqStore(mode, run) {
    return new Promise((ok, fail) => {
        const open = indexedDB.open('nibras-fajr', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('q', { keyPath: 'id' });
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
            const tx = open.result.transaction('q', mode), req = run(tx.objectStore('q'));
            tx.oncomplete = () => { open.result.close(); ok(req.result); };
            tx.onerror = () => { open.result.close(); fail(tx.error); };
        };
    });
}
const fqAdd = item => fqStore('readwrite', s => s.put(item));
const fqAll = () => fqStore('readonly', s => s.getAll());
function fqRpc(fn, body) {
    return fetch(FQ_URL + fn, { method: 'POST', headers: { apikey: FQ_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(res => { if (!res.ok) throw new Error('server ' + res.status); return res.json(); });
}
// بعد تغيير الرمز: نحدّث تسجيلات الفجر التي لم تُرفع بعد
async function fqNewPin(name, pin) {
    for (const x of await fqAll()) if (x.name === name) await fqAdd(Object.assign(x, { pin, bad: false }));
}
async function fqFlush() {
    for (const x of await fqAll()) {
        if (x.bad) continue; // الرمز تغير: ننتظر إدخال الرمز الجديد
        const r = await fqRpc('nib_fajr', { p_name: x.name, p_pin: x.pin, p_day: x.day, p_at: x.at, p_off: x.off });
        if (r.status === 'bad') await fqAdd(Object.assign(x, { bad: true }));
        else if (r.status !== 'locked') await fqStore('readwrite', s => s.delete(x.id));
    }
}
