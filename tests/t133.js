// Refonte « l'étal de Kakin » (23/12/2026, maquette validee par Liam) : ciel selon l'heure et la saison, nuit et
// reveils, « Annuler » a la place des confirmations, copie, tri anime, themes, polices, fiche en couleurs
const {sb,docEl}=require('./sb.js');
const vm=require('vm'),fs=require('fs');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const S=sb.S,src=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
const css=src.slice(src.indexOf('<style>'),src.indexOf('</style>')),clair=css.slice(css.indexOf(':root[data-theme="clair"]'));
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
const J=n=>X('shiftDate(S.today,'+n+')');
const prepa=()=>{X("_loaded=true;S.mainTab='accueil';S.displayDate=S.today;S.openRec=null;S.editMode=false;S.invDlcSort=false;TARGETS={kcal:2300,prot:170,gluc:230,lip:70};S.profil={prenom:'T',objectif:'perte'};S.dayMeals={};S.weights=[];S.deletedItems=[];__setBurn({})");
  S.inv={frigo:[{id:'pou',name:'Poulet',qty:500,unit:'g',mac100:{kcal:110,prot:23,gluc:0,lip:2}}],congelateur:[],placards:[],epices:[]};};
const annonce=()=>docEl('k-annuler').innerHTML;

console.log('\n=== CX. Le ciel de l\'etal ===');
const D=(h,m,q)=>X('_decorDuMoment('+h+','+m+','+(q||15)+')');
t('*** le soleil avance dans le ciel d\'heure en heure, de son lever a son coucher (demande de Liam) ***',()=>{
  let av=-1;for(let h=7;h<=20;h++){const d=D(h,5);eq(d.astre,'soleil',h+' h');if(!(d.u>av))throw new Error(h+' h : '+d.u+' apres '+av);av=d.u;}
  if(D(7,5).u>0.2||D(20,5).u<0.8)throw new Error('course incomplete : '+D(7,5).u+' → '+D(20,5).u);
});
t('*** la lune aussi, a travers minuit ***',()=>{
  const u=[22,23,0,1,2,3,4].map(h=>{const d=D(h,11);eq(d.astre,'lune',h+' h');return d.u;});
  for(let i=1;i<u.length;i++)if(!(u[i]>u[i-1]))throw new Error(u.join(' '));
});
t('toute heure de l\'annee : position entre 0 et 1, ciel et saison connus',()=>{
  for(let m=0;m<12;m++)for(let h=0;h<24;h+=0.25){const d=D(h,m);
    if(!(d.u>=0&&d.u<=1)||['matin','midi','soir','nuit'].indexOf(d.ciel)<0||['hiver','printemps','ete','automne'].indexOf(d.saison)<0)throw new Error(m+' '+h+' '+JSON.stringify(d));}
});
t('*** quatre saisons ; Noel du 1er au 26 decembre ***',()=>{
  eq([0,3,6,9].map(m=>D(12,m).saison).join(),'hiver,printemps,ete,automne');
  eq(D(12,11,1).noel,true);eq(D(12,11,26).noel,true);eq(D(12,11,27).noel,false);eq(D(12,10,30).noel,false);
});
t('*** couvre-chef de Kakin : bonnet de Noel, chapeau de paille l\'ete, fleur au printemps, toque sinon ***',()=>{
  const v=S.today;
  try{[['2026-12-10','noel'],['2026-07-10','paille'],['2026-04-10','fleur'],['2026-10-10',''],['2027-01-10','']].forEach(([d,c])=>{S.today=d;X('_majChapeauKakin()');eq(X('KAKIN_CHAPEAU'),c,d);});}
  finally{S.today=v;X('_majChapeauKakin()');}
});
t('un decor en panne n\'empeche jamais l\'appli de s\'afficher (erreur au journal)',()=>{
  prepa();const v=X('_monterEtal');let note='';const n=X('_noterErreur');sb.__n=(s,m)=>{note=s+' '+m;};X("_monterEtal=function(){throw new Error('panne')};_noterErreur=__n");
  try{X('render()');}finally{sb.__v=v;sb.__nn=n;X('_monterEtal=__v;_noterErreur=__nn');}
  if(docEl('root').innerHTML.indexOf('etal-hero')<0)throw new Error('page absente');if(!/decor : panne/.test(note))throw new Error('journal : '+note);
});

