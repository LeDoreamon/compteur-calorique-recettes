const {sb,docEl}=require('./sb.js');
const fs=require('fs');
let pass=0,fail=0;
async function t(n,f){try{await f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' -> '+e.message);fail++;}}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const G=n=>sb[n]||sb.window[n];
const src=fs.readFileSync('index.html','utf8');
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
const CLE='gsk_'+'A1b2C3d4E5f6G7h8I9j0K1l2M3n4';
let etat=null,cles=null;
sb.fetch=async function(url,opt){
  if(/accounts:signUp/.test(url))return {ok:true,status:200,json:async()=>({localId:'UIDG',idToken:'t',refreshToken:'r',expiresIn:'3600'})};
  if(/\/state\.json/.test(url)&&opt&&opt.method==='PUT'){etat=JSON.parse(opt.body);}
  if(/\/cles\.json/.test(url)&&opt&&opt.method==='PUT'){cles=JSON.parse(opt.body);}
  return {ok:true,status:200,json:async()=>null};
};
function prepa(groq){
  require('vm').runInContext('_auth.occupe=false;',sb);   /* l'app recharge la page apres une creation */
  G('afficherEcranConnexion')('accueil');G('_authMode')('inscription');
  const I=sb.window._ins;I.login='ana';I.mdp='secret1';
  Object.assign(I.p,{prenom:'Ana',sexe:'F',naissance:'1995-01-01',taille:165,poids:60,objectif:'maintien',activite:'2',cibles:{kcal:2000,prot:110,gluc:230,lip:65}});
  I.etape=5;G('renderAuth')();if(groq!==undefined)docEl('au-groq').value=groq;etat=null;cles=null;
}
const ecran=()=>docEl('profile-screen').innerHTML;
(async()=>{
console.log('\n=== XV. Cle Groq a l\'inscription ===');
await t('*** derniere etape : compte deja cree, explications, lien Groq, champ et bouton Plus tard ***',()=>{
  prepa();const h=ecran();
  eq(G('_ETAPES').length,6);
  ['console.groq.com','API Keys','Create API Key','gsk_','Plus tard','Terminer','ton compte est déjà créé','au-groq'].forEach(x=>{if(h.indexOf(x)<0)throw new Error(x+' absent');});
  if(!/target="_blank"/.test(h))throw new Error('lien pas dans un nouvel onglet');
});
await t('*** le compte est cree a l\'etape des cibles, avant les cles ***',async()=>{prepa();sb.window._ins.etape=4;G('renderAuth')();if(ecran().indexOf('Créer mon compte')<0)throw new Error('bouton absent');
  await G('etapeInscription')(1);if(!etat)throw new Error('compte non cree');eq(etat.groqKey,undefined,'cle dans l\'etat');eq(etat.profil.prenom,'Ana');eq(sb.window._ins.etape,5);eq(sb.window._ins.mdp,'','mot de passe garde en memoire');});
await t('*** une cle mal copiee est refusee avec un message ***',async()=>{
  prepa('sk-abc123');await G('etapeInscription')(1);
  eq(cles,null,'cle enregistree quand meme');if(!/gsk_/.test(G('_auth').err||ecran()))throw new Error('pas de message');
});
await t('*** une cle valide part dans le noeud cles du compte (jamais dans l\'etat) et sur l\'appareil ***',async()=>{
  delete LS.anthropic_key;prepa(' '+CLE+' ');await G('etapeInscription')(1);
  eq(cles&&cles.groq,CLE);eq(etat,null,'etat touche');eq(LS.anthropic_key,CLE);
});
await t('*** Plus tard : aucune cle enregistree, meme si un champ etait rempli ***',async()=>{
  prepa('gsk_nimportequoi');await G('passerCleGroq')();
  eq(cles,null);eq(G('_auth').err,'');
});
await t('la cle d\'un compte precedent ne suit pas le nouveau',async()=>{
  LS.anthropic_key='gsk_ancienneCleDunAutreCompte000';LS.gemini_key='AIza_ancienne';prepa('');sb.window._ins.etape=4;await G('etapeInscription')(1);
  eq(LS.anthropic_key,undefined);eq(LS.gemini_key,undefined);
});
await t('champ vide + Terminer = pas de cle, pas d\'erreur',async()=>{
  prepa('');await G('etapeInscription')(1);eq(cles,null);eq(G('_auth').err,'');eq(G('_auth').faute,null);
});
await t('format de cle',()=>{
  const v=G('_cleGroqValide');eq(v(CLE),true);eq(v('gsk_court'),false);eq(v('gsk_'+'a'.repeat(20)+'<x>'),false);eq(v(''),false);
});
console.log('\n=== XVB. La cle n\'est pas prise pour un mot de passe ===');
await t('*** aucun champ de cle en type password (Reglages et inscription) ***',()=>{
  const m=src.match(/<input[^>]*id="api-key-input"[^>]*>/);if(!m)throw new Error('champ absent');
  if(/type="password"/.test(m[0]))throw new Error('Reglages : type password');
  if(!/class="champ-cle"/.test(m[0])||!/autocomplete="off"/.test(m[0]))throw new Error('Reglages : masquage ou autocomplete');
  prepa();const h=ecran().match(/<input[^>]*id="au-groq"[^>]*>/)[0];
  if(/type="password"/.test(h))throw new Error('inscription : type password');
  if(!/champ-cle/.test(h))throw new Error('inscription : non masque');
  if(!/\.champ-cle\s*\{\s*-webkit-text-security:\s*disc/.test(src))throw new Error('regle CSS absente');
});
await t('*** fermer les Reglages retire la cle de la page ***',()=>{
  const el={value:''},ov={style:{}};const vrai=sb.document.getElementById;
  sb.document.getElementById=id=>id==='api-key-input'?el:(id==='set-overlay'?ov:vrai.call(sb.document,id));
  try{el.value=CLE;G('closeSettings')();eq(el.value,'');eq(ov.style.display,'none');}finally{sb.document.getElementById=vrai;}
});
await t('enregistrer la cle lit le champ avant de le vider',()=>{
  const el={value:' '+CLE+' '},ov={style:{}};const vrai=sb.document.getElementById;
  sb.document.getElementById=id=>id==='api-key-input'?el:(id==='set-overlay'?ov:vrai.call(sb.document,id));
  try{delete LS.anthropic_key;G('saveApiKey')();eq(LS.anthropic_key,CLE);eq(el.value,'');}finally{sb.document.getElementById=vrai;}
});
console.log('---- '+pass+' ok, '+fail+' KO');
})();
