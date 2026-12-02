// Preserve query strings and fragments when opening an older shared .html link.
(()=>{const path=location.pathname;if(!path.endsWith('.html'))return;const file=path.split('/').pop();let target;
 if(file==='index.html')target=path.slice(0,-10);
 else if(/^(?:quienes-somos|vender|comprar|rentar|propiedades|propiedad|blog|articulo|recursos|preguntas|contacto|resena|privacidad|admin|lectura-[a-z0-9-]+)\.html$/.test(file))target=path.slice(0,-5)+'/';
 if(target)location.replace(target+location.search+location.hash);
})();
