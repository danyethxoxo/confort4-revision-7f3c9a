create or replace function confort4.sync_property_status(p_property public.propiedades,p_deleted boolean default false)
returns text language plpgsql security invoker set search_path='' as $$
declare history confort4.closed_properties%rowtype; v_status text; metadata jsonb; team_owned boolean;
begin
 team_owned:=exists(select 1 from confort4.settings s where s.singleton and (p_property.asesor_id=any(s.team_advisor_ids) or p_property.asesor_kw_id=s.inventory_advisor_id));
 if not team_owned
  and not exists(select 1 from confort4.property_selections where property_id=p_property.id)
  and not exists(select 1 from confort4.closed_properties where property_id=p_property.id) then return null;end if;
 v_status:=case when p_deleted then 'fuera_del_mercado' else confort4.property_lifecycle(p_property.estatus,p_property.operacion,p_property.datos_origen) end;
 select * into history from confort4.closed_properties where property_id=p_property.id for update;
 if found and coalesce(history.source_details->>'statusOrigin','manual')<>'automatic' then
  update confort4.closed_properties set source_details=source_details||jsonb_build_object('sourceActive',v_status='activa','sourceStatus',v_status,'checkedAt',now()) where property_id=p_property.id;
  return history.status;
 end if;
 metadata:=jsonb_build_object('statusOrigin','automatic','teamOwned',team_owned,'active',v_status='activa','sourceActive',v_status='activa','sourceStatus',v_status,'checkedAt',now());
 if v_status='activa' then
  update confort4.closed_properties set visible=false,source_details=source_details||metadata where property_id=p_property.id;
  return v_status;
 end if;
 insert into confort4.closed_properties as h(property_id,title,photo,location,status,cancelled,visible,published_price,currency,source_details)
 values(p_property.id,p_property.titulo,
  coalesce(case jsonb_typeof(p_property.imagenes->0) when 'string' then p_property.imagenes->>0 else p_property.imagenes->0->>'url' end,'assets/property-placeholder.svg'),
  concat_ws(' · ',p_property.colonia,p_property.municipio,p_property.estado),v_status,v_status='cancelada',team_owned and v_status in ('vendida','rentada'),p_property.precio,p_property.moneda,metadata)
 on conflict(property_id) do update set title=excluded.title,photo=excluded.photo,location=excluded.location,status=excluded.status,
  cancelled=excluded.cancelled,visible=excluded.visible,published_price=excluded.published_price,currency=excluded.currency,
  source_details=h.source_details||excluded.source_details,recorded_at=case when h.status is distinct from excluded.status then now() else h.recorded_at end
 where coalesce(h.source_details->>'statusOrigin','manual')='automatic';
 return v_status;
end $$;
revoke all on function confort4.sync_property_status(public.propiedades,boolean) from public,anon,authenticated;
grant execute on function confort4.sync_property_status(public.propiedades,boolean) to service_role;


create or replace function public.confort4_inventory(p_query text default '',p_public boolean default true)
returns jsonb language sql security invoker set search_path='' as $$
 with scoped as materialized (
  select p.id,coalesce(p.asesor_id=any(s.team_advisor_ids) or p.asesor_kw_id=s.inventory_advisor_id,false) as own,
   exists(select 1 from confort4.property_selections extra where extra.property_id=p.id) as selected
  from public.propiedades p cross join confort4.settings s
  where s.singleton and p.estatus='publicada'
   and not exists(select 1 from confort4.closed_properties h where h.property_id=p.id and coalesce(h.source_details->>'active','false')<>'true')
   and (p_query='' or concat_ws(' ',p.titulo,p.colonia,p.municipio,p.asesor_nombre) ilike '%'||left(p_query,100)||'%')
   and (not p_public or p.asesor_id=any(s.team_advisor_ids) or p.asesor_kw_id=s.inventory_advisor_id
    or exists(select 1 from confort4.property_selections extra where extra.property_id=p.id))
  order by p.updated_at desc,p.id limit case when p_public then null else 40 end
 ), selected_rows as materialized (
  select p.id,p.titulo,p.descripcion,p.tipo,p.operacion,p.precio,p.moneda,p.colonia,p.municipio,p.estado,p.recamaras,p.banos,p.estacionamientos,p.m2_construccion,p.m2_terreno,p.imagenes,p.updated_at,p.asesor_nombre,scoped.own,scoped.selected,p.estatus,p.datos_origen
  from scoped join public.propiedades p on p.id=scoped.id
 ), candidates as (
  select p.id,p.titulo,p.descripcion,p.tipo,p.operacion,p.precio,p.moneda,p.colonia,p.municipio,p.estado,p.recamaras,p.banos,p.estacionamientos,p.m2_construccion,p.m2_terreno,p.imagenes,p.updated_at,p.asesor_nombre,p.own,p.selected
  from selected_rows p where confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id)
 ), eligible as (
  select * from candidates where own or not p_public
  union all
  (select * from candidates where p_public and not own and selected order by updated_at desc,id limit 10)
 ), ordered as (
  select * from eligible order by own desc,updated_at desc,id limit case when p_public then null else 40 end
 ) select confort4.with_property_media(coalesce(jsonb_agg(to_jsonb(t) order by own desc,updated_at desc,id),'[]'::jsonb)) from ordered t;
$$;

create or replace function public.confort4_catalog_picker(p_user uuid,p_reference text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
 if not exists(select 1 from confort4.members where user_id=p_user) then raise exception 'not_a_member';end if;
 if p_reference is null then
  return public.confort4_inventory() || (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'titulo',p.titulo,'precio',p.precio,'moneda',p.moneda,'operacion',p.operacion,'imagenes',p.imagenes,'colonia',p.colonia,'municipio',p.municipio,'own',false,'selected',true,'inactive',true)),'[]'::jsonb)
   from public.propiedades p join confort4.property_selections s on s.property_id=p.id
   where not confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id) and not confort4.owns_property(p.id));
 end if;
 if p_reference !~ '^[0-9]{8,20}$' then raise exception 'invalid_property_reference';end if;
 select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) into result from (
  select p.id,p.titulo,p.precio,p.moneda,p.operacion,p.imagenes,p.colonia,p.municipio,
   confort4.owns_property(p.id) as own,exists(select 1 from confort4.property_selections s where s.property_id=p.id) as selected
  from public.propiedades p where p.estatus='publicada' and (p.datos_origen#>>'{listado,Property_Command_ID}'=p_reference
   or p.datos_origen#>>'{detalle,data,Property_Data,0,Property_Command_ID}'=p_reference or p.fuente_id=p_reference)
   and confort4.property_available(p.estatus,p.operacion,p.datos_origen,p.id)
  order by p.updated_at desc,p.id limit 1
 )t;
 return confort4.with_property_media(result);
end $$;

