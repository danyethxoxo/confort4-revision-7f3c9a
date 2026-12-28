import {displayTitle} from './listing-copy.mjs';
import {cleanPageURL,normalizePageLinks} from './page-links.mjs?v=20261202cleanlinks';
import {propertyRoutes} from './routes.mjs?v=c4db1';
import {privacyVersion} from './privacy-policy.mjs?v=20261121review';
import {clearVisitorPreferences} from './visitor-storage.mjs?v=20261121review';
import {headerConfig} from './header-model.mjs?v=20261121review';
import {renderHeaderNavigation} from './header-render.mjs?v=auditremaining1';
import {applyGalleryImage} from './photo-policy.mjs?v=c4db1';
import {preserveHomeModules,withPreviewWidgets} from './home-hydration.mjs?v=20261121review';
import {bindSwipe} from './swipe.mjs?v=20261121review';
import {heroSignature,updateHeroContent} from './hero-hydration.mjs?v=20261121review';
﻿import {renderPage,googleReviewModule,clientsModule} from './ui.mjs?v=pulido28';
import {initializeReferenceMotion} from './reference-motion.mjs?v=c4db1';
import {preserveCatalogPhotos} from './catalog-hydration.mjs?v=20261121review';
import {preserveTeamMotion} from './team-hydration.mjs?v=20261121review';
import {initializePropertySlideshow} from './property-slideshow.mjs?v=c4db1';
import {initializeStoryCarousels} from './story-carousels.mjs?v=auditremaining1';
const config=window.CONFORT4_FORMS,main=document.querySelector('main'),page=document.body.dataset.page,params=Object.fromEntries(new URLSearchParams(location.search));

