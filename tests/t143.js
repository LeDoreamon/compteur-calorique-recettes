// Clavier du telephone (02/01/2027, video d'une utilisatrice : « Pesée du matin » cachee sous le clavier de l'iPhone).
// Tant qu'il est ouvert, les fenetres se calent sur la partie visible (visualViewport truque ici).
const {sb,docEl}=require('./sb.js');const vm=require('vm'),fs=require('fs');const X=c=>vm.runInContext(c,sb);
let ok_=0,ko=0;const t=(n,f)=>{try{f();ok_++;console.log('  ok  '+n);}catch(e){ko++;console.log('  KO  '+n+' -> '+(e&&e.message));}};
const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error((m||'')+' attendu '+JSON.stringify(b)+' obtenu '+JSON.stringify(a));},ok=(c,m)=>{if(!c)throw new Error(m||'faux');};
const html=fs.readFileSync('index.html','utf8'),W=X('window'),D=X('document');
const vv={height:844,offsetTop:0,scale:1,addEventListener(){}},classes=new Set(),vars={};let doigt=true,actif=null;
W.visualViewport=vv;W.innerWidth=390;W.innerHeight=844;W.matchMedia=q=>({matches:/coarse/.test(q)&&doigt,addEventListener(){}});
Object.defineProperty(D,'documentElement',{configurable:true,value:{classList:{toggle:(c,o)=>o?classes.add(c):classes.delete(c),contains:c=>classes.has(c)},style:{setProperty:(k,v)=>{vars[k]=v;}}}});
Object.defineProperty(D,'activeElement',{configurable:true,get:()=>actif});
docEl('etal-hero').getBoundingClientRect=()=>({bottom:400});
const champ=o=>Object.assign({tagName:'INPUT',type:'number',getClientRects:()=>[1],getBoundingClientRect:()=>({top:0,bottom:40,height:40}),closest:()=>null,parentElement:null},o||{});
const cale=fin=>{sb.__fin=fin;X('_caleClavier(__fin)');},la=()=>classes.has('clavier-la');
function repos(){actif=null;vv.height=844;vv.offsetTop=0;vv.scale=1;W.innerWidth=390;W.innerHeight=844;doigt=true;X('_clavPlein=0;_clavLarg=0;_clavOuvert=false');classes.clear();cale();}
const clavier=(h,y)=>{vv.height=h;vv.offsetTop=y||0;cale();};
console.log('\n=== CXXXI. Clavier du telephone ===');
t('*** clavier ouvert : les fenetres prennent la hauteur visible, la ou l\'iPhone a pousse la page ***',()=>{
  repos();eq(la(),false);actif=champ();clavier(508);eq([la(),vars['--vue-y'],vars['--vue-h']],[true,'0px','508px']);
  clavier(508,214.4);eq([la(),vars['--vue-y'],vars['--vue-h']],[true,'214px','508px'],'page poussee');
  clavier(508,0);eq(vars['--vue-y'],'0px','l\'iPhone hesite : on suit le dernier etat');
});
t('*** clavier ferme : tout revient ; meme si l\'iPhone ne le dit pas ***',()=>{
  repos();actif=champ();clavier(508);actif=null;cale();eq(la(),true,'champ quitte, clavier encore la : rien ne saute sous le doigt');vv.height=844;cale();eq(la(),false);
  actif=champ();clavier(508);actif=null;cale(true);eq(la(),false,'securite');cale();eq(la(),false,'et ca ne revient pas');
  actif=champ();clavier(508);cale(true);eq(la(),true,'un champ a toujours le curseur');
});
t('sans clavier, rien : ordinateur, zoom, barre du navigateur, case a cocher, champ d\'une fenetre refermee',()=>{
  repos();actif=champ();doigt=false;clavier(508);eq(la(),false,'souris');
  repos();actif=champ();vv.scale=1.6;clavier(508);eq(la(),false,'zoom');
  repos();actif=champ();clavier(760);eq(la(),false,'84 px de moins');
  repos();actif=champ({type:'checkbox'});clavier(508);eq(la(),false,'case');
  repos();actif=champ({getClientRects:()=>[]});clavier(508);eq(la(),false,'invisible');
  repos();clavier(508);eq(la(),false,'aucun champ');
  repos();actif=champ({tagName:'TEXTAREA'});clavier(508);eq(la(),true,'zone de texte');
});
t('rotation : la hauteur de reference repart de zero',()=>{repos();W.innerWidth=844;W.innerHeight=390;vv.height=390;actif=champ();cale();eq(la(),false);clavier(200);eq(la(),true);});
t('*** fenetre plus haute que la place : le champ remonte, sans bouger la page ***',()=>{
  repos();const cadre={scrollHeight:1400,clientHeight:480,scrollTop:0,parentElement:null,getBoundingClientRect:()=>({top:20,bottom:500,height:480})},f={id:'item-overlay',scrollHeight:508,clientHeight:508,parentElement:null,getBoundingClientRect:()=>({top:0,bottom:508,height:508})};
  cadre.parentElement=f;const gs=W.getComputedStyle||sb.getComputedStyle;sb.getComputedStyle=()=>({overflowY:'auto'});
  actif=champ({closest:s=>/-overlay/.test(s)?f:null,parentElement:cadre,getBoundingClientRect:()=>({top:700,bottom:740,height:40})});clavier(508);
  eq(cadre.scrollTop,700-20-(480-10-40)/2);cadre.scrollTop=0;
  actif=champ({closest:()=>f,parentElement:cadre,getBoundingClientRect:()=>({top:100,bottom:140,height:40})});X('_montrerChamp()');eq(cadre.scrollTop,0,'deja visible');
  actif=champ({closest:()=>null,parentElement:cadre,getBoundingClientRect:()=>({top:700,bottom:740,height:40})});X('_montrerChamp()');eq(cadre.scrollTop,0,'champ de la page : le telephone s\'en charge');sb.getComputedStyle=gs;
});
t('*** la barre « Aujourd\'hui… » ne s\'affiche pas pendant qu\'on tape dans une fenetre ***',()=>{
  repos();let vis=false;const b=docEl('barre-reste'),h=docEl('etal-hero');b.classList={contains:()=>vis,toggle:(c,o)=>{vis=o;}};h.getBoundingClientRect=()=>({bottom:-50});
  actif=champ({closest:()=>({})});X('_majBarreReste()');eq(vis,false);actif=champ();X('_majBarreReste()');eq(vis,true,'champ de la page : comme avant');
});
t('toutes les fenetres suivent, sauf le scanner ; branchee sur les bons evenements',()=>{
  const r=html.match(/html\.clavier-la div\[id\$="-overlay"\]:not\(#scan-overlay\)[^{]*\{ top: var\(--vue-y[^}]*\}/);ok(r,'regle absente');['#menu-ajout','#dz-dlg','#dz-suppr','#recette-plein'].forEach(x=>ok(r[0].includes('html.clavier-la '+x),x));
  ok(/bottom: auto !important/.test(r[0])&&/height: var\(--vue-h/.test(r[0]));ok(/max-height: 100% !important; padding-bottom: 14px !important/.test(html),'hauteur du cadre');
  ['window.visualViewport.addEventListener(\'resize\',_caleClavier)','window.visualViewport.addEventListener(\'scroll\',_caleClavier)','_caleClavier(true);},900)'].forEach(x=>ok(html.includes(x),x));
});
t('*** pesee : toucher le poids le selectionne en entier, sans jamais ecraser un chiffre deja tape ***',()=>{
  const st=sb.setTimeout;let att=[];sb.setTimeout=(f,d)=>{att.push([d,f]);return att.length;};
  try{
    const neuf=()=>{const ev={};att=[];return champ({value:'83.5',n:0,ev,select(){this.n++;},addEventListener(k,f,o){ev[k]={f,o};},removeEventListener(k,f){if(ev[k]&&ev[k].f===f)delete ev[k];}});};
    const touche=e=>{actif=e;sb.__e=e;X('_toutChoisir(__e)');},passe=d=>att.filter(a=>a[0]<=d).forEach(a=>a[1]());
    let e=neuf();touche(e);eq(e.n,1,'au focus');ok(e.ev.click&&e.ev.click.o.once,'une seule fois');e.ev.click.f();eq(e.n,2,'apres le curseur de l\'iPhone');passe(80);eq(e.n,3);passe(500);eq(e.ev.click,undefined,'second toucher : curseur normal');
    e=neuf();touche(e);e.value='8';e.ev.click.f();passe(80);eq(e.n,1,'un chiffre tape entre-temps reste');
    e=neuf();touche(e);actif=null;passe(80);eq(e.n,1,'champ quitte');
    e=neuf();e.select=()=>{throw new Error('refus');};touche(e);
  }finally{sb.setTimeout=st;actif=null;}
  ok(/id="weight-input"[^>]*onfocus="_toutChoisir\(this\)"/.test(html),'branche sur la pesee');
});
console.log('\n---- '+ok_+' ok, '+ko+' KO');process.exit(ko?1:0);
