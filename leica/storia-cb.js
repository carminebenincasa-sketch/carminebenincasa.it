// voce di menu attiva secondo la sezione
(function(){var a=document.querySelectorAll('.cb-menu a'),att=document.getElementById('attrezzatura');if(!att)return;
function u(){var g=att.getBoundingClientRect().top<innerHeight*0.5;a[0].classList.toggle('on',!g);a[1].classList.toggle('on',g)}
addEventListener('scroll',u,{passive:true});u();
document.querySelectorAll('.cb-menu a').forEach(function(l){l.addEventListener('click',function(){document.querySelector('.cb-menu').classList.remove('open')})});})();
// ricalcola le animazioni quando le foto (caricate in ritardo) cambiano l'altezza della pagina
(function(){var t;function r(){clearTimeout(t);t=setTimeout(function(){if(window.ScrollTrigger)ScrollTrigger.refresh()},150)}
document.addEventListener('load',function(e){if(e.target&&e.target.tagName==='IMG')r()},true);addEventListener('load',r);})();
// arrivando da un'altra pagina con #chi-sono o #attrezzatura: riallinea dopo il caricamento delle foto
addEventListener('load',function(){if(!location.hash)return;var el=document.querySelector(location.hash);if(!el)return;
[200,700,1500].forEach(function(t){setTimeout(function(){window.scrollTo({top:el.getBoundingClientRect().top+scrollY-(el.id==='chi-sono'?0:80),behavior:'auto'})},t)})});
