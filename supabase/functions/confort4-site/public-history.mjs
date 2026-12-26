// Only public copies pass through this projection. The editor retains the original.
export function publicHistoryItem(item){
 const parts=String(item.location||'').split('·').map(s=>s.trim().replace(/\s+\d{5}$/,''));
 const location=parts.filter(s=>s&&!/#|^\d|\s\d+\b|^(?:av\.?|avenida|calle|calz\.?|calzada|blvd\.?)\s/i.test(s)).join(' · ');
 const type=String(item.title||'').match(/^(?:Departamento|Casa|Terreno|Oficina|Local|Bodega|Residencia|Penthouse)\b/i)?.[0]||'Propiedad';
 return {...item,title:location?type+' en '+location:type,location};
}
export function publicHistory(content){
 if(!content?.transactions?.items)return content;
 return {...content,transactions:{...content.transactions,items:content.transactions.items.map(publicHistoryItem)}};
}
