// Les neuf fetes de l'etal (01/01/2027, liste validee par Liam) : dates fixes et mobiles, chapeaux, dessins, voeux une fois
// par appareil et par jour, chasse aux oeufs de Paques ; rien ne change les autres jours
const {sb,reg,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
function ok(c,m){if(!c)throw new Error(m);}
const X=c=>vm.runInContext(c,sb),S=sb.S;
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
let mt=5000;sb.performance={now:()=>mt*1000};
/* place l'appli a une date et une heure, puis remet tout */
const a=(jour,h,min,f)=>{const vt=S.today,vd=S.displayDate,vh=sb.heureProfil,vp=sb._partsProfil,d=jour.split('-');
  S.today=jour;S.displayDate=jour;S.mainTab='accueil';sb.heureProfil=()=>h;sb._partsProfil=()=>({y:d[0],m:d[1],d:d[2],h:h,min:min||0});
  try{return f();}finally{S.today=vt;S.displayDate=vd;sb.heureProfil=vh;sb._partsProfil=vp;X('_majChapeauKakin()');}};
const fete=j=>a(j,12,0,()=>X('_decorMaintenant().jour'));
const JOURS={chandeleur:'2027-02-02',lunaire:'2027-02-06',valentin:'2027-02-14',patrick:'2027-03-17',paques:'2027-03-28',dorayaki:'2027-04-04',tanabata:'2027-07-07',quatorze:'2027-07-14',halloween:'2027-10-31'};
const dits=[];const ecoute=f=>{const vc=X('_kakinCrie'),vq=X('_quelqueChoseDevant');dits.length=0;sb.__c=x=>{dits.push(String(x).replace(/\u00a0/g,' '));};sb.__q=()=>false;X('_kakinCrie=__c;_quelqueChoseDevant=__q');
  try{return f();}finally{sb.__v=vc;sb.__w=vq;X('_kakinCrie=__v;_quelqueChoseDevant=__w');}};

console.log('\n=== CXV. Les fetes de l\'etal ===');
t('*** chaque fete tombe le bon jour, le jour meme seulement ***',()=>{
  const an={};for(let d=new Date(Date.UTC(2027,0,1));d.getUTCFullYear()===2027;d.setUTCDate(d.getUTCDate()+1)){const j=d.toISOString().slice(0,10),f=fete(j);if(f)an[f]=(an[f]?an[f]+',':'')+j;}
  eq(JSON.stringify(Object.keys(an).sort()),JSON.stringify(Object.keys(JOURS).sort()));Object.keys(JOURS).forEach(f=>eq(an[f],JOURS[f],f));
  eq(Object.keys(X('FETES')).length,9);
});
t('*** Paques se calcule : dates connues de 2026 a 2038, toujours un dimanche ***',()=>{
  const V={2026:'4-5',2027:'3-28',2028:'4-16',2029:'4-1',2030:'4-21',2031:'4-13',2032:'3-28',2033:'4-17',2034:'4-9',2035:'3-25',2036:'4-13',2037:'4-5',2038:'4-25'};
  Object.keys(V).forEach(y=>eq(X('_paques('+y+')').join('-'),V[y],y));
  for(let y=2026;y<2100;y++){const p=X('_paques('+y+')');eq(new Date(Date.UTC(y,p[0]-1,p[1])).getUTCDay(),0,y);}
});
t('*** Nouvel An lunaire : table officielle de 2027 a 2050, avec le bon animal ; ensuite, rien plutot qu\'une date fausse ***',()=>{
  eq(X('LUNAIRE').length,24);X('LUNAIRE').forEach((d,i)=>ok(/^(012[1-9]|013[01]|02[01]\d|0220)$/.test(d),(2027+i)+' : '+d));
  [['2027-02-06','de la Chèvre'],['2028-01-26','du Singe'],['2029-02-13','du Coq'],['2030-02-03','du Chien'],['2031-01-23','du Cochon'],['2032-02-11','du Rat'],['2036-01-28','du Dragon']].forEach(([j,n])=>{eq(fete(j),'lunaire',j);a(j,12,0,()=>eq(X("_voeuFete('lunaire')").replace(/\u00a0/g,' '),'Bonne année '+n+' !'));});
  ['2027-02-07','2030-02-02','2028-02-06'].forEach(j=>ok(fete(j)!=='lunaire',j));
  eq(fete('2049-02-02'),'lunaire','le meme jour que la Chandeleur : la plus rare passe devant');eq(fete('2050-02-02'),'chandeleur');
  for(let d=1;d<29;d++)ok(fete('2051-02-'+String(d).padStart(2,'0'))!=='lunaire','2051');
});
t('Noel, le Nouvel An et les jours ordinaires ne bougent pas',()=>{
  ['2026-12-24','2026-12-31','2027-01-01','2027-01-02','2027-05-05','2027-08-28'].forEach(j=>{eq(fete(j),'',j);a(j,12,0,()=>eq(X('_decorMaintenant().feu'),false,j));});
  eq(X('_decorDuMoment(12,11,24).noel'),true);eq(X('_decorDuMoment(20,11,31).fete'),'reveillon');
  [['2026-12-24','noel'],['2027-01-01','fete'],['2027-07-20','paille'],['2027-05-05','fleur'],['2027-11-05','']].forEach(([j,v])=>a(j,12,0,()=>{X('_majChapeauKakin()');eq(X('KAKIN_CHAPEAU'),v,j);}));
});
t('*** feu d\'artifice : le 14 juillet des 21 h, pas avant l\'aube ; le soir du Nouvel An lunaire ***',()=>{
  [['2027-07-14',20,false],['2027-07-14',21,true],['2027-07-14',23,true],['2027-07-14',1,false],['2027-07-15',0,false],['2027-02-06',12,false],['2027-02-06',19,true],['2027-02-06',23,false],['2027-10-31',21,false]].forEach(([j,h,v])=>a(j,h,0,()=>eq(X('_decorMaintenant().feu'),v,j+' '+h+' h')));
});
t('*** le 14 juillet, Kakin veille jusqu\'a minuit ; les autres fetes, il se couche comme d\'habitude ***',()=>{
  [['2027-07-14',22,false],['2027-07-14',23,false],['2027-07-15',0,true],['2027-07-14',3,true],['2027-10-31',22,true],['2027-02-06',23,true],['2027-07-07',22,true]].forEach(([j,h,v])=>a(j,h,0,()=>eq(X('_kakinDort()'),v,j+' '+h+' h')));
});
t('*** un chapeau par fete, et jamais un bras qui s\'etire, dans toutes les scenes ***',()=>{
  const px=[];sb.__c={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(i){px.push(i.data);}};
  const img=(chap,h,t2)=>{sb.__h=chap;sb.__m=h;sb.__t=t2;X('KAKIN_CHAPEAU=__h');px.length=0;X('_kakinScene(__c,__m,__t)');return Buffer.from(px[0]).toString('base64');};
  X('_pxStats.horsPortee=0');const vus={};
  try{Object.keys(JOURS).forEach(f=>a(JOURS[f],12,0,()=>{X('_majChapeauKakin()');const c=X('KAKIN_CHAPEAU');eq(c,X("FETES['"+f+"'].chap"),f);
      ['saut','pouce','assis_repu','coucou','victoire','oups'].forEach(h=>{for(let i=0;i<4.4;i+=0.4)img(c,h,i);});vus[c]=img(c,'pouce',0.5);}));
    ['crepe','coeur','bougie'].forEach(h=>{ok(X('HUMEURS_KAKIN').indexOf(h)>=0,h);for(let i=0;i<7;i+=0.1)img('',h,i);});
    ok(img('','crepe',0.1)!==img('','crepe',0.9),'la crepe vole');ok(img('','bougie',1)!==img('','bougie',3),'la bougie s\'eteint');
  }finally{X("KAKIN_CHAPEAU=''");}
  eq(X('_pxStats.horsPortee'),0);eq(new Set(Object.values(vus)).size,Object.keys(vus).length,'deux chapeaux identiques');eq(Object.keys(vus).length,9);
});
t('*** dessins en lettres : chaque lettre a sa couleur, objets poses entre Kakin et les bols, sous le texte ***',()=>{
  const OC=X('ETAL_OC');
  Object.keys(JOURS).forEach(f=>{const o=X("ETAL_OBJETS['"+f+"']");ok(o&&o.length,'objet '+f);ok(o.length<=12,f+' trop haut : '+o.length);o.forEach((l,i)=>{eq(l.length,o[0].length,f+' ligne '+i);ok(l.length<=30,f+' trop large');[...l].forEach(c=>ok(c==='.'||OC[c],f+' : lettre '+c));});});
  const SPR=X('FETE_SPR');Object.keys(SPR).forEach(k=>SPR[k].forEach((l,i)=>{eq(l.length,SPR[k][0].length,k+' ligne '+i);[...l].forEach(c=>ok(/[.\d]/.test(c)||OC[c],k+' : lettre '+c));}));
});
t('*** les neuf decors se dessinent sans erreur, jour et nuit, telephone, grand ecran et ecran de connexion ***',()=>{
  let n=0,coul=new Set(),mauvais=[];sb.__x={save(){},restore(){},beginPath(){},rect(){},clip(){},set fillStyle(v){coul.add(v);},fillRect(x,y,w,h){n++;if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)mauvais.push([x,y,w,h]);}};
  Object.keys(JOURS).forEach(f=>[10,13,21].forEach(h=>a(JOURS[f],h,0,()=>[[195,195,0,false],[320,216,52,false],[195,195,0,true]].forEach(([W,L,X0,porte])=>{
    sb.__G={W,H:porte?320:198,L,X0,y0:porte?197:75,yC:porte?309:187,porte};n=0;
    X('(function(){var m=_decorMaintenant(),cl=!!ETAL_CIELS[m.ciel].clair;_feteCielFond(__x,m,__G,cl);_feteMur(__x,m,__G);for(var t=0;t<20;t+=1.7)[false,true].forEach(function(fixe){_feteCiel(__x,t,m,__G,cl,fixe);_feteFlocon(__x,m,10,10,t>5);_feteGuirlande(__x,t,m,__G,cl,t<15,fixe);_feteDevant(__x,t,m,__G,cl,t<15,fixe,m.jour==="paques"?{ok:[3,0],vol:{i:0,e:t/10}}:null);});})()');
    ok(n>300,f+' : presque rien de dessine ('+n+')');}))));
  eq(mauvais.length,0,'rectangles vides ou illisibles '+JSON.stringify(mauvais.slice(0,3)));coul.forEach(c=>ok(/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(c),'couleur '+c));
});
t('*** le voeu : a la premiere ouverture du jour, une fois par appareil ; jamais un jour ordinaire, jamais quand il dort ***',()=>ecoute(()=>{
  delete LS.dz_fete;Object.keys(JOURS).forEach(f=>{dits.length=0;a(JOURS[f],12,0,()=>{X('Etal.etat.joie=-1;_souhaiterAn()');X('Etal.etat.joie=-1;_souhaiterAn()');eq(X('Etal.etat.humeur'),X("FETES['"+f+"'].h"),f);});eq(dits.length,1,f);ok(dits[0].length>8,f);eq(LS.dz_fete,JOURS[f]);});
  X('Etal.etat.joie=-1');dits.length=0;a('2027-05-05',12,0,()=>X('_souhaiterAn()'));delete LS.dz_fete;a('2027-10-31',23,0,()=>X('_souhaiterAn()'));eq(dits.length,0);ok(!('dz_fete' in LS),'rien retenu s\'il dort');ok(!('dz_an' in LS),'les voeux du Nouvel An sont a part');
}));
t('*** toucher Kakin un jour de fete : il joue la fete, chaque scene existe ; un jour ordinaire, ses scenes habituelles ***',()=>ecoute(()=>{
  const H=X('HUMEURS_KAKIN');
  Object.keys(JOURS).forEach(f=>{dits.length=0;a(JOURS[f],12,0,()=>{for(let i=0;i<3;i++)X('Etal.etat.joie=-1;toucherKakin()');X("FETES['"+f+"'].joue").forEach(j=>ok(H.indexOf(j[0])>=0,f+' : '+j[0]));});eq(dits.length,3,f);dits.forEach(d=>ok(d&&d!=='undefined',f+' : bulle vide'));});
  const jour=(h)=>{dits.length=0;a('2027-07-14',h,0,()=>{for(let i=0;i<3;i++)X('Etal.etat.joie=-1;toucherKakin()');});return dits.join('|');};ok(/ce soir/.test(jour(12)));ok(/belle bleue/.test(jour(22)));
  dits.length=0;a('2027-05-05',12,0,()=>X('toucherKakin()'));ok(X('_KAKIN_JOUE').some(x=>x[1].replace(/\u00a0/g,' ')===dits[0]),dits[0]);
}));
t('*** chasse aux oeufs : cinq boutons, un de moins a chaque oeuf, memoire de l\'annee, bravo au dernier ***',()=>ecoute(()=>{
  delete LS.dz_oeufs;const nb=()=>(X('_htmlOeufs()').match(/<button/g)||[]).length,P=f=>a('2027-03-28',12,0,f);X('Etal.etat.joie=-1');
  P(()=>{eq(nb(),5);X('toucherOeuf(3)');eq(nb(),4);X('toucherOeuf(3)');eq(LS.dz_oeufs,'2027:3','deux fois le meme');ok(X('_htmlOeufs()').indexOf('data-oeuf="3"')<0);
    X('toucherKakin()');ok(/reste quatre/.test(dits[dits.length-1]),dits[dits.length-1]);
    [0,4,1].forEach(i=>X('toucherOeuf('+i+')'));eq(dits[dits.length-1],'Plus qu’un !');X('toucherOeuf(2)');eq(dits[dits.length-1],'Les cinq ! Bravo !');eq(nb(),0);eq(X('Etal.etat.humeur'),'victoire');
    X('Etal.etat.joie=-1;toucherKakin()');eq(dits[dits.length-1],'Tu les as tous trouvés !');});
  a('2028-04-16',12,0,()=>eq(nb(),5,'une nouvelle chasse chaque annee'));
  a('2027-03-29',12,0,()=>{eq(nb(),0,'le lendemain');delete LS.dz_oeufs;X('toucherOeuf(1)');ok(!('dz_oeufs' in LS),'hors Paques');});
  LS.dz_oeufs='2027:9x31133';P(()=>eq(X('_oeufsTrouves()').join(),'3,1','memoire abimee'));delete LS.dz_oeufs;
}));
t('un oeuf ne se cache jamais sous un pan, sous Kakin ni sous le chiffre (zone de 40 px)',()=>{
  const G={W:195,H:198,L:195,X0:0,y0:75,yC:187};sb.__G=G;const zones=[['pans',48,176,336,276],['Kakin',18,258,146,374],['chiffre',158,283,378,344],['reglages',330,12,372,54],['jours',10,63,380,118]];
  for(let i=0;i<5;i++){const o=X('_placeOeuf('+i+',__G)'),x=o[0]*2-20,y=o[1]*2-20+(i===1?7:0);zones.forEach(([n,a1,b1,a2,b2])=>{const dx=Math.min(x+40,a2)-Math.max(x,a1),dy=Math.min(y+40,b2)-Math.max(y,b1);ok(!(dx>2&&dy>2),'oeuf '+i+' sur '+n+' ('+dx+' x '+dy+')');});}
});
t('ecran de connexion : Kakin souhaite la fete, les mots tiennent dans la bulle',()=>{
  X("_auth={mode:'accueil',email:'',ident:'',msg:'',occupe:false}");
  Object.keys(JOURS).forEach(f=>a(JOURS[f],12,0,()=>{const k=X('_poKakin()');eq(k.h,'coucou',f);ok(/\nInstalle-toi\.$/.test(k.t),f);ok(!/^Bienvenue/.test(k.t),f);ok(k.t.split('\n')[0].length<=32,f+' : '+k.t);}));
  a('2027-05-05',12,0,()=>eq(X('_poKakin().t'),'Bienvenue ! Installe-toi.'));
});
/* l'etal monte pour de vrai dans un faux canvas : coul = couleurs peintes a l'ecran, boucle = l'image suivante */
const scene=f=>{const coul=[],ctx=log=>{const x={fillStyle:'',save(){},restore(){},translate(){},beginPath(){},rect(){},clip(){},clearRect(){},drawImage(){},putImageData(){},
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),fillRect(){if(log)log.push(x.fillStyle);}};return x;};
  const el=(id,o,log)=>{const c=ctx(log);return Object.assign(docEl(id),{clientWidth:390,clientHeight:396,isConnected:true,getContext:()=>c,getBoundingClientRect:()=>({bottom:400})},o||{});};
  const rid=[];el('etal-hero');el('etal-decor',null,coul);el('etal-rideau',null,rid);
  const vc=sb.document.createElement,vr=sb.requestAnimationFrame;let suite=null,now=mt*1000;
  sb.document.createElement=()=>{const c=ctx(null);return{getContext:()=>c};};sb.requestAnimationFrame=g=>{suite=g;return 1;};sb.document.documentElement.style.setProperty=()=>{};
  const monter=()=>{coul.length=0;X("Etal.monter({niveaux:[0,0,0,0],etats:['','','',''],plats:[]})");};
  try{return f({coul,rid,monter,boucle:()=>{now+=30000;mt=now/1000;coul.length=0;rid.length=0;suite(now);}});}
  finally{sb.document.createElement=vc;sb.requestAnimationFrame=vr;X('Etal.etat.raf=0;Etal.etat.rev=0;Etal.etat.niv=0;Etal.etat.F=null;Etal.etat.joie=-1');['etal-hero','etal-decor','etal-rideau'].forEach(i=>delete reg[i]);}};

