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
  update confort4.closed_properties set source_details=source_details||jsonb_build_object('sourceActive',v_status='activa','lastSourceStatus',v_status,'checkedAt',now()) where property_id=p_property.id;
  return history.status;
 end if;
 metadata:=jsonb_build_object('statusOrigin','automatic','teamOwned',team_owned,'active',v_status='activa','sourceActive',v_status='activa','lastSourceStatus',v_status,'checkedAt',now());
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


