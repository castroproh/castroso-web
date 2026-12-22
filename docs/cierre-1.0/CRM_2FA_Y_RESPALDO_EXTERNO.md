# CRM CASTROSO.JPG — 2FA y respaldo externo (operación)

- **Fecha de auditoría:** 21 de diciembre de 2026
- **Alcance:** CRM Laravel local en `Castroso.jpg_web-main`, sin publicar el CRM, sin exponer su base de datos y sin modificar cuentas reales, la base real ni los respaldos reales.
- **Estado de esta fase:** solo lectura y pruebas en copia temporal con SQLite en memoria. **No se activó 2FA en ninguna cuenta real y no se configuró ningún destino externo real.**

## 1. Estado verificado

| Elemento | Resultado |
|---|---|
| Entorno local | PHP `8.5.12`; Laravel `13.42.0`; `APP_ENV=local`; SQLite local; sin config cache (`bootstrap/cache/config.php` ausente). |
| Cuentas | 2 cuentas `admin` activas; 0 empleados. |
| 2FA | 0 de 2 cuentas admin tienen `two_factor_confirmed_at`, secreto o códigos de recuperación. La funcionalidad está implementada y cubierta por pruebas. |
| Base de datos real | `database/database.sqlite` — SHA-256 `40190d7ed13ad3a70ca441319b29297f9cc503264eebd52ef9310c6363d9db64`, sin cambios antes/después de las pruebas. |
| Respaldos locales | 10 archivos `.sqlite` + 10 `.sha256` en `storage/app/backups/`; permisos `0600`; los 10 pasan SHA-256, `PRAGMA integrity_check = ok` y `php artisan castroso:backup --verificar` (10 ✓, 0 fallidos). |
| Tabla `backup_runs` | 0 filas. |
| Configuración de respaldo | `BACKUP_PATH=` (vacío → usa `storage/app/backups`), `BACKUP_EXTRA_PATH=` (vacío), `BACKUP_KEEP_DAYS=30`. |
| Destino externo | No configurado. Los respaldos viven solo en este equipo. |
| Pruebas CRM | `php vendor/bin/phpunit --do-not-cache-result --colors=never`: **181 pruebas aprobadas, 915 aserciones, 0 fallos** (5.7 s), ejecutadas en copia temporal con SQLite en memoria. |

> Nota de entorno: los archivos de `vendor/` del clon local estaban marcados `compressed,dataless` por macOS y bloqueaban la lectura de PHP/artisan. Para no tocar el CRM original, la suite se ejecutó en una copia temporal con `composer install` desde `composer.lock`; la base real y los 10 respaldos originales no cambiaron. El detalle agregado está en `release-evidence/cierre-1.0/auditoria-crm.json` (evidencia local, fuera de git).

## 2. Activación de 2FA en cuentas reales (requiere autorización del propietario)

No se ejecutó. La activación debe hacerla cada titular desde su propia sesión, con autorización explícita del propietario; no se deben compartir contraseñas, secretos TOTP ni códigos de recuperación por el repositorio, el chat o el correo.

### Procedimiento para cada cuenta admin

1. Iniciar sesión en el panel local con la cuenta admin (por ejemplo, en el servidor local `http://127.0.0.1:8000/login`; nunca publicar el panel en internet sin la configuración de producción y su aprobación).
2. Entrar a **Cuenta → Configurar 2FA** (`/cuenta/2fa/configurar`) o usar el botón «Configurar 2FA» de `/cuenta`.
3. Escanear el **código QR** con una app de autenticación TOTP (Google Authenticator, Authy, 1Password, etc.) o copiar la **clave secreta** / URI `otpauth://` si la carga manual es necesaria.
4. Escribir el **código de 6 dígitos** que muestra la app y confirmar la activación (`POST /cuenta/2fa/confirmar`). El código cambia cada 30 segundos y es de un solo uso para confirmar.
5. Guardar los **8 códigos de recuperación** que muestra la configuración en un lugar seguro y fuera del servidor (gestor de contraseñas o papel guardado en un lugar privado). Cada código es de un solo uso. Se pueden volver a consultar en `/cuenta/2fa/codigos-recuperacion`.
6. Cerrar sesión y volver a iniciar sesión para comprobar que el sistema pide el código TOTP en `/2fa/verificar` antes de entrar al panel.
7. Repetir el proceso para la otra cuenta admin, con su titular presente. No reutilizar el mismo secreto TOTP entre cuentas.

