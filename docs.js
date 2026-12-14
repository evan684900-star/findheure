/* findheure · « Page vierge » : un traitement de texte comme Google Docs, dans le navigateur.
   - plusieurs documents, enregistrés sur cet ordinateur (localStorage), enregistrement automatique
   - barre d'outils : styles, police, taille, gras/italique/souligné/barré, couleurs, surligneur, liens, images,
     tableaux, alignement, interligne, listes (puces, numéros, cases à cocher), retraits, exposant/indice,
     effacer la mise en forme, rechercher/remplacer, caractères spéciaux, dictée, saut de page, orientation, zoom
   - exports : impression / PDF, fichier Word (.docx, fabriqué ici sans bibliothèque), copie pour Google Docs
   Chargé seulement quand on ouvre la page vierge : window.FHDocs.open(hôte, options). */
(function () {
  'use strict';
  const LK = 'findheure:docs:v1', CK = (id) => 'findheure:doc:' + id;
  // textes : français | anglais | espagnol | allemand
  const TX = {
    docs: 'Mes documents|My documents|Mis documentos|Meine Dokumente', blank: 'Document vierge|Blank document|Documento en blanco|Leeres Dokument', untitled: 'Document sans titre|Untitled document|Documento sin título|Unbenanntes Dokument',
    recent: 'Documents récents|Recent documents|Documentos recientes|Letzte Dokumente', none: 'Aucun document pour l’instant : commencez par une page vierge.|No documents yet: start with a blank page.|Aún no hay documentos: empiece con una página en blanco.|Noch keine Dokumente: Beginnen Sie mit einer leeren Seite.',
    open: 'Ouvrir|Open|Abrir|Öffnen', rename: 'Renommer|Rename|Cambiar nombre|Umbenennen', dup: 'Faire une copie|Make a copy|Hacer una copia|Kopie erstellen', del: 'Supprimer|Delete|Eliminar|Löschen', delAsk: 'Supprimer « {t} » ?|Delete “{t}”?|¿Eliminar «{t}»?|„{t}“ löschen?', copyOf: 'Copie de {t}|Copy of {t}|Copia de {t}|Kopie von {t}',
    bgT: 'Fond : décor du thème|Background: theme scenery|Fondo: decorado del tema|Hintergrund: Themenkulisse', bgM_clear: 'Fond : net|Background: sharp|Fondo: nítido|Hintergrund: scharf', bgM_soft: 'Fond : doux|Background: soft|Fondo: suave|Hintergrund: weich', bgM_off: 'Fond : masqué|Background: hidden|Fondo: oculto|Hintergrund: aus', motT: 'Animations du décor|Scenery animations|Animaciones del decorado|Kulissen-Animationen', mot_slow: 'Décor au ralenti|Scenery slowed down|Decorado a cámara lenta|Kulisse verlangsamt', mot_stop: 'Décor figé|Scenery paused|Decorado detenido|Kulisse angehalten', mot_on: 'Décor animé normalement|Scenery at normal speed|Decorado a velocidad normal|Kulisse normal',
    close: 'Fermer|Close|Cerrar|Schließen', back: 'Tous les documents|All documents|Todos los documentos|Alle Dokumente', saved: 'Enregistré sur cet ordinateur|Saved on this computer|Guardado en este ordenador|Auf diesem Computer gespeichert', saving: 'Enregistrement…|Saving…|Guardando…|Speichern…', full: 'Plus de place pour enregistrer : supprimez des images ou des documents.|Out of storage space: remove some images or documents.|Sin espacio: elimine imágenes o documentos.|Kein Speicherplatz mehr: Bilder oder Dokumente löschen.',
    undo: 'Annuler (Ctrl+Z)|Undo (Ctrl+Z)|Deshacer (Ctrl+Z)|Rückgängig (Strg+Z)', redo: 'Rétablir (Ctrl+Y)|Redo (Ctrl+Y)|Rehacer (Ctrl+Y)|Wiederholen (Strg+Y)', print: 'Imprimer / PDF (Ctrl+P)|Print / PDF (Ctrl+P)|Imprimir / PDF (Ctrl+P)|Drucken / PDF (Strg+P)',
    word: 'Télécharger en Word (.docx)|Download as Word (.docx)|Descargar en Word (.docx)|Als Word herunterladen (.docx)', gdoc: 'Copier pour Google Docs|Copy for Google Docs|Copiar para Google Docs|Für Google Docs kopieren', copied: 'Copié ! Ouvrez Google Docs et collez (Ctrl+V).|Copied! Open Google Docs and paste (Ctrl+V).|¡Copiado! Abra Google Docs y pegue (Ctrl+V).|Kopiert! Google Docs öffnen und einfügen (Strg+V).', openGd: 'Ouvrir Google Docs|Open Google Docs|Abrir Google Docs|Google Docs öffnen', copyFail: 'La copie a échoué : sélectionnez tout (Ctrl+A) puis copiez (Ctrl+C).|Copy failed: select all (Ctrl+A) then copy (Ctrl+C).|La copia falló: seleccione todo (Ctrl+A) y copie (Ctrl+C).|Kopieren fehlgeschlagen: alles markieren (Strg+A) und kopieren (Strg+C).',
    zoom: 'Zoom|Zoom|Zoom|Zoom', style: 'Style|Style|Estilo|Format', normal: 'Texte normal|Normal text|Texto normal|Normaler Text', title: 'Titre|Title|Título|Titel', subtitle: 'Sous-titre|Subtitle|Subtítulo|Untertitel', h1: 'Titre 1|Heading 1|Título 1|Überschrift 1', h2: 'Titre 2|Heading 2|Título 2|Überschrift 2', h3: 'Titre 3|Heading 3|Título 3|Überschrift 3', quote: 'Citation|Quote|Cita|Zitat',
    font: 'Police|Font|Fuente|Schriftart', size: 'Taille de police|Font size|Tamaño de fuente|Schriftgröße', smaller: 'Plus petit|Smaller|Más pequeño|Kleiner', bigger: 'Plus grand|Bigger|Más grande|Größer',
    bold: 'Gras (Ctrl+B)|Bold (Ctrl+B)|Negrita (Ctrl+B)|Fett (Strg+B)', italic: 'Italique (Ctrl+I)|Italic (Ctrl+I)|Cursiva (Ctrl+I)|Kursiv (Strg+I)', underline: 'Souligné (Ctrl+U)|Underline (Ctrl+U)|Subrayado (Ctrl+U)|Unterstrichen (Strg+U)', strike: 'Barré|Strikethrough|Tachado|Durchgestrichen',
    color: 'Couleur du texte|Text colour|Color del texto|Textfarbe', hilite: 'Couleur de surlignage|Highlight colour|Color de resaltado|Hervorhebungsfarbe', noColor: 'Aucune|None|Ninguno|Keine',
    link: 'Insérer un lien (Ctrl+K)|Insert link (Ctrl+K)|Insertar enlace (Ctrl+K)|Link einfügen (Strg+K)', linkAsk: 'Adresse du lien :|Link address:|Dirección del enlace:|Linkadresse:', image: 'Insérer une image|Insert image|Insertar imagen|Bild einfügen', table: 'Insérer un tableau|Insert table|Insertar tabla|Tabelle einfügen', hr: 'Ligne horizontale|Horizontal line|Línea horizontal|Horizontale Linie', pb: 'Saut de page|Page break|Salto de página|Seitenumbruch',
    left: 'Aligner à gauche|Align left|Alinear a la izquierda|Linksbündig', center: 'Centrer|Center|Centrar|Zentriert', right: 'Aligner à droite|Align right|Alinear a la derecha|Rechtsbündig', justify: 'Justifier|Justify|Justificar|Blocksatz', spacing: 'Interligne|Line spacing|Interlineado|Zeilenabstand',
    check: 'Liste de contrôle|Checklist|Lista de verificación|Checkliste', bullets: 'Liste à puces|Bulleted list|Lista con viñetas|Aufzählung', numbers: 'Liste numérotée|Numbered list|Lista numerada|Nummerierte Liste', outdent: 'Diminuer le retrait|Decrease indent|Reducir sangría|Einzug verkleinern', indent: 'Augmenter le retrait|Increase indent|Aumentar sangría|Einzug vergrößern',
    sup: 'Exposant|Superscript|Superíndice|Hochgestellt', sub: 'Indice|Subscript|Subíndice|Tiefgestellt', clear: 'Effacer la mise en forme|Clear formatting|Borrar formato|Formatierung löschen', find: 'Rechercher et remplacer (Ctrl+F)|Find and replace (Ctrl+F)|Buscar y reemplazar (Ctrl+F)|Suchen und ersetzen (Strg+F)', chars: 'Caractères spéciaux|Special characters|Caracteres especiales|Sonderzeichen',
    voice: 'Saisie vocale|Voice typing|Dictado por voz|Spracheingabe', voiceOn: 'Parlez, j’écris…|Speak, I’m typing…|Hable, escribo…|Sprechen Sie, ich schreibe…', voiceNo: 'La saisie vocale n’est pas disponible dans ce navigateur (essayez Chrome ou Edge).|Voice typing isn’t available in this browser (try Chrome or Edge).|El dictado no está disponible en este navegador (pruebe Chrome o Edge).|Spracheingabe ist in diesem Browser nicht verfügbar (Chrome oder Edge probieren).',
    orient: 'Orientation de la page|Page orientation|Orientación de la página|Seitenausrichtung', portrait: 'Portrait|Portrait|Vertical|Hochformat', landscape: 'Paysage|Landscape|Horizontal|Querformat',
    words: '{w} mots · {c} caractères|{w} words · {c} characters|{w} palabras · {c} caracteres|{w} Wörter · {c} Zeichen', findPh: 'Rechercher|Find|Buscar|Suchen', replPh: 'Remplacer par|Replace with|Reemplazar por|Ersetzen durch', next: 'Suivant|Next|Siguiente|Weiter', replace: 'Remplacer|Replace|Reemplazar|Ersetzen', replaceAll: 'Tout remplacer|Replace all|Reemplazar todo|Alle ersetzen', found: '{n} résultat(s)|{n} result(s)|{n} resultado(s)|{n} Treffer', replaced: '{n} remplacement(s)|{n} replaced|{n} reemplazo(s)|{n} ersetzt',
    rowAdd: 'Ajouter une ligne|Add row|Añadir fila|Zeile hinzufügen', colAdd: 'Ajouter une colonne|Add column|Añadir columna|Spalte hinzufügen', rowDel: 'Supprimer la ligne|Delete row|Eliminar fila|Zeile löschen', colDel: 'Supprimer la colonne|Delete column|Eliminar columna|Spalte löschen', tblDel: 'Supprimer le tableau|Delete table|Eliminar tabla|Tabelle löschen', imgSize: 'Taille de l’image|Image size|Tamaño de la imagen|Bildgröße', imgDel: 'Supprimer l’image|Delete image|Eliminar imagen|Bild löschen',
    start: 'Commencez à écrire…|Start typing…|Empiece a escribir…|Beginnen Sie zu schreiben…', edited: 'Modifié le {d}|Edited {d}|Modificado el {d}|Bearbeitet am {d}',
  };
  let LI = 0;
  const t = (k, v) => { let s = (TX[k] || k).split('|'); s = s[LI] || s[0]; if (v) for (const q in v) s = s.replace('{' + q + '}', v[q]); return s; };
  const ICONS = ['undo', 'redo', 'print', 'format_bold', 'format_italic', 'format_underlined', 'format_strikethrough', 'format_color_text', 'format_ink_highlighter', 'link', 'image', 'table', 'horizontal_rule', 'insert_page_break', 'format_align_left', 'format_align_center', 'format_align_right', 'format_align_justify', 'format_line_spacing', 'checklist', 'format_list_bulleted', 'format_list_numbered', 'format_indent_decrease', 'format_indent_increase', 'superscript', 'subscript', 'format_clear', 'find_replace', 'emoji_symbols', 'mic', 'crop_portrait', 'crop_landscape', 'description', 'arrow_back', 'close', 'add', 'remove', 'delete', 'edit', 'content_copy', 'download', 'more_vert', 'check', 'expand_more', 'open_in_new', 'arrow_downward', 'wallpaper', 'slow_motion_video', 'pause_circle', 'play_circle'];

  // ---------- stockage ----------
  const metaAll = () => { try { const v = JSON.parse(localStorage.getItem(LK)); return Array.isArray(v) ? v.filter(x => x && x.id) : []; } catch (e) { return []; } };
  const metaSave = (list) => { try { localStorage.setItem(LK, JSON.stringify(list)); return true; } catch (e) { return false; } };
  const body = (id) => { try { const v = JSON.parse(localStorage.getItem(CK(id))); return v && typeof v === 'object' ? v : { html: '', land: false }; } catch (e) { return { html: '', land: false }; } };
  const bodySave = (id, v) => { try { localStorage.setItem(CK(id), JSON.stringify(v)); return true; } catch (e) { return false; } };
  const newId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- petits outils DOM ----------
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k]; if (v == null || v === false) continue;
      if (k === 'style') { for (const q in v) { if (q.startsWith('--')) el.style.setProperty(q, v[q]); else el.style[q] = v[q]; } }
      else if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(9).forEach(c => { if (c == null || c === false) return; el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
    return el;
  }
  const ic = (name) => h('span', { class: 'fhd-ic' }, name);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const CSS = `
.fhd{position:absolute;inset:0;z-index:76;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);font:400 14px/1.4 Lexend Deca,system-ui,sans-serif;animation:fhd-in .35s cubic-bezier(.2,.8,.2,1) both}
@keyframes fhd-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.fhd *{box-sizing:border-box}
.fhd-ic{font-family:'Material Symbols Rounded';font-weight:normal;font-style:normal;font-size:20px;line-height:1;display:inline-block;white-space:nowrap;-webkit-font-feature-settings:'liga';font-feature-settings:'liga';-webkit-font-smoothing:antialiased;user-select:none}
.fhd button{font:inherit;color:inherit}
.fhd-top{display:flex;align-items:center;gap:10px;padding:10px 16px 6px;flex-wrap:wrap}
.fhd-logo{width:34px;height:40px;border-radius:6px;background:var(--acc);display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0}
.fhd-logo .fhd-ic{font-size:24px}
.fhd-title{font:500 18px/1.2 Lexend Deca,system-ui,sans-serif;color:var(--fg);background:transparent;border:1px solid transparent;border-radius:6px;padding:4px 8px;min-width:120px;max-width:min(520px,50vw);outline:0}
.fhd-title:hover{border-color:var(--line)}.fhd-title:focus{border-color:var(--acc)}
.fhd-st{font-size:12.5px;color:var(--fg2);white-space:nowrap}
.fhd-sp{flex:1}
.fhd-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;min-width:36px;padding:0 10px;border:0;border-radius:999px;background:var(--chip);cursor:pointer;white-space:nowrap}
.fhd-b:hover{background:var(--hover)}.fhd-b.pri{background:var(--acc);color:#fff}.fhd-b.pri:hover{filter:brightness(1.08)}
.fhd-bar{display:flex;align-items:center;gap:2px;flex-wrap:wrap;margin:0 12px 8px;padding:5px 8px;border-radius:24px;background:var(--bar)}
.fhd-t{display:inline-flex;align-items:center;justify-content:center;height:32px;min-width:32px;padding:0 5px;border:0;border-radius:6px;background:transparent;cursor:pointer;position:relative}
.fhd-t:hover{background:var(--hover)}.fhd-t.on{background:var(--on);color:var(--onfg)}
.fhd-t .sw{position:absolute;left:7px;right:7px;bottom:4px;height:3px;border-radius:2px}
.fhd-sep{width:1px;height:20px;background:var(--line);margin:0 5px}
.fhd-sel{height:30px;border:0;border-radius:6px;background:transparent;color:var(--fg);padding:0 6px;cursor:pointer;font:500 13.5px Lexend Deca,system-ui,sans-serif;max-width:150px}
.fhd-sel:hover{background:var(--hover)}.fhd-sel option{color:#1f1d2b;background:#fff}
.fhd-size{width:42px;height:28px;text-align:center;border:1px solid var(--line);border-radius:5px;background:transparent;color:var(--fg);font:500 13.5px Lexend Deca,system-ui,sans-serif}
.fhd-scroll{flex:1;overflow:auto;padding:22px 16px 60px;background:var(--desk);position:relative}
.fhd-page{margin:0 auto;background:#fff;color:#1f1f1f;box-shadow:0 1px 3px rgba(60,64,67,.15),0 4px 14px rgba(60,64,67,.12);width:816px;min-height:1056px;padding:96px;outline:0;font:11pt/1.5 Arial,sans-serif;caret-color:#1a73e8;word-wrap:break-word}
.fhd-page.land{width:1056px;min-height:816px}
.fhd-page:empty:before{content:attr(data-ph);color:#9aa0a6}
.fhd-page h1.fhd-tt{font-size:26pt;font-weight:400;margin:0 0 3pt}.fhd-page h2.fhd-st2{font-size:15pt;font-weight:400;color:#666;margin:0 0 16pt}
.fhd-page h1{font-size:20pt;font-weight:400;margin:20pt 0 6pt}.fhd-page h2{font-size:16pt;font-weight:400;margin:18pt 0 6pt}.fhd-page h3{font-size:14pt;font-weight:400;color:#434343;margin:16pt 0 4pt}
.fhd-page p{margin:0}.fhd-page blockquote{margin:0 0 0 40px;padding:0}.fhd-page blockquote.fhd-q{border-left:3px solid #c8c8c8;padding-left:14px;color:#555;margin:6pt 0 6pt 0}
.fhd-page ul,.fhd-page ol{margin:0;padding-left:36px}
.fhd-page ul.fhd-check{list-style:none;padding-left:30px}.fhd-page ul.fhd-check>li{position:relative}
.fhd-page ul.fhd-check>li:before{content:'';position:absolute;left:-26px;top:.25em;width:14px;height:14px;border:1.6px solid #5f6368;border-radius:3px;cursor:pointer;background:#fff}
.fhd-page ul.fhd-check>li.done{text-decoration:line-through;color:#80868b}
.fhd-page ul.fhd-check>li.done:before{background:#1a73e8 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3 8.5l3 3 7-7' fill='none' stroke='white' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/12px no-repeat;border-color:#1a73e8}
.fhd-page table{border-collapse:collapse;width:100%;margin:6pt 0}.fhd-page td,.fhd-page th{border:1px solid #9aa0a6;padding:5pt 7pt;vertical-align:top;min-width:40px}
.fhd-page img{max-width:100%;height:auto;cursor:pointer}.fhd-page img.sel{outline:2px solid #1a73e8;outline-offset:2px}
.fhd-page hr{border:0;border-top:1px solid #9aa0a6;margin:10pt 0}
.fhd-page a{color:#1155cc}
.fhd-page .fhd-pb{border-top:1px dashed #bdc1c6;margin:22pt -96px;height:0;position:relative}.fhd-page .fhd-pb:after{content:attr(data-l);position:absolute;right:8px;top:-9px;font:500 10px Lexend Deca,sans-serif;color:#9aa0a6;background:#fff;padding:0 4px}
.fhd-pop{position:fixed;z-index:90;background:var(--pop);color:var(--fg);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.25);padding:8px}
.fhd-pal{display:grid;grid-template-columns:repeat(10,20px);gap:4px}.fhd-pal button{width:20px;height:20px;border-radius:50%;border:1px solid rgba(0,0,0,.12);cursor:pointer;padding:0}
.fhd-grid{display:grid;grid-template-columns:repeat(10,18px);gap:3px}.fhd-grid i{width:18px;height:18px;border:1px solid var(--line);border-radius:3px;display:block;cursor:pointer}.fhd-grid i.on{background:var(--acc);border-color:var(--acc)}
.fhd-chars{display:grid;grid-template-columns:repeat(10,30px);gap:3px}.fhd-chars button{height:30px;border:0;border-radius:6px;background:var(--chip);cursor:pointer;font-size:16px}
.fhd-mi{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:0;border-radius:8px;background:transparent;cursor:pointer;text-align:left;white-space:nowrap}.fhd-mi:hover{background:var(--hover)}
.fhd-float{position:fixed;z-index:80;display:flex;gap:2px;padding:4px;background:var(--pop);border:1px solid var(--line);border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.2)}
.fhd-find{position:absolute;right:24px;top:10px;z-index:5;display:flex;flex-direction:column;gap:6px;padding:12px;width:300px;background:var(--pop);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.22)}
.fhd-find input{height:34px;border:1px solid var(--line);border-radius:8px;padding:0 10px;background:transparent;color:var(--fg);font:inherit}
.fhd-foot{position:absolute;left:16px;bottom:12px;padding:5px 12px;border-radius:999px;background:var(--pop);border:1px solid var(--line);font-size:12.5px;color:var(--fg2)}
.fhd-voice{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:999px;background:#e5484d;color:#fff;font-weight:600;box-shadow:0 6px 20px rgba(229,72,77,.4);animation:fhd-pulse 1.4s ease-in-out infinite}
@keyframes fhd-pulse{50%{box-shadow:0 6px 30px rgba(229,72,77,.7)}}
.fhd-list{flex:1;overflow:auto;padding:10px 24px 40px}
.fhd-h{font:600 15px Lexend Deca,system-ui,sans-serif;margin:16px 0 12px;color:var(--fg2)}
.fhd-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:16px;max-width:1100px}
.fhd-card{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--chip);cursor:pointer;position:relative;text-align:left;padding:0}
.fhd-card:hover{border-color:var(--acc)}
.fhd-thumb{height:200px;background:#fff;color:#444;padding:16px 14px;font:7px/1.4 Arial,sans-serif;overflow:hidden;border-bottom:1px solid var(--line);pointer-events:none}
.fhd-thumb.blank{display:flex;align-items:center;justify-content:center;color:var(--acc)}.fhd-thumb.blank .fhd-ic{font-size:64px}
.fhd-cardt{padding:10px 12px 12px;display:flex;flex-direction:column;gap:3px}.fhd-cardt b{font-weight:600;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fhd-cardt span{font-size:12px;color:var(--fg2)}
.fhd-cardm{position:absolute;right:6px;bottom:8px}
.fhd.out{animation:fhd-out .23s cubic-bezier(.5,0,.75,.3) both}
@keyframes fhd-out{to{opacity:0;transform:translateY(18px) scale(.985)}}
.fhd-view{display:contents}
.fhd-top{animation:fhd-down .4s cubic-bezier(.2,.8,.2,1) both}
.fhd-bar{animation:fhd-down .45s cubic-bezier(.2,.8,.2,1) .05s both}
@keyframes fhd-down{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}
.fhd-page{animation:fhd-rise .5s cubic-bezier(.2,.8,.2,1) .08s both}
@keyframes fhd-rise{from{opacity:0;transform:translateY(26px) scale(.985)}to{opacity:1;transform:none}}
.fhd-card{animation:fhd-pop .42s cubic-bezier(.3,1.35,.5,1) both;transition:transform .2s cubic-bezier(.3,1.5,.5,1),border-color .2s,box-shadow .2s}
.fhd-card:hover{transform:translateY(-4px);box-shadow:0 10px 26px rgba(0,0,0,.18)}
.fhd-card:active{transform:scale(.97)}
.fhd-card[data-fhd=new] .fhd-ic{transition:transform .35s cubic-bezier(.3,1.5,.5,1)}.fhd-card[data-fhd=new]:hover .fhd-ic{transform:rotate(90deg) scale(1.1)}
@keyframes fhd-pop{from{opacity:0;transform:translateY(12px) scale(.94)}to{opacity:1;transform:none}}
.fhd-pop,.fhd-float{animation:fhd-pop2 .18s cubic-bezier(.2,.8,.2,1) both;transform-origin:top left}
@keyframes fhd-pop2{from{opacity:0;transform:translateY(-4px) scale(.96)}to{opacity:1;transform:none}}
.fhd-find{animation:fhd-slide .28s cubic-bezier(.2,.8,.2,1) both}
@keyframes fhd-slide{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}
.fhd-foot{animation:fhd-fade .5s ease .25s both}@keyframes fhd-fade{from{opacity:0}}
.fhd-t,.fhd-b{transition:background .15s,transform .15s}.fhd-t:active,.fhd-b:active{transform:scale(.9)}
.fhd-page ul.fhd-check>li:before{transition:background-color .2s,transform .2s cubic-bezier(.3,1.6,.5,1)}.fhd-page ul.fhd-check>li.done:before{transform:scale(1.08)}
@media (prefers-reduced-motion:reduce){.fhd,.fhd *{animation:none!important;transition:none!important}}
.fhd-veil{position:absolute;inset:0;pointer-events:none;overflow:hidden}.fhd-still{position:absolute;inset:0;background-size:cover!important}.fhd-tint{position:absolute;inset:0}
.fhd.glass{background:transparent}.fhd.glass .fhd-scroll{background:transparent}
.fhd.glass .fhd-top{background:var(--glass);border-bottom:1px solid var(--line);padding-bottom:10px}
.fhd.glass .fhd-bar{background:var(--glass);border:1px solid var(--line);margin-top:8px}
.fhd.glass .fhd-list{background:transparent}.fhd.glass .fhd-h{color:var(--fg);text-shadow:0 1px 8px var(--shad)}
.fhd.glass .fhd-page{box-shadow:0 2px 6px rgba(0,0,0,.18),0 18px 50px rgba(0,0,0,.28)}
.fhd-b.on{background:var(--on);color:var(--onfg)}
@media print{.fhd{display:none}}
`;
  let cssOn = false;
  const injectCss = () => { if (cssOn) return; cssOn = true; document.head.appendChild(h('style', { id: 'fhd-css' }, CSS)); };

  const COLORS = ['#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff', '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff',
    '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc', '#cc4125', '#e06666', '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6d9eeb', '#6fa8dc', '#8e7cc3', '#c27ba0',
    '#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6', '#674ea7', '#a64d79'];
  const CHARS = 'é è ê à â ç ù û ô î ï ë œ æ É È À Ç « » “ ” ‘ ’ — – … • · ° € £ $ ¥ © ® ™ § ¶ ± × ÷ = ≠ ≈ ≤ ≥ √ ∞ π ∑ % ‰ ½ ¼ ¾ ² ³ ¹ → ← ↑ ↓ ↔ ⇒ ✓ ✗ ★ ☆ ♥ ☺ ☀ ☁ ☂ ❄ ⚡ ♪ ✏ ✂ ✉ ☎ ⏰ α β γ δ Δ Ω µ ñ Ñ ¿ ¡ ß ä ö ü'.split(' ');
  const SIZES = [8, 9, 10, 11, 12, 14, 18, 24, 30, 36, 48, 60, 72, 96];

  // =====================================================================
  function open(host, opts) {
    opts = opts || {};
    LI = Math.max(0, ['fr', 'en', 'es', 'de'].indexOf(opts.lang || 'fr'));
    injectCss();
    const dark = !!opts.dark, acc = opts.accent || '#1a73e8';
    const vars = dark ? { '--bg': '#1f1f23', '--fg': '#f1f1f3', '--fg2': '#a9a9b3', '--line': 'rgba(255,255,255,.14)', '--chip': 'rgba(255,255,255,.06)', '--hover': 'rgba(255,255,255,.1)', '--bar': '#2b2b31', '--on': 'rgba(138,180,248,.25)', '--onfg': '#d2e3fc', '--desk': '#17171a', '--pop': '#2b2b31' }
      : { '--bg': '#f9fbfd', '--fg': '#1f1f1f', '--fg2': '#5f6368', '--line': 'rgba(0,0,0,.12)', '--chip': '#ffffff', '--hover': 'rgba(60,64,67,.08)', '--bar': '#edf2fa', '--on': '#d3e3fd', '--onfg': '#0b57d0', '--desk': '#f0f4f9', '--pop': '#ffffff' };
    const root = h('div', { class: 'fhd', 'data-menu': 'none', style: { ...vars, '--acc': acc, '--glass': dark ? 'rgba(28,28,34,.84)' : 'rgba(255,255,255,.86)', '--shad': dark ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.9)' } });
    // fond : le décor du thème derrière la feuille (net, doux = flouté, ou masqué = fond uni) ; animations du décor ralenties ou figées
    const ls = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
    let bgMode = ls('findheure:docs:bg', 'soft'), motion = ls('findheure:docs:motion', 'slow');
    const veil = h('div', { class: 'fhd-veil' }), still = h('div', { class: 'fhd-still' }), tintEl = h('div', { class: 'fhd-tint' }); veil.append(still, tintEl);
    const applyBg = () => {
      const tint = dark ? '14,14,20' : '246,248,252';
      // une image fixe du décor (floutée une seule fois) : bien plus léger que de flouter le décor animé à chaque frappe
      veil.style.display = bgMode === 'off' ? 'none' : '';
      if (bgMode !== 'off') { if (!still.dataset.ok) { still.style.background = (opts.backdrop && opts.backdrop()) || 'transparent'; still.dataset.ok = '1'; } still.style.filter = bgMode === 'soft' ? 'blur(10px) saturate(1.05)' : 'none'; still.style.inset = bgMode === 'soft' ? '-30px' : '0'; }
      tintEl.style.background = `rgba(${tint},${bgMode === 'soft' ? 0.4 : 0.12})`;
      root.classList.toggle('glass', bgMode !== 'off');
      root.querySelectorAll('[data-fhd="bgmode"]').forEach((b) => { b.title = t('bgM_' + bgMode); });
    };
    const applyMotion = () => { opts.onMotion && opts.onMotion('stop'); root.querySelectorAll('[data-fhd="motion"]').forEach((b) => { b.title = t('mot_' + motion); b.firstChild.textContent = motion === 'stop' ? 'play_circle' : 'pause_circle'; b.style.display = bgMode === 'off' ? 'none' : ''; }); };
    const cycleBg = () => { bgMode = { soft: 'clear', clear: 'off', off: 'soft' }[bgMode] || 'soft'; lsSet('findheure:docs:bg', bgMode); applyBg(); applyMotion(); toast(t('bgM_' + bgMode)); };
    const toggleMotion = () => { motion = motion === 'stop' ? 'slow' : 'stop'; lsSet('findheure:docs:motion', motion); applyMotion(); toast(t('mot_' + motion)); };
    const bgBtns = () => [h('button', { class: 'fhd-b', 'data-fhd': 'bgmode', title: t('bgM_' + bgMode), onclick: cycleBg }, ic('wallpaper'))];
    let closing = false;
    const doClose = () => { if (closing) return; closing = true; closePops(); root.classList.add('out'); setTimeout(() => opts.onClose && opts.onClose(), 230); };
    ['pointerdown', 'click', 'contextmenu', 'keydown', 'wheel'].forEach(ev => root.addEventListener(ev, (e) => e.stopPropagation()));
    host.appendChild(veil); host.appendChild(root);
    const toast = opts.toast || ((m) => alert(m));
    const fonts = ['Arial', 'Verdana', 'Georgia', 'Times New Roman', 'Courier New', 'Trebuchet MS', 'Comic Sans MS', ...(opts.fonts || [])];
    let cur = null, saveT = null, pops = [], recog = null, cleanup = [];
    const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); cleanup.push(() => el.removeEventListener(ev, fn, o)); };
    const closePops = () => { pops.forEach(p => p.remove()); pops = []; };
    on(document, 'pointerdown', (e) => { if (!pops.some(p => p.contains(e.target))) closePops(); }, true);

    // ---------------- liste des documents ----------------
    function showList() {
      stopVoice(); closePops(); cur = null; root.innerHTML = '';
      const metas = metaAll().sort((a, b) => b.at - a.at);
      const fmt = (d) => { try { return new Intl.DateTimeFormat(opts.locale || undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)); } catch (e) { return ''; } };
      const card = (m, i) => {
        const b = body(m.id), div = h('div', { class: 'fhd-thumb', html: b.html || '' });
        const menuBtn = h('button', { class: 'fhd-t fhd-cardm', title: '⋮', onclick: (e) => { e.stopPropagation(); menu(e.currentTarget, [[t('open'), 'open_in_new', () => showEdit(m.id)], [t('rename'), 'edit', () => { const v = prompt(t('rename'), m.title); if (v != null) { renameDoc(m.id, v); showList(); } }], [t('dup'), 'content_copy', () => { dupDoc(m.id); showList(); }], [t('del'), 'delete', () => { if (confirm(t('delAsk', { t: m.title }))) { delDoc(m.id); showList(); } }]]); } }, ic('more_vert'));
        return h('div', { class: 'fhd-card', style: { animationDelay: Math.min(i + 1, 12) * 40 + 'ms' }, role: 'button', tabindex: '0', 'data-doc': m.id, onclick: () => showEdit(m.id), onkeydown: (e) => { if (e.key === 'Enter') showEdit(m.id); } }, div, h('div', { class: 'fhd-cardt' }, h('b', null, m.title || t('untitled')), h('span', null, t('edited', { d: fmt(m.at) }))), menuBtn);
      };
      root.append(
        h('div', { class: 'fhd-top' }, h('div', { class: 'fhd-logo' }, ic('description')), h('div', { style: { font: '500 20px Lexend Deca,system-ui,sans-serif' } }, t('docs')), h('div', { class: 'fhd-sp' }), ...bgBtns(), h('button', { class: 'fhd-b', title: t('close'), 'data-fhd': 'close', onclick: () => doClose() }, ic('close'))),
        h('div', { class: 'fhd-list' },
          h('div', { class: 'fhd-cards', style: { maxWidth: '1100px' } }, h('button', { class: 'fhd-card', 'data-fhd': 'new', onclick: () => showEdit(createDoc()) }, h('div', { class: 'fhd-thumb blank' }, ic('add')), h('div', { class: 'fhd-cardt' }, h('b', null, t('blank'))))),
          h('div', { class: 'fhd-h' }, t('recent')),
          metas.length ? h('div', { class: 'fhd-cards' }, metas.map(card)) : h('div', { style: { color: 'var(--fg2)' } }, t('none'))));
    }
    function createDoc() { const id = newId(); const list = metaAll(); list.push({ id, title: t('untitled'), at: Date.now() }); metaSave(list); bodySave(id, { html: '', land: false }); return id; }
    function renameDoc(id, v) { const list = metaAll(); const m = list.find(x => x.id === id); if (m) { m.title = String(v).trim().slice(0, 120) || t('untitled'); m.at = Date.now(); metaSave(list); } }
    function dupDoc(id) { const list = metaAll(), m = list.find(x => x.id === id); if (!m) return; const nid = newId(); list.push({ id: nid, title: t('copyOf', { t: m.title }), at: Date.now() }); if (!bodySave(nid, body(id))) toast(t('full')); metaSave(list); }
    function delDoc(id) { metaSave(metaAll().filter(x => x.id !== id)); try { localStorage.removeItem(CK(id)); } catch (e) {} }

    // petit menu déroulant
    function menu(anchor, items) {
      closePops(); const r = anchor.getBoundingClientRect();
      const p = h('div', { class: 'fhd-pop', style: { left: Math.min(r.left, innerWidth - 240) + 'px', top: (r.bottom + 4) + 'px', minWidth: '200px' } }, items.map(([label, icon, fn, active]) => h('button', { class: 'fhd-mi', onclick: () => { closePops(); fn(); } }, icon ? ic(icon) : h('span', { style: { width: '20px' } }), h('span', { style: { flex: 1 } }, label), active ? ic('check') : null)));
      root.appendChild(p); pops.push(p);
      const pr = p.getBoundingClientRect(); if (pr.bottom > innerHeight - 8) p.style.top = Math.max(8, r.top - pr.height - 4) + 'px';
      return p;
    }
    function popAt(anchor, content) { closePops(); const r = anchor.getBoundingClientRect(); const p = h('div', { class: 'fhd-pop', style: { left: Math.min(r.left, innerWidth - 300) + 'px', top: (r.bottom + 4) + 'px' } }, content); root.appendChild(p); pops.push(p); return p; }

    // ---------------- l'éditeur ----------------
    let page, scroller, titleIn, stEl, footEl, zoom = 1, savedRange = null, findBox = null, floatEl = null, imgSel = null;
    function showEdit(id) {
      closePops(); root.innerHTML = '';
      const m = metaAll().find(x => x.id === id); if (!m) { showList(); return; }
      cur = id; const b = body(id);
      titleIn = h('input', { class: 'fhd-title', value: m.title, 'data-fhd': 'title', spellcheck: 'false', oninput: () => { renameDoc(id, titleIn.value); stEl.textContent = t('saved'); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); page.focus(); } } });
      stEl = h('span', { class: 'fhd-st' }, t('saved'));
      const top = h('div', { class: 'fhd-top' },
        h('button', { class: 'fhd-b', title: t('back'), 'data-fhd': 'back', onclick: () => { saveNow(); showList(); } }, ic('arrow_back')),
        h('div', { class: 'fhd-logo' }, ic('description')), titleIn, stEl, h('div', { class: 'fhd-sp' }),
        ...bgBtns(),
        h('button', { class: 'fhd-b', title: t('print'), 'data-fhd': 'print', onclick: doPrint }, ic('print'), h('span', null, 'PDF')),
        h('button', { class: 'fhd-b', title: t('word'), 'data-fhd': 'docx', onclick: doDocx }, ic('download'), h('span', null, 'Word')),
        h('button', { class: 'fhd-b pri', title: t('gdoc'), 'data-fhd': 'gdoc', onclick: doGdoc }, ic('content_copy'), h('span', null, 'Google Docs')),
        h('button', { class: 'fhd-b', title: t('close'), 'data-fhd': 'close', onclick: () => { saveNow(); doClose(); } }, ic('close')));
      page = h('div', { class: 'fhd-page' + (b.land ? ' land' : ''), contenteditable: 'true', spellcheck: 'true', 'data-ph': t('start'), 'data-fhd': 'page', html: b.html || '' });
      scroller = h('div', { class: 'fhd-scroll' }, page);
      footEl = h('div', { class: 'fhd-foot' });
      const bar = toolbar();
      root.append(top, bar, h('div', { style: { position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 } }, scroller, footEl));
      try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) {}
      on(page, 'input', () => { scheduleSave(); counts(); });
      on(page, 'keyup', syncBar); on(page, 'mouseup', syncBar);
      on(page, 'click', onPageClick);
      on(page, 'keydown', onKey);
      on(page, 'paste', onPaste);
      on(document, 'selectionchange', () => { if (document.activeElement === page) { saveSel(); syncBar(); placeFloat(); } });
      on(scroller, 'scroll', placeFloat);
      setZoom(zoom); counts(); syncBar();
      setTimeout(() => { page.focus(); const r = document.createRange(); r.selectNodeContents(page); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }, 30);
    }
    const saveSel = () => { const s = getSelection(); if (s.rangeCount && page.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); };
    const restoreSel = () => { const s = getSelection(); if (document.activeElement === page && s.rangeCount && page.contains(s.anchorNode)) return; page.focus({ preventScroll: true }); if (savedRange && page.contains(savedRange.startContainer)) { s.removeAllRanges(); s.addRange(savedRange); } };
    function scheduleSave() { stEl.textContent = t('saving'); clearTimeout(saveT); saveT = setTimeout(saveNow, 700); }
    function saveNow() {
      clearTimeout(saveT); if (!cur || !page) return;
      page.querySelectorAll('img.sel').forEach(i => i.classList.remove('sel'));
      const ok = bodySave(cur, { html: page.innerHTML, land: page.classList.contains('land') });
      const list = metaAll(), m = list.find(x => x.id === cur); if (m) { m.at = Date.now(); metaSave(list); }
      if (stEl) stEl.textContent = ok ? t('saved') : t('full');
      if (!ok) toast(t('full'));
    }
    function counts() { const txt = page.innerText.replace(/\s+/g, ' ').trim(); footEl.textContent = t('words', { w: txt ? txt.split(' ').length : 0, c: txt.replace(/ /g, '').length }); }
    const cmd = (c, v) => { restoreSel(); try { document.execCommand('styleWithCSS', false, c === 'foreColor' || c === 'hiliteColor' || c === 'backColor'); } catch (e) {} document.execCommand(c, false, v); saveSel(); scheduleSave(); syncBar(); counts(); };

    // ---------- barre d'outils ----------
    const TB = {};
    function tbtn(key, icon, title, fn) { const b = h('button', { class: 'fhd-t', title, 'data-fhd': key, onmousedown: (e) => e.preventDefault(), onclick: (e) => fn(e.currentTarget) }, ic(icon)); TB[key] = b; return b; }
    const sep = () => h('span', { class: 'fhd-sep' });
    let styleSel, fontSel, sizeIn;
    function toolbar() {
      styleSel = h('select', { class: 'fhd-sel', title: t('style'), 'data-fhd': 'style', onchange: () => setBlock(styleSel.value) },
        [['p', t('normal')], ['title', t('title')], ['subtitle', t('subtitle')], ['h1', t('h1')], ['h2', t('h2')], ['h3', t('h3')], ['quote', t('quote')]].map(([v, l]) => h('option', { value: v }, l)));
      fontSel = h('select', { class: 'fhd-sel', title: t('font'), 'data-fhd': 'font', style: { width: '128px' }, onchange: () => { if (opts.ensureFont) opts.ensureFont(fontSel.value); cmd('fontName', fontSel.value); } }, fonts.map(f => h('option', { value: f, style: { fontFamily: f } }, f)));
      sizeIn = h('input', { class: 'fhd-size', title: t('size'), 'data-fhd': 'size', value: '11', onmousedown: () => saveSel(), onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); setSize(+sizeIn.value); } }, onchange: () => setSize(+sizeIn.value) });
      const zoomSel = h('select', { class: 'fhd-sel', title: t('zoom'), 'data-fhd': 'zoom', onchange: () => setZoom(+zoomSel.value / 100) }, [50, 75, 90, 100, 125, 150, 200].map(z => h('option', { value: z, selected: z === 100 ? 'selected' : null }, z + ' %')));
      const colorBtn = tbtn('color', 'format_color_text', t('color'), (b) => palette(b, 'foreColor')); colorBtn.appendChild(h('span', { class: 'sw', style: { background: '#000' } }));
      const hlBtn = tbtn('hilite', 'format_ink_highlighter', t('hilite'), (b) => palette(b, 'hiliteColor')); hlBtn.appendChild(h('span', { class: 'sw', style: { background: '#ffff00' } }));
      return h('div', { class: 'fhd-bar', onmousedown: (e) => { if (e.target.tagName !== 'SELECT' && e.target.tagName !== 'INPUT') e.preventDefault(); } },
        tbtn('undo', 'undo', t('undo'), () => cmd('undo')), tbtn('redo', 'redo', t('redo'), () => cmd('redo')), tbtn('print2', 'print', t('print'), doPrint), zoomSel, sep(),
        styleSel, sep(), fontSel, sep(),
        tbtn('smaller', 'remove', t('smaller'), () => stepSize(-1)), sizeIn, tbtn('bigger', 'add', t('bigger'), () => stepSize(1)), sep(),
        tbtn('bold', 'format_bold', t('bold'), () => cmd('bold')), tbtn('italic', 'format_italic', t('italic'), () => cmd('italic')), tbtn('underline', 'format_underlined', t('underline'), () => cmd('underline')), tbtn('strike', 'format_strikethrough', t('strike'), () => cmd('strikeThrough')), colorBtn, hlBtn, sep(),
        tbtn('link', 'link', t('link'), addLink), tbtn('image', 'image', t('image'), addImage), tbtn('table', 'table', t('table'), tablePicker), tbtn('hr', 'horizontal_rule', t('hr'), () => cmd('insertHorizontalRule')), tbtn('pb', 'insert_page_break', t('pb'), () => cmd('insertHTML', `<div class="fhd-pb" contenteditable="false" data-l="${esc(t('pb'))}"></div><p><br></p>`)), sep(),
        tbtn('left', 'format_align_left', t('left'), () => cmd('justifyLeft')), tbtn('center', 'format_align_center', t('center'), () => cmd('justifyCenter')), tbtn('right', 'format_align_right', t('right'), () => cmd('justifyRight')), tbtn('justify', 'format_align_justify', t('justify'), () => cmd('justifyFull')),
        tbtn('spacing', 'format_line_spacing', t('spacing'), (b) => menu(b, [1, 1.15, 1.5, 2, 2.5].map(v => [String(v).replace('.', LI === 1 ? '.' : ','), null, () => setSpacing(v)]))), sep(),
        tbtn('check', 'checklist', t('check'), toggleCheck), tbtn('ul', 'format_list_bulleted', t('bullets'), () => listCmd('insertUnorderedList')), tbtn('ol', 'format_list_numbered', t('numbers'), () => listCmd('insertOrderedList')),
        tbtn('outdent', 'format_indent_decrease', t('outdent'), () => cmd('outdent')), tbtn('indent', 'format_indent_increase', t('indent'), () => cmd('indent')), sep(),
        tbtn('sup', 'superscript', t('sup'), () => cmd('superscript')), tbtn('sub', 'subscript', t('sub'), () => cmd('subscript')), tbtn('clear', 'format_clear', t('clear'), clearFormat), sep(),
        tbtn('find', 'find_replace', t('find'), toggleFind), tbtn('chars', 'emoji_symbols', t('chars'), charsPop), tbtn('voice', 'mic', t('voice'), toggleVoice),
        tbtn('orient', 'crop_portrait', t('orient'), (b) => menu(b, [[t('portrait'), 'crop_portrait', () => setLand(false), !page.classList.contains('land')], [t('landscape'), 'crop_landscape', () => setLand(true), page.classList.contains('land')]])));
    }
    function syncBar() {
      if (!page) return;
      const q = (c) => { try { return document.queryCommandState(c); } catch (e) { return false; } };
      [['bold', 'bold'], ['italic', 'italic'], ['underline', 'underline'], ['strike', 'strikeThrough'], ['sup', 'superscript'], ['sub', 'subscript'], ['ul', 'insertUnorderedList'], ['ol', 'insertOrderedList'], ['left', 'justifyLeft'], ['center', 'justifyCenter'], ['right', 'justifyRight'], ['justify', 'justifyFull']].forEach(([k, c]) => TB[k] && TB[k].classList.toggle('on', q(c)));
      const s = getSelection(); if (!s.rangeCount || !page.contains(s.anchorNode)) return;
      let n = s.anchorNode.nodeType === 3 ? s.anchorNode.parentNode : s.anchorNode;
      const cs = getComputedStyle(n);
      if (document.activeElement !== sizeIn) sizeIn.value = String(Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2).replace(/\.0$/, '');
      const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(); const fo = fonts.find(f => f.toLowerCase() === fam.toLowerCase()); if (fo) fontSel.value = fo;
      const blk = block(n); const tag = blk ? blk.tagName.toLowerCase() : 'p';
      styleSel.value = blk && blk.classList.contains('fhd-tt') ? 'title' : blk && blk.classList.contains('fhd-st2') ? 'subtitle' : tag === 'blockquote' && blk.classList.contains('fhd-q') ? 'quote' : ['h1', 'h2', 'h3'].includes(tag) ? tag : 'p';
      const chk = n.closest && n.closest('ul.fhd-check'); TB.check.classList.toggle('on', !!chk); if (chk) TB.ul.classList.remove('on');
    }
    const BLOCKS = /^(P|DIV|H1|H2|H3|H4|H5|H6|LI|BLOCKQUOTE|PRE|TD|TH)$/;
    const block = (n) => { while (n && n !== page) { if (n.nodeType === 1 && BLOCKS.test(n.tagName)) return n; n = n.parentNode; } return null; };
    const blocksIn = () => { const s = getSelection(); if (!s.rangeCount) return []; const r = s.getRangeAt(0), out = new Set(); const a = block(r.startContainer.nodeType === 3 ? r.startContainer.parentNode : r.startContainer); if (a) out.add(a); page.querySelectorAll('p,div,h1,h2,h3,h4,li,blockquote,td,th').forEach(el => { if (r.intersectsNode(el) && !el.querySelector('p,div,h1,h2,h3,li')) out.add(el); }); return [...out]; };
    function setBlock(v) {
      restoreSel();
      const map = { p: 'p', title: 'h1', subtitle: 'h2', h1: 'h1', h2: 'h2', h3: 'h3', quote: 'blockquote' };
      document.execCommand('formatBlock', false, '<' + map[v] + '>');
      blocksIn().forEach(b => { b.classList.remove('fhd-tt', 'fhd-st2', 'fhd-q'); if (v === 'title') b.classList.add('fhd-tt'); if (v === 'subtitle') b.classList.add('fhd-st2'); if (v === 'quote') b.classList.add('fhd-q'); if (!b.className) b.removeAttribute('class'); });
      saveSel(); scheduleSave(); syncBar(); page.focus();
    }
    function setSize(pt) {
      pt = Math.max(1, Math.min(400, Math.round(+pt || 11))); restoreSel();
      try { document.execCommand('styleWithCSS', false, false); } catch (e) {}
      document.execCommand('fontSize', false, '7');
      page.querySelectorAll('font[size="7"]').forEach(f => { const sp = document.createElement('span'); sp.style.fontSize = pt + 'pt'; while (f.firstChild) sp.appendChild(f.firstChild); f.replaceWith(sp); sp.querySelectorAll('span').forEach(x => { if (x.style.fontSize) x.style.fontSize = ''; }); });
      sizeIn.value = pt; saveSel(); scheduleSave(); page.focus();
    }
    const stepSize = (d) => { const v = +sizeIn.value || 11; const i = SIZES.findIndex(x => x >= v); const nv = d > 0 ? (SIZES.find(x => x > v) || v + 4) : ([...SIZES].reverse().find(x => x < v) || Math.max(1, v - 1)); setSize(i < 0 && d < 0 ? v - 1 : nv); };
    function setSpacing(v) { restoreSel(); blocksIn().forEach(b => { b.style.lineHeight = String(v); }); scheduleSave(); }
    function setZoom(z) { zoom = z; if (page) page.style.zoom = z; }
    function setLand(l) { page.classList.toggle('land', l); TB.orient.firstChild.textContent = l ? 'crop_landscape' : 'crop_portrait'; scheduleSave(); }
    function clearFormat() { restoreSel(); document.execCommand('removeFormat'); document.execCommand('unlink'); blocksIn().forEach(b => { b.removeAttribute('style'); }); setBlock('p'); }
    function listCmd(c) { restoreSel(); const n = getSelection().anchorNode, chk = n && (n.nodeType === 3 ? n.parentNode : n).closest('ul.fhd-check'); if (chk && c === 'insertUnorderedList') { chk.classList.remove('fhd-check'); scheduleSave(); syncBar(); return; } cmd(c); }
    function toggleCheck() {
      restoreSel(); const n = getSelection().anchorNode, el = n && (n.nodeType === 3 ? n.parentNode : n), ul = el && el.closest('ul');
      if (ul && ul.classList.contains('fhd-check')) { document.execCommand('insertUnorderedList'); }
      else { if (!ul) document.execCommand('insertUnorderedList'); const n2 = getSelection().anchorNode, u2 = n2 && (n2.nodeType === 3 ? n2.parentNode : n2).closest('ul'); if (u2) u2.classList.add('fhd-check'); }
      scheduleSave(); syncBar();
    }
    function palette(btn, which) {
      const p = popAt(btn, [h('div', { class: 'fhd-pal' }, COLORS.map(c => h('button', { style: { background: c }, title: c, onmousedown: (e) => e.preventDefault(), onclick: () => { closePops(); cmd(which, c); btn.querySelector('.sw').style.background = c; } }))),
        h('div', { style: { display: 'flex', gap: '6px', marginTop: '8px' } },
          h('button', { class: 'fhd-b', style: { height: '30px', flex: 1 }, onclick: () => { closePops(); cmd(which, which === 'foreColor' ? '#000000' : 'transparent'); } }, t('noColor')),
          h('input', { type: 'color', title: '+', style: { width: '40px', height: '30px', border: 0, background: 'transparent', cursor: 'pointer' }, onchange: (e) => { closePops(); cmd(which, e.target.value); btn.querySelector('.sw').style.background = e.target.value; } }))]);
      return p;
    }
    function addLink() {
      restoreSel(); const s = getSelection(), a = s.anchorNode && (s.anchorNode.nodeType === 3 ? s.anchorNode.parentNode : s.anchorNode).closest('a');
      let url = prompt(t('linkAsk'), a ? a.getAttribute('href') : 'https://'); if (url == null) return; url = url.trim();
      if (!url) { cmd('unlink'); return; } if (!/^(https?:|mailto:|tel:)/i.test(url)) url = 'https://' + url.replace(/^\/+/, '');
      restoreSel(); if (getSelection().isCollapsed && !a) cmd('insertHTML', `<a href="${esc(url)}">${esc(url)}</a>&nbsp;`); else cmd('createLink', url);
      page.querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; });
    }
    function addImage() {
      saveSel(); const inp = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
      inp.onchange = () => { const f = inp.files[0]; if (f) insertImageFile(f); inp.remove(); }; root.appendChild(inp); inp.click();
    }
    // les images sont réduites (1400 px max) pour tenir dans la mémoire du navigateur
    function insertImageFile(f) {
      const rd = new FileReader();
      rd.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const png = /png|gif|svg/.test(f.type) && c.width * c.height < 600000; const url = c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.85); restoreSel(); cmd('insertHTML', `<img src="${url}" style="width:${Math.min(100, Math.round(c.width / 6.24))}%">`); }; im.src = rd.result; };
      rd.readAsDataURL(f);
    }
    function onPaste(e) {
      const items = [...(e.clipboardData && e.clipboardData.items || [])], img = items.find(i => i.type.startsWith('image/'));
      if (img) { e.preventDefault(); insertImageFile(img.getAsFile()); return; }
      setTimeout(() => { page.querySelectorAll('script,style,meta,link,iframe,object').forEach(x => x.remove()); scheduleSave(); counts(); }, 0);
    }
    function tablePicker(btn) {
      const cells = [], lab = h('div', { style: { textAlign: 'center', marginTop: '6px', fontSize: '12.5px' } }, '1 × 1');
      const g = h('div', { class: 'fhd-grid' }); for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) { const i = h('i', { onmouseenter: () => { cells.forEach(x => x.el.classList.toggle('on', x.r <= r && x.c <= c)); lab.textContent = (c + 1) + ' × ' + (r + 1); }, onmousedown: (e) => e.preventDefault(), onclick: () => { closePops(); insertTable(r + 1, c + 1); } }); cells.push({ el: i, r, c }); g.appendChild(i); }
      popAt(btn, [g, lab]);
    }
    function insertTable(rows, cols) {
      restoreSel();
      const tb = h('table', { style: { width: '100%', borderCollapse: 'collapse' } }, h('tbody', null, Array.from({ length: rows }, () => h('tr', null, Array.from({ length: cols }, () => h('td', { html: '<br>' }))))));
      const an = getSelection().anchorNode, b0 = an && page.contains(an) ? block(an.nodeType === 3 ? an.parentNode : an) : null; let bl = b0;
      while (bl && bl.parentNode !== page && bl.parentNode) bl = bl.parentNode;
      const after = h('p', { html: '<br>' });
      if (!bl || bl === page) page.append(tb, after);
      else if (b0 === bl && /^(P|DIV)$/.test(bl.tagName) && !bl.textContent.trim() && !bl.querySelector('img,table,ul,ol,li')) { bl.replaceWith(tb); tb.after(after); }
      else { bl.after(tb); tb.after(after); }
      const r = document.createRange(); r.selectNodeContents(tb.querySelector('td')); r.collapse(true); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); saveSel(); scheduleSave(); placeFloat();
    }
    function charsPop(btn) { popAt(btn, h('div', { class: 'fhd-chars' }, CHARS.map(c => h('button', { onmousedown: (e) => e.preventDefault(), onclick: () => cmd('insertText', c) }, c)))); }
    // clic dans la page : cases à cocher, images
    function onPageClick(e) {
      const li = e.target.closest && e.target.closest('ul.fhd-check > li');
      if (li && e.target === li && e.offsetX < 4) { li.classList.toggle('done'); scheduleSave(); e.preventDefault(); return; }
      page.querySelectorAll('img.sel').forEach(i => i !== e.target && i.classList.remove('sel'));
      if (e.target.tagName === 'IMG') { imgSel = e.target; imgSel.classList.add('sel'); } else imgSel = null;
      placeFloat();
    }
    on(root, 'pointerdown', (e) => { const li = e.target.closest && e.target.closest('ul.fhd-check > li'); if (li && page && page.contains(li)) { const r = li.getBoundingClientRect(); if (e.clientX < r.left + 2 && e.clientX > r.left - 30) { li.classList.toggle('done'); scheduleSave(); e.preventDefault(); } } }, true);
    // petite barre flottante : tableau ou image
    function placeFloat() {
      if (floatEl) { floatEl.remove(); floatEl = null; }
      if (!page) return;
      const s = getSelection(), n = s.rangeCount && s.anchorNode, td = n && (n.nodeType === 3 ? n.parentNode : n).closest && (n.nodeType === 3 ? n.parentNode : n).closest('td,th');
      const target = imgSel || (td && page.contains(td) ? td.closest('table') : null); if (!target) return;
      const r = target.getBoundingClientRect(), fb = (icon, title, fn) => h('button', { class: 'fhd-t', title, onmousedown: (e) => e.preventDefault(), onclick: () => { fn(); scheduleSave(); placeFloat(); } }, ic(icon));
      if (imgSel) floatEl = h('div', { class: 'fhd-float' }, ...[25, 50, 75, 100].map(p => h('button', { class: 'fhd-t', title: t('imgSize'), onmousedown: (e) => e.preventDefault(), onclick: () => { imgSel.style.width = p + '%'; scheduleSave(); placeFloat(); } }, p + '%')), fb('format_align_left', t('left'), () => { imgSel.style.display = ''; imgSel.style.margin = ''; }), fb('format_align_center', t('center'), () => { imgSel.style.display = 'block'; imgSel.style.margin = '0 auto'; }), fb('delete', t('imgDel'), () => { imgSel.remove(); imgSel = null; }));
      else {
        const cell = td, tr = cell.parentNode, idx = [...tr.children].indexOf(cell), tbl = target;
        floatEl = h('div', { class: 'fhd-float' },
          fb('arrow_downward', t('rowAdd'), () => { const nr = tr.cloneNode(true); nr.querySelectorAll('td,th').forEach(c => { c.innerHTML = '<br>'; }); tr.after(nr); }),
          fb('add', t('colAdd'), () => { tbl.querySelectorAll('tr').forEach(row => { const c = row.children[idx]; if (c) { const nc = c.cloneNode(false); nc.innerHTML = '<br>'; c.after(nc); } }); }),
          fb('remove', t('rowDel'), () => { if (tbl.querySelectorAll('tr').length > 1) tr.remove(); else tbl.remove(); }),
          fb('close', t('colDel'), () => { const rows = tbl.querySelectorAll('tr'); if (rows[0].children.length > 1) rows.forEach(row => row.children[idx] && row.children[idx].remove()); else tbl.remove(); }),
          fb('delete', t('tblDel'), () => tbl.remove()));
      }
      root.appendChild(floatEl);
      const fr = floatEl.getBoundingClientRect(); floatEl.style.left = Math.max(8, Math.min(innerWidth - fr.width - 8, r.left)) + 'px'; floatEl.style.top = (r.top > 120 ? r.top - fr.height - 6 : r.bottom + 6) + 'px';
    }
    function onKey(e) {
      const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
      if (c && k === 'k') { e.preventDefault(); addLink(); }
      else if (c && k === 'p') { e.preventDefault(); doPrint(); }
      else if (c && k === 'f') { e.preventDefault(); toggleFind(); }
      else if (c && k === 's') { e.preventDefault(); saveNow(); }
      else if (k === 'tab' && !c) { e.preventDefault(); const td = getSelection().anchorNode && (getSelection().anchorNode.nodeType === 3 ? getSelection().anchorNode.parentNode : getSelection().anchorNode).closest('td,th'); if (td) { const all = [...td.closest('table').querySelectorAll('td,th')], nx = all[all.indexOf(td) + (e.shiftKey ? -1 : 1)]; if (nx) { const r = document.createRange(); r.selectNodeContents(nx); r.collapse(true); getSelection().removeAllRanges(); getSelection().addRange(r); } } else if (getSelection().anchorNode && (getSelection().anchorNode.nodeType === 3 ? getSelection().anchorNode.parentNode : getSelection().anchorNode).closest('li')) document.execCommand(e.shiftKey ? 'outdent' : 'indent'); else document.execCommand('insertText', false, ' '); }
      else if (e.key === 'Escape') { closePops(); if (findBox) toggleFind(); }
    }
    // ---------- rechercher / remplacer ----------
    function toggleFind() {
      if (findBox) { findBox.remove(); findBox = null; page.focus(); return; }
      const fi = h('input', { placeholder: t('findPh'), 'data-fhd': 'findq' }), ri = h('input', { placeholder: t('replPh'), 'data-fhd': 'replq' }), info = h('div', { style: { fontSize: '12.5px', color: 'var(--fg2)', minHeight: '16px' } });
      const texts = () => { const w = document.createTreeWalker(page, NodeFilter.SHOW_TEXT); const out = []; let n; while ((n = w.nextNode())) out.push(n); return out; };
      const count = () => { const q = fi.value.toLowerCase(); if (!q) { info.textContent = ''; return 0; } const n = page.innerText.toLowerCase().split(q).length - 1; info.textContent = t('found', { n }); return n; };
      let at = 0;
      const next = () => { const q = fi.value.toLowerCase(); if (!q) return; const nodes = texts(); let hits = []; nodes.forEach(nd => { const s = nd.data.toLowerCase(); let i = s.indexOf(q); while (i >= 0) { hits.push([nd, i]); i = s.indexOf(q, i + q.length); } }); if (!hits.length) { count(); return; } at = at % hits.length; const [nd, i] = hits[at++]; const r = document.createRange(); r.setStart(nd, i); r.setEnd(nd, i + q.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); savedRange = r.cloneRange(); (nd.parentNode).scrollIntoView({ block: 'center', behavior: 'smooth' }); info.textContent = t('found', { n: hits.length }) + ' · ' + at + '/' + hits.length; };
      const repl = () => { const s = getSelection(), q = fi.value; if (s.rangeCount && s.toString().toLowerCase() === q.toLowerCase() && page.contains(s.anchorNode)) { document.execCommand('insertText', false, ri.value); scheduleSave(); } next(); };
      const all = () => { const q = fi.value; if (!q) return; let n = 0; const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); texts().forEach(nd => { const v = nd.data.replace(re, () => { n++; return ri.value; }); if (v !== nd.data) nd.data = v; }); info.textContent = t('replaced', { n }); scheduleSave(); counts(); };
      fi.addEventListener('input', () => { at = 0; count(); }); fi.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); next(); } if (e.key === 'Escape') toggleFind(); });
      findBox = h('div', { class: 'fhd-find' }, fi, ri, info, h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, h('button', { class: 'fhd-b', onclick: next }, t('next')), h('button', { class: 'fhd-b', onclick: repl }, t('replace')), h('button', { class: 'fhd-b pri', onclick: all }, t('replaceAll')), h('button', { class: 'fhd-b', onclick: toggleFind, title: t('close') }, ic('close'))));
      scroller.parentNode.appendChild(findBox); const sel = getSelection().toString(); if (sel && sel.length < 60) { fi.value = sel; count(); } fi.focus();
    }
    // ---------- saisie vocale ----------
    let voiceEl = null;
    function toggleVoice() {
      if (recog) { stopVoice(); return; }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { toast(t('voiceNo')); return; }
      recog = new SR(); recog.lang = opts.locale || ['fr-FR', 'en-GB', 'es-ES', 'de-DE'][LI]; recog.continuous = true; recog.interimResults = false;
      recog.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) { restoreSel(); const txt = e.results[i][0].transcript.trim(); document.execCommand('insertText', false, (txt.charAt(0).toUpperCase() + txt.slice(1)) + ' '); saveSel(); scheduleSave(); counts(); } };
      recog.onend = () => { if (recog) try { recog.start(); } catch (e) { stopVoice(); } };
      recog.onerror = () => stopVoice();
      try { recog.start(); } catch (e) { recog = null; toast(t('voiceNo')); return; }
      TB.voice.classList.add('on'); voiceEl = h('div', { class: 'fhd-voice' }, ic('mic'), t('voiceOn')); scroller.parentNode.appendChild(voiceEl);
    }
    function stopVoice() { if (recog) { const r = recog; recog = null; try { r.stop(); } catch (e) {} } if (voiceEl) { voiceEl.remove(); voiceEl = null; } if (TB.voice) TB.voice.classList.remove('on'); }

    // ---------- exports ----------
    const docTitle = () => (titleIn && titleIn.value.trim()) || t('untitled');
    const cleanHtml = () => { const c = page.cloneNode(true); c.querySelectorAll('img.sel').forEach(i => i.classList.remove('sel')); return c.innerHTML; };
    const PRINT_CSS = `@page{size:${'{SIZE}'};margin:2.54cm}body{margin:0;font:11pt/1.5 Arial,sans-serif;color:#1f1f1f}h1.fhd-tt{font-size:26pt;font-weight:400;margin:0 0 3pt}h2.fhd-st2{font-size:15pt;font-weight:400;color:#666;margin:0 0 16pt}h1{font-size:20pt;font-weight:400;margin:20pt 0 6pt}h2{font-size:16pt;font-weight:400;margin:18pt 0 6pt}h3{font-size:14pt;font-weight:400;color:#434343;margin:16pt 0 4pt}p{margin:0}blockquote{margin:0 0 0 40px}blockquote.fhd-q{border-left:3px solid #c8c8c8;padding-left:14px;color:#555;margin:6pt 0}ul,ol{margin:0;padding-left:36px}ul.fhd-check{list-style:none;padding-left:26px}ul.fhd-check>li:before{content:'☐ ';margin-left:-22px}ul.fhd-check>li.done:before{content:'☑ '}ul.fhd-check>li.done{text-decoration:line-through;color:#80868b}table{border-collapse:collapse;width:100%}td,th{border:1px solid #9aa0a6;padding:5pt 7pt;vertical-align:top}img{max-width:100%;height:auto}hr{border:0;border-top:1px solid #9aa0a6}.fhd-pb{page-break-after:always;break-after:page;height:0;border:0}a{color:#1155cc}`;
    function doPrint() {
      saveNow();
      const fr = h('iframe', { style: { position: 'fixed', right: 0, bottom: 0, width: 0, height: 0, border: 0 } }); document.body.appendChild(fr);
      const d = fr.contentDocument; d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(docTitle())}</title><style>${PRINT_CSS.replace('{SIZE}', page.classList.contains('land') ? 'A4 landscape' : 'A4')}</style></head><body>${cleanHtml()}</body></html>`); d.close();
      setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} setTimeout(() => fr.remove(), 1500); }, 300);
    }
    async function doGdoc() {
      saveNow();
      const html = `<html><body><style>${PRINT_CSS.replace('{SIZE}', 'A4')}</style>${inlineChecks(cleanHtml())}</body></html>`, txt = page.innerText;
      let ok = false;
      try { if (navigator.clipboard && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([txt], { type: 'text/plain' }) })]); ok = true; } } catch (e) {}
      if (!ok) { try { const sel = getSelection(), r = document.createRange(); r.selectNodeContents(page); sel.removeAllRanges(); sel.addRange(r); ok = document.execCommand('copy'); sel.removeAllRanges(); } catch (e) {} }
      if (!ok) { toast(t('copyFail')); return; }
      closePops(); const b = root.querySelector('[data-fhd="gdoc"]');
      const p = popAt(b, [h('div', { style: { maxWidth: '280px', marginBottom: '8px' } }, t('copied')), h('button', { class: 'fhd-b pri', style: { width: '100%' }, onclick: () => { closePops(); window.open('https://docs.new', '_blank', 'noopener'); } }, ic('open_in_new'), t('openGd'))]);
      p.style.left = Math.max(8, Math.min(innerWidth - 310, parseFloat(p.style.left))) + 'px';
    }
    const inlineChecks = (html) => html.replace(/<li class="done">/g, '<li class="done">☑ ').replace(/<ul class="fhd-check">([\s\S]*?)<\/ul>/g, (m, inner) => '<ul class="fhd-check">' + inner.replace(/<li>/g, '<li>☐ ') + '</ul>');
    function doDocx() {
      saveNow();
      try { const blob = buildDocx(page, page.classList.contains('land')); const a = h('a', { href: URL.createObjectURL(blob), download: docTitle().replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80) + '.docx' }); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
      catch (e) { console.error(e); toast('Word : ' + e.message); }
    }

    showList(); applyBg(); applyMotion();
    if (opts.openId) showEdit(opts.openId);
    return { destroy: () => { saveNow(); stopVoice(); closePops(); if (floatEl) floatEl.remove(); cleanup.forEach(f => f()); root.remove(); veil.remove(); opts.onMotion && opts.onMotion('on'); }, list: showList };
  }

  // =====================================================================
  //  Fichier Word (.docx) : du XML WordprocessingML dans une archive ZIP (méthode « stockée », sans compression)
  // =====================================================================
  const XE = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const hex6 = (c) => { if (!c) return null; c = String(c).trim(); let m = /^#([0-9a-f]{3})$/i.exec(c); if (m) return m[1].split('').map(x => x + x).join('').toUpperCase(); m = /^#([0-9a-f]{6})$/i.exec(c); if (m) return m[1].toUpperCase(); m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/i.exec(c); if (m) { if (m[4] != null && +m[4] === 0) return null; return [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase(); } return null; };
  const ptOf = (v) => { if (!v) return null; const m = /([\d.]+)(pt|px)/.exec(v); if (!m) return null; return m[2] === 'pt' ? +m[1] : +m[1] * 0.75; };
  function buildDocx(page, land) {
    const rels = [], media = [];
    let relN = 3, imgN = 0, drawN = 0;
    const relAdd = (type, target, ext) => { const id = 'rId' + (++relN); rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${XE(target)}"${ext ? ' TargetMode="External"' : ''}/>`); return id; };
    const runs = (node, fmt) => {
      let out = '';
      node.childNodes.forEach(n => {
        if (n.nodeType === 3) { if (!n.data) return; out += run(n.data, fmt); return; }
        if (n.nodeType !== 1) return;
        const tg = n.tagName, st = n.style, f = { ...fmt };
        if (tg === 'BR') { out += '<w:r><w:br/></w:r>'; return; }
        if (tg === 'IMG') { out += image(n); return; }
        if (n.classList && n.classList.contains('fhd-pb')) { out += '<w:r><w:br w:type="page"/></w:r>'; return; }
        if (/^(B|STRONG)$/.test(tg) || /bold|[6-9]00/.test(st.fontWeight)) f.b = true;
        if (/^(I|EM)$/.test(tg) || st.fontStyle === 'italic') f.i = true;
        if (tg === 'U' || /underline/.test(st.textDecoration || st.textDecorationLine)) f.u = true;
        if (/^(S|STRIKE|DEL)$/.test(tg) || /line-through/.test(st.textDecoration || st.textDecorationLine)) f.s = true;
        if (tg === 'SUP') f.va = 'superscript'; if (tg === 'SUB') f.va = 'subscript';
        if (tg === 'FONT' && n.getAttribute('color')) f.color = hex6(n.getAttribute('color'));
        if (tg === 'FONT' && n.getAttribute('face')) f.font = n.getAttribute('face');
        if (st.color) f.color = hex6(st.color) || f.color;
        if (st.backgroundColor) f.hl = hex6(st.backgroundColor) || f.hl;
        if (st.fontSize) f.sz = ptOf(st.fontSize) || f.sz;
        if (st.fontFamily) f.font = st.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        if (tg === 'A' && n.getAttribute('href')) { const id = relAdd('hyperlink', n.getAttribute('href'), true); out += `<w:hyperlink r:id="${id}">${runs(n, { ...f, link: true })}</w:hyperlink>`; return; }
        out += runs(n, f);
      });
      return out;
    };
    const rPr = (f) => { let s = ''; if (f.font) s += `<w:rFonts w:ascii="${XE(f.font)}" w:hAnsi="${XE(f.font)}" w:cs="${XE(f.font)}"/>`; if (f.b) s += '<w:b/>'; if (f.i) s += '<w:i/>'; if (f.s) s += '<w:strike/>'; if (f.link) s += '<w:color w:val="1155CC"/>'; else if (f.color) s += `<w:color w:val="${f.color}"/>`; if (f.sz) s += `<w:sz w:val="${Math.round(f.sz * 2)}"/><w:szCs w:val="${Math.round(f.sz * 2)}"/>`; if (f.hl) s += `<w:shd w:val="clear" w:color="auto" w:fill="${f.hl}"/>`; if (f.u || f.link) s += '<w:u w:val="single"/>'; if (f.va) s += `<w:vertAlign w:val="${f.va}"/>`; return s ? `<w:rPr>${s}</w:rPr>` : ''; };
    const run = (txt, f) => txt.split(/( )/).map(p => (p === ' ' ? '<w:r><w:tab/></w:r>' : p ? `<w:r>${rPr(f)}<w:t xml:space="preserve">${XE(p.replace(/ /g, ' '))}</w:t></w:r>` : '')).join('');
    const image = (img) => {
      const m = /^data:image\/(png|jpe?g|gif|webp);base64,(.+)$/.exec(img.getAttribute('src') || ''); if (!m) return '';
      const ext = m[1] === 'jpeg' || m[1] === 'jpg' ? 'jpeg' : m[1] === 'png' ? 'png' : null; if (!ext) return '';
      const name = `image${++imgN}.${ext}`; media.push({ name: 'word/media/' + name, data: b64(m[2]) }); const id = relAdd('image', 'media/' + name);
      const wpx = img.getBoundingClientRect().width / (parseFloat(getComputedStyle(page).zoom) || 1) || img.naturalWidth || 300, ratio = (img.naturalHeight || 1) / (img.naturalWidth || 1);
      const cx = Math.round(Math.min(wpx, 624) * 9525), cy = Math.round(cx * ratio), dn = ++drawN;
      return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${dn}" name="Image ${dn}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${dn}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    };
    const pPr = (el, extra) => {
      let s = extra || ''; const st = el.style || {}, al = st.textAlign || (el.getAttribute && el.getAttribute('align'));
      if (/center/.test(al)) s += '<w:jc w:val="center"/>'; else if (/right/.test(al)) s += '<w:jc w:val="right"/>'; else if (/justify/.test(al)) s += '<w:jc w:val="both"/>';
      if (st.lineHeight && !isNaN(+st.lineHeight)) s += `<w:spacing w:line="${Math.round(+st.lineHeight * 240)}" w:lineRule="auto"/>`;
      return s ? `<w:pPr>${s}</w:pPr>` : '';
    };
    const para = (el, style, extra, fmt) => `<w:p>${pPr(el, (style ? `<w:pStyle w:val="${style}"/>` : '') + (extra || ''))}${runs(el, fmt || {})}</w:p>`;
    let indentLevel = 0;
    const blocks = (node, list) => {
      let out = '', inline = null;
      const flush = () => { if (inline) { out += `<w:p>${pPr(node)}${runs(inline, {})}</w:p>`; inline = null; } };
      node.childNodes.forEach(n => {
        if (n.nodeType === 3 || (n.nodeType === 1 && !/^(P|DIV|H1|H2|H3|H4|H5|H6|UL|OL|LI|TABLE|BLOCKQUOTE|HR|PRE)$/.test(n.tagName))) {
          if (n.nodeType === 1 && n.classList.contains('fhd-pb')) { flush(); out += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'; return; }
          if (n.nodeType === 3 && !n.data.trim() && !inline) return;
          if (!inline) inline = document.createElement('span'); inline.appendChild(n.cloneNode(true)); return;
        }
        flush(); const tg = n.tagName;
        if (tg === 'P' || tg === 'DIV' || tg === 'PRE') out += /(P|DIV|H\d|UL|OL|TABLE)/.test([...n.children].map(c => c.tagName).join(' ')) && n.querySelector('p,div,h1,h2,h3,ul,ol,table') ? blocks(n, list) : para(n, null, indentLevel ? `<w:ind w:left="${indentLevel * 720}"/>` : '');
        else if (/^H[1-6]$/.test(tg)) out += para(n, n.classList.contains('fhd-tt') ? 'Title' : n.classList.contains('fhd-st2') ? 'Subtitle' : 'Heading' + Math.min(3, +tg[1]));
        else if (tg === 'BLOCKQUOTE') { if (n.classList.contains('fhd-q')) out += para(n, 'Quote'); else { indentLevel++; out += n.querySelector('p,div,h1,h2,h3,ul,ol,table') ? blocks(n, list) : para(n, null, `<w:ind w:left="${indentLevel * 720}"/>`); indentLevel--; } }
        else if (tg === 'HR') out += '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="9AA0A6"/></w:pBdr></w:pPr></w:p>';
        else if (tg === 'UL' || tg === 'OL') { const lv = list ? list.lv + 1 : 0, chk = n.classList.contains('fhd-check'); out += [...n.children].map(li => listItem(li, { lv, num: tg === 'OL' ? 2 : 1, chk })).join(''); }
        else if (tg === 'LI') out += listItem(n, list || { lv: 0, num: 1 });
        else if (tg === 'TABLE') out += table(n);
      });
      flush(); return out;
    };
    const listItem = (li, L) => {
      const sub = [...li.children].filter(c => c.tagName === 'UL' || c.tagName === 'OL'), own = li.cloneNode(true); own.querySelectorAll(':scope > ul, :scope > ol').forEach(x => x.remove());
      let p;
      if (L.chk) { const mark = li.classList.contains('done') ? '☑ ' : '☐ '; own.insertBefore(document.createTextNode(mark), own.firstChild); p = `<w:p>${pPr(li, `<w:ind w:left="${360 + L.lv * 360}"/>`)}${runs(own, li.classList.contains('done') ? { s: true, color: '80868B' } : {})}</w:p>`; }
      else p = `<w:p>${pPr(li, `<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="${Math.min(8, L.lv)}"/><w:numId w:val="${L.num}"/></w:numPr>`)}${runs(own, {})}</w:p>`;
      return p + sub.map(u => [...u.children].map(c => listItem(c, { lv: L.lv + 1, num: u.tagName === 'OL' ? 2 : 1, chk: u.classList.contains('fhd-check') })).join('')).join('');
    };
    const table = (tbl) => {
      const rows = [...tbl.querySelectorAll(':scope > tbody > tr, :scope > tr, :scope > thead > tr')], cols = Math.max(1, ...rows.map(r => r.children.length)), w = Math.round(9026 / cols);
      return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="9AA0A6"/>`).join('')}</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${'<w:gridCol w:w="' + w + '"/>'.repeat(cols)}</w:tblGrid>`
        + rows.map(r => `<w:tr>${[...r.children].map(c => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${hex6(c.style.backgroundColor) ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex6(c.style.backgroundColor)}"/>` : ''}</w:tcPr>${blocks(c) || '<w:p/>'}</w:tc>`).join('')}</w:tr>`).join('') + '</w:tbl><w:p/>';
    };
    const pg = land ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' : '<w:pgSz w:w="11906" w:h="16838"/>';
    const bodyXml = blocks(page) || '<w:p/>';
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${bodyXml}<w:sectPr>${pg}<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const sty = (id, name, rp, pp, basedOn) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>${basedOn ? `<w:basedOn w:val="${basedOn}"/>` : ''}<w:qFormat/>${pp ? `<w:pPr>${pp}</w:pPr>` : ''}${rp ? `<w:rPr>${rp}</w:rPr>` : ''}</w:style>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
      + `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
      + sty('Title', 'Title', '<w:sz w:val="52"/>', '<w:spacing w:after="60"/>', 'Normal') + sty('Subtitle', 'Subtitle', '<w:color w:val="666666"/><w:sz w:val="30"/>', '<w:spacing w:after="320"/>', 'Normal')
      + sty('Heading1', 'heading 1', '<w:sz w:val="40"/>', '<w:keepNext/><w:spacing w:before="400" w:after="120"/><w:outlineLvl w:val="0"/>', 'Normal') + sty('Heading2', 'heading 2', '<w:sz w:val="32"/>', '<w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="1"/>', 'Normal') + sty('Heading3', 'heading 3', '<w:color w:val="434343"/><w:sz w:val="28"/>', '<w:keepNext/><w:spacing w:before="320" w:after="80"/><w:outlineLvl w:val="2"/>', 'Normal')
      + sty('Quote', 'Quote', '<w:color w:val="555555"/>', '<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="C8C8C8"/></w:pBdr><w:ind w:left="240"/><w:spacing w:before="120" w:after="120"/>', 'Normal') + sty('ListParagraph', 'List Paragraph', '', '<w:ind w:left="720"/>', 'Normal') + '</w:styles>';
    const lvl = (i, fmt, txt, font) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${txt}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 + i * 360}" w:hanging="360"/></w:pPr>${font ? `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:hint="default"/></w:rPr>` : ''}</w:lvl>`;
    const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${Array.from({ length: 9 }, (_, i) => lvl(i, 'bullet', ['•', '◦', '▪'][i % 3], 'Arial')).join('')}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>${Array.from({ length: 9 }, (_, i) => lvl(i, ['decimal', 'lowerLetter', 'lowerRoman'][i % 3], `%${i + 1}.`)).join('')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`;
    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>${rels.join('')}</Relationships>`;
    const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>`;
    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
    const enc = new TextEncoder();
    return zip([{ name: '[Content_Types].xml', data: enc.encode(types) }, { name: '_rels/.rels', data: enc.encode(rootRels) }, { name: 'word/document.xml', data: enc.encode(doc) }, { name: 'word/styles.xml', data: enc.encode(styles) }, { name: 'word/numbering.xml', data: enc.encode(numbering) }, { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) }, ...media], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  }
  const b64 = (s) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files, type) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const d = new Date(), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    files.forEach(f => {
      const name = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, tm, true); lh.setUint16(12, dt, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, f.data);
      const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, tm, true); ch.setUint16(14, dt, true); ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + sz;
    });
    const cSize = central.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cSize, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type });
  }

  window.FHDocs = { open, icons: ICONS, count: () => metaAll().length, _buildDocx: buildDocx };
})();
