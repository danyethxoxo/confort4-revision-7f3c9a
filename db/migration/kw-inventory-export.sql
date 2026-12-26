create or replace function public.confort4_export_listings(p_ids uuid[] default '{}',p_reference text default null,p_query text default null)
returns jsonb language sql stable security invoker set search_path='' set jit=off as $$
with scope as materialized (
select p.id from public.propiedades p cross join confort4.settings s where s.singleton and
case when p_reference is not null then p_reference ~ '^[0-9]{8,20}$' and p.estatus='publicada' and
(p.fuente_id=p_reference or p.datos_origen#>>'{listado,Property_Command_ID}'=p_reference or p.datos_origen#>>'{detalle,data,Property_Data,0,Property_Command_ID}'=p_reference)
when p_query is not null then p.estatus='publicada' and concat_ws(' ',p.titulo,p.colonia,p.municipio,p.asesor_nombre) ilike '%'||left(p_query,100)||'%'
else p.id=any(p_ids) or (p.estatus='publicada' and (p.asesor_id=any(s.team_advisor_ids) or p.asesor_kw_id=s.inventory_advisor_id)) end
order by p.updated_at desc,p.id limit case when p_query is not null then 40 else 200 end
), items as (
select p.id,p.fuente,p.fuente_id,p.asesor_id,p.asesor_kw_id,p.asesor_nombre,p.titulo,p.descripcion,p.operacion,p.estatus,p.tipo,p.precio,p.moneda,p.recamaras,p.banos,p.estacionamientos,p.m2_construccion,p.m2_terreno,p.colonia,p.municipio,p.estado,p.imagenes,p.created_at,p.updated_at,p.sincronizado_at,
jsonb_build_object('listado',jsonb_build_object('Agent_ID',coalesce(p.datos_origen#>>'{listado,Agent_ID}',p.datos_origen#>>'{detalle,data,Property_Agent,0,ID}'),'Property_Command_ID',coalesce(p.datos_origen#>>'{listado,Property_Command_ID}',p.datos_origen#>>'{detalle,data,Property_Data,0,Property_Command_ID}')),'status',confort4.property_lifecycle(p.estatus,p.operacion,p.datos_origen)) datos_origen
from scope join public.propiedades p on scope.id=p.id
)
select coalesce(jsonb_agg(items),'[]'::jsonb) from items;
$$;
revoke all on function public.confort4_export_listings(uuid[],text,text) from public,anon,authenticated;
grant execute on function public.confort4_export_listings(uuid[],text,text) to service_role;
