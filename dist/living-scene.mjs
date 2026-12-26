import {e,safeURL,safeImage,safeImageSet,imageSizes} from './ui.mjs?v=20261117sharp';
export function metricsScene(bundle){
 const m=bundle.content.metrics,properties=bundle.properties||[];
 const automatic={properties:properties.length,team:bundle.content.team.members.length,services:bundle.content.services.length,locations:new Set(properties.map(p=>p.municipio).filter(Boolean)).size};
 const team=bundle.content.team;
 const awards=team?.galleryTitle&&team.nationalAward?.title&&m.items.every(item=>item.source!=='manual');
 return `<section id="experiencia" class="expanding-scene" aria-labelledby="next-stage-title"><div class="expanding-stage"><div class="expanding-frame"><img src="${safeImage(m.image)}" srcset="${safeImageSet(m.image)}" sizes="100vw" alt="${e(m.imageAlt)}" width="1600" height="1100" loading="lazy"><div class="expanding-scrim"></div></div><div class="expanding-copy"><h2 id="next-stage-title">${e(m.title)}</h2><p>${e(m.intro)}</p>${awards?`<div class="expanding-options team-awards"><strong class="expanding-metric">${e(team.galleryTitle)}</strong><strong class="expanding-metric">${e(team.nationalAward.title)}</strong><a href="quienes-somos.html">Conoce al equipo →</a></div>`:`<dl class="expanding-options">${m.items.map(item=>{const value=item.source==='manual'?item.value:automatic[item.source]??0;return `<div class="expanding-metric"><dt>${e(item.label)}</dt><dd><span class="motion-count" data-count-target="${e(value)}">${e(value)}</span></dd></div>`;}).join('')}</dl>`}</div></div></section>`;
}
export function livingScene(bundle){
 const m={...bundle.content.living};
 if(m.buttonLabel==='Conoce al equipo'&&m.buttonHref==='quienes-somos.html'){
   m.buttonHref='contacto.html';
   m.buttonLabel='Cuéntanos tu proyecto';
 }
 return `<section class="living-scene" aria-labelledby="living-title"><div class="scene-photographs" aria-hidden="true">${m.photos.map((photo,i)=>`<div class="scene-photo scene-photo-${i}" data-scene-drift="${[-120,-40,-160,-80,-200,-60,-40][i]}"><img src="${safeImage(photo.photo)}" srcset="${safeImageSet(photo.photo)}" sizes="100vw" alt="${e(photo.alt)}" width="600" height="${[900,400,900,400,900,340,900][i]}" loading="lazy"></div>`).join('')}</div><div class="living-copy"><h2 id="living-title">${e(m.title).replaceAll('\n','<br>')}</h2><a class="text-link" href="${safeURL(m.buttonHref)}">${e(m.buttonLabel)} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a></div></section>`;
}
