import assert from 'node:assert/strict';import fs from 'node:fs';import {JSDOM} from 'jsdom';
import {slugPart,propertySlug,buildPropertyRoutes} from '../dist/property-route-model.mjs';
const example={id:'a',tipo:'Departamento',operacion:'venta',colonia:'Olivar de los Padres',municipio:'Álvaro Obregón',estado:'Ciudad de México'};
assert.equal(propertySlug(example),'propiedad-departamento-en-venta-en-olivar-de-los-padres-alvaro-obregon-ciudad-de-mexico');
assert.equal(slugPart('  Coyoacán / "Centro" < > '),'coyoacan-centro');
assert.match(propertySlug({...example,tipo:'Casa',operacion:'renta'}),/^propiedad-casa-en-renta-en-/);
assert.match(propertySlug({...example,tipo:'Oficina',operacion:'renta'}),/^propiedad-oficina-en-renta-en-/);
const duplicate={...example,id:'b'},routes=buildPropertyRoutes([duplicate,example]);assert.equal(routes.a,propertySlug(example)+'/');assert.equal(routes.b,propertySlug(example)+'-2/');assert.deepEqual(buildPropertyRoutes([example,duplicate]),routes);
assert.equal(buildPropertyRoutes([{...example,colonia:'Otra zona'}],routes).a,routes.a,'A published route remains stable after copy/location edits');
const root=new URL('../dist/',import.meta.url),properties=JSON.parse(new JSDOM(fs.readFileSync(new URL('index.html',root),'utf8')).window.document.querySelector('#site-data').textContent).properties;
const {propertyRoutes}=await import('../dist/routes.mjs?route-test');
for(const property of properties){
 const route=propertyRoutes[property.id];assert(/^propiedad-[a-z0-9-]+\/$/.test(route));assert(!route.includes(property.id));
 const dom=new JSDOM(fs.readFileSync(new URL(route+'index.html',root),'utf8'),{url:'https://confort4.mx/'+route}),doc=dom.window.document;
 assert.equal(doc.body.dataset.routeId,property.id);assert.equal(doc.querySelector('base').href,'https://confort4.mx/');assert(doc.querySelector('meta[http-equiv="Content-Security-Policy"]').content.includes("base-uri 'self'"));
 const canonical='https://confort4.mx/'+route;assert.equal(doc.querySelector('link[rel=canonical]').href,canonical);assert.equal(doc.querySelector('meta[property="og:url"]').content,canonical);
 const graph=JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];assert.equal(graph.find(n=>n['@type']==='RealEstateListing').url,canonical);
 const chat=[...doc.querySelectorAll('a[href]')].find(a=>a.href.startsWith('https://wa.me/')&&new URL(a.href).searchParams.has('text'));assert(new URL(chat.href).searchParams.get('text').endsWith(canonical));
 assert.equal(doc.querySelector('a.skip').href,canonical+'#contenido');
 const legacy=new JSDOM(fs.readFileSync(new URL('inmueble-'+property.id+'.html',root),'utf8')).window.document;
 assert.equal(legacy.querySelector('meta[http-equiv=refresh]').content,'0;url='+canonical);assert(legacy.querySelector('meta[name=robots]').content.includes('noindex'));assert.equal(legacy.querySelector('link[rel=canonical]').href,canonical);
 const sitemap=fs.readFileSync(new URL('sitemap.xml',root),'utf8');assert(sitemap.includes('<loc>'+canonical+'</loc>'));assert(!sitemap.includes('inmueble-'+property.id));dom.window.close();
}
console.log('PASS: descriptive Unicode-safe routes, stable collision handling, root assets, canonical/social/schema URLs, WhatsApp, sitemap and legacy redirects.');
