// Kakin dans le bandeau du coach (14/12/2026, valide par Liam) : une humeur par situation, alignee sur l'encadre
// « Marge du jour » ; assis par terre au-dela de la cible et pour une journee trop basse ; activite : bandeau et 4 scenes
const {sb,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const jour=(k,p,lip)=>JSON.stringify([{rid:'x',name:'R',slot:'lunch',macros:{kcal:k,prot:p,gluc:0,lip:lip||0}}]);
function prepa(obj){X("_loaded=true;S.dayMeals={};S.weights=[];TARGETS={kcal:2000,prot:150,gluc:200,lip:60};__setBurn({});S.profil={objectif:'"+obj+"'};");}
const HIER=X('shiftDate(S.today,-1)');
const conseil=(obj,k,p,opt)=>{opt=opt||{};prepa(obj);const j=opt.hier?HIER:X('S.today');
  X("S.dayMeals['"+j+"']="+jour(k,p,opt.lip)+";");
  if(opt.act)X("__setBurn({['"+j+"']:{steps:0,activities:[{name:'Muscu',min:60,kcal:"+opt.act+"}]}});");
  return X("coachAdvice('"+j+"')");};

console.log('\n=== CI. Le coach suit la marge du jour, Kakin joue la situation ===');
t('*** cible depassee mais couverte par l\'activite : plus de « depassement » (avant : +100 kcal sans l\'activite) ***',()=>{
  const a=conseil('perte',2140,80,{act:700});
  if(/dépassement|au-dessus de la cible/.test(a.titre))throw new Error(a.titre);
  if(a.corps.indexOf('Cible dépassée de 140 kcal, mais ton activité couvre')<0)throw new Error(a.corps);
  eq(a.humeur,'pouce');
});
t('*** un macro deborde et la cible est depassee, couverte par l\'activite : le coach ne dit plus « tu restes dans tes calories » ***',()=>{
  let a=conseil('perte',2140,80,{act:700,lip:90});if(!/lipides \(\+30 g\), et ta cible est dépassée de 140 kcal, mais ton activité couvre\./.test(a.corps)||/restes dans tes calories/.test(a.corps))throw new Error(a.corps);
  a=conseil('perte',2140,150,{act:700,lip:90});if(a.corps.indexOf('Cible dépassée de 140 kcal, mais ton activité couvre')!==0||/Calories et protéines sont bonnes/.test(a.corps))throw new Error(a.corps);
  a=conseil('perte',1700,80,{lip:90});if(!/mais tu restes dans tes calories\./.test(a.corps))throw new Error(a.corps);
  a=conseil('perte',1700,150,{lip:90});if(!/^Calories et protéines sont bonnes\. En revanche/.test(a.corps))throw new Error(a.corps);
});
t('*** tout juste dans la cible : titre et funambule ***',()=>{
  const a=conseil('perte',1950,80);if(!/Tout juste/.test(a.titre))throw new Error(a.titre);
  if(a.corps.indexOf('Il ne te reste que 50 kcal')<0)throw new Error(a.corps);eq(a.humeur,'funambule');
});
t('un peu au-dessus (moins d\'un palier) : leger depassement, il se gratte la tete',()=>{
  const a=conseil('perte',2060,80);if(!/Léger dépassement/.test(a.titre))throw new Error(a.titre);eq(a.humeur,'oups');
});
t('*** au-dela : assis par terre, message toujours rassurant ***',()=>{
  const a=conseil('perte',2400,80);eq(a.humeur,'assis_repu');
  if(!/ne casse rien/.test(a.corps))throw new Error(a.corps);
});
t('*** journee terminee tres basse : assis par terre ***',()=>{
  const a=conseil('perte',900,60,{hier:1});eq(a.humeur,'assis_bas');if(!/très basse/.test(a.titre)||!/^Bilan/.test(a.corps))throw new Error(a.titre+' / '+a.corps);
});
t('excellente journee (bien sous la cible, proteines) : il saute de joie',()=>{
  const a=conseil('perte',1600,150,{hier:1});eq(a.humeur,'saut');if(!/Excellente/.test(a.titre))throw new Error(a.titre);
});
t('journee bouclee : victoire ; proteines validees en cours de journee : biceps ; soir sans proteines : bonnet de nuit',()=>{
  eq(conseil('perte',1900,150,{hier:1}).humeur,'victoire');
  eq(conseil('perte',1000,150).humeur,'biceps');
  eq(conseil('perte',1800,50,{hier:1}).humeur,'nuit');
});
t('un macro deborde : la loupe',()=>{eq(conseil('perte',1500,150,{lip:90}).humeur,'loupe');});
t('maintien : journee finie bien trop basse = assis par terre ; prise de masse au-dela = assis repu',()=>{
  eq(conseil('maintien',1200,100,{hier:1}).humeur,'assis_bas');
  const a=conseil('prise',2600,160);eq(a.humeur,'assis_repu');if(!/Bien au-dessus/.test(a.titre))throw new Error(a.titre);
  eq(conseil('prise',1500,100).humeur,'fourchette');
});
t('*** toujours une humeur connue, jamais de message culpabilisant ***',()=>{
  const H=X('HUMEURS_KAKIN');
  ['perte','maintien','prise'].forEach(obj=>[[0,0],[600,30],[1500,90],[1950,150],[2060,100],[2600,160],[3300,200]].forEach(([k,p])=>[0,1].forEach(hi=>[0,500].forEach(act=>{
    const a=conseil(obj,k,p,{hier:hi,act:act});
    if(H.indexOf(a.humeur)<0)throw new Error(obj+' '+k+' : humeur '+a.humeur);
    if(/undefined|NaN/.test(a.titre+a.corps))throw new Error(a.corps);
    if(/tu dois|il faut absolument|rattrape|compense|coupable|honte/i.test(a.corps))throw new Error(a.corps);
  }))));
});
t('*** activite : bandeau de sport et une des quatre scenes ; quelques pas sous la routine : il marche ***',()=>{
  prepa('perte');X("__setBurn({[S.today]:{steps:0,activities:[{name:'Muscu',min:60,kcal:400}]}});");
  const vus=new Set();for(let i=0;i<60;i++){const a=X('coachActivite(S.today)');eq(a.humeur,'sport');vus.add(a.variante);}
  eq([...vus].sort().join(),'corde,course,haltere,squat','les quatre scenes doivent sortir :');
  X("__setBurn({[S.today]:{steps:3000,activities:[]}});");eq(X('coachActivite(S.today)').humeur,'marche');
});

console.log('\n=== CJ. Les scenes de Kakin ===');
const fauxCtx=()=>({n:0,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(img){let n=0;for(let i=3;i<img.data.length;i+=4)if(img.data[i])n++;this.n=n;}});
const cas=()=>{const l=[];X('HUMEURS_KAKIN').forEach(h=>{if(h==='sport')X('SPORTS_KAKIN').forEach(v=>l.push([h,v]));else l.push([h,'']);});return l;};
t('*** 17 scenes dessinees tout du long (64 x 64), bras jamais etires ***',()=>{
  const c=fauxCtx();X('_pxStats.horsPortee=0');
  cas().forEach(([h,v])=>{for(let tt=0;tt<6;tt+=0.03){X('_kakinScene')(c,h,tt,v);if(c.n<900)throw new Error(h+' '+v+' presque vide a '+tt.toFixed(2));}});
  eq(X('_pxStats.horsPortee'),0,'bras tire au-dela de sa longueur :');
  eq(X('_pxW')+'x'+X('_pxH'),'144x88','taille de l\'ecran de chargement retablie :');
});
t('*** assis par terre (au-dela, trop bas) ; bandeau et sueur pour le sport ; bonnet la nuit (apres la toque) ***',()=>{
  const c=fauxCtx(),o=(h,v,tt)=>{X('_kakinScene')(c,h,tt||0.5,v||'');return X('_pxDernierPerso');};
  eq(o('assis_repu').assis,true);eq(o('assis_bas').assis,true);
  X('SPORTS_KAKIN').forEach(v=>{const p=o('sport',v);eq(p.chapeau,'bandeau',v);eq(p.sueur,true,v);});
  eq(o('marche').chapeau,'bandeau');eq(o('nuit','',0.2).chapeau,undefined,'toque au debut de la nuit :');eq(o('nuit','',2.6).chapeau,'bonnet');eq(o('pouce').chapeau,undefined,'toque par defaut :');
  let enLair=false;for(let tt=0;tt<1.5;tt+=0.05)if((o('saut','',tt).dy||0)<0)enLair=true;if(!enLair)throw new Error('saut sans saut');
});
t('le bandeau serre legerement la brioche',()=>{
  const W=X('PX_L'),larg=(chap)=>{const L=X('_pxCalque()'),E=X('_pxCalque()');X('_pxPerso')(L,E,0,{cx:60,cy:50,mg:[36,66],md:[84,66],chapeau:chap});
    let n=0;for(let x=0;x<W;x++)if(L[(50-10)*W+x])n++;return n;};
  const a=larg('aucun'),b=larg('bandeau');if(!(b<a))throw new Error('pas pince : '+b+' / '+a);
});
t('*** Kakin joue l\'humeur du message sur l\'etal ; un message d\'information ne le derange pas (refonte 12/2026) ***',()=>{
  const joues=[];sb.__note=(h,v)=>{joues.push(h);};X('var __eh=Etal.humeur;Etal.humeur=__note');
  try{prepa('perte');X("S.displayDate=S.today;S.dayMeals[S.today]="+jour(800,40)+";showCoachToast(S.today)");
    eq(joues.pop(),X('_coachDuJour(S.today).humeur'));joues.length=0;
    X("_infoToast('Plat supprimé','x')");eq(joues.length,0);
    if(docEl('coach-toast').innerHTML.indexOf('Plat supprimé')<0)throw new Error('info absente');
  }finally{X('Etal.humeur=__eh');}
});
t('*** un message affiche juste apres une fermeture reste visible ***',()=>{
  const fils=[];const vrai=sb.setTimeout;sb.setTimeout=(f,d)=>{if(d===420)fils.push(f);return 1;};   /* seulement le masquage de fin de fermeture */
  try{prepa('perte');X("S.dayMeals[S.today]="+jour(800,40)+";_infoToast('A','b');hideCoachToast();_infoToast('C','d')");
    fils.forEach(f=>{try{f();}catch(e){}});
    if(docEl('coach-toast').style.display==='none')throw new Error('masque par la fermeture precedente');}
  finally{sb.setTimeout=vrai;}
});
t('*** saut : a droite, a gauche, puis une pirouette de 360 degres en l\'air ***',()=>{
  const c=fauxCtx(),o=tt=>{X('_kakinScene')(c,'saut',tt,'');return X('_pxDernierPerso');};
  let droite=false,gauche=false;for(let tt=0;tt<1.0;tt+=0.05)if((o(tt).dx||0)>=5)droite=true;
  for(let tt=1.2;tt<2.1;tt+=0.05)if((o(tt).dx||0)<=-5)gauche=true;
  if(!droite||!gauche)throw new Error('droite '+droite+', gauche '+gauche);
  let max=0;for(let tt=2.1;tt<3.5;tt+=0.02){const p=o(tt);if(p.tourne!==undefined){max=Math.max(max,p.tourne);if(!(p.dy<0))throw new Error('pirouette au sol a '+tt.toFixed(2));}}
  if(max<6)throw new Error('tour incomplet : '+max.toFixed(2)+' rad');
  eq(o(3.8).tourne,undefined,'de face apres le tour :');
});
t('pirouette : de face, rien ne change ; de dos, plus de visage',()=>{
  const W=X('PX_L'),oeil=X('PX_OEIL'),des=(a)=>{const L=X('_pxCalque()'),E=X('_pxCalque()'),p={cx:60,cy:50,mg:[40,40],md:[80,40],respire:false};
    if(a!==null)p.tourne=a;X('_pxPerso')(L,E,0,p);return L;};
  const n=(L)=>L.filter(v=>v===oeil).length,f=des(null),z=des(0),d=des(Math.PI);
  eq(f.join(),z.join(),'angle 0 = de face :');if(!(n(f)>10))throw new Error('pas de visage de face');eq(n(d),0,'visage vu de dos :');
});
t('*** nuit : toque lancee, bonnet enfile, baillement, saut de l\'ange dans un lit qui monte, emmitoufle, puis il dort ***',()=>{
  const c=fauxCtx(),o=tt=>{X('_kakinScene')(c,'nuit',tt,'');return X('_pxDernierPerso');};
  if(!(o(1.2).chapeauDx>10))throw new Error('la toque ne part pas');
  eq(o(2.6).bouche,'baille');eq(o(2.6).lit,null,'pas de lit avant le saut :');
  const a=o(3.7);if(!(a.lit>0))throw new Error('le lit ne monte pas : '+a.lit);if(!(a.dy<0))throw new Error('pas en l\'air au-dessus du lit');
  const b=o(4.9);eq(b.lit,0);if(!(b.couverture<52&&b.couverture>44))throw new Error('couette : '+b.couverture);
  [6.2,30].forEach(tt=>{const p=o(tt);eq(p.lit,0,tt+' s :');eq(p.yeux,'ferme',tt+' s :');if(!(p.couverture<=44))throw new Error('pas emmitoufle a '+tt+' s');});
  X('_pxStats.horsPortee=0');for(let tt=0;tt<8;tt+=0.02)o(tt);eq(X('_pxStats.horsPortee'),0,'bras etire :');
});
t('mouvement reduit : une image fixe ; sinon environ 30 images/s',()=>{
  const s=X('_kakinLancer.toString()');
  if(!/if\(calme\|\|typeof requestAnimationFrame!=='function'\)\{dessine\(h==='saut'\?3\.8:\(h==='nuit'\?6\.2:1\.2\)\);return;\}/.test(s))throw new Error('calme');
  if(!/n-k\.der>=33/.test(s))throw new Error('cadence');
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
