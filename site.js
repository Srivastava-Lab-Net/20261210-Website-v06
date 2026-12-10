(function(){
  /* keep the sticky bars clear of each other at any nav height */
  function setOffsets(){
    var nav=document.querySelector('.nav'), sub=document.querySelector('.subnav'), mh=document.querySelector('.masthead'), r=document.documentElement;
    var m=mh?mh.offsetHeight:0;
    r.style.setProperty('--mh', m+'px');
    r.style.setProperty('--navh', ((nav?nav.offsetHeight:70)+m)+'px');
    if(sub && sub.offsetParent!==null) r.style.setProperty('--subh', sub.offsetHeight+'px');
  }
  window.addEventListener('resize', setOffsets);
  window.addEventListener('load', setOffsets);
  setOffsets();

  /* compact brand appears once the masthead scrolls away */
  var masthead=document.querySelector('.masthead'), navbar=document.querySelector('.nav');
  function syncStuck(){
    if(!masthead||!navbar) return;
    navbar.classList.toggle('stuck', masthead.getBoundingClientRect().bottom<=0);
  }
  window.addEventListener('scroll', syncStuck, {passive:true});
  syncStuck();

  /* research sub-header tracks the section in view */
  var subLinks=Array.prototype.slice.call(document.querySelectorAll('.subnav a')).filter(function(a){return (a.getAttribute('href')||'').indexOf('#')===0;});
  function syncSubnav(){
    if(!subLinks.length) return;
    var best=null, bestTop=-Infinity;
    subLinks.forEach(function(a){
      var el=document.getElementById(a.getAttribute('href').split('#')[1]);
      if(!el) return;
      var top=el.getBoundingClientRect().top-140;
      if(top<=0 && top>bestTop){ bestTop=top; best=a; }
    });
    if(!best) best=subLinks[0];
    subLinks.forEach(function(a){ a.classList.toggle('on', a===best); });
  }
  window.addEventListener('scroll', syncSubnav, {passive:true});
  window.addEventListener('resize', function(){ setOffsets(); syncSubnav(); });
  syncSubnav();

  /* publications filter */
  var fbtns=Array.prototype.slice.call(document.querySelectorAll('.ftag'));
  var activeTag='all', activeType='all';
  /* publication type comes from the section heading it sits under */
  (function(){
    var cur='article';
    Array.prototype.slice.call(document.querySelectorAll('.publist > *')).forEach(function(el){
      if(el.classList.contains('pubyear')){
        var t=el.textContent.trim().toLowerCase();
        cur = t.indexOf('preprint')===0 ? 'preprint' : (t.indexOf('book')===0 ? 'chapter' : 'article');
      } else if(el.classList.contains('pub')) el.setAttribute('data-type',cur);
    });
  })();
  function applyFilter(tag){
    var pubs=Array.prototype.slice.call(document.querySelectorAll('.publist .pub')), shown=0;
    if(!pubs.length) return;
    pubs.forEach(function(p){
      var ok = (tag==='all' || (p.getAttribute('data-tags')||'').split(' ').indexOf(tag)>-1) && (activeType==='all' || p.getAttribute('data-type')===activeType);
      p.classList.toggle('hide', !ok); if(ok) shown++;
    });
    Array.prototype.slice.call(document.querySelectorAll('.publist .pubyear')).forEach(function(h){
      var n=h.nextElementSibling, any=false;
      while(n && !n.classList.contains('pubyear')){
        if(n.classList.contains('pub') && !n.classList.contains('hide')) any=true;
        n=n.nextElementSibling;
      }
      h.classList.toggle('hide', !any);
      var line=h.nextElementSibling;
      if(line && line.classList.contains('yearline')) line.classList.toggle('hide', !any);
    });
    var covers=document.querySelector('.cover-car')||document.querySelector('.covers');
    if(covers){
      covers.classList.toggle('hide', tag!=='all' || activeType!=='all');
      var ch=covers.previousElementSibling;
      if(ch && ch.classList.contains('yearline')) ch.classList.toggle('hide', tag!=='all' || activeType!=='all');
    }
    activeTag=tag;
    fbtns.forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-filter')===tag); });
    var note=document.getElementById('fcount');
    if(note) note.textContent = (tag==='all' && activeType==='all') ? '' : shown+' of '+pubs.length+' shown';
    Array.prototype.slice.call(document.querySelectorAll('.ttype')).forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-type')===activeType); });
    Array.prototype.slice.call(document.querySelectorAll('.ptag')).forEach(function(t){
      t.classList.toggle('active', (t.getAttribute('data-tag')||t.getAttribute('data-filter'))===tag && tag!=='all');
    });
  }
  document.addEventListener('click', function(e){
    var t=e.target.closest('.ptag'); if(!t || t.classList.contains('tjump')) return;
    e.preventDefault(); e.stopPropagation();
    var tg=t.getAttribute('data-tag') || t.getAttribute('data-filter');
    if(!tg) return;
    applyFilter(activeTag===tg ? 'all' : tg);
  });

  /* publication type buttons */
  Array.prototype.slice.call(document.querySelectorAll('.ttype')).forEach(function(b){
    b.addEventListener('click',function(){
      var t=b.getAttribute('data-type');
      activeType = activeType===t ? 'all' : t;
      applyFilter(activeTag);
    });
  });

  /* deep link: publications.html#fundamentals applies that filter */
  if(location.hash && document.querySelector('.publist')){
    var h=location.hash.slice(1);
    if(document.querySelector('.ftag[data-filter="'+h+'"]')) applyFilter(h);
  }

  /* nav "More" menu */
  (function(){
    /* nav More dropdown */
    [].slice.call(document.querySelectorAll('.nav .navmore > button')).forEach(function(b){
      var li=b.parentNode;
      b.addEventListener('click',function(e){ e.stopPropagation(); var o=li.classList.toggle('open'); b.setAttribute('aria-expanded',o); });
      document.addEventListener('click',function(){ li.classList.remove('open'); b.setAttribute('aria-expanded','false'); });
      document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ li.classList.remove('open'); b.setAttribute('aria-expanded','false'); } });
    });
  })();

  /* journal cover slideshow: shows --per covers, arrows only, loops back to the start */
  (function(){
    var car=document.querySelector('.cover-car'); if(!car) return;
    var track=car.querySelector('.covers'), items=[].slice.call(track.children), i=0, timer;
    function per(){ return parseInt(getComputedStyle(car).getPropertyValue('--per'))||5; }
    function maxI(){ return Math.max(0, items.length-per()); }
    function go(n){
      var m=maxI(); i = n>m ? 0 : (n<0 ? m : n);
      var step=items[1] ? items[1].offsetLeft-items[0].offsetLeft : 0;
      track.style.transform='translateX('+(-i*step)+'px)';
      car.classList.toggle('static', m===0);
    }
    car.querySelector('.next').addEventListener('click',function(){ go(i+1); });
    car.querySelector('.prev').addEventListener('click',function(){ go(i-1); });
    window.addEventListener('resize',function(){ go(i); });
    go(0);
  })();
})();