### Operación y recuperación

- **Regenerar códigos de recuperación:** desde `/cuenta/2fa/codigos-recuperacion` se solicita la contraseña actual; los códigos anteriores dejan de ser válidos. `POST /cuenta/2fa/codigos-recuperacion/regenerar`.
- **Usar un código de recuperación:** en la pantalla de verificación o en `/cuenta/2fa/codigos-recuperacion/usar`; el código se consume y queda registrado en la bitácora. `POST /cuenta/2fa/codigos-recuperacion/usar`.
- **Desactivar 2FA:** requiere contraseña actual + código TOTP de 6 dígitos (`POST /cuenta/2fa/desactivar`). No desactivar salvo decisión expresa del propietario.
- **Límite de intentos:** 5 intentos fallidos por cuenta; luego se aplica un bloqueo temporal (rate limiter).
- **Si se pierde el teléfono:** usar un código de recuperación. Si también se perdieron los códigos, no hay un comando artisan de reinicio de 2FA documentado; se requiere intervención controlada del propietario/admin del servidor con respaldo previo de la base. No editar la base real sin autorización y respaldo verificado.
- **Bitácora:** las acciones de activación, desactivación, regeneración y uso de códigos de recuperación se registran en la actividad del CRM.

### Comprobación posterior (sin modificar cuentas)

- Consultar en la base real solo agregados, sin datos personales ni secretos:

```bash
sqlite3 -readonly -header -column database/database.sqlite \
  "SELECT role, COUNT(*) AS total,
          SUM(CASE WHEN two_factor_confirmed_at IS NOT NULL THEN 1 ELSE 0 END) AS con_2fa
   FROM users WHERE activo=1 GROUP BY role;"
```

El resultado esperado tras activar ambas cuentas admin es `admin | 2 | 2`; antes de la activación es `admin | 2 | 0`.

## 3. Respaldo externo: configuración y prueba

### Por qué hace falta

Los 10 respaldos locales verifican integridad, pero están en el mismo equipo. Si se pierde el disco o se borra la carpeta, se pierden todos. `BACKUP_EXTRA_PATH` debe apuntar a una carpeta **fuera del servidor principal**: disco externo montado, volumen de otro equipo, carpeta sincronizada con nube o un destino alcanzado por `rsync`.

### Configuración (requiere autorización del propietario; no ejecutada)

1. Preparar el destino fuera del servidor, por ejemplo `/mnt/respaldos/castroso`, con permisos para el usuario que ejecuta PHP/artisan:

```bash
sudo mkdir -p /mnt/respaldos/castroso
sudo chown usuario:usuario /mnt/respaldos/castroso
test -d /mnt/respaldos/castroso && test -w /mnt/respaldos/castroso && echo "destino listo"
```

   La carpeta no debe estar dentro de `public/` ni dentro del mismo disco del proyecto si se busca tolerancia a fallos. Si el volumen externo no está montado, el comando debe fallar y registrar el error; no debe escribir silenciosamente como si hubiera copia externa.

2. Editar `.env` del CRM (nunca versionar `.env` ni pegar sus valores en documentación):

```dotenv
BACKUP_PATH=
BACKUP_EXTRA_PATH=/mnt/respaldos/castroso
BACKUP_KEEP_DAYS=30
```

   `BACKUP_PATH` vacío usa `storage/app/backups` (comportamiento verificado). `BACKUP_EXTRA_PATH` vacío desactiva la copia externa.

3. Si el servidor usa caché de configuración, regenerarla después del cambio:

```bash
php artisan config:cache
# o, si no se usa caché: php artisan config:clear
```

   El CRM lee estas rutas con `config('castroso.backup.*')`; por eso un cambio de `.env` no se aplica si la configuración quedó cacheada.

