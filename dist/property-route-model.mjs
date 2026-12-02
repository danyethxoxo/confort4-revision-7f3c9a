export function slugPart(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
export function propertySlug(property){
 const type=slugPart(property.tipo)||'inmueble';
 const operation=/renta|alquiler/i.test(property.operacion||'')?'renta':'venta';
 const places=[...new Set([property.colonia,property.municipio,property.estado].map(slugPart).filter(Boolean))];
 return 'propiedad-'+type+'-en-'+operation+(places.length?'-en-'+places.join('-'):'');
}
export function buildPropertyRoutes(properties,stored={}){
 const reserved=new Set(Object.values(stored));const result={};
 for(const property of [...properties].sort((a,b)=>String(a.id).localeCompare(String(b.id)))){
  if(/^propiedad-[a-z0-9-]+\/$/.test(stored[property.id]||'')){result[property.id]=stored[property.id];continue;}
  const base=propertySlug(property);let route=base+'/',suffix=2;
  while(reserved.has(route))route=base+'-'+suffix+++'/';
  result[property.id]=route;reserved.add(route);
 }
 return result;
}