t('Nouvel An lunaire : la table entiere, annee par annee',()=>{
  eq(X('LUNAIRE').join(),'0206,0126,0213,0203,0123,0211,0131,0219,0208,0128,0215,0204,0124,0212,0201,0122,0210,0130,0217,0206,0126,0214,0202,0123');
  eq(fete('2033-01-31'),'lunaire');eq(fete('2034-02-19'),'lunaire');
});
t('14 juillet : rien entre minuit et 1 h ; les fusees sont vraiment peintes le soir',()=>{
  [0,0.5].forEach(h=>a('2027-07-14',h,0,()=>eq(X('_decorMaintenant().feu'),false,h+' h')));
  scene(s=>{const bleu=()=>s.coul.filter(k=>/^#6f8ff0/i.test(k)).length;
    a('2027-07-14',12,0,()=>s.monter());eq(bleu(),0,'midi');
    let n=0;a('2027-07-14',22,0,()=>{for(let i=0;i<6;i++){mt+=0.7;s.monter();n+=bleu();}});ok(n>20,'aucune fusee ('+n+')');});
});
t('*** l\'appli restee ouverte : le jour change, le decor, le chapeau et le voeu suivent ***',()=>ecoute(()=>scene(s=>{
  delete LS.dz_fete;a('2027-10-30',12,0,()=>{s.monter();eq(X('KAKIN_CHAPEAU'),'');});eq(dits.length,0);
  a('2027-10-31',12,0,()=>{s.boucle();eq(X('KAKIN_CHAPEAU'),'sorciere');eq(dits.length,1,'voeu');eq(LS.dz_fete,'2027-10-31');});
})));
t('*** rideau baisse : un oeuf ne se ramasse pas ***',()=>ecoute(()=>a('2027-03-28',23,0,()=>{
  delete LS.dz_oeufs;X('Etal.etat.t0=0;Etal.etat.dernClic=0;Etal.etat.niv=0;Etal.etat.rev=0');
  try{X('Etal.agacer();Etal.agacer();Etal.agacer()');mt+=X('FERME_BAS');eq(X('Etal.clos()'),true,'boutique fermee');X('toucherOeuf(0)');ok(!('dz_oeufs' in LS),'ramasse a travers le rideau');}
  finally{X('Etal.etat.rev=0;Etal.etat.niv=0');}
})));
t('les boutons des oeufs sont dans l\'etal, poses sur leurs dessins',()=>a('2027-03-28',12,0,()=>scene(s=>{
  delete LS.dz_oeufs;eq((X("_htmlEtal(S.today)").match(/data-oeuf=/g)||[]).length,5,'boutons dans l\'etal');
  const b=[0,1,2,3,4].map(i=>({style:{},getAttribute:()=>String(i)})),vq=sb.document.querySelectorAll;sb.document.querySelectorAll=q=>q==='.oeuf'?b:[];
  try{s.monter();}finally{sb.document.querySelectorAll=vq;}
  sb.__G={W:195,H:198,L:195,X0:0,y0:75,yC:187};
  b.forEach((e,i)=>{const o=X('_placeOeuf('+i+',__G)');eq(e.style.left,(o[0]*2-20)+'px','oeuf '+i);eq(e.style.top,(o[1]*2-20+(i===1?7:0))+'px','oeuf '+i);});
})));
t('la deconnexion oublie la chasse aux oeufs',()=>{LS.dz_oeufs='2027:013';X("_effacerDonneesLocales('u1')");ok(!('dz_oeufs' in LS),LS.dz_oeufs);});
t('*** l\'etal monte les neuf fetes : aucune couleur invalide, lanternes comprises ***',()=>scene(s=>{
  Object.keys(JOURS).forEach(f=>[12,22].forEach(h=>a(JOURS[f],h,0,()=>{s.monter();ok(s.coul.length>300,f);
    const m=s.coul.find(k=>!/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(k));ok(!m,f+' : couleur '+m);})));
}));
t('confettis le jour du dorayaki quand il fait la fete',()=>a(JOURS.dorayaki,12,0,()=>scene(s=>{
  const conf=()=>{const A=X('AN_FEUX');return s.coul.filter(k=>A.indexOf(k)>=0).length;};
  X('Etal.etat.joie=-1');s.monter();const avant=conf();X("Etal.feter(7,'bougie')");s.monter();ok(conf()>=avant+50,avant+' puis '+conf());
})));
t('toucher Kakin a Halloween : il ouvre un oeil (variante de la scene)',()=>ecoute(()=>a(JOURS.halloween,12,0,()=>{
  let vu='';for(let i=0;i<3;i++){X('Etal.etat.joie=-1;toucherKakin()');if(X('Etal.etat.humeur')==='cache')vu=X('Etal.etat.v');}eq(vu,'oeil');
})));
t('chaque fete a son chapeau dessine : aucune ne reste tete nue',()=>{
  const px=[];sb.__c={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(i){px.push(i.data);}};
  const img=c=>{sb.__h=c;X('KAKIN_CHAPEAU=__h');px.length=0;X("_kakinScene(__c,'pouce',0.5)");return Buffer.from(px[0]).toString('base64');};
  try{const nu=img('aucun');Object.keys(JOURS).forEach(f=>ok(img(X("FETES['"+f+"'].chap"))!==nu,f+' : tete nue'));}finally{X("KAKIN_CHAPEAU=''");}
});
t('rideau baisse un jour de fete : la guirlande du jour reste devant',()=>a(JOURS.valentin,23,0,()=>scene(s=>{
  X('Etal.etat.t0=0;Etal.etat.dernClic=0;Etal.etat.niv=0;Etal.etat.rev=0');s.monter();
  X('Etal.agacer();Etal.agacer();Etal.agacer()');mt+=X('FERME_BAS');X('Etal.ajuster()');
  ok(s.rid.some(k=>k==='#a8406a'),'fil de la guirlande absent du rideau');
})));
t('*** stockage de l\'appareil plein : un seul voeu, et la chasse aux oeufs va jusqu\'au bout ***',()=>ecoute(()=>{
  const vrai=sb.localStorage.setItem;delete LS.dz_fete;delete LS.dz_oeufs;sb.localStorage.setItem=()=>{throw new Error('QuotaExceededError');};
  try{a('2027-03-28',12,0,()=>{for(let i=0;i<3;i++)X('Etal.etat.joie=-1;_souhaiterAn()');eq(dits.length,1,'voeux');
    for(let i=0;i<5;i++)X('toucherOeuf('+i+')');eq(X('_oeufsTrouves().length'),5);eq(dits[dits.length-1],'Les cinq ! Bravo !');eq((X('_htmlOeufs()').match(/<button/g)||[]).length,0);});}
  finally{sb.localStorage.setItem=vrai;X("_voeuDit='';_oeufsMem='';Etal.etat.joie=-1");}
}));
t('*** toucher Kakin pendant son voeu : il joue la scene de ce qu\'il dit ***',()=>ecoute(()=>{
  ['valentin','halloween','chandeleur','patrick'].forEach(f=>a(JOURS[f],12,0,()=>{X('Etal.etat.joie=-1');delete LS.dz_fete;X('_souhaiterAn()');const J=X("FETES['"+f+"'].joue");
    for(let i=0;i<3;i++){X('toucherKakin()');const d=dits[dits.length-1],s=J.find(j=>j[1].replace(/\u00a0/g,' ')===d);ok(s,f+' : '+d);eq(X('Etal.etat.humeur'),s[0],f+' « '+d+' »');if(s[2])eq(X('Etal.etat.v'),s[2],f);}}));
  X('Etal.etat.joie=-1');
}));
(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' : '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
