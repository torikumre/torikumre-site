// torikumre.com: serves the site, and handles POST /api/contact by emailing through Resend.
// Needs a secret named RESEND_API_KEY (Cloudflare > Workers & Pages > torikumre-site > Settings > Variables and Secrets).
// Optional plain-text variables: TO_EMAIL (default hi@torikumre.com) and FROM_EMAIL (default "Tori Kumre <hi@torikumre.com>").
// The FROM domain must be verified in Resend.

const SITE = 'https://torikumre.com';
const INK = '#1F2A5C', CREAM = '#F3F9FE', MUTED = '#5B6690', LINE = '#D9E2FC';
const PAL = ['#7589EE', '#9FC6F7', '#B5C3F0', '#C6E0FC', '#D9E2FC', '#DAECFD'];
const HAND = "'The Girl Next Door','Comic Sans MS',cursive";
const FONT = "Montserrat,'Helvetica Neue',Arial,sans-serif";

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function send(apiKey, payload) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return res.json();
}

function today() {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
}

// "@torikumre" as magnet-letter blocks: one table cell per letter, so it works in every email app.
function magnets(word, size = 30) {
  const cells = [...word].map((ch, i) => `<td style="padding:0 2px"><div style="background:${PAL[i % PAL.length]};border:2px solid ${INK};border-radius:8px;box-shadow:2px 3px 0 ${INK};font:900 ${size}px/1 ${FONT};color:${INK};padding:6px 6px 7px;text-align:center;min-width:${Math.round(size * .55)}px">${esc(ch)}</div></td>`).join('');
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate"><tr>${cells}</tr></table>`;
}

function stripe() {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${PAL.map(c => `<td style="height:8px;background:${c};font-size:0;line-height:0">&nbsp;</td>`).join('')}</tr></table>`;
}

function shell(inner, preheader = '') {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@200;400;700;900&family=The+Girl+Next+Door&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:${CREAM}">
<div style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2.5px solid ${INK};border-radius:20px;overflow:hidden">
<tr><td>${stripe()}</td></tr>
<tr><td align="center" style="padding:24px 28px 0"><a href="${SITE}"><img src="${SITE}/email-logo.png" width="280" alt="victoria" style="display:block;width:280px;max-width:100%;height:auto;border:0"></a></td></tr>
${inner}
<tr><td style="border-top:2px dashed ${LINE};padding:20px 28px 24px">
<div style="font:400 17px/1.4 ${HAND};color:${INK}">creating <b>25/8</b></div>
<div style="font:13px/1.7 ${FONT};color:${MUTED};margin-top:6px"><a href="${SITE}" style="color:${MUTED}">torikumre.com</a> &middot; <a href="https://instagram.com/torikumre" style="color:${MUTED}">@torikumre</a> &middot; Monterey Bay, CA</div>
</td></tr>
</table></td></tr></table></body></html>`;
}

// Confirmation that goes back to the person who wrote in.
function thanksHtml(first, message, date) {
  const quote = message ? `<tr><td style="padding:0 28px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};border-radius:14px"><tr><td style="padding:16px 18px">
<div style="font:700 11px/1 ${FONT};letter-spacing:.16em;color:${MUTED};margin-bottom:8px">WHAT YOU SENT</div>
<div style="font:15px/1.6 ${FONT};color:${INK};white-space:pre-wrap">${esc(message.length > 600 ? message.slice(0, 600) + '…' : message)}</div></td></tr></table></td></tr>` : '';
  return shell(`
<tr><td style="padding:26px 28px 0">
<div style="font:700 11px/1.4 ${FONT};letter-spacing:.16em;color:${PAL[0]}">MSG RECEIVED &middot; ${esc(date).toUpperCase()}</div>
<div style="font:400 32px/1.15 ${FONT};color:${INK};margin:14px 0 4px">Hi hi, <span style="font-weight:200">${esc(first)}.</span></div>
<div style="font:400 22px/1.3 ${HAND};color:${INK}">from <b>@torikumre</b></div>
</td></tr>
<tr><td style="padding:22px 28px 18px">
<p style="margin:0 0 14px;font:16px/1.65 ${FONT};color:${INK}">Got ur msg, thank u for reaching out. I read every single one myself, no bots, n I'll write back soon.</p>
<p style="margin:0;font:16px/1.65 ${FONT};color:${INK}">In the meantime, come say hi on IG. That's where the <span style="background:${PAL[3]};padding:0 4px;font:700 18px/1 ${HAND}">behind the scenes</span> lives.</p>
</td></tr>
${quote}
<tr><td style="padding:18px 28px 28px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding:0 10px 10px 0"><a href="https://instagram.com/torikumre" style="display:inline-block;background:${PAL[1]};color:${INK};border:2.5px solid ${INK};border-radius:999px;font:700 15px/1 ${FONT};text-decoration:none;padding:13px 20px;white-space:nowrap">@torikumre on IG &rarr;</a></td>
</tr><tr><td><a href="${SITE}" style="display:inline-block;background:#ffffff;color:${INK};border:2.5px solid ${INK};border-radius:999px;font:700 15px/1 ${FONT};text-decoration:none;padding:13px 20px;white-space:nowrap">back 2 the site</a></td>
</tr></table>
</td></tr>
<tr><td style="padding:0 28px 26px" align="center">
<table role="presentation" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #eee;box-shadow:0 10px 24px rgba(0,0,0,.08)"><tr><td style="padding:10px 10px 6px">
<img src="${SITE}/assets/peace.jpg" width="220" alt="Tori throwing a peace sign" style="display:block;width:220px;height:auto;border:0">
<div style="font:400 18px/1.4 ${HAND};color:${INK};text-align:center;padding:8px 0 4px">talk soon ✌︎</div></td></tr></table>
</td></tr>
<tr><td align="right" style="padding:0 28px 18px"><img src="${SITE}/email-duck.png" width="88" alt="" style="display:inline-block;width:88px;height:auto;border:0"></td></tr>`, `Got ur msg, ${first}. I'll write back soon.`);
}

