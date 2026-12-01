// findheure · bouton « ? » en bas à droite (fonction serveur Vercel)
//   POST : un avis, une demande d'aide, un bug ou une idée -> enregistré (si la base existe) et envoyé par e-mail via Resend
//   GET ?u=<numéro du navigateur> : les réponses du développeur à ce navigateur (affichées par la page avec une pastille)
//   GET ?annonce=1 : le message du créateur à tous les utilisateurs (ou null)
// Chaque navigateur a un numéro anonyme tiré au hasard et gardé chez lui : lui seul peut lire ses réponses.
// Réglages et base : voir api/_avis.js. Protections : limite par adresse IP, champ piège pour les robots, textes vérifiés.
import { KINDS, ORIGIN_OK, UID_OK, clean, esc, newId, sign, hasDb, db, parse, saveMsg, sendMail, siteOf } from './_avis.js';

const IP_PER_DAY = 12;
const hits = new Map();
const tooMany = (ip) => {
  const day = new Date().toISOString().slice(0, 10), k = ip + '|' + day, n = (hits.get(k) || 0) + 1;
  if (hits.size > 5000) hits.clear();
  hits.set(k, n);
  return n > IP_PER_DAY;
};
const MAIL_OK = /^[^\s@<>()",;:]{1,64}@[^\s@<>()",;:]+\.[a-z]{2,}$/i;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const origin = req.headers.origin;
  if (origin && !ORIGIN_OK.test(origin)) return res.status(403).json({ error: 'origin' });

  // ---- réponses pour ce navigateur ----
  if (req.method === 'GET') {
    // message du créateur à tous les utilisateurs (le même pour tout le monde)
    if (req.query && req.query.annonce) {
      if (!hasDb()) return res.status(200).json({ annonce: null });
      try { const a = parse((await db([['GET', 'fb:annonce']]))[0]); return res.status(200).json({ annonce: a && a.id && a.msg ? { id: a.id, msg: a.msg, at: a.at } : null }); }
      catch (e) { console.error('annonce get', String(e.message || e)); return res.status(200).json({ annonce: null }); }
    }
    const uid = clean(req.query && req.query.u, 60);
    if (!UID_OK.test(uid)) return res.status(400).json({ error: 'input' });
    if (!hasDb()) return res.status(200).json({ items: [] });
    try {
      const u = parse((await db([['GET', 'fb:u:' + uid]]))[0]) || [];
      return res.status(200).json({ items: u.filter((x) => x.reply).map(({ mid, kind, msg, at, reply, replyAt }) => ({ mid, kind, msg, at, reply, replyAt })) });
    } catch (e) { console.error('avis get', String(e.message || e)); return res.status(200).json({ items: [] }); }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!process.env.RESEND_API_KEY || !process.env.FEEDBACK_TO) return res.status(503).json({ error: 'no_key' });
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  // champ piège : un humain ne le voit pas et le laisse vide ; un robot le remplit -> on fait semblant d'avoir envoyé
  if (clean(b.hp, 200)) return res.status(200).json({ ok: true });
  const kind = KINDS[b.kind] ? b.kind : null, msg = clean(b.msg, 3000), mail = clean(b.email, 120), uid = clean(b.uid, 60);
  if (!kind || msg.length < 5) return res.status(400).json({ error: 'input' });
  if (mail && !MAIL_OK.test(mail)) return res.status(400).json({ error: 'email' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'inconnue';
  if (tooMany(ip)) return res.status(429).json({ error: 'limit' });

  // contexte utile pour un bug (version, langue, mode, écran, thème, navigateur) : rien de personnel
  const c = b.ctx && typeof b.ctx === 'object' ? b.ctx : {};
  const ctx = [['Version', c.v], ['Langue', c.lang], ['Mode', c.mode], ['Thème', c.theme], ['Écran', c.screen], ['Navigateur', c.ua]].map(([k, v]) => [k, clean(v, 200)]).filter(([, v]) => v);

  // enregistrement (pour pouvoir répondre depuis le site)
  const mid = newId(8), at = Date.now();
  let saved = false;
  if (hasDb() && UID_OK.test(uid)) { try { await saveMsg({ mid, uid, kind, msg, email: mail, ctx, at }); saved = true; } catch (e) { console.error('avis save', String(e.message || e)); } }

  const site = siteOf(req), link = `${site}/api/repondre?m=${mid}&t=${sign('m|' + mid)}`, all = `${site}/api/repondre?t=${sign('list')}`;
  const first = msg.split('\n')[0].slice(0, 60);
  const subject = `[findheure] ${KINDS[kind]} : ${first}${msg.length > first.length ? '…' : ''}`;
  const who = mail || 'anonyme';
  const text = `${KINDS[kind]} — de : ${who}\n\n${msg}\n\n` + (saved ? `Répondre sur le site : ${link}\nTous les messages : ${all}\n\n` : 'Réponse sur le site indisponible (base Upstash Redis non reliée au projet).\n\n') + `---\n${ctx.map(([k, v]) => `${k} : ${v}`).join('\n')}`;
  const btn = (href, label, main) => `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;border-radius:999px;text-decoration:none;font-weight:600;${main ? 'background:#1f1a17;color:#ffffff' : 'background:#ebe7e1;color:#1f1a17'}">${label}</a>`;
  const html = `<div style="font:15px/1.5 system-ui,sans-serif;color:#222;max-width:620px"><p style="margin:0 0 6px;font-size:13px;color:#777">${esc(KINDS[kind])} — de : ${esc(who)}</p>`
    + `<div style="white-space:pre-wrap;padding:14px 16px;border-radius:12px;background:#f4f2ee">${esc(msg)}</div>`
    + (saved ? `<p style="margin:16px 0 4px">${btn(link, 'Répondre sur le site', true)}${btn(all, 'Tous les messages')}</p><p style="margin:0;font-size:12.5px;color:#777">La personne verra votre réponse la prochaine fois qu'elle ouvrira findheure.${mail ? ' Vous pouvez aussi répondre directement à cet e-mail.' : ''}</p>` : '<p style="font-size:12.5px;color:#a33">Réponse sur le site indisponible : la base Upstash Redis n\'est pas reliée au projet.</p>')
    + `<table style="margin-top:14px;font-size:12.5px;color:#777">${ctx.map(([k, v]) => `<tr><td style="padding-right:10px">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div>`;

  try {
    const r = await sendMail({ subject, text, html, replyTo: mail });
    if (r.ok || saved) return res.status(200).json({ ok: true });
    if (r.status === 401 || r.status === 403 || r.status === 422) return res.status(503).json({ error: 'no_key' });
    if (r.status === 429) return res.status(503).json({ error: 'busy' });
    return res.status(502).json({ error: 'network' });
  } catch (e) {
    console.error('avis', 'fetch', String(e && e.message || e).slice(0, 200));
    return res.status(saved ? 200 : 502).json(saved ? { ok: true } : { error: 'network' });
  }
}
