-- Confort4 lifecycle rules. Publication in KW and sale/lease completion are independent.
-- A missing listing is unavailable, never proof of a completed sale.
create or replace function confort4.property_lifecycle(p_status text,p_operation text,p_source jsonb default '{}'::jsonb)
returns text language plpgsql immutable security invoker set search_path='' as $$
declare labels text[]:=array[p_status]; source jsonb; field record; label text; inactive_source boolean:=false;
begin
 for source in select value from jsonb_array_elements(jsonb_build_array(p_source,p_source->'listado',p_source#>'{detalle,data,Property_Data,0}',p_source#>'{detalle,Property_Data,0}')) loop
  if jsonb_typeof(source)<>'object' then continue;end if;
  for field in select key,value from jsonb_each_text(source) loop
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
revoke all on function confort4.property_lifecycle(text,text,jsonb) from public,anon,authenticated;
grant execute on function confort4.property_lifecycle(text,text,jsonb) to service_role;

-- Preserve existing documented/imported history and explicit editor decisions.
update confort4.closed_properties set source_details=source_details||jsonb_build_object('statusOrigin','manual','active',false)
where not source_details?'statusOrigin';

create or replace function confort4.sync_property_status(p_property public.propiedades,p_deleted boolean default false)
returns text language plpgsql security invoker set search_path='' as $$
declare history confort4.closed_properties%rowtype; v_status text; metadata jsonb;
begin
 if not exists(select 1 from confort4.settings s where s.singleton and (p_property.asesor_id=any(s.team_advisor_ids) or p_property.asesor_kw_id=s.inventory_advisor_id))
  and not exists(select 1 from confort4.property_selections where property_id=p_property.id)
  and not exists(select 1 from confort4.closed_properties where property_id=p_property.id) then return null;end if;
 v_status:=case when p_deleted then 'fuera_del_mercado' else confort4.property_lifecycle(p_property.estatus,p_property.operacion,p_property.datos_origen) end;
 select * into history from confort4.closed_properties where property_id=p_property.id for update;
 if found and coalesce(history.source_details->>'statusOrigin','manual')<>'automatic' then
  update confort4.closed_properties set source_details=source_details||jsonb_build_object('sourceActive',v_status='activa','sourceStatus',v_status,'checkedAt',now()) where property_id=p_property.id;
  return history.status;
 end if;
 metadata:=jsonb_build_object('statusOrigin','automatic','active',v_status='activa','sourceActive',v_status='activa','sourceStatus',v_status,'checkedAt',now());
 if v_status='activa' then
  update confort4.closed_properties set visible=false,source_details=source_details||metadata where property_id=p_property.id;
  return v_status;
 end if;
 insert into confort4.closed_properties as h(property_id,title,photo,location,status,cancelled,visible,published_price,currency,source_details)
 values(p_property.id,p_property.titulo,
  coalesce(case jsonb_typeof(p_property.imagenes->0) when 'string' then p_property.imagenes->>0 else p_property.imagenes->0->>'url' end,'assets/property-placeholder.svg'),
  concat_ws(' · ',p_property.colonia,p_property.municipio,p_property.estado),v_status,v_status='cancelada',v_status in ('vendida','rentada'),p_property.precio,p_property.moneda,metadata)
 on conflict(property_id) do update set title=excluded.title,photo=excluded.photo,location=excluded.location,status=excluded.status,
  cancelled=excluded.cancelled,visible=excluded.visible,published_price=excluded.published_price,currency=excluded.currency,
  source_details=h.source_details||excluded.source_details,recorded_at=case when h.status is distinct from excluded.status then now() else h.recorded_at end
 where coalesce(h.source_details->>'statusOrigin','manual')='automatic';
 return v_status;
end $$;
revoke all on function confort4.sync_property_status(public.propiedades,boolean) from public,anon,authenticated;
grant execute on function confort4.sync_property_status(public.propiedades,boolean) to service_role;

create or replace function confort4.record_closed_property()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 -- This existing internal trigger needs owner privileges to maintain the private history.
 -- It only touches team/selected listings; it does not change the shared KW catalog.
 if tg_op='DELETE' then perform confort4.sync_property_status(old,true);return old;
 else perform confort4.sync_property_status(new,false);return new;end if;
end $$;
revoke all on function confort4.record_closed_property() from public,anon,authenticated;
drop trigger confort4_record_closed_property on public.propiedades;
create trigger confort4_record_closed_property after insert or delete or update of estatus,operacion,datos_origen,asesor_id,asesor_kw_id on public.propiedades
for each row execute function confort4.record_closed_property();

create or replace function confort4.property_available(p_status text,p_operation text,p_source jsonb,p_id uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select confort4.property_lifecycle(p_status,p_operation,p_source)='activa' and not exists(
  select 1 from confort4.closed_properties h where h.property_id=p_id and coalesce(h.source_details->>'active','false')<>'true'
 );
$$;
revoke all on function confort4.property_available(text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function confort4.property_available(text,text,jsonb,uuid) to service_role;

create or replace function confort4.history_items(p_content jsonb)
returns jsonb language sql stable security invoker set search_path='' as $$
 with manual as (
  select item from jsonb_array_elements(coalesce(p_content#>'{transactions,items}','[]'::jsonb)) item
  where coalesce(item->>'cancelled','false')<>'true'
   and not exists(select 1 from confort4.closed_properties h where h.property_id::text=item->>'propertyId')
   and not exists(select 1 from public.propiedades p where p.id::text=item->>'propertyId' and confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id))
 ), automatic as (
  select jsonb_build_object('id','inventory-'||h.property_id::text,'propertyId',h.property_id,'title',h.title,'photo',h.photo,
   'location',h.location,'status',h.status,'published',true,'price',h.published_price,'currency',h.currency) as item
  from confort4.closed_properties h where h.visible and not h.cancelled and coalesce(h.source_details->>'active','false')<>'true'
 ) select coalesce(jsonb_agg(item),'[]'::jsonb) from (select item from manual union all select item from automatic) items;
$$;
revoke all on function confort4.history_items(jsonb) from public,anon,authenticated;
grant execute on function confort4.history_items(jsonb) to service_role;

create or replace function public.confort4_history_manage(p_user uuid,p_id uuid default null,p_status text default null,p_visible boolean default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare member_role text; result jsonb;
begin
 select role into member_role from confort4.members where user_id=p_user;
 if member_role is null then raise exception 'not_a_member';end if;
 if p_id is not null then
  if member_role<>'admin' then raise exception 'admin_required';end if;
  if p_status is null or p_status not in ('vendida','rentada','cancelada','fuera_del_mercado','expirada') or p_visible is null then raise exception 'invalid_history_status';end if;
  update confort4.closed_properties set status=p_status,visible=p_visible,cancelled=p_status='cancelada',
   source_details=source_details||jsonb_build_object('statusOrigin','manual','active',false,'confirmedAt',now()) where property_id=p_id;
  if not found then raise exception 'history_missing';end if;
  insert into confort4.audit(actor,action,detail) values(p_user,'history_update',jsonb_build_object('property_id',p_id,'status',p_status,'visible',p_visible));
 end if;
 select coalesce(jsonb_agg(to_jsonb(h)||jsonb_build_object(
  'currently_active',exists(select 1 from public.propiedades p where p.id=h.property_id and confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id)),
  'source_active',exists(select 1 from public.propiedades p where p.id=h.property_id and confort4.property_lifecycle(p.estatus,p.operacion,p.datos_origen)='activa')
 ) order by recorded_at desc,property_id),'[]'::jsonb) into result from confort4.closed_properties h;
 return result;
end $$;
revoke all on function public.confort4_history_manage(uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.confort4_history_manage(uuid,uuid,text,boolean) to service_role;

CREATE OR REPLACE FUNCTION public.confort4_inventory(p_query text DEFAULT ''::text, p_public boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
 with candidates as (
  select p.id,p.titulo,p.descripcion,p.tipo,p.operacion,p.precio,p.moneda,p.colonia,p.municipio,p.estado,p.recamaras,p.banos,p.estacionamientos,p.m2_construccion,p.m2_terreno,p.imagenes,p.updated_at,p.asesor_nombre,
   confort4.owns_property(p.id) as own,
   exists(select 1 from confort4.property_selections s where s.property_id=p.id) as selected
  from public.propiedades p where p.estatus='publicada' and confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id)
  and (p_query='' or concat_ws(' ',p.titulo,p.colonia,p.municipio,p.asesor_nombre) ilike '%'||left(p_query,100)||'%')
 ), eligible as (
  select * from candidates where own or not p_public
  union all
  (select * from candidates where p_public and not own and selected order by updated_at desc,id limit 10)
 ), ordered as (
  select * from eligible order by own desc,updated_at desc,id limit case when p_public then null else 40 end
 ) select confort4.with_property_media(coalesce(jsonb_agg(to_jsonb(t) order by own desc,updated_at desc,id),'[]'::jsonb)) from ordered t;
$function$;
CREATE OR REPLACE FUNCTION public.confort4_catalog_picker(p_user uuid, p_reference text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare target uuid; result jsonb;
begin
 if not exists(select 1 from confort4.members where user_id=p_user) then raise exception 'not_a_member';end if;
 if p_reference is null then
  return public.confort4_inventory() || (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'titulo',p.titulo,'precio',p.precio,'moneda',p.moneda,'operacion',p.operacion,'imagenes',p.imagenes,'colonia',p.colonia,'municipio',p.municipio,'own',false,'selected',true,'inactive',true)),'[]'::jsonb) from public.propiedades p join confort4.property_selections s on s.property_id=p.id where not confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id) and not confort4.owns_property(p.id));
 end if;
 if p_reference !~ '^[0-9]{8,20}$' then raise exception 'invalid_property_reference';end if;
 select p.id into target from public.propiedades p where p.estatus='publicada' and confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id) and
  (p.datos_origen#>>'{listado,Property_Command_ID}'=p_reference
   or p.datos_origen#>>'{detalle,data,Property_Data,0,Property_Command_ID}'=p_reference
   or p.fuente_id=p_reference)
 order by p.updated_at desc,p.id limit 1;
 if target is null then return '[]'::jsonb;end if;
 select coalesce(jsonb_agg(item),'[]'::jsonb) into result
 from jsonb_array_elements(public.confort4_inventory('',false)) item where item->>'id'=target::text;
 -- A resolved listing may be outside the 40 most recent search results.
 if result='[]'::jsonb then
  select jsonb_build_array(jsonb_build_object('id',p.id,'titulo',p.titulo,'precio',p.precio,'moneda',p.moneda,
   'operacion',p.operacion,'imagenes',p.imagenes,'colonia',p.colonia,'municipio',p.municipio,
   'own',confort4.owns_property(p.id),'selected',exists(select 1 from confort4.property_selections s where s.property_id=p.id))) into result
  from public.propiedades p where p.id=target;
 end if;
 return confort4.with_property_media(result);
end $function$;

select confort4.sync_property_status(p,false) from public.propiedades p where confort4.owns_property(p.id) or exists(select 1 from confort4.property_selections s where s.property_id=p.id);

