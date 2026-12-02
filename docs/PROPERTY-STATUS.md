# Estados del catálogo Confort4

La publicación de un anuncio en KW y el cierre de una operación son datos distintos. El catálogo compartido de KW no se modifica desde esta lógica: Confort4 aplica su disponibilidad e historial en el esquema privado.

- La actualización de `public.propiedades` dispara la conciliación al insertar, eliminar o cambiar publicación, datos de origen, operación o asesor. Se atienden propiedades del equipo y las seleccionadas como extras.
- Una venta o renta explícita crea el estado correspondiente. Una suspensión, cancelación, expiración, baja o desaparición no se supone vendida/rentada. Las bajas sin cierre explícito quedan fuera del mercado.
- Solo los cierres automáticos de propiedades del equipo se muestran automáticamente como operaciones del equipo. Una propiedad extra de otro asesor puede retirarse del catálogo sin atribuirse su operación a Confort4.
- La vuelta a activa de una propiedad automática la retira del historial. Las correcciones manuales o confirmaciones tienen prioridad y no se sobrescriben con un envío erróneo de la fuente.
- `source_details.statusOrigin` distingue `automatic`, `manual` y `confirmed`; `active` indica disponibilidad efectiva y `sourceActive` permite advertir discrepancias en el panel. La visibilidad del carrusel sigue siendo editable.
- `confort4_inventory`, la búsqueda por referencia y el historial aplican las mismas reglas. Las funciones nuevas son privadas, con permisos de servicio y `search_path` fijo; el trigger interno conserva sus permisos de mantenimiento.

El 2 de diciembre de 2026 el propietario confirmó vendida la casa en Calle Cofre de Perote, Los Pirules (KW México 963954 / referencia 2140006153053830). La fuente seguía enviando la publicación activa. Se registró la confirmación en Confort4: fuera de disponibles y visible como vendida; no se alteró el registro compartido de KW.

La sincronización general del inventario existente mantiene su horario. Confort4 reacciona automáticamente cuando recibe sus actualizaciones. Si KW aún no ha registrado un cierre, no se puede deducir la venta a partir de una publicación activa: se conserva la confirmación del propietario hasta corregir la fuente.

## Validación

`tests/property-lifecycle.sql` prueba clasificaciones, cierres, bajas, cancelación, reactivación, prioridad manual, alcance y permisos en una transacción que revierte todos los cambios. Requiere una conexión de mantenimiento autorizada; no debe exponerse en el navegador ni ejecutarse con claves de cliente. Las cinco migraciones fechadas corresponden a las versiones realmente aplicadas por Supabase; son registros de cambios sobre la instalación existente.
