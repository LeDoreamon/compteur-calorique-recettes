// Ecran de connexion et inscription (01/01/2027, maquette validee par Liam, quatre correctifs) : l'etal de Kakin,
// une faute par champ, adresse deja prise, compte cree avant les cles IA, pannes reseau, clavier de l'iPhone
const {sb,docEl}=require('./sb.js');
const vm=require('vm'),src=require('fs').readFileSync('index.html','utf8');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
/* faux serveur : existe, coupe (tout), etatKo (profil refuse) */
let net={},appels=[],etat=null;
sb.fetch=async(url,o)=>{const q=(o&&o.method||'GET')+' '+url.replace(/\?.*/,'');appels.push(q);
  if(net.coupe)throw new TypeError('Load failed');
  const r=(ok,d)=>({ok,status:ok?200:400,headers:{get:()=>null},json:async()=>d});
  if(/signUp/.test(url))return net.existe?r(false,{error:{message:'EMAIL_EXISTS'}}):r(true,{localId:'U9',idToken:'t',refreshToken:'r',expiresIn:'3600'});
  if(/signInWithPassword/.test(url))return r(false,{error:{message:'INVALID_LOGIN_CREDENTIALS'}});
  if(/state\.json/.test(url)&&/PUT/.test(q)){if(net.etatKo)throw new TypeError('Load failed');etat=JSON.parse(o.body);}
  return r(true,{});};
const ecran=()=>docEl('profile-screen').innerHTML;
const P={prenom:'Ana',sexe:'F',naissance:'1995-01-01',taille:165,poids:60,objectif:'perte',poidsVise:55,activite:'2'};
const ins=(e,p)=>{net={};appels=[];etat=null;X("_auth.occupe=false;_ins={etape:0,login:'',mdp:'',p:{},groq:'',gemini:''};afficherEcranConnexion('accueil');_authMode('inscription')");
  Object.assign(sb.window._ins,{login:'ana@exemple.fr',mdp:'secret1',mdp2:'secret1',etape:e,p:Object.assign({},P,p||{})});X('renderAuth()');};
const val=o=>{for(const k in o)docEl(k).value=o[k];};
const faute=()=>Object.keys(X('_auth.faute')||{}).join();

