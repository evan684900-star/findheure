// findheure · page du développeur pour répondre aux messages du bouton « ? » (fonction serveur Vercel)
// On y arrive par les liens de l'e-mail : ils sont signés (paramètre t), personne d'autre ne peut les ouvrir.
//   GET  ?m=<message>&t=…  : le message et une zone de réponse
//   GET  ?t=…              : tous les messages (les 300 derniers)
//   POST m, t, reply       : enregistre la réponse ; la personne la verra la prochaine fois qu'elle ouvre findheure
//   POST t, annonce        : message à TOUS les utilisateurs (une fenêtre à l'ouverture, vue une seule fois) ; annonce vide = le retirer
import { KINDS, MID_OK, clean, esc, newId, sign, signOk, hasDb, db, parse, saveReply } from './_avis.js';

const page = (title, body) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>
:root{--bg:#f6f4f0;--card:#fff;--fg:#1f1a17;--fg2:#6f665e;--line:#e6e0d8;--acc:#e8763c;--msg:#f1ede7;--rep:#fdeee3}
@media (prefers-color-scheme:dark){:root{--bg:#16141a;--card:#201d25;--fg:#f3efe9;--fg2:#a69e96;--line:#34303a;--msg:#2a2630;--rep:#3a2a22}}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,-apple-system,sans-serif}
main{max-width:720px;margin:0 auto;padding:28px 16px 60px}h1{font-size:22px;margin:0 0 18px}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin-bottom:14px}
.meta{font-size:13px;color:var(--fg2);margin-bottom:8px;display:flex;gap:10px;flex-wrap:wrap}
.tag{display:inline-block;padding:2px 9px;border-radius:99px;background:var(--acc);color:#fff;font-weight:600;font-size:12px}
.bubble{white-space:pre-wrap;padding:12px 14px;border-radius:12px;background:var(--msg)}.rep{background:var(--rep);margin-top:10px}
textarea{box-sizing:border-box;width:100%;min-height:150px;margin-top:12px;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:inherit;resize:vertical}
button,.btn{display:inline-block;margin-top:10px;padding:11px 20px;border:0;border-radius:99px;background:var(--fg);color:var(--bg);font:600 15px/1 system-ui,sans-serif;cursor:pointer;text-decoration:none}
a{color:var(--acc)}table{font-size:12.5px;color:var(--fg2);margin-top:10px}td{padding-right:10px}.ok{color:#2f9e44;font-weight:600}
</style></head><body><main>${body}</main></body></html>`;
const fmt = (t) => { try { return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris' }).format(new Date(t)); } catch (e) { return ''; } };
const send = (res, code, html) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex'); return res.status(code).send(html); };
const card = (m, withForm, t) => `<div class="card"><div class="meta"><span class="tag">${esc(KINDS[m.kind] || m.kind)}</span><span>${esc(fmt(m.at))}</span><span>${esc(m.email || 'anonyme')}</span></div>`
  + `<div class="bubble">${esc(m.msg)}</div>`
  + (m.reply ? `<div class="meta" style="margin-top:12px">Votre réponse · ${esc(fmt(m.replyAt))}</div><div class="bubble rep">${esc(m.reply)}</div>` : '')
  + (withForm ? `<form method="post"><input type="hidden" name="m" value="${esc(m.mid)}"><input type="hidden" name="t" value="${esc(t)}"><textarea name="reply" maxlength="3000" required placeholder="Votre réponse…">${m.reply ? esc(m.reply) : ''}</textarea><button type="submit">${m.reply ? 'Modifier la réponse' : 'Envoyer la réponse'}</button></form>`
    : `<p style="margin:10px 0 0"><a href="?m=${esc(m.mid)}&t=${sign('m|' + m.mid)}">${m.reply ? 'Modifier la réponse' : 'Répondre'}</a></p>`)
  + (withForm && m.ctx && m.ctx.length ? `<table>${m.ctx.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>` : '') + '</div>';

export default async function handler(req, res) {
  if (!hasDb()) return send(res, 503, page('findheure', '<h1>Réponses indisponibles</h1><p>La base Upstash Redis n\'est pas reliée au projet Vercel (Storage → Upstash Redis).</p>'));
  const q = req.method === 'POST' ? (req.body && typeof req.body === 'object' ? req.body : {}) : (req.query || {});
  const mid = clean(q.m, 40), t = clean(q.t, 40), listLink = `?t=${sign('list')}`;
  try {
    if (!mid) {
      if (!signOk('list', t)) return send(res, 403, page('findheure', '<h1>Lien invalide</h1>'));
      if (req.method === 'POST' && q.annonce != null) {
        const msg = clean(q.annonce, 1000);
        if (msg) await db([['SET', 'fb:annonce', JSON.stringify({ id: newId(8), msg, at: Date.now() })]]);
        else await db([['DEL', 'fb:annonce']]);
        return send(res, 200, page('Message à tous · findheure', msg ? `<h1 class="ok">Message envoyé à tous ✓</h1><p>Chaque personne le verra une fois, la prochaine fois qu'elle ouvrira findheure (ou en revenant sur l'onglet).</p><div class="card"><div class="bubble">${esc(msg)}</div></div><p><a href="${listLink}">Retour</a></p>` : `<h1 class="ok">Message retiré ✓</h1><p>Plus personne ne le verra.</p><p><a href="${listLink}">Retour</a></p>`));
      }
      const ann = parse((await db([['GET', 'fb:annonce']]))[0]);
      const annCard = `<div class="card"><div class="meta"><span class="tag">📣 Message à tous les utilisateurs</span>${ann && ann.at ? `<span>en ligne depuis le ${esc(fmt(ann.at))}</span>` : ''}</div>`
        + (ann && ann.msg ? `<div class="bubble">${esc(ann.msg)}</div><p style="margin:8px 0 0;font-size:13px;color:var(--fg2)">Chacun le voit une seule fois, dans une fenêtre à l'ouverture de findheure. Un nouveau message est revu par tout le monde.</p>` : '<p style="margin:0;font-size:13.5px;color:var(--fg2)">Écrivez un message : chaque personne le verra une fois, dans une fenêtre à l\'ouverture de findheure.</p>')
        + `<form method="post"><input type="hidden" name="t" value="${esc(t)}"><textarea name="annonce" maxlength="1000" required placeholder="Ex. : Bonnes vacances à tous ! Le site reste ouvert pendant les vacances.">${''}</textarea><button type="submit">${ann && ann.msg ? 'Remplacer le message' : 'Envoyer à tous'}</button></form>`
        + (ann && ann.msg ? `<form method="post" style="display:inline"><input type="hidden" name="t" value="${esc(t)}"><input type="hidden" name="annonce" value=""><button type="submit" style="background:transparent;color:var(--fg);border:1px solid var(--line)">Retirer le message</button></form>` : '') + '</div>';
      const ids = (await db([['LRANGE', 'fb:all', 0, 299]]))[0] || [];
      const ms = ids.length ? ((await db([['MGET', ...ids.map((i) => 'fb:m:' + i)]]))[0] || []).map(parse).filter(Boolean) : [];
      const waiting = ms.filter((m) => !m.reply).length;
      return send(res, 200, page('Messages · findheure', annCard + `<h1>Messages (${ms.length}${waiting ? ` · ${waiting} sans réponse` : ''})</h1>` + (ms.map((m) => card(m, false)).join('') || '<p>Aucun message pour l\'instant.</p>')));
    }
    if (!MID_OK.test(mid) || !signOk('m|' + mid, t)) return send(res, 403, page('findheure', '<h1>Lien invalide</h1>'));
    if (req.method === 'POST') {
      const reply = clean(q.reply, 3000);
      if (reply.length < 1) return send(res, 400, page('findheure', '<h1>Réponse vide</h1>'));
      const m = await saveReply(mid, reply);
      if (!m) return send(res, 404, page('findheure', '<h1>Message introuvable</h1><p>Il a peut-être expiré (6 mois).</p>'));
      return send(res, 200, page('Réponse envoyée · findheure', `<h1 class="ok">Réponse enregistrée ✓</h1><p>La personne la verra la prochaine fois qu'elle ouvrira findheure (une pastille apparaîtra sur le bouton « ? »).</p>${card(m, false)}<p><a href="${listLink}">Tous les messages</a></p>`));
    }
    const m = parse((await db([['GET', 'fb:m:' + mid]]))[0]);
    if (!m) return send(res, 404, page('findheure', '<h1>Message introuvable</h1><p>Il a peut-être expiré (6 mois).</p>'));
    return send(res, 200, page('Répondre · findheure', `<h1>Répondre</h1>${card(m, true, t)}<p><a href="${listLink}">Tous les messages</a></p>`));
  } catch (e) {
    console.error('repondre', String(e && e.message || e).slice(0, 200));
    return send(res, 500, page('findheure', '<h1>Erreur</h1><p>La base ne répond pas. Réessayez dans un instant.</p>'));
  }
}
