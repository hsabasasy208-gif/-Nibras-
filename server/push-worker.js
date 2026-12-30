// مرسل إشعارات نبراس: يرسل «تنبيهاً» بلا محتوى، والتطبيق يقرأ الرسالة من قاعدة البيانات.
// المفتاح الخاص محفوظ كـ secret في Cloudflare فقط (VAPID_JWK).
const SB = 'https://gukbuainylbbmmhfzopy.supabase.co/rest/v1/rpc/nib_push_list';
const KEY = 'sb_publishable_SQae_ogNxpujI-XBknTb_g_25Jjdzuw';
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text = s => b64(new TextEncoder().encode(s));

export default {
  async fetch(request, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ORIGIN, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST' };
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return reply({ status: 'ready' });
    let input;
    try { input = await request.json(); } catch (e) { return reply({ status: 'invalid' }, 400); }
    const list = async (after, dead) => {
      const r = await fetch(SB, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ p_name: String(input.name || ''), p_pin: String(input.pin || ''), p_after: after, p_dead: dead }) });
      if (!r.ok) throw new Error('db ' + r.status);
      return r.json();
    };
    try {
      // الخادم لا يعطي قائمة الأجهزة إلا بكلمة مرور المالك
      const page = await list(String(input.after || ''), []);
      if (page.status !== 'ok') return reply({ status: page.status });
      const jwk = JSON.parse(env.VAPID_JWK);
      const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
      const publicKey = env.VAPID_PUBLIC, tokens = {};
      const token = origin => tokens[origin] || (tokens[origin] = (async () => {
        const head = text(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
        const claims = text(JSON.stringify({ aud: origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: env.ORIGIN }));
        const sign = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head + '.' + claims));
        return head + '.' + claims + '.' + b64(sign);
      })());
      let sent = 0; const dead = [];
      await Promise.all(page.rows.map(async endpoint => {
        try {
          // TTL: أربعة أسابيع، فيصل الإشعار عند عودة الإنترنت
          const r = await fetch(endpoint, { method: 'POST', headers: { TTL: '2419200', Urgency: 'high', 'Content-Length': '0',
            Authorization: 'vapid t=' + await token(new URL(endpoint).origin) + ', k=' + publicKey } });
          if (r.ok) sent++; else if (r.status === 404 || r.status === 410) dead.push(endpoint);
        } catch (e) {}
      }));
      const next = page.rows.length === 40 ? page.rows[39] : null;
      if (dead.length) await list('~', dead);
      return reply({ status: 'ok', sent, next });
    } catch (e) { return reply({ status: 'error' }, 502); }
  }
};
