import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {JSDOM} from 'jsdom';
import {cleanPageURL,cleanHTMLLinks,normalizePageLinks} from '../dist/page-links.mjs';
for(const [before,after] of [['index.html','./'],['contacto.html?interes=comprar#contacto','contacto/?interes=comprar#contacto'],['blog/index.html','blog/'],['/privacidad.html','/privacidad/'],['lectura-comprar-o-rentar.html','lectura-comprar-o-rentar/'],['https://confort4.mx/blog.html?q=x#lecturas','https://confort4.mx/blog/?q=x#lecturas'],['https://example.com/blog.html','https://example.com/blog.html'],['javascript:alert(1)','javascript:alert(1)'],['assets/photo.jpg','assets/photo.jpg']])assert.equal(cleanPageURL(before),after);
const boot=fs.readFileSync(new URL('../dist/page-links-boot.js',import.meta.url),'utf8');
for(const [pathname,wanted] of [['/contacto.html','/contacto/'],['/index.html','/'],['/blog/index.html','/blog/'],['/lectura-comprar-o-rentar.html','/lectura-comprar-o-rentar/']]){
 let actual;vm.runInNewContext(boot,{location:{pathname,search:'?preview=1&duda=hola',hash:'#contacto',replace:url=>actual=url}});assert.equal(actual,wanted+'?preview=1&duda=hola#contacto');
}
const main=new JSDOM('<main><a href="blog.html">Blog</a><a href="#aviso-storage">Sección</a><a href="https://example.com/a.html">Externo</a></main>');normalizePageLinks(main.window.document,'https://confort4.mx/privacidad/?preview=1');assert.equal(main.window.document.querySelector('a').getAttribute('href'),'blog/');assert.equal(main.window.document.querySelectorAll('a')[1].getAttribute('href'),'/privacidad/?preview=1#aviso-storage');main.window.close();
const root=new URL('../dist/',import.meta.url),files=fs.readdirSync(root,{recursive:true}).filter(p=>p.endsWith('.html')).map(p=>p.replaceAll(String.fromCharCode(92),'/'));let clean=0;
for(const file of files){const dom=new JSDOM(fs.readFileSync(new URL(file,root),'utf8'),{url:'https://confort4.mx/'+file}),doc=dom.window.document;
 for(const a of doc.querySelectorAll('a[href]')){if(a.getAttribute('href').startsWith('#'))continue;const u=new URL(a.href);if(u.origin==='https://confort4.mx')assert(!u.pathname.endsWith('.html'),file+': '+a.getAttribute('href'));}
 if(file.endsWith('/index.html')){clean++;assert.equal(doc.querySelector('base').href,'https://confort4.mx/');const canonical=doc.querySelector('link[rel=canonical]');if(canonical)assert(!canonical.href.includes('.html'));}
 dom.window.close();
}
assert(clean>=20);const sitemap=fs.readFileSync(new URL('sitemap.xml',root),'utf8');assert(!sitemap.includes('.html'));
console.log('PASS: clean links on every page, nested assets, canonical URLs, sitemap, and legacy query/fragment-preserving redirects.');
