// findheure · outils partagés par api/avis.js et api/repondre.js (le « _ » au début : ce fichier n'est pas une adresse du site)
//
// Variables à régler dans Vercel (Settings → Environment Variables) :
//   RESEND_API_KEY  : clé API Resend, pour envoyer les e-mails (secrète)
//   FEEDBACK_TO     : l'adresse qui reçoit les messages (sans domaine à soi, Resend n'envoie qu'à l'adresse du compte)
//   FEEDBACK_FROM   : facultatif, l'expéditeur (par défaut celui de test de Resend)
//   FEEDBACK_SECRET : facultatif, sert à signer les liens « Répondre » (sinon dérivé de RESEND_API_KEY)
// Pour répondre depuis le site : une base Upstash Redis (Vercel → Storage → Upstash Redis, reliée au projet),
// qui crée d'elle-même KV_REST_API_URL / KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';

export const KINDS = { avis: 'Avis', aide: "Demande d'aide", bug: 'Bug', idee: 'Idée' };
export const ORIGIN_OK = /^https:\/\/findheure[-a-z0-9]*\.vercel\.app$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
export const UID_OK = /^[a-z0-9]{24,40}$/;
export const MID_OK = /^[a-z0-9]{10,30}$/;
export const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const newId = (n) => randomBytes(n).toString('hex');

// ---------- signature des liens de réponse ----------
const secret = () => process.env.FEEDBACK_SECRET || (process.env.RESEND_API_KEY ? 'fh|' + process.env.RESEND_API_KEY : '');
export const sign = (s) => createHmac('sha256', secret()).update('findheure-avis|' + s).digest('hex').slice(0, 32);
export const signOk = (s, t) => { if (!secret() || typeof t !== 'string' || t.length !== 32) return false; const a = Buffer.from(sign(s)), b = Buffer.from(t); return a.length === b.length && timingSafeEqual(a, b); };

// ---------- base Upstash Redis (API REST, sans dépendance) ----------
const R_URL = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const R_TOK = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const hasDb = () => !!(R_URL() && R_TOK());
// plusieurs commandes d'un coup ; renvoie la liste des résultats
export async function db(cmds) {
  const r = await fetch(R_URL().replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: `Bearer ${R_TOK()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('db ' + r.status);
  const out = await r.json();
  return out.map((x) => (x && x.error ? null : x && x.result));
}
export const parse = (s) => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
const KEEP = 60 * 60 * 24 * 180; // on garde messages et réponses 6 mois

// enregistre un message ; la fiche de l'utilisateur (fb:u:<uid>) garde un résumé pour lui renvoyer les réponses
export async function saveMsg(m) {
  const u = parse((await db([['GET', 'fb:u:' + m.uid]]))[0]) || [];
  u.unshift({ mid: m.mid, kind: m.kind, msg: m.msg.slice(0, 600), at: m.at });
  await db([['SET', 'fb:m:' + m.mid, JSON.stringify(m), 'EX', KEEP], ['SET', 'fb:u:' + m.uid, JSON.stringify(u.slice(0, 30)), 'EX', KEEP], ['LPUSH', 'fb:all', m.mid], ['LTRIM', 'fb:all', 0, 299]]);
}
export async function saveReply(mid, text) {
  const m = parse((await db([['GET', 'fb:m:' + mid]]))[0]);
  if (!m) return null;
  m.reply = text; m.replyAt = Date.now();
  const u = parse((await db([['GET', 'fb:u:' + m.uid]]))[0]) || [];
  const e = u.find((x) => x.mid === mid);
  if (e) { e.reply = text; e.replyAt = m.replyAt; } else u.unshift({ mid, kind: m.kind, msg: m.msg.slice(0, 600), at: m.at, reply: text, replyAt: m.replyAt });
  await db([['SET', 'fb:m:' + mid, JSON.stringify(m), 'EX', KEEP], ['SET', 'fb:u:' + m.uid, JSON.stringify(u.slice(0, 30)), 'EX', KEEP]]);
  return m;
}

// ---------- e-mail via Resend ----------
export async function sendMail({ subject, text, html, replyTo }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.FEEDBACK_FROM || 'findheure <onboarding@resend.dev>', to: [clean(process.env.FEEDBACK_TO, 200)], subject, text, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (r.ok) return { ok: true };
  const detail = await r.text().catch(() => '');
  console.error('avis mail', r.status, detail.slice(0, 300));
  return { ok: false, status: r.status };
}

// adresse publique du site (pour les liens de l'e-mail)
export const siteOf = (req) => {
  const o = req.headers.origin;
  if (o && ORIGIN_OK.test(o)) return o;
  const h = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  return /^(findheure[-a-z0-9]*\.vercel\.app|localhost(:\d+)?)$/.test(h) ? (h.startsWith('localhost') ? 'http://' : 'https://') + h : 'https://findheure.vercel.app';
};
