const pages=new Set(['index','quienes-somos','vender','comprar','rentar','propiedades','propiedad','blog','articulo','recursos','preguntas','contacto','resena','gracias','privacidad','admin']);
export function cleanPageURL(value){
 const input=String(value||'');
 const absolute=input.match(/^(https:\/\/confort4\.mx)(\/[^?#]*)([?#].*)?$/i);
 if(absolute)return absolute[1]+cleanPageURL(absolute[2])+(absolute[3]||'');
 const match=input.match(/^(\/?)([a-z0-9-]+(?:\/index)?)\.html([?#].*)?$/i);if(!match)return input;
 const [,leading,path,suffix='']=match;
 if(path.endsWith('/index'))return leading+path.slice(0,-5)+suffix;
 if(!pages.has(path)&&!/^lectura-[a-z0-9-]+$/.test(path))return input;
 return (path==='index'?(leading||'./'):leading+path+'/')+suffix;
}
export function cleanHTMLLinks(html){return String(html).replace(/\bhref="([^"<>]*)"/g,(attribute,value)=>'href="'+cleanPageURL(value)+'"');}
export function normalizePageLinks(root,currentURL){
 const anchors=[...(root.matches?.('a[href]')?[root]:[]),...root.querySelectorAll('a[href]')];
 for(const anchor of anchors){let href=anchor.getAttribute('href');if(href.startsWith('#')&&currentURL){const current=new URL(currentURL);href=current.pathname+current.search+href;}else href=cleanPageURL(href);if(anchor.getAttribute('href')!==href)anchor.setAttribute('href',href);}
}