// Notification that lands in Tori's inbox.
function noteHtml(name, email, message) {
  const rows = [['Name', name], ['Email', email], ['Msg', message || '(no message)']]
    .map(([k, v]) => `<tr><td style="padding:9px 16px 9px 0;font:700 11px/1.4 ${FONT};letter-spacing:.14em;text-transform:uppercase;color:${MUTED};vertical-align:top;white-space:nowrap">${k}</td><td style="padding:9px 0;font:15px/1.6 ${FONT};color:${INK};white-space:pre-wrap">${esc(v)}</td></tr>`).join('');
  return shell(`
<tr><td style="padding:26px 28px 6px">
<div style="font:700 11px/1.4 ${FONT};letter-spacing:.16em;color:${PAL[0]}">TORIKUMRE.COM &middot; MSG ME</div>
<div style="font:400 28px/1.15 ${FONT};color:${INK};margin:12px 0 0">New msg from <span style="font-weight:900;background:${PAL[3]};padding:0 4px">${esc(name)}</span></div>
</td></tr>
<tr><td style="padding:14px 28px 8px"><table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows}</table></td></tr>
<tr><td style="padding:10px 28px 26px"><a href="mailto:${esc(email)}" style="display:inline-block;background:${PAL[1]};color:${INK};border:2.5px solid ${INK};border-radius:999px;font:700 15px/1 ${FONT};text-decoration:none;padding:13px 20px">reply 2 ${esc(name.split(' ')[0])} &rarr;</a>
<div style="font:13px/1.6 ${FONT};color:${MUTED};margin-top:10px">Or just hit reply. It goes straight to them.</div></td></tr>`, `${name}: ${message.slice(0, 80)}`);
}

async function contact(request, env) {
  let form;
  try { form = await request.formData(); } catch { return json(400, { ok: false, error: 'Something went sideways. Try again?' }); }

  // Spam checks: the hidden field must stay empty, and a human takes more than 2 seconds.
  if (form.get('company')) return json(200, { ok: true });
  const started = Number(form.get('started') || 0);
  if (started && Date.now() - started < 2000) return json(200, { ok: true });

  const name = clip(form.get('name'), 120);
  const email = clip(form.get('email'), 200);
  const message = clip(form.get('message'), 4000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(422, { ok: false, error: 'Add ur name + an email I can write back to.' });
  if (!message) return json(422, { ok: false, error: 'Don\'t forget the msg part lol' });
  if (!env.RESEND_API_KEY) return json(500, { ok: false, error: 'My inbox isn\'t hooked up yet. Email hi@torikumre.com for now.' });

  const TO = env.TO_EMAIL || 'hi@torikumre.com';
  const FROM = env.FROM_EMAIL || 'Tori Kumre <hi@torikumre.com>';

  try {
    await send(env.RESEND_API_KEY, {
      from: FROM, to: [TO], reply_to: email,
      subject: `New msg from ${name} · torikumre.com`,
      html: noteHtml(name, email, message),
      text: `New msg from torikumre.com\n\nName: ${name}\nEmail: ${email}\n\n${message}\n\nHit reply to write back.`
    });
  } catch (err) {
    console.error(err);
    return json(502, { ok: false, error: 'That one didn\'t go through. Try again, or email hi@torikumre.com.' });
  }

  // Warm confirmation back to the sender. Never blocks the msg if it fails.
  try {
    const first = name.split(' ')[0];
    await send(env.RESEND_API_KEY, {
      from: FROM, to: [email], reply_to: TO,
      subject: `Hi hi ${first}, got ur msg`,
      html: thanksHtml(first, message, today()),
      text: `Hi hi, ${first}.\n\nGot ur msg. Thank u for reaching out. I read every single one myself, no bots, n I'll write back soon.\n\nIn the meantime, come say hi on IG: instagram.com/torikumre\n\nTori\ncreating 25/8 · torikumre.com · @torikumre`
    });
  } catch (err) { console.error(err); }

  return json(200, { ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') {
      if (request.method === 'POST') return contact(request, env);
      // Safe status check (never shows the key itself): /api/contact?check=1
      if (url.searchParams.get('check')) return json(200, { keyConnected: !!env.RESEND_API_KEY, keyLooksRight: !!(env.RESEND_API_KEY && String(env.RESEND_API_KEY).startsWith('re_')), from: env.FROM_EMAIL || 'Tori Kumre <hi@torikumre.com>' });
      return json(405, { ok: false, error: 'POST only' });
    }
    return env.ASSETS.fetch(request);
  }
};

export { thanksHtml, noteHtml };
