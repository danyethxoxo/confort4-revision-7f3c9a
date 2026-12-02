begin;
-- Behavioral tests use private history only and roll back every write.
do $$
declare test_case record; listing public.propiedades%rowtype; unrelated public.propiedades%rowtype; actual text;
begin
 for test_case in select * from (values
  ('publicada','venta','{}'::jsonb,'activa'),
  ('suspendida','venta','{}'::jsonb,'fuera_del_mercado'),
  ('publicada','venta','{"listado":{"Status":"Sold"}}'::jsonb,'vendida'),
  ('publicada','renta','{"detalle":{"data":{"Property_Data":[{"Property_Status_Name":"Leased"}]}}}'::jsonb,'rentada'),
  ('publicada','venta','{"listado":{"Status":"Cancelled"}}'::jsonb,'cancelada'),
  ('publicada','venta','{"listado":{"Status":"Expired"}}'::jsonb,'expirada'),
  ('publicada','venta','{"listado":{"Status":"Withdrawn"}}'::jsonb,'fuera_del_mercado'),
  ('publicada','venta','{"listado":{"Status":"Pending"}}'::jsonb,'fuera_del_mercado'),
  ('publicada','venta','{"listado":{"Property_Status_ID":9}}'::jsonb,'fuera_del_mercado'),
  ('publicada','renta','{"status":"Closed"}'::jsonb,'rentada'),
  ('publicada',null,'{"status":"Closed"}'::jsonb,'fuera_del_mercado'),
  ('publicada','venta','{"Description":"Vendido por el mejor equipo","State":"México"}'::jsonb,'activa')
 ) cases(status,operation,source,expected) loop
  actual:=confort4.property_lifecycle(test_case.status,test_case.operation,test_case.source);
  if actual is distinct from test_case.expected then raise exception 'classification: expected %, got %',test_case.expected,actual;end if;
 end loop;
 select p.* into listing from public.propiedades p where confort4.owns_property(p.id) and p.estatus='publicada'
  and not exists(select 1 from confort4.closed_properties h where h.property_id=p.id) order by p.id limit 1;
 if not found then raise exception 'An active team listing is required for private-history rollback tests';end if;
 perform confort4.sync_property_status(jsonb_populate_record(listing,'{"estatus":"publicada","datos_origen":{"status":"Sold"}}'::jsonb));
 if not exists(select 1 from confort4.closed_properties where property_id=listing.id and status='vendida' and visible) then raise exception 'Explicit sold event missing';end if;
 if confort4.property_available(listing.estatus,listing.operacion,listing.datos_origen,listing.id) then raise exception 'Sold listing still available';end if;
 perform confort4.sync_property_status(jsonb_populate_record(listing,'{"estatus":"publicada","operacion":"renta","datos_origen":{"status":"Leased"}}'::jsonb));
 if not exists(select 1 from confort4.closed_properties where property_id=listing.id and status='rentada' and visible) then raise exception 'Explicit leased event missing';end if;
 perform confort4.sync_property_status(jsonb_populate_record(listing,'{"estatus":"cancelada","datos_origen":{}}'::jsonb));
 if not exists(select 1 from confort4.closed_properties where property_id=listing.id and status='cancelada' and cancelled and not visible) then raise exception 'Cancellation incorrectly published';end if;
 perform confort4.sync_property_status(jsonb_populate_record(listing,'{"estatus":"suspendida","datos_origen":{}}'::jsonb));
 if not exists(select 1 from confort4.closed_properties where property_id=listing.id and status='fuera_del_mercado' and not visible) then raise exception 'Suspension incorrectly inferred as a sale';end if;
 perform confort4.sync_property_status(listing);
 if not confort4.property_available(listing.estatus,listing.operacion,listing.datos_origen,listing.id) then raise exception 'Automatic reactivation missing';end if;
 if exists(select 1 from confort4.closed_properties where property_id=listing.id and visible) then raise exception 'Reactivated listing remains in closed history';end if;
 perform confort4.sync_property_status(listing,true);
 if not exists(select 1 from confort4.closed_properties where property_id=listing.id and status='fuera_del_mercado' and not visible) then raise exception 'Deletion inferred as sale';end if;
 update confort4.closed_properties set status='vendida',visible=true,cancelled=false,source_details=source_details||'{"statusOrigin":"manual","active":false,"sourceStatus":"Sold"}'::jsonb where property_id=listing.id;
 perform confort4.sync_property_status(listing);
 if confort4.property_available(listing.estatus,listing.operacion,listing.datos_origen,listing.id) then raise exception 'Source active overwrote confirmed closure';end if;
 if not exists(select 1 from confort4.closed_properties where property_id=listing.id and status='vendida' and visible and source_details->>'statusOrigin'='manual' and source_details->>'sourceStatus'='Sold') then raise exception 'Manual status overwritten';end if;
 select p.* into unrelated from public.propiedades p where not confort4.owns_property(p.id)
  and not exists(select 1 from confort4.property_selections s where s.property_id=p.id)
  and not exists(select 1 from confort4.closed_properties h where h.property_id=p.id) limit 1;
 if found then
  if confort4.sync_property_status(jsonb_populate_record(unrelated,'{"estatus":"vendida"}'::jsonb)) is not null then raise exception 'Out-of-scope listing changed';end if;
  insert into confort4.property_selections(property_id) values(unrelated.id);
  perform confort4.sync_property_status(jsonb_populate_record(unrelated,'{"estatus":"vendida"}'::jsonb));
  if not exists(select 1 from confort4.closed_properties where property_id=unrelated.id and status='vendida' and not visible) then raise exception 'An external selected listing must not be claimed as a team sale';end if;
 end if;
 if has_function_privilege('anon','confort4.sync_property_status(public.propiedades,boolean)','execute') or has_function_privilege('authenticated','public.confort4_history_manage(uuid,uuid,text,boolean)','execute') then raise exception 'Lifecycle functions exposed to client roles';end if;
end $$;
rollback;
select 'PASS: source classifications, sold/rented events, cancellation, withdrawal, deletion, reactivation, manual protection, scope and permissions; all writes rolled back' as result;
