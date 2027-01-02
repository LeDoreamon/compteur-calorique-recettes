// « Il ne manque qu'un ingrédient » (02/01/2027, idee validee par Liam) : recettes du moment a un article pres, regroupees par
// article, et le bouton « Aux courses ».
const {sb,docEl}=require('./sb.js');const vm=require('vm');const X=c=>vm.runInContext(c,sb),S=sb.S;
let ok_=0,ko=0;const t=(n,f)=>{try{f();ok_++;console.log('  ok  '+n);}catch(e){ko++;console.log('  KO  '+n+' -> '+(e&&e.message));}};
const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error((m||'')+' attendu '+JSON.stringify(b)+' obtenu '+JSON.stringify(a));},ok=(c,m)=>{if(!c)throw new Error(m||'faux');};
const plat=h=>String(h).replace(/<[^>]*>/g,' ').replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').trim();
X('_loaded=true');const RCP=X('RCP'),orig=RCP.slice();
const art=(id,name,qty,unit,o)=>Object.assign({id,name,qty,unit:unit||'g',mac100:{kcal:100,prot:10,gluc:10,lip:2}},o||{});
const rec=(id,name,used,slots,o)=>Object.assign({id,name,slots:slots||['dinner'],used:used.map(u=>({id:u[0],qty:u[1],n:u[2],flex:u[3]})),steps:['Cuire.'],kcal:500,prot:40,gluc:40,lip:10,profile:X('ACTIVE_PROFILE')},o||{});
function decor(recettes){
  S.inv={frigo:[art('cr','Crème fraîche',0),art('po','Poulet',900),art('ja','Jambon blanc',20)],congelateur:[],placards:[art('ri','Riz',null),art('sa','Sauce tomate',70),art('th','Thon',0)],epices:[]};
  S.shop={list:[],graveyard:[]};S.waiting=[];S.dayMeals={};S.favs=[];S.ingNames={};S.openRec=null;S.mainTab='recipes';S.mealTab='dinner';X("_unTout='';S.recTri='';S.recTriDir=1;");
  RCP.length=0;recettes.forEach(r=>RCP.push(r));
}
const base=()=>[rec('a','Poulet riz',[['po',150],['ri',80]]),rec('b','Poulet crème',[['po',150],['cr',30]]),rec('c','Riz crème',[['ri',80],['cr',50]]),rec('d','Riz jambon',[['ri',80],['ja',60]]),
  rec('e','Crème thon',[['cr',30],['th',100]]),rec('f','Bolo',[['ri',80],['sa',140]],['lunch']),rec('g','Riz thon',[['ri',80],['th',100]],['lunch','dinner'])];
const groupes=s=>X('_presqueFaisables('+JSON.stringify(s||'dinner')+')').map(e=>e.n+':'+e.rec.map(r=>r.id).join(''));
const clic=(d)=>{const el={dataset:d};X('_onActionClick')({target:{closest:()=>el}});};
const liste=()=>S.shop.list.filter(i=>!i.achete).map(i=>i.name);