params.id=params.id||document.body.dataset.routeId;params.slug=params.slug||document.body.dataset.routeSlug;
const sourcePage=({home:'index',team:'quienes-somos',catalog:'propiedades',contact:'contacto',review:'resena',resources:'recursos',faq:'preguntas',article:'articulo',property:'propiedad'}[page]||page)+'.html';
let bundle=JSON.parse(document.querySelector('#site-data').textContent),dirty=false,propertySlideshow=null,propertySlideshowStage=null;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const storage={get(k,f){try{return JSON.parse(localStorage.getItem('confort4-'+k))??f;}catch{return f;}},set(k,v){try{localStorage.setItem('confort4-'+k,JSON.stringify(v));}catch{}}};
main.addEventListener('click',event=>{const link=event.target.closest('a[href]');if(!link)return;const url=new URL(link.href,location.href);if(url.origin!==location.origin)return;const route=url.pathname.replace(/^\//,'');const id=url.searchParams.get('id')||url.pathname.match(/inmueble-([a-f0-9-]{36})\.html$/)?.[1]||Object.keys(propertyRoutes).find(id=>url.pathname.endsWith('/'+propertyRoutes[id]));const property=bundle.properties.find(p=>p.id===id);if(property)storage.set('property-preview',property);},true);
let favorites=new Set(storage.get('favorites',[]));
let catalogFilter='all';
function applyCatalogFilter(){
 const grid=document.getElementById('property-grid');
 if(!grid)return;
 let count=0;
 for(const card of grid.querySelectorAll('[data-property]')){
  card.hidden=!(catalogFilter==='all'||(catalogFilter==='saved'?favorites.has(card.dataset.property):card.dataset.operation===catalogFilter));
  if(!card.hidden)count++;
 }
 for(const button of document.querySelectorAll('[data-catalog-filter]'))button.setAttribute('aria-pressed',String(button.dataset.catalogFilter===catalogFilter));

 const saved=document.querySelector('[data-saved-count]');
 if(saved)saved.textContent=[...grid.querySelectorAll('[data-property]')].filter(card=>favorites.has(card.dataset.property)).length;
 const reset=document.querySelector('[data-clear-filters]');
 if(reset)reset.hidden=catalogFilter==='all';
 const status=document.getElementById('catalog-count');
 if(status)status.textContent=count===1?'1 propiedad':count+' propiedades';
}
document.addEventListener('click',event=>{

 if(event.target.closest('[data-clear-filters]')){
  catalogFilter='all';applyCatalogFilter();document.querySelector('[data-catalog-filter=all]').focus();
 }
 const copy=event.target.closest('[data-copy-link]');
 if(copy){
  const input=copy.nextElementSibling,status=input.nextElementSibling;
  (async()=>{
   try{await navigator.clipboard.writeText(input.value);}
   catch{input.hidden=false;input.select();status.textContent='Selecciona y copia el enlace.';return;}
   input.hidden=true;status.textContent='Enlace copiado';
   window.confort4Track?.('share',{method:'copy_link',property_id:trackedProperty()});
  })();
 }
 const filter=event.target.closest('[data-catalog-filter]');
 if(filter){catalogFilter=filter.dataset.catalogFilter;applyCatalogFilter();}
 const link=event.target.closest('a');
 if(!link||!window.confort4Track)return;
 if(link.hasAttribute('data-share-whatsapp')){window.confort4Track('share',{method:'whatsapp',property_id:trackedProperty()});return;}
 if(link.hostname==='confort4.kw.com'){window.confort4Track('outbound_kw');return;}
 const phone=link.protocol==='tel:';
 if(!phone&&link.hostname!=='wa.me')return;
 const number=link.pathname.replace(/\D/g,'');
 const agent=({'525527477538':'alberto','525576719555':'renata'})[number]||'equipo';
 const section=link.closest('header')?'header':link.closest('footer')?'footer':link.closest('.whatsapp-float')?'float':link.closest('.hero')?'hero':link.closest('.contact-form-section')?'form':page;
 window.confort4Track(phone?'phone_click':'whatsapp_click',{wa_agent:agent,wa_section:section,property_id:trackedProperty()});
});
function trackedProperty(){
 const id=page==='property'?params.id:params.propiedad;
 return bundle.properties?.some(p=>p.id===id)?id:'';
}
const whatsappMessages={vender:'Quiero vender una propiedad.',comprar:'Estoy buscando comprar una propiedad.',rentar:'Me interesa una renta.',catalog:'Estoy viendo el catálogo de propiedades.'};
whatsappMessages.thanks='Ya envié mi solicitud y quisiera continuar la conversación.';
function addWhatsAppContext(){
 for(const link of document.querySelectorAll('a[href^="https://wa.me/"]')){
  const url=new URL(link.href);
  if(!url.searchParams.has('text')){
   url.searchParams.set('text','Hola, vi el sitio de Confort4. '+(whatsappMessages[document.body.dataset.page]||'Me gustaría platicar sobre un proyecto inmobiliario.'));
   link.href=url.href;
  }
 }
}
addWhatsAppContext();
new window.MutationObserver(()=>{applyCatalogFilter();addWhatsAppContext();}).observe(document.querySelector('main'),{childList:true});
const menu=$('.menu-toggle'),nav=$('#navigation');
let interest,interestToggle,interestLinks;
let activeHeader=headerConfig(bundle.content),headerKey=JSON.stringify(activeHeader);
function setInterest(open){if(!interestToggle||!interestLinks)return;interestToggle.setAttribute('aria-expanded',String(open));interestLinks.hidden=!open;}
function bindHeaderInterest(){
interest=$('.nav-interest');interestToggle=$('.nav-interest-toggle');interestLinks=$('#interest-links');
interestToggle?.addEventListener('click',()=>setInterest(interestToggle.getAttribute('aria-expanded')!=='true'));
interest?.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&window.innerWidth>1000)setInterest(true);});
interest?.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'&&!interest.contains(document.activeElement))setInterest(false);});
interest?.addEventListener('focusout',event=>{if(!interest.contains(event.relatedTarget))setInterest(false);});
interest?.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setInterest(false);interestToggle.focus();}if(event.key==='ArrowDown'&&event.target===interestToggle){event.preventDefault();setInterest(true);$('a',interestLinks)?.focus();}});
}
bindHeaderInterest();
document.addEventListener('click',event=>{if(!event.target.closest('.nav-interest'))setInterest(false);});
function setMenu(open){
 if(!menu||!nav)return;
 nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));if(!open)setInterest(false);
 menu.firstChild.textContent=(open?activeHeader.closeLabel:activeHeader.menuLabel)+' ';
 menu.querySelector('path')?.setAttribute('d',open?'M6 6l12 12M6 18 18 6':'M4 8h16M4 16h16');
}
function syncHeader(content){
 const next=headerConfig(content),key=JSON.stringify(next);if(key===headerKey||!nav)return;
 const open=menu?.getAttribute('aria-expanded')==='true';activeHeader=next;headerKey=key;
 nav.innerHTML=renderHeaderNavigation(next,location.pathname);addWhatsAppContext();bindHeaderInterest();setMenu(open);
}
function closeMenu(){setMenu(false);}
menu?.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',event=>{if(nav?.classList.contains('open')&&!event.target.closest('.header'))closeMenu();});
window.addEventListener('resize',()=>{if(window.innerWidth>1000&&nav?.classList.contains('open'))closeMenu();},{passive:true});
nav?.addEventListener('click',ev=>{if(ev.target.closest('a'))closeMenu();});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&interestToggle?.getAttribute('aria-expanded')==='true'){setInterest(false);interestToggle.focus();return;}if(ev.key==='Escape'&&nav?.classList.contains('open')){closeMenu();menu.focus();}});
$('#year')?.replaceChildren(String(new Date().getFullYear()));
document.addEventListener('input',ev=>{if(ev.target.closest('main'))dirty=true;});
main.addEventListener('change',()=>dirty=true);
function normalize(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function markFavorites(){
 $$('[data-favorite]').forEach(b=>{const saved=favorites.has(b.dataset.favorite);b.setAttribute('aria-pressed',String(saved));b.setAttribute('aria-label',saved?'Quitar de guardadas':'Guardar propiedad');});
}
function updateChecklist(section,persist=true){const inputs=$$('input[type=checkbox]',section),done=inputs.filter(c=>c.checked).length;$('progress',section).value=done;$('.checklist-status',section).textContent=done+' de '+inputs.length+' revisados';if(persist)storage.set('checklist-'+section.dataset.checklist,inputs.map(c=>c.checked));}
function searchText(selector,query,empty){const q=normalize(query);let count=0;$$(selector).forEach(el=>{el.hidden=!normalize(el.textContent).includes(q);if(!el.hidden)count++;});if($(empty))$(empty).hidden=count>0;}
function blogFilter(){
 const query=$('#blog-search').value.trim(), terms=normalize(query).split(/\s+/).filter(t=>t.length>2&&!['que','como','para','una','los','las','del','por','con'].includes(t));let count=0;
 $$('[data-post]').forEach(card=>{const text=normalize(card.dataset.search||card.textContent);card.hidden=!!query&&!terms.every(term=>text.includes(term));if(!card.hidden)count++;});
 $('#blog-empty').hidden=count>0;
 $('#blog-question-link').href=new URL('contacto/?interes=general&duda='+encodeURIComponent(query)+'#contacto',document.baseURI).href;

}
function zoneLabel(form){const label=$('[data-zone-label]',form);if(label)label.textContent=['vender','rentar-arrendador'].includes(form.elements.interest.value)?'¿En qué zona se encuentra tu propiedad? · opcional':'¿Cuál es tu zona de interés? · opcional';}
function setStep(form,n){form.dataset.currentStep=n;$$('[data-step]',form).forEach((s,i)=>{s.hidden=i!==n;$$('input,textarea,select',s).forEach(f=>f.disabled=i!==n);});$$('.wizard-progress li',form).forEach((li,i)=>{if(i===n)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});if(n===2){const interest=form.elements.interest;$('.project-summary',form).textContent=interest.selectedOptions[0].textContent+(form.elements.zone.value?' · '+form.elements.zone.value:'');}if(n>0)$('[data-step="'+n+'"] legend',form)?.scrollIntoView({block:'nearest',behavior:'auto'});}
function validateStep(form){let valid=true;$$('[data-step]:not([hidden]) input,[data-step]:not([hidden]) select,[data-step]:not([hidden]) textarea',form).forEach(f=>{const error=$('[data-error-for="'+f.name+'"]',form);if(error)error.textContent=f.validity.valid?'':f.validationMessage;f.setAttribute('aria-invalid',String(!f.validity.valid));if(!f.validity.valid&&valid){f.reportValidity();valid=false;}});return valid;}
function preference(form){
 const {email,phone,contact_preference}=form.elements;
 email.required=!contact_preference||contact_preference.value==='email';
 phone.required=true;
}
function normalizePhone(input){
 const digits=input.value.trim().replace(/^\+52/,'').replace(/[\s()\-]/g,'');
 if(/^\d{10}$/.test(digits))input.value=digits;
}
main.addEventListener('focusout',event=>{
 if(event.target.matches('form[data-kind="contact"] input[name="phone"]'))normalizePhone(event.target);
});
function initSelects(){
 $$('.site-form select').forEach((select,index)=>{
  if(select.dataset.styled)return;select.dataset.styled='true';
  const wrapper=document.createElement('div');wrapper.className='styled-select';
  const button=document.createElement('button');button.type='button';button.className='select-trigger';button.setAttribute('role','combobox');button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');
  const label=select.closest('label').firstChild.textContent.trim();button.setAttribute('aria-label',label);
  const list=document.createElement('div');list.className='select-options';list.role='listbox';list.id='select-options-'+index;list.setAttribute('aria-label',label);list.hidden=true;button.setAttribute('aria-controls',list.id);
  let active=select.selectedIndex;
  const options=[...select.options].map((option,i)=>{const item=document.createElement('div');item.role='option';item.id=list.id+'-'+i;item.textContent=option.textContent;item.addEventListener('click',ev=>{ev.preventDefault();choose(i);});list.append(item);return item;});
  function sync(){button.textContent=select.selectedOptions[0]?.textContent||'';options.forEach((item,i)=>item.setAttribute('aria-selected',String(i===select.selectedIndex)));}
  function highlight(){options.forEach((item,i)=>item.classList.toggle('is-active',i===active));button.setAttribute('aria-activedescendant',options[active].id);options[active].scrollIntoView?.({block:'nearest'});}
  function close(){list.hidden=true;button.setAttribute('aria-expanded','false');button.removeAttribute('aria-activedescendant');}
  function open(){document.dispatchEvent(new window.Event('close-selects'));list.hidden=false;button.setAttribute('aria-expanded','true');active=select.selectedIndex;highlight();}
  function choose(i){select.selectedIndex=i;select.dispatchEvent(new window.Event('change',{bubbles:true}));sync();close();button.focus();}
  button.addEventListener('click',ev=>{ev.preventDefault();list.hidden?open():close();});
  button.addEventListener('keydown',ev=>{if(['ArrowDown','ArrowUp','Home','End'].includes(ev.key)){ev.preventDefault();if(list.hidden)open();else active=ev.key==='Home'?0:ev.key==='End'?options.length-1:Math.max(0,Math.min(options.length-1,active+(ev.key==='ArrowDown'?1:-1)));highlight();}else if(['Enter',' '].includes(ev.key)&&!list.hidden){ev.preventDefault();choose(active);}else if(ev.key==='Escape'){ev.preventDefault();close();}else if(ev.key==='Tab')close();});
  document.addEventListener('close-selects',close);document.addEventListener('click',ev=>{if(!wrapper.contains(ev.target))close();});
  select.addEventListener('change',sync);select.addEventListener('invalid',ev=>{ev.preventDefault();button.focus();button.setAttribute('aria-invalid','true');},{capture:true});select.addEventListener('change',()=>button.removeAttribute('aria-invalid'));
  select.classList.add('select-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true');select.after(wrapper);wrapper.append(button,list);sync();
 });
}
function initReviews(){
 $$('.review-carousel').forEach(carousel=>{
  carousel.dataset.reviewIndex='0';carousel.tabIndex=0;showReviewGroup(carousel,0);
  carousel.addEventListener('keydown',event=>{if(event.target===carousel&&['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();moveReview(carousel,event.key==='ArrowLeft'?-1:1);}});
  bindSwipe(carousel,direction=>moveReview(carousel,direction));
 });
 $$('.review-full-dialog').forEach(dialog=>{dialog.setAttribute('data-lenis-prevent','');dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});});
}
function init(){
 normalizePageLinks(document,location.href);
 syncHeader(bundle.content);
 $$('form.site-form').forEach(form=>{if(!form.__privacyContent)form.__privacyContent=structuredClone(bundle.content);});
 const sameGallery=propertySlideshow&&propertySlideshowStage===main.querySelector('.property-photo-stage');
 if(!sameGallery){propertySlideshow?.destroy();propertySlideshow=null;propertySlideshowStage=null;}
 initializeReferenceMotion(main);
 initializeStoryCarousels(main);
 initReviews();
 $$('.property-gallery-thumbs').forEach(track=>{track.addEventListener('scroll',()=>updateThumbArrows(track),{passive:true});updateThumbArrows(track);});

 if(preview){$$('a[href]',main).forEach(a=>{const url=new URL(a.getAttribute('href'),document.baseURI);if(url.origin===location.origin&&(url.pathname.endsWith('.html')||url.pathname.endsWith('/'))&&!/\/(admin|privacidad|resena)(?:\.html|\/)$/.test(url.pathname)){url.searchParams.set('preview','1');a.href=url.href;}});$$('button[type=submit]',main).forEach(b=>{b.disabled=true;b.textContent='Formulario en vista previa';});}
 $$('[data-checklist]').forEach(s=>{const saved=storage.get('checklist-'+s.dataset.checklist,[]);$$('[data-check]',s).forEach((c,i)=>c.checked=!!saved[i]);updateChecklist(s,false);});
 $$('form[data-kind=contact]').forEach(form=>{form.noValidate=true;const requested=params.interes||({vender:'vender',comprar:'comprar'})[page];if([...form.elements.interest.options].some(o=>o.value===requested))form.elements.interest.value=requested;preference(form);zoneLabel(form);if(params.duda){form.elements.message.value='Consulta desde el blog: '+params.duda.slice(0,200); }if(form.matches('.project-form'))setStep(form,0);});
 initSelects();
 markFavorites();applyCatalogFilter();
 if(page==='article'){const post=bundle.content.posts.find(p=>p.slug===params.slug&&p.published!==false);if(post)document.title=post.title+' | Confort4 by KW';}
 if(page==='property'){
  if(!sameGallery){propertySlideshow=initializePropertySlideshow(main,chooseGallery);propertySlideshowStage=main.querySelector('.property-photo-stage');}
  const property=bundle.properties.find(p=>p.id===params.id);if(property)document.title=displayTitle(property.titulo)+' | Confort4 by KW';
  const description=$('#property-description'),toggle=$('[data-description-toggle]');
  if(toggle&&description){description.classList.add('is-collapsed');toggle.hidden=false;}
  const viewer=$('.property-viewer');
  if(viewer&&sameGallery){const thumbs=$$('[data-gallery]'),index=Math.max(0,thumbs.findIndex(t=>t.getAttribute('aria-pressed')==='true'));viewer.dataset.index=String(index);applyGalleryImage($('[data-gallery-full]',viewer),thumbs[index]);$('[data-gallery-count]',viewer).textContent=(index+1)+' / '+thumbs.length;}
  viewer?.setAttribute('data-lenis-prevent','');
  viewer?.addEventListener('close',()=>propertySlideshow?.setViewer(false));
  viewer?.addEventListener('click',ev=>{if(ev.target===viewer)viewer.close();});
  viewer?.addEventListener('keydown',ev=>{if(['ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();chooseGallery(Number(viewer.dataset.index||0)+(ev.key==='ArrowLeft'?-1:1));}});
  bindSwipe(viewer,direction=>chooseGallery(Number(viewer.dataset.index||0)+direction));
 }
}
function chooseGallery(index){
 const thumbnails=$$('[data-gallery]');if(!thumbnails.length)return;
 const selected=(index+thumbnails.length)%thumbnails.length,thumb=thumbnails[selected],viewer=$('.property-viewer');
 applyGalleryImage($('#gallery-main'),thumb);
 thumbnails.forEach(b=>b.setAttribute('aria-pressed',String(b===thumb)));
 if(viewer){viewer.dataset.index=String(selected);const image=$('[data-gallery-full]',viewer);applyGalleryImage(image,thumb);image.alt=$('#gallery-main').alt+' · Foto '+(selected+1);$('[data-gallery-count]',viewer).textContent=(selected+1)+' / '+thumbnails.length;}
 propertySlideshow?.reset();
}
function reviewGroupSize(){return window.innerWidth>1000?3:window.innerWidth>600?2:1;}
function showReviewGroup(carousel,index){const slides=$$('[data-review-slide]',carousel),size=reviewGroupSize();if(!slides.length)return;index=Math.min(Math.max(0,index),Math.max(0,slides.length-size));carousel.dataset.reviewIndex=String(index);slides.forEach((slide,i)=>{slide.hidden=i<index||i>=index+size;if(!slide.hidden){const quote=$('blockquote',slide),read=$('[data-review-read]',slide);if(read)read.style.visibility=quote.scrollHeight>quote.clientHeight+1?'visible':'hidden';}});$('[data-review-count]',carousel).textContent=(index+1)+(size>1?'–'+Math.min(index+size,slides.length):'')+' / '+slides.length;}
async function moveReview(carousel,direction){
 if(carousel.dataset.animating==='true')return;
 const slides=$$('[data-review-slide]',carousel),size=reviewGroupSize(),current=Number(carousel.dataset.reviewIndex||0);if(!slides.length)return;
 let next=current+direction*size;if(next>=slides.length)next=0;if(next<0)next=Math.max(0,slides.length-size);
 const visible=slides.filter(slide=>!slide.hidden),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduced||!visible[0]?.animate){showReviewGroup(carousel,next);return;}
 carousel.dataset.animating='true';carousel.setAttribute('aria-busy','true');const buttons=$$('[data-review-direction]',carousel);buttons.forEach(button=>button.disabled=true);
 const wipe=(cards,enter)=>cards.map((card,i)=>card.animate(enter?[{clipPath:direction>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)',transform:'translateX('+(direction*24)+'px)'},{clipPath:'inset(0 0 0 0)',transform:'translateX(0)'}]:[{clipPath:'inset(0 0 0 0)',transform:'translateX(0)'},{clipPath:direction>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)',transform:'translateX('+(-direction*16)+'px)'}],{duration:enter?460:160,delay:(direction>0?i:cards.length-1-i)*(enter?60:20),easing:'cubic-bezier(.16,1,.3,1)',fill:'both'}));
 try{const out=wipe(visible,false);await Promise.all(out.map(animation=>animation.finished.catch(()=>{})));showReviewGroup(carousel,next);out.forEach(animation=>animation.cancel());const incoming=slides.filter(slide=>!slide.hidden),animations=wipe(incoming,true);await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));animations.forEach(animation=>animation.cancel());}finally{carousel.dataset.animating='false';carousel.removeAttribute('aria-busy');buttons.forEach(button=>button.disabled=false);}
}
function updateThumbArrows(track){const wrapper=track.closest('.property-thumbnail-carousel');if(!wrapper)return;$('[data-thumbs-direction="-1"]',wrapper).disabled=track.scrollLeft<=2;$('[data-thumbs-direction="1"]',wrapper).disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2;}
window.addEventListener('resize',()=>{$$('.review-carousel').forEach(carousel=>showReviewGroup(carousel,Number(carousel.dataset.reviewIndex||0)));$$('.property-gallery-thumbs').forEach(updateThumbArrows);},{passive:true});
main.addEventListener('click',ev=>{
 const target=ev.target.closest('button');if(!target)return;
 dirty=true;
 if(target.matches('[data-review-direction]'))moveReview(target.closest('.review-carousel'),Number(target.dataset.reviewDirection));
 if(target.matches('[data-review-read]')){const figure=target.closest('figure'),dialog=target.closest('.google-reviews').querySelector('.review-full-dialog');$('h2',dialog).textContent=$('figcaption',figure).firstChild.textContent;$('blockquote',dialog).textContent=$('blockquote',figure).textContent;$('[data-review-source]',dialog).textContent=$('figcaption span',figure).textContent+($('time',figure)?' ? '+$('time',figure).textContent:'');dialog.showModal();}
 if(target.matches('[data-review-close]'))target.closest('dialog').close();
 if(target.matches('[data-thumbs-direction]')){const track=$('.property-gallery-thumbs',target.closest('.property-thumbnail-carousel'));track.scrollBy({left:Number(target.dataset.thumbsDirection)*track.clientWidth*.85,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
 if(target.matches('[data-favorite]')){const id=target.dataset.favorite;if(favorites.has(id))favorites.delete(id);else{favorites.add(id);window.confort4Track?.('save_property',{property_id:id});}storage.set('favorites',[...favorites]);markFavorites();applyCatalogFilter();}
 if(target.matches('[data-gallery]'))chooseGallery($$('[data-gallery]').indexOf(target));
 if(target.matches('[data-gallery-open]')){propertySlideshow?.setViewer(true);$('.property-viewer')?.showModal();}
 if(target.matches('[data-gallery-close]'))$('.property-viewer')?.close();
 if(target.matches('[data-gallery-step]'))chooseGallery(Number($('.property-viewer').dataset.index||0)+Number(target.dataset.galleryStep));
 if(target.matches('[data-description-toggle]')){const expanded=target.getAttribute('aria-expanded')!=='true';target.setAttribute('aria-expanded',String(expanded));$('#property-description').classList.toggle('is-collapsed',!expanded);target.textContent=expanded?'Leer menos':'Leer descripción completa';}
 if(target.matches('[data-print]')){const checklist=target.closest('[data-checklist]');$$('[data-checklist]').forEach(el=>el.classList.toggle('print-selected',el===checklist));window.print();}
 if(target.matches('[data-next],[data-back]')){const f=target.closest('form'),step=Number(f.dataset.currentStep);if(target.matches('[data-back]'))setStep(f,step-1);else if(validateStep(f))setStep(f,step+1);}
});
main.addEventListener('input',ev=>{const el=ev.target;if(el.id==='faq-search')searchText('[data-faq]',el.value,'.faq-empty');if(el.id==='blog-search')blogFilter();});
main.addEventListener('change',ev=>{const el=ev.target;if(el.name==='interest'&&el.form?.dataset.kind==='contact')zoneLabel(el.form);if(el.name==='contact_preference')preference(el.form);if(el.matches('[data-check]'))updateChecklist(el.closest('[data-checklist]'));});
const requests=new WeakMap();
main.addEventListener('submit',async ev=>{
 const form=ev.target;if(!form.matches('form.site-form'))return;ev.preventDefault();if(preview||form.getAttribute('aria-busy')==='true')return;
 if(form.matches('.project-form')&&Number(form.dataset.currentStep)!==2){if(validateStep(form))setStep(form,Number(form.dataset.currentStep)+1);return;}
 if(form.matches('.project-form')&&!validateStep(form))return;
 if(form.dataset.kind==='contact')normalizePhone(form.elements.phone);
 if(!form.matches('.project-form')&&!form.reportValidity())return;
 // All wizard fields are enabled only after the visible step has been validated.
 $$('[data-step] input,[data-step] textarea,[data-step] select',form).forEach(f=>f.disabled=false);
 const data=new FormData(form),get=n=>String(data.get(n)||'').trim();
 const project={zone:get('zone'),property_type:get('property_type'),budget:get('budget'),timeframe:get('timeframe'),contact_preference:get('contact_preference')||'email',property_id:params.propiedad||'',page:sourcePage};
 if(form.dataset.kind==='contact'&&window.confort4Track){
  try {
   const campaign=JSON.parse(sessionStorage.getItem('confort4-analytics-campaign')||'{}');
   for(const field of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']){
    if(typeof campaign?.[field]==='string'&&/^[a-z0-9 _.-]{1,100}$/i.test(campaign[field]))project[field]=campaign[field];
   }
  } catch {}
 }
 const summary=[get('interest'),project.zone,project.property_type,project.budget,project.timeframe].filter(Boolean).join(' · ');
 const payload={privacyVersion:await privacyVersion(form.__privacyContent||bundle.content),sourcePage,kind:form.dataset.kind,name:get('name'),email:get('email'),phone:get('phone'),interest:get('interest'),message:get('message')||(form.dataset.kind==='contact'?'Proyecto inmobiliario: '+summary:''),rating:Number(get('rating')||0),consent:data.get('consent')==='on',publishConsent:data.get('publishConsent')==='on',website:get('website'),...(form.dataset.kind==='contact'?{project}:{})};
 if(form.matches('.project-form'))setStep(form,2);
 const key=JSON.stringify(payload);let request=requests.get(form);if(!request||request.key!==key){request={key,id:crypto.randomUUID()};requests.set(form,request);}
 const status=$('.form-status',form),button=$('button[type=submit]',form),label=button.innerHTML;
 const fallback=form.querySelector('[data-contact-fallback]');
 if(fallback)fallback.hidden=true;
 button.disabled=true;button.textContent='Enviando…';form.setAttribute('aria-busy','true');status.textContent='Enviando tu proyecto…';status.classList.remove('is-error');
 try{const res=await fetch(config.endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:config.publishableKey,Authorization:'Bearer '+config.anonKey},body:JSON.stringify({...payload,requestId:request.id}),signal:AbortSignal.timeout(20000)});const result=await res.json();if(!res.ok||!result.ok)throw Error(result.error||'No pudimos confirmar el envío.');if(form.dataset.kind==='contact')window.confort4Track?.('generate_lead',{form_kind:'contact',source_page:sourcePage,interest:['comprar','vender','rentar-arrendador','rentar-inquilino','general'].includes(payload.interest)?payload.interest:'',property_id:trackedProperty()});status.textContent=form.dataset.kind==='contact'?'Recibimos tu solicitud. El equipo de Confort4 revisará tu mensaje y se pondrá en contacto contigo.':result.message;form.classList.add('is-complete');$$('input,select,textarea,button',form).forEach(el=>el.disabled=true);button.textContent='Recibido';status.focus();if(payload.kind==='contact')window.setTimeout(()=>window.location.assign(new URL('gracias/',document.baseURI).href),450);}
 catch(error){status.textContent=(error.name==='TimeoutError'?'La conexión tardó demasiado. ':'No pudimos confirmar el envío. ')+'Conservamos tus datos en este formulario. Intenta de nuevo'+(fallback?' o escríbenos por WhatsApp.':'.');if(fallback)fallback.hidden=false;status.classList.add('is-error');button.disabled=false;button.innerHTML=label;status.focus();}
 finally{form.removeAttribute('aria-busy');}
});
if(page==='property'&&!bundle.properties.some(p=>p.id===params.id)){const cached=storage.get('property-preview',null);if(cached?.id===params.id&&Array.isArray(cached.imagenes))bundle.properties.push(cached);}
if(['property','article'].includes(page))main.innerHTML=renderPage(bundle,page,params);
let heroIntroPending=false,heroIntroTimer=null;
function releaseHeroIntro(initialize=true){if(!heroIntroPending)return;heroIntroPending=false;window.clearTimeout(heroIntroTimer);main.querySelector('.hero,.team-hero')?.removeAttribute('data-motion-pending');if(initialize)initializeReferenceMotion(main);}
let preview=false;
if(params.preview==='1'){const content=storage.get('preview',null);if(content){bundle={...bundle,content};main.innerHTML=renderPage(bundle,page,params)||main.innerHTML;const banner=document.createElement('div');banner.className='preview-banner';banner.textContent='Vista previa del borrador · estos cambios todavía no son públicos.';main.before(banner);preview=true;}}
init();

let reviewSignature=JSON.stringify([bundle.content.googleReviews,bundle.content.widgets?.reviews,bundle.reviews||[]]),lastReviewRefresh=0,reviewRefreshPending=false;
function syncReviews(next){
 if(page==='review')syncClientGallery(next.content);
 const signature=JSON.stringify([next.content.googleReviews,next.content.widgets?.reviews,next.reviews||[]]);if(signature===reviewSignature)return;
 const current=$('.google-reviews');if(!current||$('.review-full-dialog[open]',current)||$('.review-carousel',current)?.dataset.animating==='true')return;
 const template=document.createElement('template');template.innerHTML=googleReviewModule(next.content,next.reviews||[]);current.replaceWith(template.content);reviewSignature=signature;initReviews();
}
function syncClientGallery(content){
 const template=document.createElement('template');template.innerHTML=clientsModule(content);
 const current=$('#nuestros-clientes'),next=template.content.firstElementChild;
 if(current?.dataset.storySignature===next?.dataset.storySignature)return;
 if(current)current.replaceWith(template.content);else main.append(template.content);
 initializeStoryCarousels(main);initializeReferenceMotion(main);
}
async function refreshLatestReviews(){
 if(reviewRefreshPending||document.hidden||Date.now()-lastReviewRefresh<30000)return;reviewRefreshPending=true;
 try{const response=await fetch(config.endpoint.replace('confort4-forms','confort4-site'),{method:'POST',headers:{'Content-Type':'application/json',apikey:config.publishableKey,Authorization:'Bearer '+config.anonKey},body:JSON.stringify({action:'public'}),signal:AbortSignal.timeout(15000)});if(!response.ok)return;const next=await response.json();if(next.content?.home){syncHeader(next.content);syncReviews(next);lastReviewRefresh=Date.now();}}
 catch{}finally{reviewRefreshPending=false;}
}
{
 fetch(config.endpoint.replace('confort4-forms','confort4-site'), {
  method:'POST',
  headers:{'Content-Type':'application/json',apikey:config.publishableKey,Authorization:'Bearer '+config.anonKey},
  body:JSON.stringify({action:'public'}),
  signal:AbortSignal.timeout(15000)
 }).then(async response => {
  if (!response.ok) throw Error('feed');
  let live = await response.json();
  if (!live.content?.home) throw Error('feed');
  if(preview)live=withPreviewWidgets(bundle.content,live);
  bundle = live;syncHeader(live.content);lastReviewRefresh=Date.now();
  if(page==='review'&&dirty){releaseHeroIntro();syncReviews(live);return;}
  if (dirty&&page!=='home') return;
  const previousHero = main.querySelector('.hero');
  const signature = heroSignature(previousHero);
  const template = document.createElement('template');
  template.innerHTML = renderPage(bundle,page,params);
  if(page==='property'){
   const current=main.querySelector('.property-gallery'),next=template.content.querySelector('.property-gallery');
   const signature=gallery=>JSON.stringify([$$('[data-gallery]',gallery).map(t=>t.dataset.gallery),$('h1',gallery)?.textContent,$('.property-price',gallery)?.textContent,$('.property-location-line',gallery)?.textContent]);
   if(current&&next&&signature(current)===signature(next))next.replaceWith(current);
  }
  if(page==='home')preserveHomeModules(main,template.content);
  preserveCatalogPhotos(main,template.content);
  if(page==='team'){releaseHeroIntro(false);preserveTeamMotion(main,template.content);}
  // Preserve unchanged galleries (and their scroll/reveal state) on feed hydration.
  main.querySelectorAll('[data-story-carousel]').forEach(current => {
   if(current.hasAttribute('data-history-pending'))return;
   const next=template.content.querySelector('#'+current.id);
   if(next&&next.dataset.storySignature===current.dataset.storySignature)next.replaceWith(current);
  });
  const nextHero = template.content.querySelector('.hero');
  releaseHeroIntro(false);
  if (previousHero && nextHero && (signature === heroSignature(nextHero)||previousHero.dataset.motionPrepared)) {
   if(signature!==heroSignature(nextHero))updateHeroContent(previousHero,nextHero);
   nextHero.remove();
   [...main.children].forEach(element => { if (element !== previousHero) element.remove(); });
   main.append(template.content);
  } else {
   main.replaceChildren(template.content);
  }
  init();
  if (location.hash&&!window.CONFORT4_TEAM_RELOAD){if(page==='privacy')navigatePrivacySection(location.hash,false);else $(location.hash)?.scrollIntoView({block:'start'});}
 }).catch(() => {
  releaseHeroIntro();
  $$('.catalog-status').forEach(element => {
   element.textContent='Mostrando la última selección disponible. Confirma vigencia con el equipo.';
  });
 });
}


if(!preview&&['home','review'].includes(page)){window.setInterval(refreshLatestReviews,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshLatestReviews();});}

function navigatePrivacySection(hash,updateHistory=true){
 if(!/^#aviso-[a-z]+$/.test(hash))return;
 const target=document.getElementById(hash.slice(1));if(!target)return;
 if(updateHistory&&location.hash!==hash)history.pushState(null,'',hash);
 target.focus({preventScroll:true});
 const top=window.scrollY+target.getBoundingClientRect().top-($('.header')?.getBoundingClientRect().height||82)-24;
 window.scrollTo({top,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
main.addEventListener('click',event=>{const link=event.target.closest('.privacy-index a');if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();event.stopPropagation();navigatePrivacySection(link.getAttribute('href'));});
main.addEventListener('click',event=>{if(!event.target.closest('[data-clear-preferences]'))return;try{clearVisitorPreferences(localStorage);clearVisitorPreferences(sessionStorage);favorites.clear();markFavorites();$('[data-privacy-status]').textContent='Preferencias borradas de este navegador. No se ha borrado ninguna solicitud enviada al equipo.';}catch{$('[data-privacy-status]').textContent='No pudimos acceder al almacenamiento. Puedes borrarlo desde la configuración del navegador.';}});
