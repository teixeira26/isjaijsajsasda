# Corrección del Formato de Guardado de PDFs

## Problema Identificado

El scrapper de Python estaba guardando los PDFs con hash aleatorio en lugar del formato requerido por el backend de Node.js, causando problemas con el regex `PDF_NAME_REGEX`.

### Formato Anterior (Incorrecto)
```
{tipo}_{fecha}_{hash_aleatorio}.pdf
```
Ejemplo: `Resolucion_15_01_2024_a3b4c5d6.pdf`

### Formato Nuevo (Correcto)
```
{actionId}-{timestamp}.pdf
```
Ejemplo: `8b4b939a-1748913589966.pdf`

## Cambios Realizados

### 1. **Variables de Entorno** (`env.example`)
```bash
# Agregada nueva variable
S3_BUCKET_URL=https://ubuntu-law-files.s3.amazonaws.com
```

### 2. **Función de Subida S3** (`utils/s3_upload.py`)

#### Nuevas funciones:
- `generate_action_id()`: Genera ID único basado en tipo, fecha y descripción
- Actualizada `upload_pdf_to_s3()` para usar formato correcto

#### Cambios principales:
- **ID de acción**: MD5 hash de `{tipo}_{fecha}_{descripcion}` (8 caracteres)
- **Timestamp**: Unix timestamp en milisegundos
- **URL completa**: Usa `S3_BUCKET_URL` de variables de entorno
- **Formato**: `{actionId}-{timestamp}.pdf`

### 3. **Función de Descarga** (`api_server.py`)

#### `download_pdfs_from_current_page()`:
- Extrae descripción de la acción para generar ID único
- Pasa descripción a `upload_pdf_to_s3()`
- Almacena descripción en `pdf_downloads`

### 4. **Parsers Actualizados**

#### `custom_parser/parse_actions.py`:
- `parse_actions()`: Pasa descripción a `upload_pdf_to_s3()`
- `parse_actions_with_pdfs()`: Usa clave mejorada con descripción

#### `custom_parser/parse_notifications.py`:
- Actualizado para usar nuevo formato con descripción

## Verificación del Formato

El formato generado es compatible con el regex del backend:
```regex
PDF_NAME_REGEX = /([^\/]+)-(\d+)\.pdf$/
```

### Ejemplo de extracción:
- **Archivo**: `8b4b939a-1748913589966.pdf`
- **ID extraído**: `8b4b939a`
- **Timestamp extraído**: `1748913589966`

## URL Completa de S3

### Formato anterior:
```
https://ubuntu-law-files.s3.amazonaws.com/Resolucion_15_01_2024_a3b4c5d6.pdf
```

### Formato nuevo:
```
https://ubuntu-law-files.s3.amazonaws.com/8b4b939a-1748913589966.pdf
```

## Beneficios

1. **Compatibilidad**: El regex del backend puede extraer correctamente el nombre del archivo
2. **Unicidad**: Cada PDF tiene un ID único basado en su contenido
3. **Consistencia**: Formato uniforme en toda la aplicación
4. **Trazabilidad**: El timestamp permite identificar cuándo se guardó el PDF

## Variables de Entorno Requeridas

```bash
S3_BUCKET_URL=https://ubuntu-law-files.s3.amazonaws.com
AWS_BUCKET_NAME=ubuntu-law-files
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
```

## Pruebas

✅ Formato de archivo validado contra regex del backend  
✅ ID único generado correctamente  
✅ Timestamp Unix en milisegundos  
✅ URL completa con S3_BUCKET_URL  

Los cambios garantizan que el scrapper de Python guarde los PDFs exactamente como el backend de Node.js espera. 