console.log('\n=== CXXVIII. Il ne manque qu\'un ingredient : le calcul ===');
t('*** regroupe par article, ceux qui debloquent le plus de recettes d\'abord, puis par nom ***',()=>{
  decor(base().reverse());eq(groupes(),['Crème fraîche:cb','Jambon blanc:d','Thon:g']);eq(groupes('lunch'),['Sauce tomate:f','Thon:g']);eq(groupes('breakfast'),[]);
  decor(base().concat(rec('h','Thon 2',[['th',50]]),rec('i','Thon 3',[['th',60]])));eq(groupes(),['Thon:ghi','Crème fraîche:bc','Jambon blanc:d'],'le nombre passe avant le nom');
});
t('*** ni les recettes faisables, ni celles a qui il manque deux articles ***',()=>{decor(base());ok(!/[ae]/.test(groupes().map(x=>x.split(':')[1]).join('')),groupes().join());});
t('article au choix (flex), stock illimite : jamais manquants ; article « presque assez » : manquant',()=>{
  decor([rec('a','Un',[['po',150],['cr',30,'Crème',true]]),rec('b','Deux',[['ri',500]]),rec('c','Trois',[['ja',20]]),rec('d','Quatre',[['ja',21]])]);eq(groupes(),['Jambon blanc:d']);
});
t('le meme article deux fois dans une recette : un seul manque, quantites additionnees',()=>{
  decor([rec('a','Double',[['ri',80],['cr',30],['cr',20]])]);const e=X("_presqueFaisables('dinner')");eq(e.length,1);eq([e[0].min,e[0].max],[50,50]);eq(X("missingIngredients(RCP[0])").join(),'Crème fraîche');
});
t('*** recette d\'un autre compte, sans moment, ou deja cuisinee aujourd\'hui : absente ***',()=>{
  decor([rec('a','Autre',[['cr',30]],['dinner'],{profile:'quelquun'}),rec('b','Pause',[['cr',30]],[]),rec('c','Faite',[['cr',30]])]);S.dayMeals[S.today]=[{rid:'c',mult:1,slot:'dinner'}];eq(groupes(),[]);
  S.dayMeals={};eq(groupes(),['Crème fraîche:c']);
});
t('*** juste assez en stock : pas un manque ; un article au choix en plus : pas un manque non plus ***',()=>{
  decor([rec('a','Deux',[['ja',20],['cr',30]]),rec('b','Choix',[['th',50,'Thon',true],['cr',10]])]);eq(groupes(),['Crème fraîche:ab']);S.favs=['b'];eq(groupes(),['Crème fraîche:ba'],'meme ordre que la grille : favori d\'abord');
});
t('deux lignes du meme article, dont une seule depasse : la quantite totale',()=>{decor([rec('a','A',[['cr',30],['cr',20]])]);S.inv.frigo[0].qty=25;eq(X("_presqueFaisables('dinner')").map(e=>[e.min,e.max]),[[50,50]]);});
t('*** un plat maison fini se prepare, il ne s\'achete pas ***',()=>{
  decor([rec('a','Gratin',[['plat_1',1,'Bolo maison'],['ri',50]]),rec('b','Duo',[['plat_1',1],['cr',30]])]);S.inv.frigo.push({id:'plat_1',name:'Bolo maison',qty:0,unit:'parts',plat:{parts:4}});
  const v=()=>{eq(groupes(),[]);ok(/Il te manque : Bolo maison/.test(X('renderCardBottom(RCP[0])')));ok(!/manque-courses/.test(X('renderCardBottom(RCP[0])')),'bouton');clic({action:'manque-courses',rid:'b'});eq(liste(),['Crème fraîche']);S.shop.list=[];};
  v();S.inv.frigo.pop();v();   /* plat deja retire du stock */
});
t('compte sans catalogue : les recettes communes ont un vrai nom d\'ingredient',()=>{decor([]);RCP.push.apply(RCP,orig.filter(r=>/^shaker_whey/.test(r.id)));S.inv={frigo:[],congelateur:[],placards:[],epices:[]};eq(groupes('snack'),[],'jamais eu : rien a proposer');
  eq(X('missingIngredients(RCP[1])'),['Clear whey','Gourdes de compotes']);S.inv.placards.push(art('whey','Clear whey',0));eq(groupes('snack'),['Clear whey:shaker_whey']);});