console.log('\n=== CXIV. Ecran de connexion ===');
t('*** chaque ecran a sa scene, son panneau et son bouton principal ; aucune valeur manquante a l\'ecran ***',()=>{
  X("_auth.occupe=false;afficherEcranConnexion('accueil')");if(!/Compte tes calories et cuisine avec ce que tu as déjà\./.test(ecran()))throw new Error('accroche');
  X("_authMode('connexion')");['porte-scene','porte-decor','au-login','au-mdp','Mot de passe oublié','type="submit"'].forEach(x=>{if(ecran().indexOf(x)<0)throw new Error(x);});
  const lib=['Suivant','Suivant','Suivant','Voir ma cible','Créer mon compte','Terminer'];
  lib.forEach((l,e)=>{ins(e);const h=ecran(),tx=h.replace(/<[^>]+>/g,' ');if(!new RegExp('class="po-or">'+l+'<').test(h))throw new Error('bouton etape '+e);if(/undefined|NaN|null/.test(tx))throw new Error('etape '+e+' : '+tx.match(/.{20}(undefined|NaN|null)/)[0]);
    if(e<4&&h.indexOf('Étape '+(e+1)+' sur 4')<0)throw new Error('numero '+e);});
});
t('le nom de l\'appli sur les pans : ど ら や き, quatre dessins de 16 x 16',()=>{
  eq(X('ETAL_KANA.length'),4);X('ETAL_KANA').forEach((k,i)=>{if(!/^[0-9a-f]{64}$/i.test(k)||/^0+$/.test(k))throw new Error('caractere '+i);});
});
t('*** une panne du decor ne bloque jamais la connexion ***',()=>{
  const v=X('Etal.porte');X("Etal.porte=function(){throw new Error('canvas')}");
  try{X("_auth.occupe=false;afficherEcranConnexion('connexion')");if(!/au-mdp/.test(ecran()))throw new Error('ecran vide');}finally{sb.__v=v;X('Etal.porte=__v');}
});
t('*** chaque champ fautif porte son message, et Kakin reagit ***',async()=>{
  const un=async(e,o,f,h)=>{ins(e);val(o);await X('etapeInscription')(1);eq(faute(),f);eq(X('_auth.dit.h'),h,f);eq(sb.window._ins.etape,e,'etape franchie');for(const k of f.split(','))if(ecran().indexOf(X('_auth.faute')[k].split(' :')[0])<0)throw new Error('message pas affiche : '+k);};
  const c={'au-login':'ana@exemple.fr','au-mdp':'secret1','au-mdp2':'secret1'};
  await un(0,Object.assign({},c,{'au-login':'ana'}),'au-login','loupe');await un(0,Object.assign({},c,{'au-mdp':'abc'}),'au-mdp','oups');await un(0,Object.assign({},c,{'au-mdp2':'autre'}),'au-mdp2','oups');
  const m={'pf-prenom':'','pf-naissance':'1995-01-01','pf-taille':'20','pf-poids':'60','pf-sexe':'F'};await un(1,m,'pf-prenom,pf-taille','loupe');
  await un(2,{'pf-objectif':'perte','pf-poidsvise':'5','pf-activite':'2','pf-pas':''},'pf-poidsvise','loupe');
  X("_auth.occupe=false;_authMode('connexion')");val({'au-login':'','au-mdp':''});await X('validerConnexion')();eq(faute(),'au-login,au-mdp');eq(X('_auth.dit.h'),'loupe');
  val({'au-login':'ana@exemple.fr','au-mdp':'faux'});await X('validerConnexion')();eq(X('_auth.dit.h'),'oups');if(!/incorrect/.test(ecran()))throw new Error('message');
});
t('*** adresse deja prise : retour a la premiere etape, rien n\'est efface ***',async()=>{
  ins(4);net.existe=1;await X('etapeInscription')(1);
  eq(sb.window._ins.etape,0);eq(faute(),'au-login');eq(sb.window._ins.p.prenom,'Ana');eq(sb.window._ins.p.poidsVise,55);eq(sb.window._ins.mdp,'secret1');eq(etat,null);
  if(ecran().indexOf('Me connecter avec cette adresse')<0)throw new Error('raccourci absent');X('_insVersConnexion()');eq(X('_auth.mode'),'connexion');if(ecran().indexOf('value="ana@exemple.fr"')<0)throw new Error('adresse pas reprise');
});
t('*** reseau coupe entre le compte et le profil : on reessaie sans recreer le compte ***',async()=>{
  ins(4);net.etatKo=1;await X('etapeInscription')(1);eq(sb.window._ins.etape,4);if(!/Ton compte est créé/.test(ecran()))throw new Error('message');
  X('allerEtape(0)');eq(sb.window._ins.etape,4,'retour a l\'adresse permis');X('etapeInscription(-1)');eq(sb.window._ins.etape,3);sb.window._ins.etape=4;X('renderAuth()');
  net.etatKo=0;await X('etapeInscription')(1);eq(sb.window._ins.etape,5);eq(etat.profil.prenom,'Ana');eq(appels.filter(x=>/signUp/.test(x)).length,1,'comptes crees');
});
t('*** « Load failed » (Safari) est un souci de reseau, et le delai depasse a son message ***',async()=>{
  ['Load failed','Failed to fetch','NetworkError when attempting'].forEach(m=>eq(X('_msgErreurAuth')(m),'Pas de connexion réseau.',m));
  if(!/ne répond pas/.test(X('_msgErreurAuth')('DELAI_DEPASSE')))throw new Error('delai');
  X("_auth.occupe=false;_ins={etape:0,login:'',mdp:'',p:{},groq:''};afficherEcranConnexion('connexion')");net={coupe:1};val({'au-login':'a@b.fr','au-mdp':'x'});await X('validerConnexion')();if(!/Pas de connexion réseau/.test(ecran())||X('_auth.occupe'))throw new Error('ecran bloque');eq(X('_auth.dit.t').split('…')[0],'Pas de réseau');
});
t('*** une connexion sans reponse s\'arrete d\'elle-meme ; jamais une creation de compte ***',async()=>{
  const vf=sb.fetch,va=sb.AbortController,vt=sb.setTimeout;let lance=0;sb.AbortController=AbortController;sb.setTimeout=(f,d)=>{if(d===15000){lance++;return setTimeout(f,5);}return 0;};
  sb.fetch=(u,o)=>new Promise((ok,ko)=>{if(o.signal)o.signal.addEventListener('abort',()=>ko(new Error('aborted')));else ok({ok:true,json:async()=>({localId:'U'})});});
  try{let m='';try{await X('connexion')('a@b.fr','x');}catch(e){m=e.message;}eq(m,'DELAI_DEPASSE');eq(lance,1);await X('_appelAuth')('signUp',{});eq(lance,1,'creation minutee');}finally{sb.fetch=vf;sb.AbortController=va;sb.setTimeout=vt;}
});
t('*** mot de passe oublie : rien de promis, les indesirables rappeles ***',async()=>{
  net={};X("_auth.occupe=false;_authMode('connexion')");val({'au-login':''});await X('demanderReinitialisation')();eq(faute(),'au-login');
  val({'au-login':'liam'});await X('demanderReinitialisation')();eq(faute(),'au-login');eq(appels.filter(x=>/sendOob/.test(x)).length,0);
  val({'au-login':'ana@exemple.fr'});await X('demanderReinitialisation')();const h=ecran();if(!/Si un compte existe pour <b>ana@exemple\.fr<\/b>/.test(h)||!/indésirables/.test(h))throw new Error(h.slice(-600));eq(X('_auth.dit.h'),'pouce');
});
t('*** la cible suit les reponses : changer d\'objectif la recalcule, un chiffre ajuste reste sinon ***',async()=>{
  ins(4);const k1=sb.window._ins.p.cibles,c1=X('calculerCibles')(sb.window._ins.p).kcal;if(ecran().indexOf('>'+X('_nb')(c1)+'<')<0)throw new Error('cible affichee');
  X('ajusterCibleIns()');val({'pf-kcal':'1900','pf-prot':'120','pf-gluc':'200','pf-lip':'60'});X('etapeInscription(-1)');eq(sb.window._ins.p.cibles.kcal,1900);val({'pf-regime':'omnivore','pf-temps':'30','pf-eviter':''});await X('etapeInscription')(1);if(ecran().indexOf('>'+X('_nb')(1900)+'<')<0)throw new Error('ajustement perdu');
  sb.window._ins.p.objectif='prise';sb.window._ins.p.poidsVise=70;X('renderAuth()');const c2=X('calculerCibles')(sb.window._ins.p).kcal;if(c2===c1||ecran().indexOf('>'+X('_nb')(c2)+'<')<0)throw new Error('cible perimee');
  X('ajusterCibleIns()');val({'pf-kcal':'300'});await X('etapeInscription')(1);eq(faute(),'pf-kcal');eq(appels.filter(x=>/signUp/.test(x)).length,0);
});
t('la phrase sous la cible : depense, ecart, kilos par semaine, mois vise ; maintien et prise aussi',()=>{
  const f=(p,k)=>X('_phraseCible')(Object.assign({},P,p),k).replace(/<[^>]+>/g,''),d=X('_rythmeCible')(P,1500).d;
  if(!/de moins\. Environ \d,\d kg perdus par semaine, et 55 kg vers \S+ \d{4}\./.test(f({},d-500)))throw new Error(f({},d-500));
  if(!/rester stable/.test(f({objectif:'maintien'},d)))throw new Error(f({objectif:'maintien'},d));if(!/de plus\. Environ 0,3 kg pris par semaine\./.test(f({objectif:'prise'},d+300)))throw new Error(f({objectif:'prise'},d+300));
  if(!/devrait monter/.test(f({},d+300)))throw new Error('perte au-dessus de la depense');
});
t('les pans valides ramenent a leur etape en gardant la saisie, jamais vers l\'avant',()=>{
  ins(2);val({'pf-objectif':'prise','pf-poidsvise':'70','pf-activite':'3','pf-pas':'9000'});X('allerEtape(3)');eq(sb.window._ins.etape,2);X('allerEtape(1)');eq(sb.window._ins.etape,1);eq(sb.window._ins.p.objectif,'prise');eq(sb.window._ins.p.pas,9000);
});
t('*** Kakin se cache les yeux devant le mot de passe, en ouvre un si on l\'affiche ***',()=>{
  const d=X('document'),desc=Object.getOwnPropertyDescriptor(d,'activeElement');X("_auth.occupe=false;_poOublier();_authMode('connexion')");docEl('au-mdp').type='password';docEl('au-mdp2').type='password';
  try{Object.defineProperty(d,'activeElement',{value:{id:'au-mdp'},configurable:true});eq(X('_poKakin().h'),'cache');eq(X('_poKakin().v'),undefined);docEl('au-mdp').type='text';eq(X('_poKakin().v'),'oeil');
    X('_auth.occupe=true');eq(X('_poKakin().h'),'loupe');}finally{X('_auth.occupe=false');docEl('au-mdp').type='password';if(desc)Object.defineProperty(d,'activeElement',desc);else delete d.activeElement;}
  eq(X('_poKakin().h'),'coucou');ins(3,{});X("_pfChoix.allergies=['Arachides']");if(!/^Arachides/.test(X('_poKakin().t')))throw new Error('allergie');X('_pfChoix.allergies=[]');
});
t('*** clavier de l\'iPhone : l\'ecran se cale sur la partie visible, la scene se tasse, puis tout revient ***',()=>{
  const ps=docEl('profile-screen'),w=sb.window,av=[w.visualViewport,w.matchMedia,w.innerHeight,w.innerWidth],d=X('document'),desc=Object.getOwnPropertyDescriptor(d,'activeElement'),vc=ps.contains,vars={},vs=ps.style.setProperty;
  const pose=(h,top)=>{w.visualViewport={height:h,offsetTop:top,scale:1,addEventListener(){}};X('_poAjuster()');};
  try{ps.style.setProperty=(k,v)=>{vars[k]=v;};ps.contains=()=>true;w.matchMedia=()=>({matches:true});w.innerHeight=844;w.innerWidth=390;Object.defineProperty(d,'activeElement',{value:{id:'au-mdp',tagName:'INPUT'},configurable:true});
    X("_auth.occupe=false;afficherEcranConnexion('connexion')");pose(844,0);eq(ps.style.top+' '+ps.style.height+'|'+vars['--hs'],'0 |356px');
    pose(470,120);eq(ps.style.top+' '+ps.style.height+' '+ps.style.bottom+'|'+vars['--hs'],'120px 470px auto|136px');
    pose(844,0);eq(ps.style.top+' '+ps.style.height+' '+ps.style.bottom+'|'+vars['--hs'],'0  0|356px');
  }finally{ps.contains=vc;ps.style.setProperty=vs;[w.visualViewport,w.matchMedia,w.innerHeight,w.innerWidth]=av;if(desc)Object.defineProperty(d,'activeElement',desc);else delete d.activeElement;X('_poPlein=0;_poClavier=false');}
});
t('Kakin qui entrouvre un oeil : bras jamais etires ; ses quatre scenes de porte sont connues',()=>{
  ['coucou','cache','ardoise','pouce'].forEach(h=>{if(X('HUMEURS_KAKIN').indexOf(h)<0)throw new Error(h);});
  const c={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};X('_pxStats.horsPortee=0');for(let tt=0;tt<5;tt+=0.05)X('_kakinScene')(c,'cache',tt,'oeil');eq(X('_pxStats.horsPortee'),0);
});
t('ouvrir un compte rend l\'etal a l\'appli',()=>{X("Etal.etat.porte={}");X("selectProfile('users/u1')");eq(X('Etal.etat.porte'),null);});
t('messages tires de la saisie neutralises (adresse avec des chevrons)',async()=>{
  net={};X("_auth.occupe=false;afficherEcranConnexion('connexion')");val({'au-login':'<b>x</b>@exemple.fr'});await X('demanderReinitialisation')();if(/<b>x<\/b>/i.test(ecran()))throw new Error('balise inseree');
});
(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' : '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