4. Comprobar la configuración sin crear respaldos nuevos:

```bash
php artisan about
php artisan castroso:backup --listar
```

   `--listar` solo muestra respaldos disponibles y últimas ejecuciones; `--verificar` verifica los respaldos locales. Ninguno de los dos crea un archivo nuevo ni escribe en `backup_runs`.

### Prueba segura antes de producción

- **Prueba automatizada (ya ejecutada en la copia temporal):** `tests/Feature/BackupTest.php` cubre copia del `.sqlite` y su `.sha256` a `BACKUP_EXTRA_PATH`, detección de archivo alterado, fallo registrado y retención. La suite completa pasó 181/181.
- **Prueba manual en staging o copia aislada (recomendada antes de tocar la base real):**
  1. Crear una carpeta temporal escribible fuera del proyecto y configurar `BACKUP_EXTRA_PATH` en el `.env` de staging.
  2. Ejecutar `php artisan castroso:backup` (en staging; **en el entorno real esto crea un respaldo nuevo y una fila en `backup_runs`**, por lo que requiere ventana y autorización).
  3. Confirmar en la salida `Copia externa: /ruta/...` y comprobar que existen el `.sqlite` y el `.sha256` en el destino, ambos con permisos `0600`:
     ```bash
     ls -la /mnt/respaldos/castroso/
     cd /mnt/respaldos/castroso
     cat castroso-AAAAMMDD-HHMMSS.sqlite.sha256
     shasum -a 256 castroso-AAAAMMDD-HHMMSS.sqlite
     ```
     Las dos huellas deben coincidir. Verificar también la integridad del archivo copiado con `sqlite3 -readonly <archivo> 'PRAGMA integrity_check;'` (debe devolver `ok`).
  4. Revisar `backup_runs` en staging: estado `ok`, `destino_extra` con la ruta externa, `bytes`, `checksum` y `duracion_ms`.
  5. Probar el caso de error con una ruta inexistente o sin permisos en staging: el comando debe salir con error, no dejar archivo a medias y registrar `estado=error` con el mensaje.
  6. **No probar la restauración sobre la base real.** Cualquier prueba de restauración debe hacerse en una base/copia aislada (ver `docs/RESTAURACION.md`).

### Operación diaria y verificación

- El scheduler (`routes/console.php`) ejecuta `castroso:backup` todos los días a las **03:00** (`onOneServer()->withoutOverlapping()`), siempre que el cron del servidor esté configurado:
  ```cron
  * * * * * cd /ruta/del/proyecto && php artisan schedule:run >> /dev/null 2>&1
  ```
- Al terminar, el respaldo local y el externo deben conservar su `.sha256`; la retención borra archivos con más de `BACKUP_KEEP_DAYS` días en ambas carpetas.
- **Verificación semanal:** `php artisan castroso:backup --verificar` debe mostrar todos los respaldos en ✓; revisar que exista copia externa reciente y que `backup_runs` no tenga filas recientes en `error`.
- **Copia fuera del servidor:** si `BACKUP_EXTRA_PATH` apunta a un disco montado, conviene una sincronización adicional a otro equipo/servicio (por ejemplo `rsync -av --delete /mnt/respaldos/castroso/ usuario@respaldo.local:/backups/castroso/` en un cron del sistema), porque el panel solo copia a la carpeta configurada.
- **Seguridad:** no publicar el CRM, no exponer `storage/`, no versionar `.env`, no compartir el contenido de la base y no pegar hashes de respaldos con datos personales en documentos públicos.

## 4. Pendientes que requieren decisión humana

1. Autorizar y ejecutar la activación de 2FA en las 2 cuentas admin, una por una, con sus titulares.
2. Autorizar y configurar un destino externo real para `BACKUP_EXTRA_PATH`, con ventana para crear y verificar un respaldo de prueba.
3. Programar una prueba de restauración en un entorno aislado (no sobre la base real).
4. Mantener el CRM sin publicar y sin exponer su base de datos.
