# Sistema de Operaciones en Background

## Problema Resuelto

Los endpoints `/import-pjn-file` y `/search/public` se cortaban por timeout en el ALB de AWS porque realizaban operaciones de scraping síncronas que podían durar varios minutos.

## Solución Implementada

### 🚀 Respuesta Inmediata + Procesamiento en Background

Ambos endpoints ahora:
1. **Responden inmediatamente** (< 1 segundo)
2. **Procesan todo en background** usando FastAPI BackgroundTasks
3. **Notifican el progreso** al backend de Node.js via webhooks

### 📋 Endpoints Modificados

#### `/import-pjn-file` (POST)
- **Antes**: Esperaba a completar todo el scraping antes de responder
- **Ahora**: 
  - Valida API key y convierte IDs rápidamente
  - Envía notificación "START" inmediatamente
  - Responde con `{"success": true, "message": "Import started in background"}`
  - Procesa validaciones y scraping en background

#### `/search/public` (POST)  
- **Antes**: Hacía toda la búsqueda y scraping síncronamente
- **Ahora**:
  - Valida parámetros básicos rápidamente
  - Busca usuario/workspace para notificaciones
  - Envía notificación "SEARCHING" inmediatamente
  - Responde con estado "searching"
  - Procesa búsqueda y scraping en background

### 📊 Nuevos Endpoints de Monitoreo

#### `/operations/import/{pjn_file_id}/status` (GET)
Consulta el estado de una importación específica:
```json
{
  "pjnFileId": "64a1b2c3d4e5f6789abc123",
  "status": "running|completed|error",
  "started": "2024-01-15T10:30:00Z",
  "elapsed_seconds": 45.2,
  "error": "mensaje de error si aplica"
}
```

#### `/operations/search/{search_key}/status` (GET)
Consulta el estado de una búsqueda específica:
```json
{
  "searchKey": "1_12345_2024_27123456789",
  "status": "running|completed|error", 
  "started": "2024-01-15T10:30:00Z",
  "elapsed_seconds": 32.8,
  "error": "mensaje de error si aplica"
}
```

#### `/operations/status` (GET)
Consulta el estado de todas las operaciones:
```json
{
  "operations": [
    {
      "key": "64a1b2c3d4e5f6789abc123",
      "type": "import",
      "status": "running",
      "started": "2024-01-15T10:30:00Z",
      "elapsed_seconds": 45.2,
      "timeout_seconds": 300,
      "is_timeout": false,
      "error": null
    }
  ],
  "counts": {
    "total": 5,
    "running": 2,
    "completed": 2,
    "error": 1,
    "timeout": 0
  }
}
```

### ⏱️ Configuración de Timeouts

Se pueden configurar via variables de entorno:

```bash
# Timeout para importaciones (default: 300 segundos = 5 minutos)
IMPORT_TIMEOUT_SECONDS=300

# Timeout para búsquedas (default: 180 segundos = 3 minutos)  
SEARCH_TIMEOUT_SECONDS=180
```

### 🔔 Sistema de Notificaciones

Las notificaciones al backend de Node.js se envían en estos momentos:

#### Para Importaciones (`/import-pjn-file`):
- **START**: Inmediatamente al iniciar
- **END**: Al completar exitosamente 
- **ERROR**: Si falla el proceso

#### Para Búsquedas (`/search/public`):
- **SEARCHING**: Inmediatamente al iniciar
- **NOT_FOUND**: Si no se encuentra el expediente
- **SUCCESS**: Al completar exitosamente
- **ERROR**: Si falla el proceso

### 📈 Beneficios

1. **No más timeouts en ALB**: Las respuestas son instantáneas
2. **Mejor UX**: El usuario recibe confirmación inmediata
3. **Monitoreo**: Se puede consultar el progreso de las operaciones
4. **Notificaciones en tiempo real**: El frontend se actualiza automáticamente
5. **Timeouts configurables**: Se pueden ajustar según necesidades

### 🔧 Implementación en el Backend

El backend de Node.js debe estar preparado para recibir las notificaciones webhook y actualizar el estado en tiempo real. Los endpoints existentes de notificación ya están configurados.

### 🚨 Consideraciones

- Las operaciones en background continúan ejecutándose aunque se reinicie el servidor
- El estado se mantiene en memoria, por lo que se pierde al reiniciar
- Para persistencia, se podría considerar usar Redis o base de datos
- Las operaciones muy largas pueden consumir recursos del servidor

### 📝 Logs

Todos los procesos background logean su progreso detalladamente para facilitar debugging y monitoreo. 