// « Signaler un bug » (02/01/2027, idee de Liam) : la fenetre de l'appli, la file d'attente hors ligne, et le script Google
// (outils/signalement/Code.gs) joue ici avec de faux services Google.
const {sb,docEl}=require('./sb.js');const vm=require('vm'),fs=require('fs'),path=require('path');const X=c=>vm.runInContext(c,sb);
let ok_=0,ko=0;const t=async(n,f)=>{try{await f();ok_++;console.log('  ok  '+n);}catch(e){ko++;console.log('  KO  '+n+' -> '+(e&&e.message));}};
const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error((m||'')+' attendu '+JSON.stringify(b)+' obtenu '+JSON.stringify(a));},ok=(c,m)=>{if(!c)throw new Error(m||'faux');};
const html=fs.readFileSync('index.html','utf8'),GS=fs.readFileSync([ 'outils/signalement/Code.gs','../outils/signalement/Code.gs'].find(p=>fs.existsSync(p))||process.env.GS,'utf8');
const mem={};sb.localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}};   /* celui du bac a sable ne garde rien */
const S=sb.S,LIEN='https://script.google.com/macros/s/AK_a-1/exec',ls=sb.localStorage;
// ---------- le script Google ----------
const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),jeton=(uid,mail)=>'eyJhbGciOiJSUzI1NiJ9.'+b64u({user_id:uid,email:mail})+'.signature';
const JPG=Buffer.from([0xFF,0xD8,0xFF,0xE0,1,2,3]).toString('base64');
function google(o){
  o=Object.assign({http:200,reste:90,jour:'2027-01-12'},o);const g={mails:[],urls:[],cache:{},props:{dest:'liam@exemple.fr'},o,verrous:0};
  const c=vm.createContext({console:{error(){},log(){}},
    UrlFetchApp:{fetch:(u,p)=>{g.urls.push(u);if(!p||!p.muteHttpExceptions)throw new Error('leverait');if(o.http===0)throw new Error('dns');return{getResponseCode:()=>o.http};}},
    MailApp:{sendEmail:m=>{if(o.casse)throw new Error('mail');g.mails.push(m);},getRemainingDailyQuota:()=>o.reste},Session:{getEffectiveUser:()=>({getEmail:()=>'moi@exemple.fr'})},Logger:{log(){}},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>k in g.props?g.props[k]:null,setProperty:(k,v)=>{g.props[k]=v;}})},CacheService:{getScriptCache:()=>({get:k=>g.cache[k]||null,put:(k,v)=>{g.cache[k]=v;}})},
    LockService:{getScriptLock:()=>({tryLock:()=>{g.verrous++;return true;},releaseLock:()=>{g.verrous--;}})},
    Utilities:{base64Decode:s=>{if(/[^A-Za-z0-9+/=]/.test(s))throw new Error('b64');return[...new Int8Array(Buffer.from(s,'base64'))];},base64DecodeWebSafe:s=>{if(s.length%4)throw new Error('bourrage');return[...new Int8Array(Buffer.from(s,'base64url'))];},
      newBlob:(x,ty,n)=>({ty,n,getDataAsString:()=>Buffer.from(x).toString('utf8')}),formatDate:()=>o.jour},
    ContentService:{createTextOutput:x=>({x,setMimeType(){return this;}}),MimeType:{JSON:1}}});
  vm.runInContext(GS,c);g.post=d=>JSON.parse(c.doPost({postData:{contents:typeof d==='string'?d:JSON.stringify(d)}}).x);g.c=c;return g;
}
const colis=o=>Object.assign({jeton:jeton('abcDEF123','alex@exemple.fr'),id:'sabc12345',texte:'La fenêtre passe sous le clavier',captures:[JPG],rapport:'Build : x',prenom:'Alex'},o||{});
// ---------- l'appli ----------
const dispo=(l,tous)=>{sb.__l=l;sb.__t=tous;X('SIGNAL_URL=__l;SIGNAL_TOUS=__t');};
let recus=[],rep=()=>({ok:true});
const fenetre=()=>String((docEl('signal-overlay')||{}).innerHTML||'');
(async()=>{
  const fetch0=sb.fetch;
  console.log('\n=== CXXXII. Signaler un bug ===');
  ls.setItem('dz_auth',JSON.stringify({uid:'u1',rtok:'r',login:'alex@exemple.fr'}));
  X("_loaded=true;ACTIVE_PROFILE='users/u1'");S.catalogue='autre';S.profil=Object.assign(S.profil||{},{prenom:'Alex'});S.mainTab='accueil';
  X("fbAuthToken=async function(){return 'j.e.t';}");
  const toasts=[];sb.__toast=(a,b)=>toasts.push(a);X('_infoToast=function(a,b){__toast(a,b);}');
  const reseau=()=>{recus=[];sb.fetch=async(u,o)=>{if(!/script\.google\.com/.test(u))return fetch0?fetch0(u,o):{ok:true,json:async()=>null};recus.push({u,o,d:JSON.parse(o.body)});const r=await rep(recus.length);return{ok:r.http?r.http<400:true,json:async()=>r};};};
  const neuf=()=>{X("_sig={texte:'',captures:[],contexte:'',etat:'',note:'',id:''};_sigEnvoi=false");ls.removeItem('users/u1_signal');toasts.length=0;docEl('signal-overlay').style.display='none';reseau();dispo(LIEN,true);};
  const ecrire=x=>{sb.__v={value:x};X('ouvrirSignal();_sigTexte(__v)');docEl('signal-overlay').style.display='flex';};

  await t('*** sans lien, ou avant l\'ouverture a tous : aucun bouton, aucune fenetre, sauf sur mon compte ***',()=>{
    neuf();dispo('',true);X('_majSignalReglages()');eq([X('_signalDispo()'),docEl('set-signal').innerHTML],[false,'']);X('ouvrirSignal()');eq(X('_sig.id'),'','rien ne s\'ouvre');
    dispo(LIEN,false);eq(X('_signalDispo()'),false,'autre compte');S.catalogue='liam';eq(X('_signalDispo()'),true,'mon compte');S.catalogue='autre';
    dispo('https://exemple.fr/macros/s/x/exec',true);eq(X('_signalDispo()'),false,'adresse etrangere');dispo(LIEN,true);X('_majSignalReglages()');ok(/Signaler un bug/.test(docEl('set-signal').innerHTML));
  });
  await t('le lien livre dans l\'appli est un vrai lien de script (ou vide)',()=>{
    const l=html.match(/^var SIGNAL_URL='([^']*)';$/m);ok(l);if(!l[1])return;neuf();dispo(l[1],true);eq(X('_signalDispo()'),true,l[1]);
    ok(/^var SIGNAL_TOUS=true;$/m.test(html),'ouvert a tous depuis le 02/01/2027');
  });
  await t('*** envoi : message, captures, rapport et jeton partent ; le fil le confirme ***',async()=>{
    neuf();rep=()=>({ok:true});ecrire('Ça plante &lt;b&gt;');X("_sig.captures=['QUJD']");await X('envoyerSignal()');
    eq(recus.length,1);const r=recus[0];eq([r.u,r.o.method,r.o.credentials,r.o.headers['Content-Type']],[LIEN,'POST','omit','text/plain;charset=utf-8']);
    eq([r.d.texte,r.d.captures,r.d.prenom,r.d.jeton],['Ça plante &lt;b&gt;',['QUJD'],'Alex','j.e.t']);ok(/Build : /.test(r.d.rapport)&&/Écran : .*onglet Jour/.test(r.d.rapport),r.d.rapport);ok(/^s[a-z0-9]{6,40}$/.test(r.d.id),r.d.id);
    ok(/C’est envoyé, merci/.test(fenetre())&&/à l’adresse de ton compte/.test(fenetre())&&/Ça plante &amp;lt;b/.test(fenetre()));eq(ls.getItem('users/u1_signal'),null);
    const id=r.d.id;X('ouvrirSignal()');ok(X('_sig.id')!==id&&X('_sig.texte')==='','le suivant repart de zero');
  });
  await t('message vide : rien ne part ; un « < » ne casse pas la fenetre ; double appui = un envoi',async()=>{
    neuf();X('ouvrirSignal()');await X('envoyerSignal()');eq(recus.length,0);ok(/Écris au moins une phrase/.test(fenetre()));
    ecrire('a <img src=x onerror=1> & "b" </textarea>');X('_rendreSignal()');ok(!/<img src=x|onerror=1>/.test(fenetre()),'balise');
    let lache;rep=()=>new Promise(r=>lache=r);const a=X('envoyerSignal()');await X('envoyerSignal()');for(let i=0;i<5;i++)await null;ok(/Envoi…/.test(fenetre())&&/disabled/.test(fenetre()));lache({ok:true});await a;eq(recus.length,1);
  });
  await t('*** pas de reseau : garde sur le telephone, renvoye tout seul avec le meme identifiant ***',async()=>{
    neuf();rep=()=>{throw new Error('Load failed');};ecrire('Hors ligne');X("_sig.captures=['QUJD']");await X('envoyerSignal()');
    ok(/Je le garde au chaud/.test(fenetre())&&/partira tout seul/.test(fenetre()));const f=JSON.parse(ls.getItem('users/u1_signal'));eq([f.length,f[0].texte,f[0].captures.length],[1,'Hors ligne',1]);ok(!/j\.e\.t/.test(JSON.stringify(f)),'aucun jeton garde');
    X('_majSignalReglages()');ok(/Un signalement attend d’être envoyé/.test(docEl('set-signal').innerHTML));await X('_sigRenvoyer()');eq(JSON.parse(ls.getItem('users/u1_signal')).length,1,'toujours pas de reseau');eq(toasts,[]);
    rep=()=>({ok:true});await X('_sigRenvoyer()');eq(ls.getItem('users/u1_signal'),null);eq(toasts,['Signalement envoyé']);eq(new Set(recus.map(r=>r.d.id)).size,1,'identifiant');await X('_sigRenvoyer()');eq(recus.length,3,'plus rien a envoyer');
  });
  await t('*** un signalement refuse ne bloque pas les suivants ; telephone plein : ses captures cedent la place aux repas ***',async()=>{
    neuf();rep=()=>{throw new Error('x');};for(const k of ['premier','second']){ecrire(k);X("_sig.captures=['QUJD']");await X('envoyerSignal()');}
    rep=()=>{return recus[recus.length-1].d.texte==='premier'?{ok:false,code:'erreur'}:{ok:true};};await X('_sigRenvoyer()');eq(JSON.parse(ls.getItem('users/u1_signal')).map(o=>o.texte),['premier']);
    const s0=ls.setItem;let plein=true;ls.setItem=function(k,v){if(/_st$/.test(k)&&plein&&/QUJD/.test(ls.getItem('users/u1_signal')||''))throw new Error('Quota');return s0.call(ls,k,v);};
    try{eq(X("_ecrireIci('{}')"),true);}finally{ls.setItem=s0;}const o=JSON.parse(ls.getItem('users/u1_signal'))[0];eq([o.captures,ls.getItem('users/u1_st')],[[],'{}']);ok(/^premier\n\(captures retirées/.test(o.texte));ls.removeItem('users/u1_st');
  });
  await t('capture en preparation : « Envoyer » attend, elle part avec ; image illisible ou en trop : dit',async()=>{
    neuf();rep=()=>({ok:true});let pret;sb.__p=()=>new Promise(r=>pret=r);X('_photoRepasVersB64=function(f,m){globalThis.__max=m;return f===1?Promise.reject(new Error("x")):__p();}');
    ecrire('avec capture');const a=(sb.__i={files:[2]},X('sigCaptures(__i)'));ok(/Je prépare tes captures/.test(fenetre())&&/disabled/.test(fenetre()));await X('envoyerSignal()');eq(recus.length,0);
    pret({b64:'QUJD'});await a;eq(X('globalThis.__max'),1600);await X('envoyerSignal()');eq([recus.length,recus[0].d.captures],[1,['QUJD']]);
    neuf();ecrire('z');sb.__i={files:[1]};await X('sigCaptures(__i)');ok(/illisible/.test(fenetre()));X("_sig.captures=['QQ==','QQ==','QQ==']");sb.__i={files:[2]};await X('sigCaptures(__i)');ok(/3 captures au plus/.test(fenetre()));eq(X('_sig.captures.length'),3);
  });
  await t('file pleine ou telephone plein : le message reste dans la fenetre, et on le dit',async()=>{
    neuf();rep=()=>{throw new Error('x');};for(const k of ['un','deux','trois']){ecrire(k);await X('envoyerSignal()');}eq(JSON.parse(ls.getItem('users/u1_signal')).length,3);
    ecrire('quatre');await X('envoyerSignal()');eq(JSON.parse(ls.getItem('users/u1_signal')).length,3);ok(/attendent déjà/.test(fenetre())&&/quatre/.test(fenetre()));X('ouvrirSignal()');eq(X('_sig.texte'),'quatre');
    neuf();const s0=ls.setItem;ls.setItem=function(k,v){if(/_signal$/.test(k))throw new Error('Quota');return s0.call(ls,k,v);};try{ecrire('gros');await X('envoyerSignal()');}finally{ls.setItem=s0;}ok(/plus de place/.test(fenetre())&&/gros/.test(fenetre()));
  });
  await t('limite du jour : dit, pas garde ; jeton refuse : un neuf, une seule fois ; boite pleine : garde',async()=>{
    neuf();rep=()=>({ok:false,code:'trop'});ecrire('a');await X('envoyerSignal()');ok(/Réessaie demain/.test(fenetre()));eq(ls.getItem('users/u1_signal'),null);
    neuf();rep=n=>n===1?{ok:false,code:'session'}:{ok:true};X('_fbTok="vieux"');ecrire('b');await X('envoyerSignal()');eq([recus.length,X('_sig.etat'),X('_fbTok')],[2,'fait',null]);
    neuf();rep=()=>({ok:false,code:'session'});ecrire('c');await X('envoyerSignal()');eq([recus.length,JSON.parse(ls.getItem('users/u1_signal')).length],[2,1]);
    neuf();rep=()=>({ok:false,code:'plein'});ecrire('d');await X('envoyerSignal()');ok(/boîte de Liam ne répond pas/.test(fenetre()));
  });
  await t('retour dans l\'appli : nouvel essai, au plus toutes les 5 minutes',()=>{
    const l=html.match(/document\.addEventListener\('visibilitychange',function\(\)\{if\(!document\.hidden&&_loaded&&Date\.now\(\)-_sigDer>300000\)_sigRenvoyer\(\);\}\);/);ok(l);ok(/_sigEnvoi=true;_sigDer=Date\.now\(\)/.test(html));
  });
  await t('fenetre fermee pendant l\'envoi : un mot en bas de l\'ecran ; fermer ne perd pas le texte',async()=>{
    neuf();let lache;rep=()=>new Promise(r=>lache=r);ecrire('e');const a=X('envoyerSignal()');for(let i=0;i<5;i++)await null;docEl('signal-overlay').style.display='none';lache({ok:true});await a;eq(toasts,['Signalement envoyé']);eq(docEl('signal-overlay').style.display,'none','ne se rouvre pas');
    neuf();docEl('signal-overlay').dataset.touche='1';ecrire('brouillon');eq(docEl('signal-overlay').dataset.touche,'','aucune question a la fermeture');X("_fermerFeuille('signal');ouvrirSignal()");ok(/brouillon/.test(fenetre()));
  });
  await t('compte sans adresse e-mail : on propose de laisser un contact ; deconnexion : la file part avec',()=>{
    neuf();ls.setItem('dz_auth',JSON.stringify({uid:'u1',rtok:'r',login:'alex'}));X('ouvrirSignal()');ok(/pas d’adresse e-mail/.test(fenetre()));ls.setItem('dz_auth',JSON.stringify({uid:'u1',rtok:'r',login:'alex@exemple.fr'}));
    ls.setItem('users/u1_signal','[]');X("_effacerDonneesLocales('u1')");eq(ls.getItem('users/u1_signal'),null);
  });
  await t('*** se deconnecter avec un signalement en attente : il part d\'abord, sinon on previent ***',async()=>{
    const q=[];sb.__q=q;const avant=X('_confirmer');X("_confirmer=function(m){__q.push(m.split('\\n')[0]);return Promise.resolve(!/signalement/.test(m));};var __deco=0;_deconnecter=function(){__deco++;};saveState=async function(){};_modifsLocalesEnAttente=function(){return false;};_nonEnvoye=false;_burnAtt={};_photosAtt={}");
    neuf();rep=()=>{throw new Error('x');};ecrire('a');await X('envoyerSignal()');await X('deconnexion()');eq([X('__deco'),q[1]],[0,"Un signalement de bug n'est pas encore parti"]);
    rep=()=>({ok:true});await X('deconnexion()');eq([X('__deco'),q.length],[1,3],'parti avant : aucune question');sb.__avant=avant;X('_confirmer=__avant');
  });
  await t('erreurs : « Signaler à Liam » quand le cloud refuse ou qu\'une reponse d\'IA est illisible, pas pour un quota ou le reseau',()=>{
    neuf();const mots=[];const c0=sb.confirm;X("_confirmer=function(m,o){__mots.push(o.ok);return Promise.resolve(false);}".replace('__mots','(globalThis.__m=globalThis.__m||[])'));
    X("_lastSyncErr='Lecture — HTTP 401';showSyncErr()");eq(X('globalThis.__m'),['Signaler à Liam']);X("_lastSyncErr='Lecture — AbortError';showSyncErr()");eq(X('globalThis.__m.length'),1);X("_lastSyncErr=''");
    const e=docEl('addmeal-err');let n=0;e.appendChild=()=>{n++;};docEl('amp-err').appendChild=()=>{};
    const essai=m=>{n=0;sb.__m=m;X('_erreurAjout(__m)');return n;};eq([essai('⚠ Réponse de l’IA illisible, réessaie'),essai('⚠ Réponse de Gemini illisible (coupée en route) : x'),essai('⚠ ⏳ Quota IA atteint — patiente 12 s'),essai('⚠ Pas de connexion — réessaie'),essai('⚠ Photo illisible — réessaie avec une autre'),essai('')],[1,1,0,0,0,0]);
  });
  // ---------- script Google ----------
  await t('*** script : le mail part vers Liam, avec les captures, et « Répondre » ecrit a la personne ***',()=>{
    const g=google();eq(g.post(colis()),{ok:true});const m=g.mails[0];eq([m.to,m.replyTo,m.subject,m.attachments.length],['liam@exemple.fr','alex@exemple.fr','Bug signalé par Alex : La fenêtre passe sous le clavier',1]);
    ok(/^La fenêtre passe sous le clavier\n/.test(m.body)&&/Build : x/.test(m.body)&&!/signature/.test(m.body)&&/De : Alex \(alex@exemple\.fr, adresse non vérifiée\)/.test(m.body),m.body);ok(!('htmlBody' in m),'texte simple');eq(g.urls,['https://bouffe-frigo-default-rtdb.europe-west1.firebasedatabase.app/users/abcDEF123/state/rev.json?auth='+jeton('abcDEF123','alex@exemple.fr')]);eq(g.verrous,0);
  });
  await t('*** script : inconnu, jeton perime ou trafique = aucun mail ***',()=>{
    let g=google({http:401});eq(g.post(colis()),{ok:false,code:'session'});eq(g.mails.length,0);
    g=google();for(const j of ['','abc','a.b.c',null,jeton('../liam','x@y.fr'),jeton('abc?x=1','x@y.fr'),jeton('abcDEF123','x@y.fr')+'&x=1',jeton('abcDEF123','x@y.fr')+'\n'])eq(g.post(colis({jeton:j})).ok,false,String(j));eq([g.mails.length,g.urls.length],[0,0]);
    g=google({http:500});eq(g.post(colis()).code,'erreur');g=google({http:0});eq(g.post(colis()).code,'erreur');eq(g.mails.length,0);
  });
  await t('*** script : le meme signalement renvoye ne fait qu\'un mail ; 10 par compte et par jour, 60 en tout ***',()=>{
    let g=google();g.post(colis());eq(g.post(colis()),{ok:true});eq(g.mails.length,1);
    for(let i=0;i<12;i++)g.post(colis({id:'sautre'+i}));eq(g.mails.length,10);eq(g.post(colis({id:'sencore1'})).code,'trop');eq(g.post(colis({id:'sencore2',jeton:jeton('autreCompte','')})),{ok:true},'un autre compte passe');
    g.o.jour='2027-01-13';eq(g.post(colis({id:'sdemain1'})),{ok:true},'le lendemain');
    g=google();for(let i=0;i<70;i++)g.post(colis({id:'sflot'+i+'x',jeton:jeton('compte'+i,'')}));eq(g.mails.length,60);g=google({reste:0});eq(g.post(colis()).code,'plein');
    g=google();g.post(colis());g.o.jour='2027-01-20';g.post(colis());eq(g.mails.length,1,'renvoye une semaine apres');for(let i=0;i<260;i++){g.o.jour='2027-02-'+i;g.post(colis({id:'sjour'+i+'x'.repeat(30)}));}ok(Object.values(g.props).every(v=>v.length<9000),'une propriete Google fait 9 Ko au plus');
    g=google({casse:true});eq(g.post(colis()).code,'erreur');g.o.casse=false;eq(g.post(colis()),{ok:true},'un envoi rate ne compte pas comme recu');eq(g.verrous,0);
  });
  await t('script : requete abimee, fausse image, adresse technique, objet sur une ligne',()=>{
    const g=google();eq(g.post('pas du json').code,'erreur');eq(g.post('null').code,'erreur');eq(g.post(colis({texte:'  '})).code,'vide');eq(g.post(colis({id:'x'})).code,'erreur');eq(g.mails.length,0);
    eq(g.post(colis({jeton:jeton('abcDEF123','alex@dorayaki.invalid'),texte:'Un\nBcc: x@y.fr\ndeux '+'z'.repeat(300),prenom:'A\r\nB',captures:['<svg>',Buffer.from('<html>').toString('base64'),JPG,JPG,JPG]})),{ok:true});
    const m=g.mails[0];eq(m.replyTo,undefined);ok(!/[\r\n]/.test(m.subject)&&m.subject.length<130,m.subject);eq(m.attachments.length,1,'images verifiees, trois au plus');ok(/sans adresse e-mail/.test(m.body));
  });
  await t('script public : ni adresse ni cle dedans ; essai() memorise l\'adresse de celui qui le lance',()=>{
    ok(!/[\w.]+@[\w-]+\.\w+/.test(GS)&&!/AIza|gsk_/.test(GS));const g=google({http:401});g.c.essai();eq([g.props.dest,g.mails[0].to],['moi@exemple.fr','moi@exemple.fr']);ok(/refuse bien un inconnu/.test(g.mails[0].body));
  });
  console.log('\n---- '+ok_+' ok, '+ko+' KO');process.exit(ko?1:0);
})();
