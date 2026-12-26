# Infraestructura de Confort4

La web de GitHub Pages usa el proyecto wtactxmqpldgilwscbci (nombre anterior Ajjitec). La base guarda contenido, formularios, permisos, historial y una copia local de las fichas. El esquema public de Ajjitec se conserva aparte. El esquema privado de trabajo es confort4. El editor usa las dos cuentas propias de Confort4.

## Inventario

KW Premier sigue siendo el origen de las propiedades. El trabajo de pg_cron confort4-kw-sync llama a confort4.run_sync() en el minuto 17 de cada hora UTC. El proceso solicita las propiedades propias y seleccionadas, e incorpora cambios sin borrar filas ausentes por fallos de conexión. Una baja explícita actualiza el historial mediante el disparador de estado. Para buscar otra propiedad, el editor consulta KW por texto o referencia y agrega los resultados a la copia local. Solo las propias y seleccionadas aparecen en el catálogo público.

Comprobar la última actualización correcta con `select * from confort4.inventory_status`. Si no hay filas, aún no se ha confirmado la primera actualización automática. Para reintentar manualmente como administrador ejecutar `select confort4.run_sync()`. Revisar los fallos en cron.job_run_details y en los registros de las funciones. Si KW está caído, conservar el catálogo local y volver a probar cuando responda.

## Dependencias de operación

El enlace de servicio usa Supabase Vault en destino y una función independiente en KW. No publicar la clave privada del enlace ni las claves de servicio. La función de correo usa Resend local cuando hay configuración propia. En su ausencia pasa el aviso por el enlace de KW, que limita el destinatario al autorizado. Rotar la configuración del enlace al cambiar el destinatario. Una notificación fallida no elimina el formulario guardado. Revisar los estados de envío en el panel.

Los SQL de db/migration son referencias de componentes ya instalados. Las migraciones históricas del proyecto anterior no se deben ejecutar en el destino. Mantener la conexión anterior disponible para reconciliar solicitudes recibidas durante el cambio. No borrar datos de KW ni de Ajjitec al realizar esa comprobación.
