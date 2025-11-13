# 📦 Sistema de Procesamiento por Lotes de Casos Legales

Este sistema permite procesar casos legales en lotes de 5 usando el endpoint `/import-pjn-file`, manteniendo un registro de los casos procesados para evitar duplicados.

## 🎯 Características

- ✅ Procesamiento en lotes de 5 casos
- ✅ Registro automático de casos procesados
- ✅ Reanudación desde donde se quedó
- ✅ Verificación de progreso
- ✅ Reinicio del procesamiento
- ✅ Pruebas de funcionalidad

## 📁 Archivos del Sistema

### Scripts Principales

1. **`batch_import_legal_cases.py`** - Script principal de procesamiento
2. **`check_batch_progress.py`** - Verificar progreso y estado
3. **`reset_batch_processing.py`** - Reiniciar procesamiento
4. **`test_batch_processing.py`** - Pruebas de funcionalidad
5. **`check_workspace_credentials.py`** - Verificar credenciales del workspace

### Archivos de Datos

- **`processed_legal_cases.json`** - Registro de casos procesados
- **`processed_legal_cases_backup_*.json`** - Backups automáticos

## 🚀 Configuración

### Variables de Entorno

Asegúrate de tener configuradas las siguientes variables en tu archivo `.env`:

```bash
# MongoDB
MONGO_CONNECTION_STRING=mongodb+srv://usuario:password@cluster.mongodb.net/
MONGO_DATABASE_NAME=ubuntu-dev

# API Server
PORT=8081
```

### Configuración del Script

Los scripts están configurados mediante variables de entorno (ver `.env.example`):

- **Usuario**: Configurar en `PJN_USERNAME`
- **Password**: Configurar en `PJN_PASSWORD`
- **Workspace**: Configurar en `WORKSPACE_ID` (default: `67ee9970d60aadc676963e59`)
- **User ID**: Configurar en `USER_ID` (default: `674382f2a3f6df8d9d379711`)
- **API URL**: Configurar en `API_BASE_URL` (default: `http://localhost:8081`)
- **API Key**: Configurar en `API_KEY`
- **Tamaño de lote**: Configurar en `BATCH_SIZE` (default: 5 casos)

⚠️ **IMPORTANTE**: Nunca hardcodees credenciales en el código. Usa siempre variables de entorno.

## 📋 Uso

### 1. Verificar Credenciales del Workspace

Antes de comenzar, verifica las credenciales del workspace:

```bash
python check_workspace_credentials.py
```

### 2. Verificar Funcionalidad

Ejecuta las pruebas para verificar que todo funciona:

```bash
python test_batch_processing.py
```

### 3. Verificar Progreso Actual

Para ver el estado actual del procesamiento:

```bash
python check_batch_progress.py
```

### 4. Iniciar Procesamiento

Para comenzar el procesamiento por lotes:

```bash
python batch_import_legal_cases.py
```

### 5. Reiniciar Procesamiento

Para reiniciar desde cero (opcional):

```bash
# Solo limpiar archivo de log
python reset_batch_processing.py

# Limpiar archivo de log y estados en BD
python reset_batch_processing.py --clear-db-states
```

## 🔄 Flujo de Trabajo

### Estructura de Credenciales

El sistema funciona con la siguiente estructura de credenciales:

```json
{
  "credentials": [
    {
      "id": "64f766559e65f6c9eec57e49",
      "fullName": "FACUNDO ARRAMBIDE",
      "username": "20204100854",
      "isPublic": false,
      "isMarkedAsFavorite": false
    }
  ]
}
```

### Procesamiento Normal

1. **Verificación**: El script busca todos los casos legales relacionados con el usuario
2. **Filtrado**: Excluye los casos ya procesados (según el archivo de log)
3. **Lotes**: Procesa los casos en grupos de 5
4. **API Calls**: Llama al endpoint `/import-pjn-file` para cada caso
5. **Registro**: Guarda los IDs de los casos procesados exitosamente
6. **Pausas**: Espera entre casos (2s) y entre lotes (10s)

### Reanudación

- Si el script se interrumpe, puedes ejecutarlo nuevamente
- Automáticamente continuará desde donde se quedó
- Solo procesará los casos que no han sido procesados

## 📊 Monitoreo

### Archivo de Log

El archivo `processed_legal_cases.json` contiene:

```json
{
  "last_updated": "2024-01-XX...",
  "total_processed": 15,
  "processed_cases": [
    "654d1268dcde4b67bc95dfa2",
    "6712a9194b52313cd3a4f779",
    "..."
  ]
}
```

### Estados de Casos

Los casos pueden tener los siguientes estados:

- **`pending`** - Pendiente de procesamiento
- **`loading`** - En proceso de importación
- **`imported`** - Importado exitosamente
- **`error`** - Error durante la importación

## ⚠️ Consideraciones

### Rendimiento

- **Pausas**: El script incluye pausas para no sobrecargar el servidor
- **Lotes**: Procesa solo 5 casos por vez para evitar problemas
- **Reintentos**: No incluye reintentos automáticos (se debe ejecutar manualmente)

### Errores

- **Conexión**: Si hay problemas de red, el script se detendrá
- **API**: Si el API no responde, el caso se marca como fallido
- **Base de datos**: Errores de BD se registran pero no detienen el proceso

### Seguridad

- **Backups**: Se crean backups automáticos antes de reiniciar
- **Logs**: Todos los casos procesados se registran para auditoría
- **Validación**: Se valida la existencia de casos antes de procesar

## 🛠️ Troubleshooting

### Problemas Comunes

1. **API no responde**
   - Verificar que el servidor esté ejecutándose en puerto 8081
   - Ejecutar `python test_batch_processing.py`

2. **Conexión a MongoDB**
   - Verificar variables de entorno
   - Probar conexión manual

3. **Casos no encontrados**
   - Verificar que el usuario tenga casos legales
   - Revisar la estructura de credenciales

4. **Errores de permisos**
   - Verificar que el usuario sea miembro del workspace
   - Revisar permisos en la base de datos

### Logs y Debugging

- **Logs detallados**: Los scripts muestran información detallada
- **Archivo de progreso**: Revisar `processed_legal_cases.json`
- **Backups**: Verificar archivos de backup para recuperación

## 📈 Métricas

El sistema proporciona las siguientes métricas:

- **Total de casos**: Número total de casos para el usuario
- **Casos procesados**: Número de casos procesados exitosamente
- **Casos pendientes**: Número de casos restantes
- **Tasa de éxito**: Porcentaje de casos procesados exitosamente
- **Tiempo de procesamiento**: Tiempo total por lote

## 🔧 Personalización

### Cambiar Tamaño de Lote

Editar la variable `BATCH_SIZE` en `batch_import_legal_cases.py`:

```python
BATCH_SIZE = 10  # Cambiar de 5 a 10
```

### Cambiar Usuario

Editar las variables de configuración:

```python
USERNAME = "nuevo_usuario"
WORKSPACE_ID = "nuevo_workspace_id"
USER_ID = "nuevo_user_id"
```

### Cambiar API

Editar las variables de API:

```python
API_BASE_URL = "http://nuevo-servidor:8081"
API_KEY = "nueva_api_key"
```

---

**Última actualización**: 2024-01-XX  
**Versión**: 1.0.0 