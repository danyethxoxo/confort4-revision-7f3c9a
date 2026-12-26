create table confort4.inventory_status (singleton boolean primary key default true check(singleton),last_sync timestamptz, records int);
alter table confort4.inventory_status enable row level security;
revoke all on confort4.inventory_status from public,anon,authenticated;
grant select,insert,update on confort4.inventory_status to service_role;
create function public.confort4_sync_ids() returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(id),'[]'::jsonb) from confort4.propiedades p where confort4.owns_property(id) or exists (select 1 from confort4.property_selections s where s.property_id=p.id)
$$;
create function public.confort4_merge_inventory(p_items jsonb,p_full boolean)
returns integer language plpgsql set search_path='' as $$
declare n integer;
begin
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)>=200 then raise exception 'invalid_feed'; end if;
 if p_full and jsonb_array_length(p_items)=0 then raise exception 'empty_feed';end if;
 insert into confort4.propiedades as current_listing (id,fuente,fuente_id,asesor_id,asesor_kw_id,asesor_nombre,titulo,descripcion,operacion,estatus,tipo,precio,moneda,recamaras,banos,estacionamientos,m2_construccion,m2_terreno,colonia,municipio,estado,imagenes,created_at,updated_at,sincronizado_at,datos_origen)
 select id,fuente,fuente_id,asesor_id,asesor_kw_id,asesor_nombre,titulo,descripcion,operacion,estatus,tipo,precio,moneda,recamaras,banos,estacionamientos,m2_construccion,m2_terreno,colonia,municipio,estado,imagenes,created_at,updated_at,sincronizado_at,datos_origen from jsonb_populate_recordset(null::confort4.propiedades,p_items)
 on conflict(id) do update set fuente=excluded.fuente,fuente_id=excluded.fuente_id,asesor_id=excluded.asesor_id,asesor_kw_id=excluded.asesor_kw_id,asesor_nombre=excluded.asesor_nombre,titulo=excluded.titulo,descripcion=excluded.descripcion,operacion=excluded.operacion,estatus=excluded.estatus,tipo=excluded.tipo,precio=excluded.precio,moneda=excluded.moneda,recamaras=excluded.recamaras,banos=excluded.banos,estacionamientos=excluded.estacionamientos,m2_construccion=excluded.m2_construccion,m2_terreno=excluded.m2_terreno,colonia=excluded.colonia,municipio=excluded.municipio,estado=excluded.estado,imagenes=excluded.imagenes,created_at=excluded.created_at,updated_at=excluded.updated_at,sincronizado_at=excluded.sincronizado_at,datos_origen=excluded.datos_origen
 where excluded.updated_at>=current_listing.updated_at and (excluded.updated_at,excluded.datos_origen,excluded.estatus) is distinct from (current_listing.updated_at,current_listing.datos_origen,current_listing.estatus);
 get diagnostics n=row_count;
 if p_full then
 insert into confort4.inventory_status(singleton,last_sync,records) values(true,now(),jsonb_array_length(p_items))
 on conflict(singleton) do update set last_sync=now(),records=excluded.records;
 end if;
 return n;
end $$;
revoke all on function public.confort4_merge_inventory(jsonb,boolean),public.confort4_sync_ids() from public,anon,authenticated;
grant execute on function public.confort4_merge_inventory(jsonb,boolean),public.confort4_sync_ids() to service_role;
