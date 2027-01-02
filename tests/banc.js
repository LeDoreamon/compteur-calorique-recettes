// Banc d'essai « plusieurs appareils » (audit du 02/01/2027), utilise par t138 : faux Firebase fidele (jetons, regles, ETag, 412,
// cles interdites, vides retires) et appareils complets (vm) avec leur stockage, leur reseau (coupure, lenteur, filtre) et une horloge
// acceleree SC fois. `new Appareil(serveur,nom,uid,{ls,net,reponse,quota})`, `.demarrer()`, `.tuer()` (iOS ferme l'appli).
const vm=require('vm'),fs=require('fs'),path=require('path');
const DEP=process.env.DEP||'.';
const SC=+process.env.SC||25;   // acceleration
const BASE=Date.parse(process.env.JOUR||'2027-05-05T10:00:00Z'),T0=performance.now();
const maint=()=>BASE+(performance.now()-T0)*SC;
const attendre=s=>new Promise(r=>setTimeout(r,s*1000/SC));
exports.attendre=attendre;exports.maint=maint;
let js=fs.readFileSync(DEP+'/catalogue.js','utf8')+'\n'+fs.readFileSync(DEP+'/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
js+='\n;["S","_burnData"].forEach(function(n){});';
const script=new vm.Script(js,{filename:'a.js'});
// ---------- serveur ----------
function elague(v){ if(v===null||v===undefined)return undefined;
  if(typeof v!=='object')return v;const o={};let n=0;
  if(Array.isArray(v))v.forEach((x,i)=>{const y=elague(x);if(y!==undefined){o[i]=y;n++;}});
  else for(const k in v){if(/[.#$\/\[\]]/.test(k))throw Object.assign(new Error('cle '+k),{http:400});const y=elague(v[k]);if(y!==undefined){o[k]=y;n++;}}
  return n?o:undefined;}
function rend(v){if(v===undefined||v===null)return null;if(typeof v!=='object')return v;
  const ks=Object.keys(v);const num=ks.every(k=>/^(0|[1-9]\d*)$/.test(k));
  if(num&&ks.length){const mx=Math.max(...ks.map(Number));if(ks.length>=(mx+1)/2){const a=[];for(let i=0;i<=mx;i++)a.push(i in v?rend(v[i]):null);return a;}}
  const o={};ks.forEach(k=>o[k]=rend(v[k]));return o;}
class Serveur{
  constructor(){this.arbre={};this.comptes={};this.jetons={};this.rtoks={};this.n=0;this.log=[];this.filets=[];}
  compte(uid,mail,mdp){this.comptes[uid]={mail,mdp,v:0};return uid;}
  rtok(uid){const r='rt'+(++this.n)+uid;this.rtoks[r]={uid,v:this.comptes[uid].v};return r;}
  lire(p){let o=this.arbre;for(const s of p){if(o===undefined||o===null||typeof o!=='object')return undefined;o=o[s];}return o;}
  ecrire(p,v){v=elague(v);const ch=[this.arbre];for(let i=0;i<p.length-1;i++){const o=ch[i];if(!o[p[i]]||typeof o[p[i]]!=='object'){if(v===undefined)return;o[p[i]]={};}ch.push(o[p[i]]);}
    const d=ch[p.length-1],k=p[p.length-1];if(v===undefined)delete d[k];else d[k]=v;
    for(let i=p.length-2;i>=0;i--)if(!Object.keys(ch[i+1]).length)delete ch[i][p[i]];}
  etag(p){return 'E'+require('crypto').createHash('md5').update(JSON.stringify(rend(this.lire(p)))).digest('hex');}
  traite(u,init){ // renvoie {status,body,etag}
    const m=(init&&init.method||'GET').toUpperCase(),url=new URL(u),h=init&&init.headers||{};
    if(/securetoken/.test(u)){const r=decodeURIComponent((init.body||'').split('refresh_token=')[1]||''),x=this.rtoks[r];
      if(!x||!this.comptes[x.uid]||x.v!==this.comptes[x.uid].v)return{status:400,body:{error:{message:!x||!this.comptes[x.uid]?'USER_NOT_FOUND':'TOKEN_EXPIRED'}}};
      const t='jt'+(++this.n);this.jetons[t]={uid:x.uid,exp:maint()+3600e3};return{status:200,body:{id_token:t,refresh_token:r,expires_in:'3600'}};}
    if(/identitytoolkit/.test(u)){const b=JSON.parse(init.body||'{}'),pt=url.pathname.split(':').pop();
      const ok=uid=>{const t='jt'+(++this.n);this.jetons[t]={uid,exp:maint()+3600e3};return{status:200,body:{localId:uid,idToken:t,refreshToken:this.rtok(uid),expiresIn:'3600'}};};
      const par=Object.keys(this.comptes).find(x=>this.comptes[x].mail===b.email);
      if(pt==='signUp'){if(par)return{status:400,body:{error:{message:'EMAIL_EXISTS'}}};const uid='U'+(++this.n);this.compte(uid,b.email,b.password);return ok(uid);}
      if(pt==='signInWithPassword')return par&&this.comptes[par].mdp===b.password?ok(par):{status:400,body:{error:{message:'INVALID_LOGIN_CREDENTIALS'}}};
      if(pt==='delete'){const j=this.jetons[b.idToken];if(!j)return{status:400,body:{error:{message:'INVALID_ID_TOKEN'}}};delete this.comptes[j.uid];return{status:200,body:{}};}
      return{status:200,body:{}};}
    if(!/firebasedatabase/.test(u))return{status:404,body:null};
    const j=this.jetons[url.searchParams.get('auth')],p=decodeURIComponent(url.pathname).replace(/^\//,'').replace(/\.json$/,'').split('/');
    if(!j||j.exp<maint())return{status:401,body:{error:'Auth token is expired'}};
    if(p[0]!=='users'||p[1]!==j.uid)return{status:401,body:{error:'Permission denied'}};
    try{
    if(m==='GET'){let v=rend(this.lire(p));if(url.searchParams.get('shallow')&&v&&typeof v==='object'){const o={};Object.keys(v).forEach(k=>o[k]=true);v=o;}
      return{status:200,body:v,etag:h['X-Firebase-ETag']?this.etag(p):null};}
    const b=init.body===undefined?null:JSON.parse(init.body);
    if(h['if-match']&&h['if-match']!==this.etag(p))return{status:412,body:rend(this.lire(p))};
    if(m==='PUT'){if(p[2]==='filet'||p[2]==='filets')this.filets.push(b);this.ecrire(p,b);return{status:200,body:rend(this.lire(p))};}
    if(m==='DELETE'){this.ecrire(p,null);return{status:200,body:null};}
    if(m==='PATCH'){for(const c in b)this.ecrire(p.concat(c.split('/')),b[c]);return{status:200,body:b};}
    }catch(e){return{status:e.http||400,body:{error:e.message}};}
    return{status:405,body:null};}
}
exports.Serveur=Serveur;
// ---------- appareil ----------
function el(){const o={value:'',checked:false,textContent:'',innerHTML:'',className:'',style:{setProperty(){}},dataset:{},offsetWidth:100,offsetHeight:40,clientWidth:0,files:[],isConnected:false,
  classList:{add(){},remove(){},contains:()=>false,toggle(){}},focus(){},blur(){},click(){},remove(){},appendChild(){},append(){},setAttribute(){},removeAttribute(){},getAttribute(){return null;},querySelector(){return null;},querySelectorAll(){return[];},addEventListener(){},removeEventListener(){},insertBefore(){},getBoundingClientRect(){return{top:0,left:0,bottom:0,right:0,width:0,height:0};},scrollIntoView(){}};return o;}
class Appareil{
  constructor(srv,nom,uid,o){o=o||{};this.srv=srv;this.nom=nom;this.ls=o.ls||{};this.net=Object.assign({coupe:false,lat:0.1,latMax:0.3,perteRep:0},o.net||{});this.conf=[];this.toasts=[];this.alertes=[];this.reponse=o.reponse===undefined?true:o.reponse;this.quota=o.quota||0;
    if(uid&&!this.ls.dz_auth)this.ls.dz_auth=JSON.stringify({uid,rtok:srv.rtok(uid),login:'alex@ex.fr'});
    if(!this.ls.dz_nouveautes)this.ls.dz_nouveautes='9999';this.reqs=[];this.gen=0;this.timers=new Set();}
  demarrer(){const A=this,g=++this.gen,reg={},vivant=()=>A.gen===g;this.reg=reg;
    const doc=id=>reg[id]||(reg[id]=el());
    const RD=Date;class FD extends RD{constructor(...a){if(a.length)super(...a);else super(maint());}static now(){return Math.floor(maint());}}
    const evts={};const on=(t,f)=>{(evts[t]=evts[t]||[]).push(f);};this.evts=evts;
    const sb={console:{log(){},warn(){},error(){}},Math,Date:FD,JSON,TextEncoder,crypto:globalThis.crypto,Intl,parseFloat,parseInt,isNaN,isFinite,Array,Object,String,Number,Boolean,RegExp,Promise,Map,Set,Error,TypeError,encodeURIComponent,decodeURIComponent,
      performance:{now:()=>performance.now()*SC},
      document:{getElementById:doc,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>el(),addEventListener:on,removeEventListener(){},hidden:false,body:el(),documentElement:el(),head:el(),activeElement:null},
      localStorage:{getItem:k=>k in A.ls?A.ls[k]:null,setItem(k,v){if(!vivant())return;v=String(v);if(A.quota){let n=v.length+k.length;for(const q in A.ls)if(q!==k)n+=q.length+A.ls[q].length;if(n>A.quota){const e=new Error('quota');e.name='QuotaExceededError';throw e;}}A.ls[k]=v;},removeItem(k){if(vivant())delete A.ls[k];}},
      sessionStorage:{getItem:()=>null,setItem(){}},navigator:{userAgent:'vm '+A.nom,get onLine(){return !A.net.coupe;}},
      setTimeout(f,d){const t=setTimeout(()=>{A.timers.delete(t);if(vivant())try{f();}catch(e){A.toasts.push('ERR '+e.stack.split('\n').slice(0,3).join(' | '));}},(d||0)/SC);A.timers.add(t);return t;},clearTimeout(t){clearTimeout(t);},setInterval(){return 0;},clearInterval(){},requestAnimationFrame(){return 0;},cancelAnimationFrame(){},
      AbortController,AbortSignal,URL:{createObjectURL:()=>''},Blob:function(){},Image:function(){},File:function(){},FileReader:function(){},
      location:{href:'',reload(){A.recharge=true;}},history:{pushState(){},replaceState(){}},addEventListener:on,removeEventListener(){},matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),scrollTo(){},getComputedStyle:()=>({position:''}),innerHeight:800,innerWidth:390,
      fetch:(u,init)=>A.fetch(String(u),init,vivant)};
    sb.window=sb;sb.globalThis=sb;sb.self=sb;this.sb=sb;
    vm.createContext(sb);
    // dialogues : poses avant le premier tour
    script.runInContext(sb);
    sb.__A={dlg:o=>{if(o.annuler){const r=typeof A.reponse==='function'?A.reponse(o.message):A.reponse;A.conf.push({t:maint(),m:o.message.split('\n')[0],r});return Promise.resolve(r);}A.alertes.push(o.message.split('\n')[0]);return Promise.resolve(true);},toast:(a,b)=>A.toasts.push(a+' — '+b)};
    vm.runInContext('_dialogue=function(o){return __A.dlg(o||{});};_infoToast=function(a,b){__A.toast(a,b);};render=function(){};showCoachToast=function(){};_ouvrirChargement=function(){};_fermerChargement=function(){};_etapeChargement=function(){};',sb);
    return this;}
  X(c){return vm.runInContext(c,this.sb);}
  async pret(s){for(let i=0;i<(s||40)*10;i++){if(this.X('_loaded'))return true;await attendre(0.1);}return false;}
  tuer(){this.gen++;this.timers.forEach(t=>clearTimeout(t));this.timers.clear();}   // iOS ferme l'appli : plus aucun code ne tourne ; une requete partie peut arriver
  ev(t){(this.evts[t]||[]).forEach(f=>f({}));}
  cacher(){this.sb.document.hidden=true;this.ev('visibilitychange');}
  montrer(){this.sb.document.hidden=false;this.ev('visibilitychange');}
  fetch(u,init,vivant){const A=this,net=A.net,sig=init&&init.signal,m=(init&&init.method)||'GET';
    const nom=m+' '+(/firebasedatabase/.test(u)?u.split('.app/')[1].split('?')[0].replace(/users\/[^/]+\//,'').replace('.json',''):u.split('?')[0].split('/').pop());
    return new Promise((ok,ko)=>{let fini=false;const r={t:Math.round((maint()-BASE)/100)/10,nom,body:init&&init.body};A.reqs.push(r);
      const f=(fn,x)=>{if(fini)return;fini=true;if(!vivant())return;fn(x);};
      if(sig){if(sig.aborted){const e=new Error('aborted');e.name='AbortError';return f(ko,e);}sig.addEventListener('abort',()=>{const e=new Error('Fetch is aborted');e.name='AbortError';r.st='abort';f(ko,e);});}
      const d=()=>(net.lat+Math.random()*Math.max(0,net.latMax-net.lat))*1000/SC;
      const casse=()=>{const e=new TypeError('Load failed');r.st='coupe';f(ko,e);};
      if(net.coupe||(net.filtre&&net.filtre(nom,r)==='ko'))return setTimeout(casse,50/SC);
      const extra=net.retard?net.retard(nom):0;
      setTimeout(()=>{ if(!vivant()&&!r.partie)return; if(net.coupe)return casse();   // la requete n'arrive pas
        const code=net.filtre?+net.filtre(nom,r):0,rep=code>=400?{status:code,body:{error:'refus'}}:A.srv.traite(u,init);   /* filtre : 'ko' = coupe, 503 = refus du serveur */r.st=rep.status;A.srv.log.push({t:r.t,a:A.nom,nom,st:rep.status});
        setTimeout(()=>{if(net.coupe||(net.perteRep&&Math.random()<net.perteRep))return casse();
          f(ok,{ok:rep.status>=200&&rep.status<300,status:rep.status,statusText:'',headers:{get:k=>/etag/i.test(k)?rep.etag||null:null},json:async()=>JSON.parse(JSON.stringify(rep.body)),text:async()=>JSON.stringify(rep.body)});},d()/2);
      },d()/2+extra*1000/SC);});}
}
exports.Appareil=Appareil;
exports.etatBase=uid=>({rev:5,schema:2,savedAt:new Date(BASE-864e5).toISOString(),_profile:'users/'+uid,profil:{prenom:'Alex',sexe:'H',taille:180,poids:80,naissance:'1990-01-01',activite:2,objectif:'perte',cibles:{kcal:2000,prot:150,gluc:180,lip:60}},
  tutoVu:true,libresMigres:true,clesSorties:true,progMigre:true,fibInv:true,epicesFix2:true,tz:'Europe/Paris',pasBase:6000,
  inv:{frigo:[{id:'riz',name:'Riz',qty:500,unit:'g',mac100:{kcal:350,prot:7,gluc:77,lip:1}},{id:'lait',name:'Lait',qty:1000,unit:'ml',mac100:{kcal:46,prot:3,gluc:5,lip:1.5}}]},
  dayMeals:{'2027-05-04':[{rid:'r0',name:'Hier',mult:1,slot:'lunch',macros:{kcal:1900,prot:120,gluc:200,lip:60}}]},weights:[{d:'2027-05-01',w:80}],mesures:[{d:'2027-05-01',taille:90}],shop:{list:[{id:'s0',name:'Pain',rayon:'boul'}]}});
exports.monde=()=>{const s=new Serveur();s.compte('UA','alex@ex.fr','secret1');s.ecrire(['users','UA','state'],exports.etatBase('UA'));s.ecrire(['users','UA','cles'],{groq:'gsk_'+'a'.repeat(40),maj:'2027-01-01'});return s;};
exports.repas=(n,k)=>JSON.stringify({rid:'m_'+n,name:n,mult:1,slot:'lunch',macros:{kcal:k||500,prot:30,gluc:40,lip:10}});
process.on('unhandledRejection',()=>{});