t('article supprime du stock : nom garde par la recette ou appris ; nom inconnu : recette ecartee, jamais un code a l\'ecran',()=>{
  decor([rec('a','Parm',[['cx_1',20,'Parmesan']])]);eq(groupes(),['Parmesan:a']);
  decor([rec('a','Parm',[['cx_1',20]])]);eq(groupes(),[]);eq(X('missingIngredients(RCP[0])').join(),'un ingrédient supprimé');ok(!/cx_1/.test(X('renderCardBottom(RCP[0])').replace(/data-\w+="[^"]*"/g,'')),'code affiche');ok(!/manque-courses/.test(X('renderCardBottom(RCP[0])')),'bouton sans nom');
  S.ingNames={cx_1:'Comté'};eq(groupes(),['Comté:a']);
});
t('article renomme : le nom actuel du stock, comme dans « Ce qu\'il faut »',()=>{decor([rec('a','R',[['cr',30,'Vieux nom']])]);eq(groupes(),['Crème fraîche:a']);eq(X('missingIngredients(RCP[0])').join(),'Crème fraîche');});

console.log('\n=== CXXIX. Il ne manque qu\'un ingredient : l\'ecran ===');
const page=()=>X('renderRecettes()');
t('*** la quantite aide a acheter : « il en faut 30 à 50 g », « reste 70 g, il en faut 140 g » ***',()=>{
  decor(base());let h=plat(page());ok(/Il ne manque qu’un ingrédient Crème fraîche il en faut 30 à 50 g Aux courses Poulet crème \d+ kcal, \d+ g prot\. Riz crème/.test(h),h);ok(/Jambon blanc reste 20 g, il en faut 60 g/.test(h),h);
  S.mealTab='lunch';h=plat(page());ok(/Sauce tomate reste 70 g, il en faut 140 g Aux courses Bolo/.test(h),h);
  decor([rec('a','Parm',[['cx_1',20,'Parmesan']])]);ok(/Parmesan pas dans ton stock Aux courses/.test(plat(page())),plat(page()));
});
t('*** lien en haut vers la section, seulement quand elle est loin (plus de deux recettes au-dessus) ***',()=>{
  decor(base());ok(!/un-va/.test(page()),'une seule recette au-dessus');
  decor(base().concat(rec('x','X',[['ri',80]]),rec('y','Y',[['ri',90]])));ok(/data-action="un-va">4 autres à un ingrédient près</.test(page()),page().slice(0,900));
  decor([rec('a','A',[['ri',1]]),rec('b','B',[['ri',1]]),rec('c','C',[['ri',1]]),rec('d','D',[['cr',1]])]);ok(/un-va">Une autre à un ingrédient près</.test(page()));
  let vise=null;docEl('rec-un').scrollIntoView=o=>{vise=o;};clic({action:'un-va'});eq(vise&&vise.block,'start');
});
t('*** seulement sur les quatre moments : ni Favoris, ni Mes recettes, ni À finir vite ***',()=>{
  decor(base());S.favs=['b'];['favs','perso','urgent'].forEach(k=>{S.mealTab=k;ok(!/rec-un|un-va/.test(page()),k);});['dinner','lunch'].forEach(k=>{S.mealTab=k;ok(/id="rec-un"/.test(page()),k);});
  decor([rec('a','A',[['ri',1]])]);ok(!/rec-un|un-va/.test(page()),'rien a un ingredient pres');
});
t('*** rien de faisable : le message reste, et la section propose quand meme une issue ***',()=>{decor([rec('b','B',[['cr',30]])]);const h=plat(page());ok(/(Aucune recette faisable|Pas encore de recettes).*Il ne manque qu’un ingrédient Crème fraîche/.test(h),h);});
t('*** plus de cinq articles : cinq d\'abord, puis « Voir les N autres » ; l\'onglet voisin repart replie ***',()=>{
  const l=[],inv=[];for(let i=0;i<7;i++){inv.push(art('z'+i,'Art '+i,0));l.push(rec('r'+i,'Rec '+i,[['z'+i,10]],['lunch','dinner']));}
  decor(l);S.inv.frigo=inv;const n=()=>(page().match(/class="un"/g)||[]).length;
  eq(n(),5);ok(/Voir les 2 autres ingrédients/.test(page()));clic({action:'un-tout'});eq(n(),7);ok(!/un-tout/.test(page()));S.mealTab='lunch';eq(n(),5);
  RCP.pop();ok(/Voir l’autre ingrédient/.test(plat(page())),plat(page()));
});

t('*** un article dans beaucoup de recettes : trois, puis « et N autres recettes » ; quatre tiennent sans bouton ***',()=>{
  const l=[];for(let i=0;i<7;i++)l.push(rec('r'+i,'Rec '+i,[['cr',10+i]]));decor(l);const n=()=>(page().match(/class="un-r"/g)||[]).length;X('_unPlus={}');
  eq(n(),3);ok(/et 4 autres recettes/.test(page()));ok(/il en faut 10 à 16 g/.test(plat(page())),'la quantite compte toutes les recettes');clic({action:'un-plus',rid:'r0'});eq(n(),7);ok(!/un-plus/.test(page()));
  decor(l.slice(0,4));X('_unPlus={}');eq(n(),4);ok(!/un-plus/.test(page()));
});
t('unites : « g » par defaut pour une epice, singulier sous deux',()=>{
  decor([rec('a','A',[['pv',1]]),rec('b','B',[['bo',0.5]]),rec('c','C',[['oe',3]])]);S.inv.epices.push(art('pv','Poivre',0,''));S.inv.placards.push(art('bo','Chili',0,'boîtes'));S.inv.frigo.push(art('oe','Oeufs',1,'pcs'));
  const h=plat(page());ok(/Poivre il en faut 1 g/.test(h),h);ok(/Chili il en faut 0,5 boîte /.test(h),h);ok(/Oeufs reste 1 pcs, il en faut 3 pcs/.test(h),h);
});
t('*** compte sans catalogue, rien de faisable mais une issue : pas de « remplis ton stock » au-dessus ***',()=>{
  const vc=sb._catalogue;sb._catalogue=()=>null;decor([rec('a','A',[['cr',30]])]);let h=plat(page());ok(/Aucune recette faisable pour ce moment/.test(h)&&!/Remplis ton stock/.test(h),h);decor([]);h=plat(page());sb._catalogue=vc;ok(/Remplis ton stock/.test(h),h);
});

console.log('\n=== CXXX. « Aux courses » ===');
t('*** le bon rayon : le premier mot reconnu decide, jamais un bout de mot ***',()=>{
  const R={'Boeuf haché':'viande','Bœuf haché':'viande','Œufs':'laitiers','Sauce soja sucrée':'sauces','Country Crisp - Chocolat noir':'collations','Gnocchi de pommes de terre':'pates','Tubes sauce tomate':'sauces','Bouillon légumes':'conserve','Bouillon poulet':'conserve','Vinaigre de riz':'huiles',
    'Lait de coco':'conserve','Ramen instantanés':'pates','Udons':'pates','Miel liquide':'sauces','Panure':'sauces','Compotes':'collations','Frites au four':'surgeles','Pizza jambon':'surgeles','Fromage blanc aux fruits':'laitiers','Yaourts aux fruits 0%':'laitiers','Poulet pané':'viande','Panés de cabillaud':'poissons',
    'Thon en conserve':'poissons','Pommes de terre':'fruitsleg','Laitue':'fruitsleg','Poireaux':'fruitsleg','Eau gazeuse':'boissons','Jus de pomme':'boissons','Huile d\'olive':'huiles','Olives vertes':'conserve','Ail en poudre':'epices','Ail':'fruitsleg','Noix de muscade':'epices','Noix':'collations','Poivrons':'fruitsleg','Poivre':'epices',
    'Sucre blanc':'patisserie','Farine':'patisserie','Galettes de riz':'pates','Vinaigre ménager':'menager','Sacs poubelle 20 L':'menager','Crème visage':'soins','Crème fraîche':'laitiers','Sopalin':'cuisine','Truc inconnu':'divers','':'divers'};
  const ko=Object.keys(R).filter(n=>X('_guessRayon('+JSON.stringify(n)+')')!==R[n]).map(n=>n+' -> '+X('_guessRayon('+JSON.stringify(n)+')')+' au lieu de '+R[n]);if(ko.length)throw new Error(ko.join(' | '));
  const connus=X('SHOP_CATS').map(c=>c.k);X('_RAYONS_AVANT.concat(_RAYONS_MOT)').forEach(x=>ok(connus.includes(x[0]),'rayon inconnu : '+x[0]));
});
t('*** « Crème fraiches » tape a la main : reconnu, pas de doublon ; achete sous ce nom : il revient ***',()=>{
  decor(base());S.shop.list=[{id:'s1',name:'Cremes fraîche',rayon:'laitiers',checked:false}];ok(/Crème fraîche il en faut 30 à 50 g Sur ta liste/.test(plat(page())),plat(page()));clic({action:'manque-courses',rid:'b'});eq(S.shop.list.length,1);
  S.shop.list[0].achete='2026-08-01';clic({action:'manque-courses',rid:'b'});eq([S.shop.list.length,!!S.shop.list[0].achete],[1,false]);X('annulerDernier()');eq(S.shop.list[0].achete,'2026-08-01');
});
t('*** un toucher : sur la liste, avec son lien vers le stock ; le bouton devient « Sur ta liste » ; rien ne bouge ***',()=>{
  decor(base());const av=groupes(),bt=page().match(/<button[^>]*manque-courses[^>]*>/)[0];ok(/data-action="manque-courses" data-rid="b"/.test(bt),bt);let enr=0;const vr=sb.saveState;sb.saveState=()=>{enr++;};clic({action:'manque-courses',rid:'b'});sb.saveState=vr;eq(liste(),['Crème fraîche']);eq(S.shop.list[0].invId,'cr');eq(S.shop.list[0].checked,false);ok(enr>0,'enregistre');
  eq(groupes(),av);const h=plat(page());ok(/Crème fraîche il en faut 30 à 50 g Sur ta liste Poulet crème/.test(h),h);ok(/Jambon blanc .* Aux courses/.test(h),h);
  clic({action:'manque-courses',rid:'b'});eq(liste(),['Crème fraîche'],'pas de doublon');
});
t('*** « Annuler » : la liste comme avant, y compris un article deja achete qui etait revenu ***',()=>{
  decor(base());S.shop.list=[{id:'s1',name:'Lait',rayon:'laitiers',checked:true},{id:'s2',name:'crème fraîche',rayon:'divers',checked:true,achete:'2026-08-01'}];const av=JSON.stringify(S.shop.list);
  clic({action:'manque-courses',rid:'b'});eq(liste(),['Lait','crème fraîche']);eq(S.shop.list.length,2);let enr=0,ren=0;const vs=sb.saveState,vr=sb.render;sb.saveState=()=>{enr++;};sb.render=()=>{ren++;};X('annulerDernier()');sb.saveState=vs;sb.render=vr;eq([enr,ren],[1,1],'enregistre et redessine');eq(JSON.stringify(S.shop.list),av);
  clic({action:'manque-courses',rid:'d'});eq(S.shop.list.length,3);X('annulerDernier()');eq(JSON.stringify(S.shop.list),av);
});
t('*** recette ouverte : tout ce qui manque part d\'un coup, sans toucher a ce qui est deja dans le panier ***',()=>{
  decor(base());S.shop.list=[{id:'s1',name:'Thon',rayon:'poissons',checked:true}];
  ok(/Il te manque : Crème fraîche, Thon.*Cuisiner en remplaçant.*Aux courses/.test(plat(X('renderCardBottom(RCP[4])'))),plat(X('renderCardBottom(RCP[4])')));
  clic({action:'manque-courses',rid:'e'});eq(liste(),['Thon','Crème fraîche']);eq(S.shop.list[0].checked,true,'le thon reste dans le panier');ok(/Sur ta liste/.test(X('renderCardBottom(RCP[4])')));
  decor(base());clic({action:'manque-courses',rid:'e'});eq(liste(),['Crème fraîche','Thon']);ok(/2 articles ajoutés à la liste de courses/.test(docEl('k-annuler').innerHTML||''),docEl('k-annuler').innerHTML);X('annulerDernier()');eq(liste(),[]);
});
t('*** achete mais pas encore range : « À ranger », qui ouvre le Stock et ferme la recette ***',()=>{
  decor(base());S.waiting=[{id:'w1',name:'Creme fraiche'}];ok(/Crème fraîche acheté, pas encore rangé dans ton stock À ranger/.test(plat(page())),plat(page()));clic({action:'manque-courses',rid:'b'});eq(liste(),[],'deja achete');
  S.openRec='b';ok(/data-val="inventory">À ranger/.test(X('renderCardBottom(RCP[1])')));ok(/^ ?Acheté, pas encore rangé dans ton stock : Crème fraîche/.test(plat(X('renderCardBottom(RCP[1])'))),plat(X('renderCardBottom(RCP[1])')));clic({action:'main-tab',val:'inventory'});eq([S.mainTab,S.openRec],['inventory',null]);S.openRec='b';clic({action:'main-tab',val:'inventory'});eq(S.openRec,null,'recette ouverte depuis le Stock');
  decor(base());S.waiting=[{id:'w1',name:'Autre nom',invId:'cr'}];ok(/À ranger/.test(page()),'reconnu par son lien vers le stock');
  decor(base());S.shop.list=[{id:'s1',name:'Autre nom',invId:'cr',checked:false}];ok(/Crème fraîche il en faut 30 à 50 g Sur ta liste/.test(plat(page())),'pareil sur la liste');
});
t('nom a guillemets : l\'attribut ne casse pas le bouton',()=>{decor([rec('a','A',[['cr',30]])]);S.inv.frigo[0].name='Crème “x” & d\'Isigny';ok(/aria-label="Mettre Crème “x” &amp; d(?:'|&#39;)Isigny sur la liste de courses"/.test(page()),page().match(/aria-label="Mettre[^>]*/)+'');});

RCP.length=0;orig.forEach(r=>RCP.push(r));
console.log('\n---- '+ok_+' ok, '+ko+' KO');process.exit(ko?1:0);
