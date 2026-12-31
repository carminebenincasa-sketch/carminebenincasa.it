/* carminebenincasa.it: movimenti di Chi sono, Dicono di me, Podcast e pagina del libro */
(function(){
'use strict';
var tutti=function(q,e){return [].slice.call((e||document).querySelectorAll(q))},uno=function(q,e){return (e||document).querySelector(q)};
var fermo=matchMedia('(prefers-reduced-motion:reduce)').matches,tra=function(x){return Math.min(1,Math.max(0,x))};

/* menu */
var voci=uno('.voci'),apri=uno('.apri');
apri.addEventListener('click',function(){apri.setAttribute('aria-expanded',voci.classList.toggle('aperte'))});
tutti('a',voci).forEach(function(a){a.addEventListener('click',function(){voci.classList.remove('aperte')})});
var attrezzi=document.getElementById('attrezzatura');

/* copertina e citazioni seguono lo scorrimento con un leggero ritardo */
var scene=[],giro=0;
function mezzaluna(u){return u<.5?(1-Math.sqrt(1-4*u*u))/2:(1+Math.sqrt(1-Math.pow(2-2*u,2)))/2}
var copertina=uno('.copertina');
if(copertina)scene.push({meta:function(){return [tra(-copertina.getBoundingClientRect().top/innerHeight)]},scrivi:function(v){copertina.style.setProperty('--resta',(1-v[0]).toFixed(4))}});
tutti('.cit').forEach(function(c){
 var foto=uno('img',c),detto=uno('.detto',c);
 scene.push({meta:function(){
  var h=innerHeight,r=c.getBoundingClientRect(),s=r.height,da=.7*h-.33*s,a=.43*h-1.03*s;
  return [(da-r.top)/(da-a),(.7*h-r.top)/(.48*h)].map(tra)},
 scrivi:function(v){
  var largo=innerWidth>767,mosso=largo||!c.classList.contains('bassa');
  c.style.setProperty('--luce',(.95*mezzaluna(1-Math.abs(2*v[0]-1))).toFixed(4));
  c.style.setProperty('--voce',tra(1-(v[0]-.06)/.69).toFixed(4));
  detto.style.top=largo?foto.offsetHeight*.2+'px':'';
  c.style.setProperty('--sale',mosso?(Math.pow(1-v[1],3)*innerHeight/3).toFixed(1)+'px':'0px')}})});
function passo(){
 var ancora=false;
 scene.forEach(function(s){var m=s.meta();
  s.ora=s.ora&&!fermo?s.ora.map(function(x,i){var d=m[i]-x;if(Math.abs(d)<.0005)return m[i];ancora=true;return x+d*.14}):m;s.scrivi(s.ora)});
 if(attrezzi){var g=attrezzi.getBoundingClientRect().top<innerHeight/2;voci.children[0].classList.toggle('qui',!g);voci.children[1].classList.toggle('qui',g)}
 giro=ancora?requestAnimationFrame(passo):0;
}
function muovi(){if(!giro)giro=requestAnimationFrame(passo)}
addEventListener('scroll',muovi,{passive:true});addEventListener('resize',muovi);addEventListener('load',muovi);
if(scene.length||attrezzi)passo();

/* comparsa morbida di foto, video e schede */
if('IntersectionObserver' in window&&!fermo){
 var vede=new IntersectionObserver(function(l){l.forEach(function(x){if(x.isIntersecting){x.target.classList.add('nata');vede.unobserve(x.target)}})},{threshold:.12});
 tutti('.piena,.fianco>.alta,.prodotto,.marchi').forEach(function(e){if(e.getBoundingClientRect().top>=innerHeight){e.classList.add('nasce');vede.observe(e)}});
}

/* gallerie */
tutti('.galleria').forEach(function(g){
 var n=uno('.nastro',g);
 function vai(k){n.scrollBy({left:k*(n.firstElementChild.getBoundingClientRect().width+16),behavior:'smooth'})}
 uno('.indietro',g).addEventListener('click',function(){vai(-1)});uno('.avanti',g).addEventListener('click',function(){vai(1)});
 n.addEventListener('keydown',function(e){var k=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(k){e.preventDefault();vai(k)}});
});

/* video muti che partono da soli quando si vedono */
tutti('[data-parte]').forEach(function(v){
 var b=v.parentNode.querySelector('button');
 if(b)b.addEventListener('click',function(){v.muted=!v.muted;if(!v.muted){v.currentTime=0;v.play()}b.textContent=document.documentElement.lang==='en'?(v.muted?'Turn sound on':'Turn sound off'):(v.muted?'Attiva audio':'Togli audio')});
 if(fermo){v.controls=true;return}
 new IntersectionObserver(function(l){if(l[l.length-1].isIntersecting){var p=v.play();if(p)p.catch(function(){v.controls=true})}else v.pause()},{threshold:.3}).observe(v);
});

/* video esterni: si caricano solo dopo il clic */
tutti('.guarda').forEach(function(g){uno('button',g).addEventListener('click',function(){
 var f=document.createElement('iframe');f.src=g.dataset.video;f.title=g.dataset.titolo;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;g.replaceChildren(f)})});
})();
