# PDFs Públicos para Notificaciones PJN

## Problema Resuelto

Anteriormente, los PDFs de notificaciones PJN se guardaban como archivos privados en S3, lo que causaba errores de "acceso denegado" cuando los usuarios intentaban acceder a ellos desde los emails de notificación.

## Solución Implementada

Se agregó funcionalidad para hacer los PDFs de notificaciones **públicos** en S3, permitiendo el acceso sin autenticación desde los enlaces en los emails.

## Cambios Realizados

### 1. Modificación de `utils/s3_upload.py`

Se agregó el parámetro opcional `make_public` a la función `upload_pdf_to_s3`:

```python
def upload_pdf_to_s3(content, tipo_or_filename, fecha_str=None, bucket=None, 
                     custom_filename=False, descripcion="", make_public=False):
```

**Características:**
- **Retrocompatible**: Por defecto `make_public=False` (comportamiento anterior)
- **Cuando `make_public=True`**: Se agrega `ACL='public-read'` al archivo
- **Content-Type**: Se especifica `application/pdf` para mejor manejo

### 2. Modificación de `pjn_notifications_scraper.py`

Se actualizaron las funciones de descarga de PDFs para usar `make_public=True`:

- `download_pdf_with_playwright()`: Para descarga con navegador
- `download_notification_pdf()`: Para descarga directa

**Ejemplo de uso:**
```python
s3_url = upload_pdf_to_s3(
    pdf_content, 
    filename, 
    custom_filename=True, 
    make_public=True  # ← Nuevo parámetro
)
```

## Impacto

### ✅ Beneficios
- Los PDFs de notificaciones son accesibles directamente desde los emails
- No se requiere autenticación para visualizar las notificaciones
- Mejor experiencia de usuario
- Mantenimiento de retrocompatibilidad

### 🔒 Consideraciones de Seguridad
- Solo los PDFs de **notificaciones PJN** se hacen públicos
- Los PDFs de actuaciones y otros documentos siguen siendo privados
- Los nombres de archivo incluyen timestamps únicos
- Los PDFs públicos contienen información que ya es pública en el sistema PJN

## Pruebas

### Script de Prueba
Ejecutar `test_public_pdf_upload.py` para verificar:
- Upload privado (comportamiento por defecto)
- Upload público (nueva funcionalidad)
- Accesibilidad de las URLs generadas

```bash
python test_public_pdf_upload.py
```

### Verificación Manual
1. Ejecutar el scraper de notificaciones PJN
2. Revisar los logs para confirmar "PDF subido a S3 como PÚBLICO"
3. Verificar que las URLs de los PDFs son accesibles sin autenticación

## Configuración de Testing de Emails

### Verificar Modo Testing
```bash
python check_testing_mode.py
```

### Configuración Recomendada
- `TESTING_MODE=true`
- `TESTING_EMAIL=nelson.imfeld@teracloud.io`
- `SKIP_IF_NO_PDF=true`

## Flujo Completo

1. **Scraper de Notificaciones** (`pjn_notifications_scraper.py`)
   - Descarga PDFs de notificaciones
   - Sube a S3 como **públicos** (`make_public=True`)
   - Guarda URL en base de datos

2. **Servicio de Email** (`pjn_email_notifications.py`)
   - Lee notificaciones de la BD
   - Incluye URLs públicas en el template del email
   - Envía emails con PDFs accesibles

3. **Usuario Final**
   - Recibe email con enlaces a PDFs
   - Puede abrir PDFs directamente sin autenticación

## Compatibilidad

Esta implementación es **100% retrocompatible**:
- Código existente sigue funcionando igual
- Solo las notificaciones PJN usan la nueva funcionalidad pública
- Otros uploads de PDF mantienen comportamiento privado

## Monitoreo

Los logs incluyen información específica sobre el tipo de upload:
- `"PDF subido a S3 como PÚBLICO"` para uploads públicos
- `"PDF subido a S3"` para uploads privados (comportamiento anterior) 