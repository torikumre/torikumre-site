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

const SKY = '#9FC6F7', CLOUD = '#B5C3F0', AURA = '#C6E0FC';
const HW = "'The Girl Next Door','Bradley Hand','Chalkboard SE','Segoe Print',cursive";
const BOLD = `-webkit-text-stroke:.9px ${INK};paint-order:stroke fill`;

// The site's pieces, rebuilt for email clients.
const hl = (t, size = 20, bg = SKY) => `<span style="font:400 ${size}px/1.2 ${HW};${BOLD};color:${INK};background:linear-gradient(${bg},${bg}) 0 88%/100% 48% no-repeat;background-color:transparent;padding:0 3px;letter-spacing:.02em">${t}</span>`;
const label = (t, size = 30) => `<div style="font:400 ${size}px/1.1 ${HW};-webkit-text-stroke:1.3px ${INK};paint-order:stroke fill;color:${INK};letter-spacing:.02em">${t}</div>`;
const btn = (href, t, fill = SKY) => `<a href="${href}" style="display:inline-block;background:${fill};color:${INK};border:2px solid ${INK};border-radius:999px;box-shadow:3px 4px 0 ${INK};font:400 19px/1 ${HW};${BOLD};letter-spacing:.02em;text-decoration:none;padding:14px 26px;white-space:nowrap">${t}</a>`;
const card = inner => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate"><tr><td style="background:#ffffff;border:2px solid ${INK};border-radius:16px;box-shadow:3px 4px 0 ${INK};padding:18px 20px">${inner}</td></tr></table>`;
const P = (t, mb = 14) => `<p style="margin:0 0 ${mb}px;font:400 18px/1.6 ${FONT};color:${INK}">${t}</p>`;
const squiggle = `<img src="${SITE}/email-squiggle.png" width="300" alt="" style="display:block;width:300px;max-width:100%;height:auto;border:0;margin:0 auto">`;

