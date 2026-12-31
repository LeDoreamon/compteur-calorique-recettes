// Nouvel An (31/12/2026, idee validee par Liam) : reveillon des 18 h, minuit et feux d'artifice jusqu'a 2 h, 1er janvier ;
// Kakin attend minuit, compte les secondes, souhaite la bonne annee une fois par appareil
const {sb,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb),S=sb.S;
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
let mt=5000;sb.performance={now:()=>mt*1000};
/* place l'appli a une date et une heure, puis remet tout */
const a=(jour,h,min,f)=>{const vt=S.today,vd=S.displayDate,vh=sb.heureProfil,vp=sb._partsProfil,d=jour.split('-');
  S.today=jour;S.displayDate=jour;S.mainTab='accueil';sb.heureProfil=()=>h;sb._partsProfil=()=>({y:d[0],m:d[1],d:d[2],h:h,min:min||0});
  try{return f();}finally{S.today=vt;S.displayDate=vd;sb.heureProfil=vh;sb._partsProfil=vp;X('_majChapeauKakin()');}};

console.log('\n=== CXIII. Nouvel An ===');
t('*** le reveillon commence a 18 h, les feux durent jusqu\'a 2 h, tout redevient normal le 2 ***',()=>{
  const n=(h,m,q)=>X('_nouvelAn('+h+','+m+','+q+')');
  [[17.9,11,31,''],[18,11,31,'reveillon'],[23.99,11,31,'reveillon'],[0,0,1,'minuit'],[1.99,0,1,'minuit'],[2,0,1,'an'],[23.9,0,1,'an'],[0,0,2,''],[20,11,30,''],[20,0,31,''],[20,6,31,''],[0,11,1,'']].forEach(([h,m,q,v])=>eq(n(h,m,q),v,h+' h le '+q+'/'+(m+1)));
  eq(X('_decorDuMoment(20,11,31).noel'),false,'pas Noel et Nouvel An ensemble');
});
t('*** l\'annee fetee vient de la date : rien a changer d\'une annee a l\'autre ***',()=>{
  [['2026-12-31',2027],['2027-01-01',2027],['2031-12-31',2032]].forEach(([j,y])=>a(j,20,0,()=>eq(X('_anFete()'),y,j)));
  const c=X('AN_CHIFFRES');eq(c.length,10);c.forEach((d,i)=>{eq(d.length,7,'chiffre '+i);d.forEach(l=>{if(!/^[01]{5}$/.test(l))throw new Error('chiffre '+i+' : '+l);});});eq(new Set(c.map(d=>d.join())).size,10);
});
t('*** Kakin attend minuit : il ne dort pas a 22 h le 31, il se couche a 2 h le 1er ; les autres nuits ne changent pas ***',()=>{
  [['2026-12-31',23,false],['2026-12-31',3,true],['2027-01-01',0,false],['2027-01-01',1,false],['2027-01-01',2,true],['2027-01-01',22,true],['2026-12-30',22,true],['2026-12-30',21,false],['2027-01-02',1,true]].forEach(([j,h,v])=>a(j,h,0,()=>eq(X('_kakinDort()'),v,j+' '+h+' h')));
});
t('chapeau pointu pendant la fete seulement, bras de longueur normale',()=>{
  [['2026-12-31',19,'fete'],['2026-12-31',12,''],['2027-01-01',10,'fete'],['2027-01-02',10,''],['2026-12-24',19,'noel']].forEach(([j,h,v])=>a(j,h,0,()=>{X('_majChapeauKakin()');eq(X('KAKIN_CHAPEAU'),v,j+' '+h+' h');}));
  sb.__c={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};X("KAKIN_CHAPEAU='fete';_pxStats.horsPortee=0");
  try{['saut','victoire','pouce'].forEach(m=>{for(let i=0;i<4.4;i+=0.2){sb.__t=i;sb.__m=m;X('_kakinScene(__c,__m,__t)');}});}finally{X("KAKIN_CHAPEAU=''");}eq(X('_pxStats.horsPortee'),0);
});
t('*** temps restant avant minuit, en clair ***',()=>{
  const v=X('_msAvantMinuit');const dit=ms=>{sb.__r=()=>ms;X('_msAvantMinuit=__r');return X('_avantMinuit()').replace(/\u00a0/g,' ');};
  try{a('2026-12-31',20,0,()=>{[[4*3600e3+48*60e3,'Plus que 4 h 48 avant 2027 !'],[2*3600e3,'Plus que 2 h avant 2027 !'],[3600e3+5*60e3,'Plus que 1 h 05 avant 2027 !'],[12*60e3,'Plus que 12 min avant 2027 !'],[42e3,'Plus que 42 s avant 2027 !']].forEach(([ms,x])=>eq(dit(ms),x));});}
  finally{sb.__v=v;X('_msAvantMinuit=__v');}
  a('2026-12-31',23,58,()=>{const r=X('_msAvantMinuit()');if(!(r>60e3&&r<=120e3))throw new Error('23 h 58 : '+r);});
});
t('*** « Bonne annee » : une fois par appareil et par an, jamais derriere une fenetre, jamais quand il dort ***',()=>{
  S.profil={prenom:'Alex'};const dits=[],vc=X('_kakinCrie'),vq=X('_quelqueChoseDevant');let devant=false;sb.__c=x=>{dits.push(x.replace(/\u00a0/g,' '));};sb.__q=()=>devant;X('_kakinCrie=__c;_quelqueChoseDevant=__q');
  try{delete LS.dz_an;
    a('2026-12-31',20,0,()=>X('_souhaiterAn()'));eq(dits.length,0,'pas avant minuit');
    a('2027-01-01',3,0,()=>X('_souhaiterAn()'));eq(dits.length,0,'il dort');
    devant=true;a('2027-01-01',10,0,()=>X('_souhaiterAn()'));eq(dits.length,0,'fenetre ouverte');eq('dz_an' in LS,false);
    devant=false;a('2027-01-01',10,0,()=>{X('_anTid=null;_souhaiterAn()');X('_souhaiterAn()');});eq(dits.join('|'),'Bonne année 2027, Alex !');eq(LS.dz_an,'2027');
    a('2028-01-01',10,0,()=>X('_souhaiterAn()'));eq(dits.length,2,'l\'annee d\'apres');
    a('2027-01-05',10,0,()=>X('_souhaiterAn()'));eq(dits.length,2,'hors fete');
    a('2027-01-01',0,0,()=>X('_souhaiterAn(true)'));eq(dits.length,3,'au passage de minuit, toujours');
  }finally{sb.__v=vc;sb.__w=vq;X('_kakinCrie=__v;_quelqueChoseDevant=__w');}
});
t('*** toucher Kakin : le temps qui reste au reveillon, les voeux apres minuit, ses scenes habituelles sinon ***',()=>{
  const dits=[],vc=X('_kakinCrie');sb.__c=x=>{dits.push(x);};X('_kakinCrie=__c');
  try{a('2026-12-31',20,0,()=>X('toucherKakin()'));if(!/^Plus que .* avant 2027/.test(dits[0]))throw new Error(dits[0]);
    a('2027-01-01',0,30,()=>X('toucherKakin()'));if(!/^Bonne année 2027/.test(dits[1]))throw new Error(dits[1]);
    a('2027-01-01',15,0,()=>X('Etal.etat.joie=-1;toucherKakin()'));if(/2027/.test(dits[2]))throw new Error(dits[2]);
  }finally{sb.__v=vc;X('_kakinCrie=__v');}
});
t('le compte a rebours et les voeux ne sont pas interrompus par un nouveau rendu',()=>{
  const c=docEl('etal-cri');X("_kakinCrie('7',1500,'compte')");eq(c.className+' '+c.textContent,'on compte 7');c.className='';c.textContent='';X('_remettreCri()');eq(c.className+' '+c.textContent,'on compte 7','bulle remise apres un rendu');
  X('_criDit.fin=0;_remettreCri()');eq(X('_criDit'),null,'pas de vieille bulle');X("_kakinCrie('Salut')");eq(c.className,'on');
  a('2027-01-01',0,5,()=>{X('Etal.etat.compte=0;Etal.feter(90)');eq(X('Etal.etat.humeur'),'saut');X("Etal.humeur('fourchette')");eq(X('Etal.etat.humeur'),'saut');X("Etal.etat.joie=-1;Etal.humeur('fourchette')");eq(X('Etal.etat.humeur'),'fourchette');});
});
(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' : '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
