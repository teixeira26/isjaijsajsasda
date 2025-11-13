# 🚀 Modos del Scraper - Endpoint `/scraper/start`

Este documento detalla todos los modos disponibles para el endpoint `/scraper/start` del API Server de Ubuntu Law Python.

## 📋 Tabla de Contenidos

- [Configuración General](#-configuración-general)
- [Modos Disponibles](#-modos-disponibles)
  - [Modo Full](#1-modo-full-por-defecto)
  - [Modo Parallel](#2-modo-parallel)
  - [Modo Basic](#3-modo-basic)
  - [Modo Notes](#4-modo-notes)
  - [Modo Actions](#5-modo-actions)
- [Parámetros de Configuración](#-parámetros-de-configuración)
- [Ejemplos de Uso](#-ejemplos-de-uso)
- [Monitoreo y Estado](#-monitoreo-y-estado)
- [Casos de Uso Recomendados](#-casos-de-uso-recomendados)

## ⚙️ Configuración General

### URL del Endpoint
```
POST /scraper/start
```

### Headers Requeridos
```json
{
  "X-API-Key": "tu-api-key-aqui",
  "Content-Type": "application/json"
}
```

### Estructura Base del Request
```json
{
  "mode": "nombre_del_modo",
  "workers": 3,
  "max_pages": 10,
  "skip_pdfs": false,
  "processing_timeout": 30,
  "max_expedientes": null,
  "verbose": false
}
```

## 🎯 Modos Disponibles

### 1. **Modo `full` (por defecto)**

```json
{
  "mode": "full",
  "processing_timeout": 30,
  "max_expedientes": null,
  "skip_pdfs": false,
  "verbose": false
}
```

- **Función ejecutada**: `run_single_user()`
- **Descripción**: Procesamiento completo y detallado para un solo usuario
- **Características**:
  - ✅ Procesamiento secuencial completo
  - ✅ Recolección de actuaciones, notas y participantes
  - ✅ Descarga completa de PDFs
  - ✅ Sincronización incremental con MongoDB
- **Parámetros que NO se usan**: `workers`, `max_pages` (se ignoran)
- **Sin límite de expedientes**: Usar `"max_expedientes": null`
- **Uso recomendado**: Procesamiento detallado de expedientes cuando necesitas máxima precisión

---

### 2. **Modo `parallel`**

```json
{
  "mode": "parallel",
  "workers": 5,
  "max_pages": 20
}
```

- **Función ejecutada**: `run_multi_user(max_workers, max_pages_per_user)`
- **Descripción**: Procesamiento paralelo para múltiples usuarios simultáneamente
- **Características**:
  - ⚡ Procesamiento paralelo con múltiples workers
  - 🔄 Manejo simultáneo de múltiples sesiones
  - 📊 Control de límites por páginas por usuario
  - 🚀 Mayor velocidad de procesamiento
- **Parámetros específicos**:
  - `workers`: Número de procesos paralelos (recomendado: 3-5)
  - `max_pages`: Límite de páginas por usuario (`0` = sin límite)
- **Sin límite de páginas**: Usar `"max_pages": 0`
- **Sin límite de expedientes**: Usar `"max_expedientes": null`
- **Uso recomendado**: Cuando tienes múltiples usuarios y necesitas velocidad

---

### 3. **Modo `basic`**

```json
{
  "mode": "basic",
  "max_pages": 0
}
```

- **Función ejecutada**: `run_multi_user_basic(max_pages_per_user)`
- **Descripción**: Procesamiento básico multi-usuario simplificado
- **Características**:
  - 🎯 Versión simplificada del procesamiento
  - 📈 Menor uso de recursos
  - 🔧 Configuración flexible de límites
  - ⚡ Procesamiento más rápido pero menos detallado
- **Parámetros específicos**:
  - `max_pages`: Si es `0`, no hay límite de páginas
- **Parámetro que NO se usa**: `workers` (se ignora)
- **Sin límite de páginas**: Usar `"max_pages": 0`
- **Sin límite de expedientes**: Usar `"max_expedientes": null`
- **Uso recomendado**: Sincronización rápida o cuando los recursos son limitados

---

### 4. **Modo `notes`**

```json
{
  "mode": "notes",
  "verbose": true
}
```

- **Función ejecutada**: `run_notes_scraper()`
- **Descripción**: Scraper especializado exclusivamente para notas
- **Características**:
  - 📝 Solo extrae notas del libro de notas electrónicas
  - 🎯 Procesamiento especializado y optimizado
  - ⚡ Muy rápido para esta tarea específica
  - 💾 Sincronización directa con colección `pjnnotes`
- **Parámetros que NO se usan**: `workers`, `max_pages` (se ignoran)
- **Sin límite de expedientes**: Usar `"max_expedientes": null`
- **Uso recomendado**: Cuando solo necesitas actualizar las notas de los expedientes

---

### 5. **Modo `actions`**

```json
{
  "mode": "actions",
  "processing_timeout": 20
}
```

- **Función ejecutada**: `run_subscribed_imports()`
- **Descripción**: Procesamiento específico para actuaciones suscritas
- **Características**:
  - ⚖️ Solo procesa expedientes con suscripciones activas
  - 🔔 Enfocado en actuaciones y notificaciones
  - 📋 Optimizado para importaciones programadas
  - 🎯 Procesamiento selectivo basado en suscripciones
- **Parámetros que NO se usan**: `workers`, `max_pages` (se ignoran)
- **Sin límite de expedientes**: Usar `"max_expedientes": null`
- **Uso recomendado**: Para sistemas de notificaciones automáticas y actualizaciones programadas

## 📊 Parámetros de Configuración

| Parámetro | Tipo | Default | Descripción | Modos que lo usan |
|-----------|------|---------|-------------|-------------------|
| `mode` | `string` | `"full"` | Modo de ejecución | **Todos** |
| `workers` | `int` | `3` | Número de workers paralelos | **Solo `parallel`** |
| `max_pages` | `int` | `10` | Máximo páginas por usuario (`0` = sin límite) | **Solo `parallel` y `basic`** |
| `skip_pdfs` | `boolean` | `false` | Omitir descarga de archivos PDF | **Todos** |
| `processing_timeout` | `int` | `30` | Timeout de procesamiento en minutos | **Todos** |
| `max_expedientes` | `int` | `null` | Límite máximo de expedientes (`null` = sin límite) | **Todos** |
| `verbose` | `boolean` | `false` | Habilitar logging detallado | **Todos** |

### 🚫 **Parámetros Ignorados por Modo**

- **Modo `full`**: Ignora `workers` y `max_pages`
- **Modo `basic`**: Ignora `workers`  
- **Modo `notes`**: Ignora `workers` y `max_pages`
- **Modo `actions`**: Ignora `workers` y `max_pages`
- **Modo `parallel`**: Usa todos los parámetros

### 🔧 **Configuraciones Sin Límites**

```json
// Sin límite de páginas (solo parallel y basic)
{
  "max_pages": 0
}

// Sin límite de expedientes (todos los modos)
{
  "max_expedientes": null
}
```

## 💡 Ejemplos de Uso

### Ejemplo 1: Modo Full - Procesamiento Completo
```bash
curl -X POST "http://localhost:8000/scraper/start" \
  -H "X-API-Key: tu-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "full",
    "verbose": true,
    "processing_timeout": 45,
    "max_expedientes": null
  }'
```

### Ejemplo 2: Modo Parallel - Procesamiento Paralelo Intensivo
```bash
curl -X POST "http://localhost:8000/scraper/start" \
  -H "X-API-Key: tu-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "parallel",
    "workers": 5,
    "max_pages": 50,
    "max_expedientes": 100,
    "processing_timeout": 60
  }'
```

### Ejemplo 3: Modo Notes - Solo Notas (Rápido)
```bash
curl -X POST "http://localhost:8000/scraper/start" \
  -H "X-API-Key: tu-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "notes",
    "verbose": true,
    "max_expedientes": null
  }'
```

### Ejemplo 4: Modo Basic - Sin Límites de Páginas
```bash
curl -X POST "http://localhost:8000/scraper/start" \
  -H "X-API-Key: tu-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "basic",
    "max_pages": 0,
    "skip_pdfs": true,
    "max_expedientes": null
  }'
```

### Ejemplo 5: Modo Actions - Actuaciones Suscritas
```bash
curl -X POST "http://localhost:8000/scraper/start" \
  -H "X-API-Key: tu-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "actions",
    "processing_timeout": 20,
    "max_expedientes": null
  }'
```

## 📈 Monitoreo y Estado

### Verificar Estado del Scraper
```bash
curl -X GET "http://localhost:8000/scraper/status" \
  -H "X-API-Key: tu-api-key"
```

**Respuesta:**
```json
{
  "running": false,
  "last_run": "2024-01-15T10:30:00",
  "last_result": "success",
  "current_job": null,
  "config": null,
  "timestamp": "2024-01-15T11:00:00"
}
```

### Detener el Scraper
```bash
curl -X POST "http://localhost:8000/scraper/stop" \
  -H "X-API-Key: tu-api-key"
```

## 🎯 Casos de Uso Recomendados

### 🏢 **Uso Corporativo - Múltiples Usuarios**
```json
{
  "mode": "parallel",
  "workers": 4,
  "max_pages": 25,
  "processing_timeout": 45
}
```

### 🔄 **Sincronización Diaria Automática**
```json
{
  "mode": "actions",
  "processing_timeout": 30
}
```

### 📝 **Actualización Solo de Notas**
```json
{
  "mode": "notes",
  "verbose": true
}
```

### 🚀 **Procesamiento Rápido con Recursos Limitados**
```json
{
  "mode": "basic",
  "max_pages": 5,
  "skip_pdfs": true,
  "processing_timeout": 15
}
```

### 🔍 **Procesamiento Detallado para Auditoría**
```json
{
  "mode": "full",
  "verbose": true,
  "processing_timeout": 60,
  "skip_pdfs": false
}
```

## ⚠️ Consideraciones Importantes

### Limitaciones
- Solo puede ejecutarse una instancia del scraper a la vez
- Requiere autenticación válida con API Key
- Los modos `parallel` requieren más recursos del sistema

### Recomendaciones de Performance
- **Modo `parallel`**: Usar 3-5 workers máximo para evitar sobrecarga
- **Timeout**: Ajustar según la cantidad de expedientes esperados
- **PDFs**: Usar `skip_pdfs: true` para procesamiento más rápido cuando no se necesiten archivos

### Manejo de Errores
- El scraper maneja automáticamente sesiones expiradas
- Reintentos automáticos para errores de navegación
- Límite de 3 fallos consecutivos antes de terminar

## 📞 Soporte

Para problemas o preguntas sobre los modos del scraper:
1. Verificar logs en `/logs/`
2. Revisar estado con `/scraper/status`
3. Consultar documentación adicional en otros README del proyecto

---

**Última actualización**: Enero 2024
**Versión del API**: 1.0.0 