/* Ampliar imágenes: clic en cualquier imagen de .fig (o con data-zoom) */
(function(){
  var st=document.createElement('style');
  st.textContent='img[data-zoomable]{cursor:zoom-in}#zoom-ov{position:fixed;inset:0;background:rgba(8,16,26,.88);z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;gap:8px;cursor:zoom-out}#zoom-ov .zw{overflow:auto;max-width:100%;max-height:calc(100% - 50px)}#zoom-ov img{display:block;max-width:96vw;max-height:calc(100vh - 80px);width:auto;height:auto;border-radius:8px;background:#fff}#zoom-ov.full img{max-width:none;max-height:none;width:200%}#zoom-ov .zb{display:flex;gap:8px;align-items:center;color:#fff;font-size:.9rem}#zoom-ov button{font:inherit;padding:6px 14px;border-radius:8px;border:0;background:#f2a900;color:#2b1d00;font-weight:700;cursor:pointer}';
  document.head.appendChild(st);
  function init(){[].forEach.call(document.querySelectorAll('figure img, .fig img, img[data-zoom]'),function(i){i.setAttribute('data-zoomable','');i.setAttribute('tabindex','0');i.setAttribute('role','button');i.title='Pulsa para ampliar';});}
  function open(src,alt){
    var o=document.createElement('div');o.id='zoom-ov';o.setAttribute('role','dialog');o.setAttribute('aria-label','Imagen ampliada');
    o.innerHTML='<div class="zw"><img alt=""></div><div class="zb"><button type="button" id="zbig">Más grande</button><button type="button" id="zx">Cerrar (Esc)</button></div>';
    o.querySelector('img').src=src;o.querySelector('img').alt=alt||'';document.body.appendChild(o);
    function close(){o.remove();document.removeEventListener('keydown',kd);}
    function kd(e){if(e.key==='Escape')close();}
    document.addEventListener('keydown',kd);
    o.querySelector('#zx').onclick=close;
    o.querySelector('#zbig').onclick=function(e){e.stopPropagation();o.classList.toggle('full');this.textContent=o.classList.contains('full')?'Ajustar':'Más grande';};
    o.addEventListener('click',function(e){if(e.target===o||e.target.tagName==='IMG')close();});
    o.querySelector('#zx').focus();
  }
  document.addEventListener('click',function(e){var i=e.target;if(i.tagName==='IMG'&&i.hasAttribute('data-zoomable'))open(i.currentSrc||i.src,i.alt);});
  document.addEventListener('keydown',function(e){var i=e.target;if((e.key==='Enter'||e.key===' ')&&i.tagName==='IMG'&&i.hasAttribute('data-zoomable')){e.preventDefault();open(i.currentSrc||i.src,i.alt);}});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
