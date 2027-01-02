/*
 * Dorayaki, « Signaler un bug » : recoit le message envoye par l'appli et le transmet par mail au proprietaire du script.
 * A coller dans un projet Google Apps Script (marche a suivre : outils/signalement/README.md).
 * Ce fichier est public : aucune adresse, aucune cle. Le mail part vers le compte Google qui heberge le script.
 */
var BASE = 'https://bouffe-frigo-default-rtdb.europe-west1.firebasedatabase.app';
var PAR_COMPTE = 10;              // signalements par compte et par jour
var PAR_JOUR = 60;                // tous comptes confondus (Google en permet 100)
var CAPTURES_MAX = 3;
var CAPTURE_OCTETS = 3000000;
var TEXTE_MAX = 4000;
var RAPPORT_MAX = 12000;

/* A lancer une fois dans l'editeur : demande les autorisations, verifie tout et envoie un mail d'essai. */
function essai() {
  var moi = Session.getEffectiveUser().getEmail();
  PropertiesService.getScriptProperties().setProperty('dest', moi);
  var code = UrlFetchApp.fetch(BASE + '/users/essai/state/rev.json', {muteHttpExceptions: true}).getResponseCode();
  var base = code === 401 ? 'Firebase repond et refuse bien un inconnu.' : 'Attention, reponse inattendue de Firebase : ' + code;
  MailApp.sendEmail({to: moi, name: 'Dorayaki', subject: 'Dorayaki : le script est en place',
    body: 'Si tu lis ce mail, les signalements de bug arriveront ici.\n\n' + base});
  Logger.log('Mail d\'essai envoye. ' + base);
}

/* Le lien ouvert dans un navigateur. */
function doGet() {
  return ContentService.createTextOutput('Dorayaki : le script de signalement est en ligne.');
}

function doPost(e) {
  try { return rep_(recevoir_(JSON.parse(e.postData.contents))); }
  catch (err) { console.error(err); return rep_('erreur'); }
}

function rep_(code) {
  return ContentService.createTextOutput(JSON.stringify(code === 'ok' ? {ok: true} : {ok: false, code: code}))
    .setMimeType(ContentService.MimeType.JSON);
}

function recevoir_(d) {
  if (!d || typeof d !== 'object') return 'erreur';
  var texte = propre_(d.texte, TEXTE_MAX), id = String(d.id || '');
  if (!texte) return 'vide';
  if (!/^s[a-z0-9]{6,40}$/.test(id)) return 'erreur';
  var qui = compte_(d.jeton);
  if (typeof qui === 'string') return qui;

  var joints = [], l = Array.isArray(d.captures) ? d.captures.slice(0, CAPTURES_MAX) : [];
  for (var i = 0; i < l.length; i++) {
    if (typeof l[i] !== 'string' || l[i].length > CAPTURE_OCTETS * 4 / 3 + 4) continue;
    try {
      var o = Utilities.base64Decode(l[i]);
      if ((o[0] & 255) === 0xFF && (o[1] & 255) === 0xD8) joints.push(Utilities.newBlob(o, 'image/jpeg', 'capture-' + (i + 1) + '.jpg'));
    } catch (err) { /* capture abimee : le message part sans elle */ }
  }

  var verrou = LockService.getScriptLock();
  if (!verrou.tryLock(20000)) return 'erreur';
  try {
    /* deja recu (la reponse s'etait perdue en route) : on ne renvoie pas le meme mail */
    var props = PropertiesService.getScriptProperties(), c = compteur_(props), cle = qui.uid.slice(0, 8) + id, vus = [];
    try { vus = JSON.parse(props.getProperty('vus') || '[]'); } catch (err) { vus = []; }
    if (vus.indexOf(cle) >= 0) return 'ok';
    if ((c.n[qui.uid] || 0) >= PAR_COMPTE) return 'trop';
    if (c.total >= PAR_JOUR || MailApp.getRemainingDailyQuota() < 1) return 'plein';

    var nom = ligne_(d.prenom, 40) || 'un compte', vrai = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(qui.email) && !/\.invalid$/i.test(qui.email);
    var m = {
      to: props.getProperty('dest') || Session.getEffectiveUser().getEmail(),
      name: 'Dorayaki',
      subject: ('Bug signalé par ' + nom + ' : ' + ligne_(texte, 70)),
      body: texte + '\n\n────────\nDe : ' + nom + (vrai ? ' (' + qui.email + (qui.verifie ? '' : ', adresse non vérifiée') + ')' : ' (compte sans adresse e-mail)')
        + '\nCaptures : ' + joints.length + (vrai ? '\nRéponds à ce mail pour lui écrire.' : '')
        + '\n\n' + propre_(d.rapport, RAPPORT_MAX)
    };
    if (joints.length) m.attachments = joints;
    if (vrai) m.replyTo = qui.email;
    MailApp.sendEmail(m);
    props.setProperty('vus', JSON.stringify(vus.concat([cle]).slice(-100)));   /* les 100 derniers : un renvoi peut arriver des jours apres */
    c.n[qui.uid] = (c.n[qui.uid] || 0) + 1; c.total++;
    props.setProperty('compteur', JSON.stringify(c));
    return 'ok';
  } finally { verrou.releaseLock(); }
}

/* Le jeton vient-il vraiment d'un compte Dorayaki ? On demande a Firebase de lire une donnee que seul ce compte peut lire :
   il verifie la signature, l'expiration et le compte. L'adresse est celle du jeton, pas celle que l'appli annoncerait. */
function compte_(jeton) {
  jeton = String(jeton || '');
  if (jeton.length > 4000 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(jeton)) return 'session';
  var p;
  try {
    var b = jeton.split('.')[1]; while (b.length % 4) b += '=';
    p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(b)).getDataAsString('UTF-8'));
  } catch (err) { return 'session'; }
  var uid = String((p && (p.user_id || p.sub)) || '');
  if (!/^[A-Za-z0-9]{6,128}$/.test(uid)) return 'session';
  var code;
  try { code = UrlFetchApp.fetch(BASE + '/users/' + uid + '/state/rev.json?auth=' + jeton, {muteHttpExceptions: true}).getResponseCode(); }
  catch (err) { return 'erreur'; }
  if (code === 200) return {uid: uid, email: String(p.email || ''), verifie: p.email_verified === true};
  return code === 401 || code === 403 ? 'session' : 'erreur';
}

/* Combien aujourd'hui : repart de zero chaque jour. */
function compteur_(props) {
  var j = Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd'), c = null;
  try { c = JSON.parse(props.getProperty('compteur') || 'null'); } catch (err) { c = null; }
  return c && c.j === j && c.n ? c : {j: j, n: {}, total: 0};
}

function propre_(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, max).trim(); }
function ligne_(s, max) { s = propre_(s, 4000).replace(/\s+/g, ' '); return s.length > max ? s.slice(0, max - 1) + '…' : s; }
