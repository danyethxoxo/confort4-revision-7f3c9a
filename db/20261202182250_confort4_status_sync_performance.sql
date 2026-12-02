-- Confort4 lifecycle rules. Publication in KW and sale/lease completion are independent.
-- A missing listing is unavailable, never proof of a completed sale.
create or replace function confort4.property_lifecycle(p_status text,p_operation text,p_source jsonb default '{}'::jsonb)
returns text language plpgsql immutable security invoker set search_path='' as $$
declare labels text[]:=array[p_status]; source jsonb; field record; label text; inactive_source boolean:=false;
begin
 for source in select value from jsonb_array_elements(jsonb_build_array(p_source,p_source->'listado',p_source#>'{detalle,data,Property_Data,0}',p_source#>'{detalle,Property_Data,0}')) loop
  if jsonb_typeof(source)<>'object' then continue;end if;
  for field in select key,value#>>'{}' as value from jsonb_each(source) where lower(key)=any(array['status','estatus','listingstatus','listing_status','property_status','property_status_name','property_status_description','status_name','property_status_id']) loop
   if lower(field.key)=any(array['status','estatus','listingstatus','listing_status','property_status','property_status_name','property_status_description','status_name']) then labels:=array_append(labels,field.value);end if;
   if field.key='Property_Status_ID' and field.value is not null and field.value<>'1' then inactive_source:=true;end if;
  end loop;
 end loop;
 foreach label in array labels loop
  label:=trim(regexp_replace(translate(lower(coalesce(label,'')),'áéíóúü','aeiouu'),'[^a-z0-9]+',' ','g'));
  if label=any(array['vendida','vendido','sold','closed sale','sale closed','venta cerrada']) then return 'vendida';
  elsif label=any(array['rentada','rentado','rented','leased','closed lease','alquilada','alquilado','arrendada','arrendado']) then return 'rentada';
  elsif label=any(array['cancelada','cancelado','cancelled','canceled']) then return 'cancelada';
  elsif label=any(array['expirada','expirado','expired']) then return 'expirada';
  elsif label=any(array['closed','cerrada','cerrado']) then
   if lower(coalesce(p_operation,'')) like '%rent%' then return 'rentada';
   elsif lower(coalesce(p_operation,'')) like '%vent%' then return 'vendida';else return 'fuera_del_mercado';end if;
  elsif label=any(array['withdrawn','withdraw','off market','fuera del mercado','retirada','retirado','suspendida','suspendido','inactive','inactiva','inactivo','pending','under contract','reservada','reservado','apartada','apartado']) then inactive_source:=true;
  end if;
 end loop;
 if not inactive_source and lower(coalesce(p_status,'')) in ('publicada','active','activa','activo','published','available','disponible') then return 'activa';end if;
 return 'fuera_del_mercado';
end $$;

create or replace function public.confort4_inventory(p_query text default '',p_public boolean default true)
returns jsonb language sql security invoker set search_path='' as $$
 with scoped as materialized (
  select p.id,coalesce(p.asesor_id=any(s.team_advisor_ids) or p.asesor_kw_id=s.inventory_advisor_id,false) as own,
   exists(select 1 from confort4.property_selections extra where extra.property_id=p.id) as selected
  from public.propiedades p cross join confort4.settings s
  where s.singleton and p.estatus='publicada'
   and (p_query='' or concat_ws(' ',p.titulo,p.colonia,p.municipio,p.asesor_nombre) ilike '%'||left(p_query,100)||'%')
   and (not p_public or p.asesor_id=any(s.team_advisor_ids) or p.asesor_kw_id=s.inventory_advisor_id
    or exists(select 1 from confort4.property_selections extra where extra.property_id=p.id))
 ), candidates as (
  select p.id,p.titulo,p.descripcion,p.tipo,p.operacion,p.precio,p.moneda,p.colonia,p.municipio,p.estado,p.recamaras,p.banos,p.estacionamientos,p.m2_construccion,p.m2_terreno,p.imagenes,p.updated_at,p.asesor_nombre,scoped.own,scoped.selected
  from scoped join public.propiedades p on p.id=scoped.id
  where confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id)
 ), eligible as (
  select * from candidates where own or not p_public
  union all
  (select * from candidates where p_public and not own and selected order by updated_at desc,id limit 10)
 ), ordered as (
  select * from eligible order by own desc,updated_at desc,id limit case when p_public then null else 40 end
 ) select confort4.with_property_media(coalesce(jsonb_agg(to_jsonb(t) order by own desc,updated_at desc,id),'[]'::jsonb)) from ordered t;
$$;