function shell(inner, preheader = '', hero = null) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@200;400;600;700&family=The+Girl+Next+Door&display=swap" rel="stylesheet">
<style>@media (max-width:480px){.px{padding-left:20px!important;padding-right:20px!important}}</style></head>
<body style="margin:0;padding:0;background:${CREAM};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden">${esc(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM}"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td class="px" style="padding:20px 24px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:middle;font:400 19px/1 ${HW};color:${INK};letter-spacing:.02em">${(() => { const [wd, ...rest] = today().toLowerCase().split(', '); return `<b style="font-weight:400;${BOLD}">${esc(wd)}</b>${rest.length ? ', ' + esc(rest.join(', ')) : ''}`; })()}</td>
</tr></table></td></tr>
<tr><td class="px" style="padding:22px 24px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
${hero || `<td style="vertical-align:bottom;padding-bottom:4px;font:400 30px/1.1 ${FONT};color:${INK};letter-spacing:-.02em">Hi hi, <span style="font-weight:200">I'm</span></td>
<td align="right" style="vertical-align:bottom"><img src="${SITE}/email-heroduck.png" width="92" alt="" style="display:block;width:92px;height:auto;border:0"></td>
</tr></table>
<a href="${SITE}" style="text-decoration:none"><img src="${SITE}/email-wordmark.png" width="340" alt="@torikumre" style="display:block;width:340px;max-width:100%;height:auto;border:0;margin:4px 0 0 -4px"></a>
`}</td></tr>
${inner}
<tr><td style="padding:36px 0 0"><img src="${SITE}/email-ducks.gif" width="560" alt="" style="display:block;width:100%;max-width:560px;height:auto;border:0"></td></tr>
<tr><td class="px" align="center" style="padding:22px 24px 36px">
<div style="font:400 18px/1.6 ${HW};color:${INK};letter-spacing:.02em">see more on my <a href="https://instagram.com/torikumre" style="color:${INK};text-decoration:none;border-bottom:2px solid ${SKY};${BOLD}">Instagram @torikumre</a></div>
<div style="font:400 13px/1.8 ${FONT};color:${MUTED};margin-top:8px"><a href="${SITE}" style="color:${MUTED};text-decoration:none">torikumre.com</a> &middot; Monterey Bay, CA</div>
</td></tr>
</table></td></tr></table></body></html>`;
}

const igBtn = `<a href="https://instagram.com/torikumre" style="display:block;text-decoration:none"><img src="${SITE}/email-ig.png" width="282" alt="follow @torikumre on IG" style="display:block;width:282px;max-width:100%;height:auto;border:0"></a>`;
const H2 = t => `<div style="font:200 32px/1.15 ${FONT};color:${INK};letter-spacing:-.02em;margin:0 0 16px">${t}</div>`;

// Confirmation that goes back to the person who wrote in.
function thanksHtml(first, message, date) {
  const quote = message ? `<tr><td class="px" style="padding:4px 24px 0">${card(`
<div style="font:400 17px/1 ${HW};${BOLD};color:${INK};letter-spacing:.02em;margin-bottom:10px">what u sent</div>
<div style="font:400 16px/1.6 ${FONT};color:${INK};white-space:pre-wrap">${esc(message.length > 600 ? message.slice(0, 600) + '…' : message)}</div>`)}</td></tr>` : '';
  return shell(`
<tr><td class="px" style="padding:18px 24px 0">
<div style="font:400 19px/1.4 ${HW};color:${INK};letter-spacing:.02em"><b style="font-weight:400;${BOLD}">got</b> ur msg, <b style="font-weight:400;${BOLD}">${esc(first)}</b></div>
</td></tr>
<tr><td class="px" style="padding:22px 24px 0">${igBtn}</td></tr>
<tr><td class="px" style="padding:40px 24px 0">
${H2(`I ${hl('read', 32)} every single one myself.`)}
${P(`Thank u for reaching out ${esc(first)}, no bots here, n I'll write back soon. In the meantime, come say hi on IG. That's where the ${hl('behind the scenes', 19)} lives.`, 22)}
</td></tr>
${quote}
<tr><td align="center" style="padding:40px 24px 0">
<div style="width:96px;height:24px;background:${CLOUD};margin:0 auto -12px;position:relative;transform:rotate(-3deg);opacity:.9"></div>
<table role="presentation" cellpadding="0" cellspacing="0" style="background:#ffffff;box-shadow:0 1px 2px rgba(0,0,0,.08),0 14px 30px rgba(0,0,0,.12);transform:rotate(-2deg)"><tr><td style="padding:10px 10px 8px">
<img src="${SITE}/assets/peace.jpg" width="220" alt="Tori throwing a peace sign" style="display:block;width:220px;height:auto;border:0">
<div style="font:400 19px/1.1 ${HW};color:${INK};text-align:center;letter-spacing:.02em;padding:10px 4px 4px">peace + love</div></td></tr></table>
</td></tr>
<tr><td class="px" style="padding:30px 24px 0">${label('talk soon,', 28)}${label('tori', 34)}</td></tr>`, `Got ur msg, ${first}. I read every single one myself n I'll write back soon.`);
}

// Notification that lands in Tori's inbox.
function noteHtml(name, email, message) {
  const row = (k, v, last) => `<tr><td style="padding:${last ? '10px 0 0' : '10px 0'};${last ? '' : `border-bottom:2px dashed ${AURA};`}">
<div style="font:400 16px/1 ${HW};${BOLD};color:${INK};letter-spacing:.02em;margin-bottom:6px">${k}</div>
<div style="font:400 16px/1.6 ${FONT};color:${INK};white-space:pre-wrap;word-break:break-word">${v}</div></td></tr>`;
  const first = esc(name.split(' ')[0]);
  return shell(`
<tr><td class="px" style="padding:18px 24px 0">
<div style="font:400 20px/1.4 ${HW};color:${INK};letter-spacing:.02em">from <b style="font-weight:400;${BOLD}">${esc(name)}</b>, <b style="font-weight:400;${BOLD}">reply</b> whenever</div>
</td></tr>
<tr><td class="px" style="padding:30px 24px 0">
${card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${row('ur name', esc(name))}${row('ur email', `<a href="mailto:${esc(email)}" style="color:${INK}">${esc(email)}</a>`)}${row('ur msg', esc(message || '(no message)'), true)}</table>`)}
</td></tr>
<tr><td class="px" style="padding:26px 24px 0">${btn(`mailto:${esc(email)}`, `reply 2 ${first} &rarr;`)}
<div style="font:400 14px/1.6 ${FONT};color:${MUTED};margin-top:14px">Or just hit reply. It goes straight to them.</div></td></tr>`, `${name}: ${message.slice(0, 80)}`, `<td style="vertical-align:bottom;padding-bottom:6px;font:400 44px/1.05 ${FONT};color:${INK};letter-spacing:-.02em">New <span style="font-weight:200">msg</span></td>
<td align="right" style="vertical-align:bottom"><img src="${SITE}/email-heroduck.png" width="92" alt="" style="display:block;width:92px;height:auto;border:0"></td>
</tr></table>`);
}


// Doodle + secret msg from the "play with me" gizmo, straight to Tori's inbox.
function doodleHtml(msg, hasImg) {
  return shell(`