console.log('\n=== CXI. Kakin : la nuit et les clics ===');
t('*** il dort de 22 h a 5 h : le clic l\'agace, trois niveaux, puis rien tant qu\'il est fache ***',()=>{
  const vh=sb.heureProfil;let mt=1000;const vp=sb.performance;sb.performance={now:()=>mt*1000};
  try{sb.heureProfil=()=>23;eq(X('_kakinDort()'),true);
    X("Etal.humeur('nuit')");mt+=10;
    const dit=[];for(let i=0;i<3;i++){dit.push(X('Etal.agacer()'));mt+=3;}
    if(dit.some(x=>!x)||new Set(dit).size!==3)throw new Error(dit.join(' | '));
    if(!/FERMÉ/.test(dit[2]))throw new Error('niveau 3 : '+dit[2]);
    eq(X('Etal.agacer()'),'','4e clic');
  }finally{sb.heureProfil=vh;sb.performance=vp;}
});
t('*** troisieme clic : lumieres eteintes, rideau baisse 3 s, puis il remonte doucement (demande de Liam) ***',()=>{
  const F=e=>X('_fermeture('+e+')'),bas=X('FERME_BAS'),haut=bas+3+X('FERME_MONTE');eq(X('FERME_PAUSE'),3);
  eq(F(1).feux.join()+F(1).rideau+F(1).clos,'true,true,true0false','avant');
  eq(F(2).feux.join()+F(2).rideau+F(2).clos,'false,false,false0false','premier coup de cordon : les lumieres d\'abord');
  for(let e=bas;e<bas+3;e+=0.05){const f=F(e);if(f.rideau!==1||!f.clos||f.feux.some(Boolean))throw new Error('ferme a '+e);}
  let av=1;for(let e=bas+3;e<haut;e+=0.05){const f=F(e);if(f.rideau>av||!f.clos)throw new Error('remontee a '+e);if(av-f.rideau>0.06)throw new Error('trop vite a '+e);av=f.rideau;}
  eq(F(haut+0.01).clos,false,'rouvert');eq(F(haut+0.8).feux.join(),'true,true,true','rallume');eq(F(haut+0.8).fini||F(X('FERME_FIN')).fini,true);
  for(let e=0;e<10;e+=0.05){const r=X('_fermeture('+e+',true)').rideau;if(r!==0&&r!==1)throw new Error('mouvement reduit : '+r);}
});
t('*** boutique fermee : pans, chiffre et Kakin ne repondent plus, ni au doigt ni au clavier, puis tout revient ***',()=>{
  const vh=sb.heureProfil,vp=sb.performance,vm0=X('ouvrirMenuAjout');let mt=5000,n=0;sb.performance={now:()=>mt*1000};sb.__m=()=>{n++;};
  try{prepa();sb.heureProfil=()=>23;X("ouvrirMenuAjout=__m;Etal.etat.rev=0;Etal.etat.niv=0;Etal.humeur('nuit')");mt+=20;
    X('toucherKakin()');mt+=1;X('toucherKakin()');mt+=1;eq(X('Etal.clos()'),false);X('toucherKakin()');eq(X('Etal.etat.rev'),3);const t0=mt;
    mt=t0+1;X("toucherPan('dinner')");eq(n,1,'avant la fermeture');
    [2.5,4,5.7,7.5].forEach(e=>{mt=t0+e;eq(X('Etal.clos()'),true,e+' s');X("toucherPan('dinner')");X('toucherKakin()');X('Etal.toquer()');});eq(n,1,'ferme');
    mt=t0+8.2;eq(X('Etal.clos()'),false);X("toucherPan('dinner')");eq(n,2,'rouvert');
  }finally{sb.__v=vm0;X('ouvrirMenuAjout=__v;Etal.etat.rev=0;Etal.etat.niv=0');sb.heureProfil=vh;sb.performance=vp;}
  const h=X('_htmlEtal(S.today)');if(!/id="etal-reste" onclick="if\(!Etal\.clos\(\)\)ouvrirJournee\(\)"/.test(h)||!/<canvas id="etal-rideau"/.test(h))throw new Error('chiffre ou rideau');
  if(!/#etal-rideau \{[^}]*z-index: 3;[^}]*display: none/.test(css))throw new Error('le rideau passe devant');
});
t('il tire vraiment le cordon : la main suit la poignee, sans bras etire, puis il se cache',()=>{
  const c={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};sb.__c=c;X('_pxStats.horsPortee=0');
  for(let e=0;e<X('FERME_BAS');e+=0.05){sb.__e=e;X('_kakinReveil(__c,3,__e)');
    if(e>1.4&&e<X('FERME_TOMBE')){const o=X('_pxDernierPerso');if(Math.abs(o.md[0]-X('CORDON_X'))>0.5||Math.abs(o.md[1]-X('_cordon(__e)'))>0.5)throw new Error('main loin du cordon a '+e);}}
  eq(X('_pxStats.horsPortee'),0,'bras etire :');
  if(!(X('_cordon(FERME_TIRE)')>X('_cordon(FERME_TIRE-0.15)')+4)||!(X('_cordon(FERME_TOMBE)')>X('_cordon(FERME_TOMBE-0.15)')+4))throw new Error('deux coups de cordon');
});
t('il ne se couche que la nuit : une journee passee vue l\'apres-midi le montre debout (retour de Liam)',()=>{
  const vh=sb.heureProfil;
  try{prepa();S.dayMeals[J(-1)]=[{rid:'x',name:'R',slot:'lunch',macros:{kcal:2250,prot:120,gluc:200,lip:60}}];
    const vus=[15,23].map(h=>{sb.heureProfil=()=>h;return X('_coachDuJour(shiftDate(S.today,-1)).humeur');});
    if(vus[0]==='nuit')throw new Error('au lit a 15 h');eq(vus[1]==='nuit'||vus[1]===vus[0],true);
  }finally{sb.heureProfil=vh;}
});
t('le jour, le clic le fait jouer une scene, chaque fois une autre',()=>{
  const vh=sb.heureProfil,joues=[];sb.__h=h=>{joues.push(h);};X('var __eh2=Etal.humeur;Etal.humeur=__h');sb.heureProfil=()=>15;
  try{prepa();for(let i=0;i<4;i++)X('toucherKakin()');}finally{X('Etal.humeur=__eh2');sb.heureProfil=vh;}
  const j=joues.filter(Boolean);if(new Set(j).size<4)throw new Error(j.join());
});

console.log('\n=== CXII. « Annuler » plutot que « Tu es sur ? » ===');
t('*** article retire du stock : remis tel quel, au bon rangement ***',()=>{
  prepa();const v=sb.confirm;let q=0;sb.confirm=()=>{q++;return true;};
  try{X("retirerArticle('frigo','pou')");eq(S.inv.frigo.length,0);eq(q,0,'question');if(!/Poulet : retiré du stock/.test(annonce()))throw new Error(annonce());
    X('annulerDernier()');eq(S.inv.frigo.map(i=>i.id+i.qty).join(),'pou500');eq((S.deletedItems||[]).length,0,'corbeille');}finally{sb.confirm=v;}
});
t('*** pesee retiree : remise a sa date ***',()=>{
  prepa();S.weights=[{d:J(-3),w:90},{d:J(-1),w:89.5}];X("delWeight('"+J(-3)+"')");eq(S.weights.length,1);
  X('annulerDernier()');eq(S.weights.map(x=>x.w).join(),'90,89.5');
});
t('une seule annulation a la fois, la derniere ; rien apres fermeture du bandeau',()=>{
  prepa();S.weights=[{d:J(-3),w:90},{d:J(-1),w:89.5}];X("delWeight('"+J(-3)+"');delWeight('"+J(-1)+"')");X('annulerDernier()');eq(S.weights.map(x=>x.w).join(),'89.5');
  X("delWeight('"+J(-1)+"');fermerAnnuler();annulerDernier()");eq(S.weights.length,0);
});
t('le nom affiche dans le bandeau est neutralise',()=>{X("_annulable('<b>x</b>',null)");if(/<b>/.test(annonce()))throw new Error(annonce());});

console.log('\n=== CXIII. Modifier un repas : copier, retirer, ouvrir la recette ===');
const repas=()=>({rid:'libre',name:'Poulet',slot:'lunch',ings:[{id:'pou',n:'Poulet',qty:100,unit:'g'}],macros:{kcal:110,prot:23,gluc:0,lip:2}});
t('*** les actions visent le repas ouvert ; « La recette » seulement s\'il en vient ***',()=>{
  prepa();const r=X('RCP.find(function(r){return r.used&&r.used.length})');S.dayMeals[S.today]=[repas(),{rid:r.id,name:r.name,slot:'dinner',macros:{kcal:500,prot:40,gluc:40,lip:10}}];
  X('openEditMeal(S.today,0)');let h=docEl('em-actions').innerHTML;
  if(h.indexOf("ouvrirCopie('"+S.today+"',0)")<0||h.indexOf("S.dayMeals['"+S.today+"'][0]")<0||/La recette/.test(h))throw new Error(h);
  X('openEditMeal(S.today,1)');h=docEl('em-actions').innerHTML;if(h.indexOf("_ouvrirRecette('"+r.id+"')")<0)throw new Error(h);
  X('closeEditMeal()');
});
t('*** copier un repas vers un autre jour retire le stock tout de suite ; toute la journee aussi ***',()=>{
  prepa();S.dayMeals[S.today]=[repas()];X("_copierVers(S.today,0,shiftDate(S.today,1))");
  eq(S.inv.frigo[0].qty,400);eq(S.dayMeals[J(1)].length,1);
  prepa();S.dayMeals[S.today]=[repas(),repas()];X("_copierVers(S.today,-1,shiftDate(S.today,1))");eq(S.inv.frigo[0].qty,300);eq(S.dayMeals[J(1)].length,2);
});
t('glisser puis « Demain » : le repas d\'un jour passe se copie vers aujourd\'hui',()=>{
  prepa();const vers=[];const v=sb.copyMealTo;sb.copyMealTo=(d,i,c)=>{vers.push(c);};
  const clic=d=>X('_onActionClick')({target:{closest:()=>({dataset:{action:'copier-demain',day:d,idx:'0'}})}});
  try{clic(S.today);clic(J(-3));clic(J(1));}finally{sb.copyMealTo=v;}
  eq(vers.join(),[J(1),S.today,J(2)].join());
});

console.log('\n=== CXIV. Fiche, tri, themes ===');
t('*** fiche d\'un article : chaque macro a sa couleur, une piece dit son poids (retours de Liam) ***',()=>{
  prepa();const it={id:'oe',name:'Œufs',qty:6,unit:'pcs',pieceG:55,macPiece:{kcal:72,prot:6.3,gluc:0.4,lip:4.8,fib:0}};S.inv.frigo.push(it);sb.__it=it;
  const h=X("_htmlFiche('frigo',__it)");
  ['--orange','--green','--blue','--accent2'].forEach(c=>{if(h.indexOf('var('+c+')')<0)throw new Error('couleur '+c);});
  if(!/pièce \(55 g\)/.test(h))throw new Error('poids d\'une piece : '+h.replace(/<[^>]+>/g,' ').slice(0,200));
  if(/contenance|Contenance/.test(src))throw new Error('contenance pleine');
});
t('*** changer de tri fait glisser les cartes : recettes et dates limites ***',()=>{
  prepa();const v=X('render'),vu=[];sb.__r=()=>{vu.push(S._anim);};X('render=__r');
  try{X("S.recTri='';setRecTri('kcal');toggleRecTriDir();toggleInvDlcSort()");}finally{sb.__v=v;X('render=__v');}
  eq(vu.join(),'tri,tri,tri');eq(S._anim,null);X("S.invDlcSort=false;S.recTri=''");
  if(!/prefers-reduced-motion/.test(src)||src.indexOf("if(_triAvant&&!_mouvementReduit())")<0)throw new Error('mouvement reduit');
});
t('*** apparence : automatique suit le telephone, clair et sombre s\'imposent, retenu sur l\'appareil ***',()=>{
  let tel=true;const vm0=sb.matchMedia;sb.matchMedia=q=>({matches:/light/.test(q)?tel:false,addEventListener(){}});const at={};const de=sb.document.documentElement;const vs=de.setAttribute;de.setAttribute=(k,v)=>{at[k]=v;};
  try{delete LS.dz_theme;eq(X('_appliquerTheme()'),'clair');tel=false;eq(X('_appliquerTheme()'),'sombre');
    X("choisirTheme('clair')");eq(LS.dz_theme,'clair');eq(at['data-theme'],'clair');if(!/class="on" aria-pressed="true" onclick="choisirTheme\('clair'\)"/.test(docEl('set-theme').innerHTML))throw new Error('bouton');
    tel=true;X("choisirTheme('sombre')");eq(at['data-theme'],'sombre');X("choisirTheme('auto')");eq('dz_theme' in LS,false);eq(at['data-theme'],'clair');
    LS.dz_theme='<b>';eq(X('_themeChoisi()'),'auto');delete LS.dz_theme;
  }finally{sb.matchMedia=vm0;de.setAttribute=vs;}
  if(!/<script id="theme-debut">[^<]*dz_theme/.test(src)||src.indexOf('id="theme-debut"')>src.indexOf('<style>'))throw new Error('applique avant le premier affichage');
});
const lum=x=>{const c=[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255).map(v=>v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4));return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];};
const ct=(a,b)=>(Math.max(lum(a),lum(b))+0.05)/(Math.min(lum(a),lum(b))+0.05);
t('*** contraste 4,5:1 au moins, dans les deux themes : textes sur les trois fonds, boutons, aplats ***',()=>{
  const tok=(n,b)=>{const m=b.match(new RegExp('--'+n+': (#[0-9a-f]{6})','i'));return m?m[1]:null;};
  [['sombre',n=>tok(n,css)],['clair',n=>tok(n,clair)||tok(n,css)]].forEach(([nom,v])=>{
    ['text','text2','text3','accent2','gold','green','orange','blue','fib','red','lime','sky','cuivre','congel','warn'].forEach(c=>['bg','bg2','bg3'].forEach(f=>{
      const r=ct(v(c),v(f));if(r<4.5)throw new Error(nom+' : --'+c+' sur --'+f+' = '+r.toFixed(2));}));
    [['sur-or','or'],['sur-aplat','bon-f'],['sur-aplat','haut-f'],['sur-aplat','bas-f']].forEach(([a,b])=>{const r=ct(v(a),v(b));if(r<4.5)throw new Error(nom+' : --'+a+' sur --'+b+' = '+r.toFixed(2));});
    ['accent','rouge-plein'].forEach(b=>{const r=ct('#ffffff',v(b));if(r<4.5)throw new Error(nom+' : blanc sur --'+b+' = '+r.toFixed(2));});
  });
});
t('*** grand ecran : l\'etal garde sa taille au centre, le telephone ne change pas (PC : rideaux « enormes ») ***',()=>{
  const v=w=>X('_largeurEtal('+w+')'),pan=w=>(v(w).l-48)/4;
  [160,187,195,207,215,220,240].forEach(w=>{eq(v(w).l,w,'telephone '+w);eq(v(w).x,0,'bord '+w);});
  [241,250,320,400].forEach(w=>{const o=v(w);eq(o.l,216,'large '+w);if(o.x<12||Math.abs(w-o.l-2*o.x)>1)throw new Error('centrage '+w+' : '+o.x);if(pan(w)>42)throw new Error('rideaux '+pan(w));});
  ['#etal-kakin','#etal-reste','#etal-cri','.k-bulle::before'].forEach(s=>{const i=css.indexOf('var(--x0, 0px)',css.indexOf(s+' {'));if(i<0||i-css.indexOf(s+' {')>400)throw new Error(s+' ne suit pas l\'etal');});
  if(src.indexOf("addEventListener('resize'")<0||typeof X('Etal.ajuster')!=='function')throw new Error('fenetre redimensionnee');
});
t('*** chaque moment a sa couleur, dans toutes les fenetres : lisible dans les deux themes, ni vert ni orange (demande de Liam) ***',()=>{
  const hx=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),mix=(a,b,p)=>'#'+hx(a).map((v,i)=>Math.round(v*p+hx(b)[i]*(1-p)).toString(16).padStart(2,'0')).join('');
  const tok=(n,b)=>(b.match(new RegExp('--'+n+': (#[0-9a-f]{6})','i'))||[])[1];
  const c=['breakfast','lunch','dinner','snack'].map(m=>(css.match(new RegExp('button\\[data-mo="'+m+'"\\] \\{ --c: var\\(--([a-z0-9]+)\\)'))||[])[1]);
  if(c.some(x=>!x)||new Set(c).size!==4||c.some(x=>['green','orange','cuivre','red','lime'].includes(x)))throw new Error(c.join());
  const p=+(css.match(/\[data-mo\]\[aria-pressed="true"\] \{ background: color-mix\(in srgb, var\(--c\) (\d+)%, var\(--bg\)\)/)||[])[1]/100;if(!(p>0.2))throw new Error('teinte '+p);
  [css,clair].forEach((b,k)=>{const v=n=>tok(n,b)||tok(n,css);const f=c.map(n=>mix(v(n),v('bg'),p));if(new Set(f).size!==4)throw new Error('fonds identiques');
    f.forEach((x,i)=>{const r=ct(v('text'),x);if(r<4.5)throw new Error((k?'clair ':'sombre ')+c[i]+' '+r.toFixed(2));});});
  const h=X("_btnMoments('f','dinner')");eq((h.match(/data-mo="/g)||[]).length,4);eq((h.match(/aria-pressed="true"/g)||[]).length,1);
});
t('volet du + : une teinte par case, icone de la meme couleur',()=>{
  prepa();X("ouvrirMenuAjout('lunch')");const h=docEl('menu-ajout-corps').innerHTML,o=h.slice(h.indexOf('k-outils'),h.indexOf('k-petits'));
  const c=[...o.matchAll(/style="--c:var\(--([a-z0-9]+)\)" onclick="menuAjoutAction/g)].map(x=>x[1]);eq(c.length,4);eq(new Set(c).size,4);X('fermerMenuAjout()');
  if(!/\.k-outils button \{[^}]*color-mix\(in srgb, var\(--c, var\(--text\)\) 17%/.test(css)||!/\.k-outils \.k-ic \{ color: var\(--c/.test(css))throw new Error('css');
});
t('*** repas note a la main : son assiette ou son petit dessin, plus jamais la meme casserole beige ***',()=>{
  const v=n=>{sb.__m={rid:'_free_1',name:n};return X('_vignetteRepas(__m)');},d=n=>{sb.__n=n;return X('_dessinRepas(__n)');};
  [['Gourdes de compotes','gourde'],['Compote','compote'],['2 Twix','barre'],['Tranche de pain complet','tartine'],['1 cookie pistache + un club','cookie'],['2 donuts artisanaux','donut'],['Milkshake Bueno','gobelet'],['Part de tiramisu','gateau'],['2 dorayaki chocolat','dorayaki'],['Raclette','fromage'],['Activia bifidus','yaourt'],['Repas',null]].forEach(([n,k])=>{eq(d(n),k,n);
    const h=v(n);if(h.indexOf(X("_PETITS_DESSINS['"+(k||'couverts')+"'][1]"))<0)throw new Error(n+' : mauvais dessin');});
  const vus=['Compote','2 Twix','Raclette','Repas'].map(v);eq(new Set(vus).size,4);
  ['Pâtes carbonara','2 œufs + 100 g de pain complet','Oeufs, bacon & fromage râpé','Country Crisp Chocolat & lait'].forEach(n=>{const h=v(n);if(h.indexOf('mx-auto')>=0||Object.keys(X('_PETITS_DESSINS')).some(k=>{sb.__k=k;return h.indexOf(X('_PETITS_DESSINS[__k][1]'))>=0;}))throw new Error(n+' : attendu une assiette ou un bol');});
  if(v('Double burger et frites').indexOf(X('_PETITS_DESSINS.burger[1]'))<0)throw new Error('burger et frites');
  sb.__m={name:'Repas',ings:[{name:'Riz basmati'},{name:'Poulet'}]};if(X('_vignetteRepas(__m)')===v('Repas'))throw new Error('les ingredients comptent aussi');
  if(/<script|onerror/.test(v('<img src=x onerror=alert(1)>')))throw new Error('nom insere');X('_vignetteRepas(null)');
});
t('*** « pommes de terre » : des cubes rotis, jamais des quartiers de pomme ; les pommes restent des pommes ***',()=>{
  const c=(n,u)=>{sb.__r={name:n,used:(u||[]).map(x=>({n:x}))};return X('_composition(__r)');};
  let o=c('Poulet croustillant au four & pommes de terre rôties',['Aiguillettes de poulet','Panure']);eq(o.base,'patates');eq(o.garn.indexOf('pomme'),-1);
  o=c('Pomme de terre au four');eq(o.base,'patates');o=c('Gnocchi de pommes de terre');eq(o.base,'gnocchi');eq(o.garn.indexOf('pomme'),-1);
  o=c('Fromage blanc & pommes');eq(o.garn.indexOf('pomme')>=0,true);eq(o.base,null);
  if(!/#C98E3A/.test(X("illustrationRecette({id:'t_pdt',name:'Pommes de terre rôties'})")))throw new Error('dessin des cubes');
  eq(X("_fibParNom('Pommes de terre')"),2);eq(X("_fibParNom('Frites au four')"),3);
});
t('« œufs » et « oeufs » sont le meme aliment',()=>{eq(X("_normNom('Œufs')"),'oeufs');eq(X("_normNom('Bœuf haché')"),'boeuf hache');});
t('police embarquee : trois fichiers legers, licence jointe, disponibles hors ligne',()=>{
  ['500','700','800'].forEach(p=>{const f='polices/mplus-'+p+'.woff2',b=fs.readFileSync(f);eq(b.slice(0,4).toString(),'wOF2',f);if(b.length>40000)throw new Error(f+' : '+b.length);
    if(css.indexOf(f)<0)throw new Error('@font-face '+p);if(sw.indexOf(f)<0)throw new Error('absente du cache hors ligne : '+f);});
  if(!/Open Font License/i.test(fs.readFileSync('polices/LICENCE.txt','utf8')))throw new Error('licence');
});
t('*** Jour, Recettes, Stock, Courses et Bilan : plus aucun emoji dans les commandes ***',()=>{
  prepa();S.dayMeals[S.today]=[repas()];S.weights=[{d:J(-30),w:90},{d:J(-1),w:89}];X("S.weightGoal=80;S.shop={list:[{id:'a',name:'Lait',rayon:'laitier',checked:true}],graveyard:[]}");
  ['accueil','recipes','inventory','courses','weight'].forEach(o=>{X("S.mainTab='"+o+"';render()");
    const h=docEl('root').innerHTML.replace(/<button id="btn-reglages"[^]*?<\/button>/g,'').replace(/<span class="io-sym">[^]*?<\/span>/g,'').replace(/<[^>]+>/g,' ');
    const m=h.match(/[\u2600-\u26ff\u2705\u270d-\u270f\u2728\u274c]|[\ud83c-\ud83e][\udc00-\udfff]/);if(m)throw new Error(o+' : '+h.slice(Math.max(0,m.index-40),m.index+30));});
  X("S.mainTab='accueil'");
});
(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' : '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