<tr><td class="px" style="padding:18px 24px 0">
<div style="font:400 20px/1.4 ${HW};color:${INK};letter-spacing:.02em">someone <b style="font-weight:400;${BOLD}">drew</b> u something</div>
</td></tr>
<tr><td class="px" style="padding:30px 24px 0">
${hasImg ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate"><tr><td style="background:#ffffff;border:2px solid ${INK};border-radius:16px;box-shadow:3px 4px 0 ${INK};padding:8px"><img src="cid:doodle" width="490" alt="their doodle" style="display:block;width:100%;max-width:490px;height:auto;border:0;border-radius:10px"></td></tr></table>` : ''}
${msg ? `<div style="height:22px"></div>${card(`<div style="font:400 17px/1 ${HW};${BOLD};color:${INK};letter-spacing:.02em;margin-bottom:10px">secret msg</div><div style="font:400 16px/1.6 ${FONT};color:${INK};white-space:pre-wrap;word-break:break-word">${esc(msg)}</div>`)}` : ''}
<div style="font:400 14px/1.6 ${FONT};color:${MUTED};margin-top:16px">Sent anonymously from the doodle gizmo. ${hasImg ? 'The drawing is attached too.' : ''}</div>
</td></tr>`, msg ? `secret msg: ${msg.slice(0, 80)}` : 'someone drew u something', `<td style="vertical-align:bottom;padding-bottom:6px;font:400 44px/1.05 ${FONT};color:${INK};letter-spacing:-.02em">New <span style="font-weight:200">doodle</span></td>
<td align="right" style="vertical-align:bottom"><img src="${SITE}/email-heroduck.png" width="92" alt="" style="display:block;width:92px;height:auto;border:0"></td>
</tr></table>`);
}

async function doodle(request, env) {
  let body;
  try { body = await request.json(); } catch { return json(400, { ok: false }); }
  const msg = clip(body && body.msg, 2000);
  let png = typeof (body && body.png) === 'string' ? body.png : '';
  if (png && (png.length > 1500000 || !/^[A-Za-z0-9+/=]+$/.test(png) || !png.startsWith('iVBORw0KGgo'))) png = '';
  const started = Number(body && body.started) || 0;
  if (started && Date.now() - started < 2000) return json(200, { ok: true });
  if (!msg && !png) return json(422, { ok: false });
  if (!env.RESEND_API_KEY) return json(500, { ok: false });
  const payload = {
    from: env.FROM_EMAIL || 'Tori Kumre <hi@torikumre.com>',
    to: [env.TO_EMAIL || 'hi@torikumre.com'],
    subject: `New doodle${msg ? ' + secret msg' : ''} · torikumre.com`,
    html: doodleHtml(msg, !!png),
    text: `Someone drew u something on torikumre.com.${msg ? `\n\nSecret msg:\n${msg}` : ''}${png ? '\n\n(doodle attached)' : ''}`
  };
  if (png) payload.attachments = [{ filename: 'doodle.png', content: png, content_id: 'doodle' }];
  try { await send(env.RESEND_API_KEY, payload); return json(200, { ok: true }); }
  catch (e) { console.log('doodle send failed', String(e)); return json(502, { ok: false }); }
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
    if (url.pathname === '/api/doodle') {
      if (request.method === 'POST') return doodle(request, env);
      return json(405, { ok: false });
    }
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
