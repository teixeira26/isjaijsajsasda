# 🏛️ Ubuntu Law Python - PJN Scraper

Sistema de scraping automatizado para el Portal del Poder Judicial de la Nación (PJN) que recolecta y sincroniza datos de expedientes legales de forma eficiente y robusta.

## 🔗 Integración con Node.js

**NUEVO**: Ahora incluye integración completa con backend de Node.js para importación de expedientes bajo demanda con notificaciones en tiempo real.

- **📡 API REST**: Endpoint `/import-pjn-file` para solicitudes de importación desde Node.js
- **🔔 Notificaciones en tiempo real**: Comunicación bidireccional con notificaciones de progreso
- **⚡ Procesamiento asíncrono**: Importación en background sin bloqueo
- **🔐 Autenticación**: API key para comunicación segura entre servicios

👉 **[Ver documentación completa de integración Node.js](README_NODEJS_INTEGRATION.md)**

## 📋 Tabla de Contenidos

- [Integración con Node.js](#-integración-con-nodejs)
- [Características](#-características)
- [Arquitectura](#-arquitectura)
- [Flujo de Procesamiento](#-flujo-de-procesamiento)
- [Instalación](#-instalación)
- [Configuración](#-configuración)
- [Uso](#-uso)
- [Estructura de Datos](#-estructura-de-datos)
- [Manejo de Errores](#-manejo-de-errores)
- [Contribución](#-contribución)

## 🚀 Características

### ✨ Funcionalidades Principales

- **🔄 Procesamiento Asíncrono**: Recolección y procesamiento en paralelo para máxima eficiencia
- **🛡️ Manejo Robusto de Sesiones**: Detección y recuperación automática de sesiones expiradas
- **📊 Recolección Completa**: Actuaciones, notificaciones, notas y participantes
- **🔍 Filtrado Inteligente**: Separación automática de actuaciones y notificaciones
- **💾 Sincronización Incremental**: Evita duplicados y actualiza solo cambios
- **📈 Monitoreo en Tiempo Real**: Estadísticas de progreso y estado del procesamiento

### 🎯 Datos Recolectados

| Tipo | Colección MongoDB | Descripción |
|------|------------------|-------------|
| **Actuaciones** | `pjnactions` | Movimientos procesales, escritos, resoluciones |
| **Notificaciones** | `pjnnotifications` | Cédulas de notificación y comunicaciones |
| **Notas** | `pjnnotes` | Anotaciones del libro de notas electrónicas |
| **Participantes** | `pjnparticipants` | Partes, abogados y representantes |

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                    UBUNTU LAW SCRAPER                      │
├─────────────────────────────────────────────────────────────┤
│  🌐 Web Scraping Layer (Playwright)                        │
│  ├── Session Management                                     │
│  ├── Navigation Control                                     │
│  └── Data Collection                                        │
├─────────────────────────────────────────────────────────────┤
│  ⚙️ Processing Layer (Threading)                            │
│  ├── Async Queue Management                                 │
│  ├── HTML Parsing (BeautifulSoup)                          │
│  └── Data Transformation                                    │
├─────────────────────────────────────────────────────────────┤
│  💾 Data Layer (MongoDB)                                    │
│  ├── Incremental Sync                                       │
│  ├── Duplicate Detection                                    │
│  └── Data Validation                                        │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 Flujo de Procesamiento

### 📊 Secuencia Visual Completa

```
🚀 INICIO DEL SCRAPER
│
├── 🔐 Login al Portal PJN
│   ├── Autenticación con credenciales
│   └── Verificación de sesión activa
│
├── 📋 Obtención de Lista de Expedientes
│   ├── Consulta a MongoDB (expedientes existentes)
│   └── Navegación a lista de expedientes relacionados
│
└── 🔄 PROCESAMIENTO POR EXPEDIENTE
    │
    ├── 📂 FASE 1: RECOLECCIÓN RÁPIDA
    │   │
    │   ├── 🏠 Apertura del Expediente
    │   │   ├── Click en botón detalle (👁️)
    │   │   └── Espera carga de pestaña "Actuaciones"
    │   │
    │   ├── 📋 Pestaña "ACTUACIONES"
    │   │   │
    │   │   ├── 1️⃣ Recolección de Actuaciones
    │   │   │   ├── Filtro: "Ver Todos" ✅
    │   │   │   ├── Paginación automática (1→N páginas)
    │   │   │   └── Almacenamiento HTML en memoria
    │   │   │
    │   │   ├── 2️⃣ Recolección de Notificaciones
    │   │   │   ├── Activar filtro "Notificaciones" 🔔
    │   │   │   ├── Paginación automática (1→N páginas)
    │   │   │   ├── Almacenamiento HTML en memoria
    │   │   │   └── Restaurar filtro "Ver Todos"
    │   │   │
    │   │   └── 3️⃣ Recolección de Notas
    │   │       ├── Sección inferior de la pestaña
    │   │       ├── Paginación automática (1→N páginas)
    │   │       └── Almacenamiento HTML en memoria
    │   │
    │   ├── 👥 Pestaña "INTERVINIENTES"
    │   │   │
    │   │   └── 4️⃣ Recolección de Participantes
    │   │       ├── Click en pestaña "Intervinientes"
    │   │       ├── Extracción de participantes principales
    │   │       ├── Extracción de participantes asociados
    │   │       └── Almacenamiento HTML en memoria
    │   │
    │   └── 🔙 Salida del Expediente
    │       ├── Click "Volver a Mi Lista"
    │       └── Retorno a lista principal
    │
    ├── 📤 ENVÍO A COLA ASÍNCRONA
    │   ├── Empaquetado de datos recolectados
    │   ├── Envío a queue de procesamiento
    │   └── Liberación de memoria del navegador
    │
    └── ⚙️ FASE 2: PROCESAMIENTO ASÍNCRONO (Hilo Separado)
        │
        ├── 🔍 Parsing de Actuaciones
        │   ├── Extracción de datos estructurados
        │   ├── Descarga y upload de PDFs a S3
        │   └── Sincronización con MongoDB
        │
        ├── 🔔 Parsing de Notificaciones
        │   ├── Filtrado de notificaciones reales
        │   ├── Extracción de datos estructurados
        │   └── Sincronización con MongoDB
        │
        ├── 📝 Parsing de Notas
        │   ├── Extracción de datos estructurados
        │   └── Sincronización con MongoDB
        │
        └── 👥 Parsing de Participantes
            ├── Procesamiento de jerarquías
            ├── Relaciones padre-hijo
            └── Sincronización con MongoDB

📊 ESTADÍSTICAS EN TIEMPO REAL
├── Expedientes recolectados: X
├── Expedientes procesados: Y
├── En cola de procesamiento: Z
└── Tiempo transcurrido: T

🎉 FINALIZACIÓN
├── Espera de procesamiento pendiente
├── Resumen final de estadísticas
└── Cierre de recursos
```

### 🔄 Flujo de Manejo de Errores

```
❌ ERROR DETECTADO
│
├── 🔍 Tipo de Error
│   │
│   ├── 🔐 Sesión Expirada
│   │   ├── Detección automática
│   │   ├── Relogin automático
│   │   ├── Búsqueda del expediente actual
│   │   └── Continuación desde donde falló
│   │
│   ├── 🖥️ Modal Colgado
│   │   ├── Múltiples intentos de Escape
│   │   ├── Click en botones de cerrar
│   │   └── Forzado de navegación
│   │
│   └── 🌐 Error de Navegación
│       ├── Reintento automático (máx 3)
│       ├── Navegación manual a lista
│       └── Continuación con siguiente expediente
│
└── 📊 Conteo de Fallos Consecutivos
    ├── Límite: 3 fallos consecutivos
    └── Terminación segura si se excede
```

## 🛠️ Instalación

### Prerrequisitos

- Python 3.8+
- MongoDB
- Cuenta AWS S3 (para almacenamiento de PDFs)
- Credenciales válidas del Portal PJN

### Instalación de Dependencias

```bash
# Clonar el repositorio
git clone <repository-url>
cd ubuntu-law-python

# Instalar dependencias
pip install -r requirements.txt

# Instalar navegadores de Playwright
playwright install
```

### Configuración de Variables de Entorno

1. **Copia el archivo de ejemplo**:
```bash
cp env.example .env
```

2. **Configura las variables requeridas** en el archivo `.env`:

```bash
# Configuración de AWS S3 (REQUERIDO)
AWS_ACCESS_KEY_ID=tu_access_key_aqui
AWS_SECRET_ACCESS_KEY=tu_secret_key_aqui
AWS_REGION=us-east-1
AWS_BUCKET_NAME=tu-bucket-name

# Configuración de MongoDB (REQUERIDO)
MONGO_CONNECTION_STRING=mongodb+srv://usuario:password@cluster.mongodb.net/
MONGO_DATABASE_NAME=ubuntu-dev

# Configuración del scraper (OPCIONAL - solo para modo single-user)
USERNAME=tu_usuario_pjn
PASSWORD=tu_password_pjn
LOGIN_URL=https://sso.pjn.gov.ar/auth/realms/pjn/protocol/openid-connect/auth?client_id=pjn-portal&redirect_uri=https://portalpjn.pjn.gov.ar/&response_mode=fragment&response_type=code&scope=openid
```

### Variables de Entorno Detalladas

| Variable | Descripción | Requerido | Ejemplo |
|----------|-------------|-----------|---------|
| `AWS_ACCESS_KEY_ID` | Access Key de AWS para S3 | ✅ | `AKIAIOSFODNN7EXAMPLE` |
| `AWS_SECRET_ACCESS_KEY` | Secret Key de AWS para S3 | ✅ | `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY` |
| `AWS_REGION` | Región de AWS donde está el bucket | ✅ | `us-east-1` |
| `AWS_BUCKET_NAME` | Nombre del bucket S3 para PDFs | ✅ | `mi-bucket-pdfs` |
| `MONGO_CONNECTION_STRING` | String de conexión a MongoDB | ✅ | `mongodb+srv://user:pass@cluster.net/` |
| `MONGO_DATABASE_NAME` | Nombre de la base de datos | ✅ | `ubuntu-dev` |
| `USERNAME` | Usuario PJN (solo modo single-user) | ❌ | `20411512690` |
| `PASSWORD` | Contraseña PJN (solo modo single-user) | ❌ | `mi_password` |
| `LOGIN_URL` | URL de login del PJN | ❌ | `https://sso.pjn.gov.ar/...` |

### Dependencias Principales

```
playwright>=1.40.0
pymongo>=4.6.0
beautifulsoup4>=4.12.0
boto3>=1.34.0
python-dotenv>=1.0.0
```

## ⚙️ Configuración

### 1. Variables de Entorno

Crear archivo `.env`:

```env
# Credenciales PJN
USERNAME=tu_usuario_pjn
PASSWORD=tu_password_pjn

# URLs del Portal
LOGIN_URL=https://sso.pjn.gov.ar/auth/realms/pjn/protocol/openid-connect/auth?client_id=pjn-portal&redirect_uri=https://portalpjn.pjn.gov.ar/&response_mode=fragment&response_type=code&scope=openid
DESTINATION_URL=https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
AWS_BUCKET_NAME=tu_bucket_name

# MongoDB Configuration
MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/
MONGODB_DATABASE=ubuntu-dev
```

### 2. Configuración de MongoDB

El scraper utiliza las siguientes colecciones:

- `legalcases`: Expedientes principales
- `pjnactions`: Actuaciones procesales
- `pjnnotifications`: Notificaciones
- `pjnnotes`: Notas del expediente
- `pjnparticipants`: Participantes del expediente

## 🚀 Uso

### Ejecución Básica

```bash
# Modo seguro (recomendado)
python run_scraper_safe.py

# Modo paralelo seguro
python run_scraper_safe.py parallel 3 10

# Modo tradicional
python main.py
```

### Ejecución Avanzada

```bash
# Scraper único con monitoreo
python run_scraper_safe.py single

# Scraper paralelo con 4 workers, máx 15 páginas por usuario
python run_scraper_safe.py parallel 4 15

# Modo tradicional sin monitoreo
python main.py parallel 3 10
```

### Monitoreo del Progreso

Durante la ejecución verás salidas como:

```
🚀 Iniciando procesador asíncrono...
📄 Página 1
[INFO] Filas encontradas: 25

➡️ Procesando expediente: CNT 045778/2012
📥 FASE 1: Recolectando todas las páginas HTML...
📄 Recolectando páginas de actuaciones...
  📄 Página de actuaciones 1
  📄 Página de actuaciones 2
✅ Recolectadas 15 páginas de actuaciones

🔔 Activando filtro de notificaciones...
✅ Checkbox de notificaciones marcado
🔄 Haciendo click en Aplicar...
✅ Filtro de notificaciones aplicado
  📄 Página de notificaciones 1
✅ Recolectadas 3 páginas de notificaciones

📤 [QUEUE] Expediente CNT 045778/2012 añadido a cola de procesamiento (Cola: 1)
📊 [STATS] Recolectados: 5 | Procesados: 3 | En cola: 2

🔄 [ASYNC] Iniciando procesamiento de CNT 045778/2012
⚙️ [ASYNC] Procesando 15 páginas de acciones para CNT 045778/2012
✅ [ASYNC] 240 acciones sincronizadas para CNT 045778/2012
```

## 📊 Estructura de Datos

### Actuaciones (`pjnactions`)

```javascript
{
  "_id": ObjectId,
  "pjnFile": ObjectId,
  "type": "RESOLUCION",
  "loadDate": ISODate("2024-01-15"),
  "description": "Se resuelve...",
  "office": "JUZGADO NACIONAL...",
  "pdfUrl": "https://s3.amazonaws.com/...",
  "orderId": 1,
  "wasNotified": true,
  "comments": [],
  "createdAt": ISODate,
  "updatedAt": ISODate
}
```

### Notificaciones (`pjnnotifications`)

```javascript
{
  "_id": ObjectId,
  "date": ISODate("2024-01-15"),
  "type": "NOTIFICACION POR CEDULA",
  "description": "Detalle de la notificación",
  "office": "JUZGADO NACIONAL...",
  "pdfUrl": "https://s3.amazonaws.com/...",
  "wasNotified": true,
  "pdfWasOpened": false,
  "pjnFile": {
    "jurisdiction": "CNT",
    "number": "045778/2012",
    "cover": "DEMANDANTE c/ DEMANDADO s/MATERIA"
  },
  "credentials": [ObjectId],
  "createdAt": ISODate,
  "updatedAt": ISODate
}
```

### Notas (`pjnnotes`)

```javascript
{
  "_id": ObjectId,
  "pjnFile": ObjectId,
  "date": ISODate("2024-01-15"),
  "intervener": "JUAN PEREZ",
  "detail": "Nota del interviniente",
  "createdAt": ISODate,
  "updatedAt": ISODate
}
```

### Participantes (`pjnparticipants`)

```javascript
{
  "_id": ObjectId,
  "pjnFile": ObjectId,
  "type": "ACTOR",
  "name": "JUAN PEREZ",
  "emails": ["juan@email.com"],
  "contacts": ["123456789"],
  "parentRow": ObjectId, // Para participantes asociados
  "createdAt": ISODate,
  "updatedAt": ISODate
}
```

## 🛡️ Manejo de Errores

### Características de Robustez

- **🔄 Reintentos Automáticos**: Hasta 3 intentos por expediente
- **🔐 Recuperación de Sesión**: Detección y relogin automático
- **🖥️ Manejo de Modales**: Cierre forzado de diálogos colgados
- **📊 Límites de Seguridad**: Terminación controlada ante fallos excesivos
- **💾 Persistencia de Datos**: Los datos recolectados se preservan ante errores
- **⏰ Timeouts Inteligentes**: Evita bucles infinitos con timeouts configurables

### Logs y Monitoreo

- **📝 Archivo de Log**: `sync.log` con detalles de sincronización
- **📊 Estadísticas en Tiempo Real**: Progreso visible durante ejecución
- **🔍 Debugging**: Mensajes detallados para troubleshooting
- **🔍 Monitor de Procesos**: Script `monitor_scraper.py` para supervisión

### Solución de Problemas Comunes

#### 🔄 Bucle Infinito en Procesamiento Asíncrono

Si el scraper se queda colgado en "Esperando procesamiento asíncrono":

```bash
# Opción 1: Usar el monitor (recomendado)
python monitor_scraper.py

# Opción 2: Terminar procesos manualmente
python monitor_scraper.py --kill

# Opción 3: Terminación forzada (último recurso)
python monitor_scraper.py --force
```

#### 🔧 Diagnóstico de Problemas

```bash
# Verificar procesos del scraper
python monitor_scraper.py

# Verificar configuración
python check_config.py

# Diagnosticar estado de la base de datos
python debug_sync.py

# Ver logs detallados
tail -f sync.log
```

#### 📊 "Ignorados sin cambios" con Base de Datos Vacía

Si ves el mensaje "Ignorados (sin cambios): X" pero tu base de datos está vacía:

**Causa**: Estás ejecutando el scraper de detalles sin haber sincronizado los expedientes básicos primero.

**Solución**:
```bash
# 1. Verificar estado de la DB
python debug_sync.py

# 2. Si la DB está vacía, ejecutar sincronización básica primero
python main.py  # Modo single user

# 3. Luego ejecutar scraper de detalles
python run_scraper_safe.py
```

**Flujo correcto**:
1. **Sincronización básica**: `python main.py` (crea expedientes en DB)
2. **Scraper de detalles**: `python run_scraper_safe.py` (añade acciones, notas, etc.)

#### 🔗 Problema de Configuración MongoDB

Si el scraper no está usando tu base de datos configurada en `.env`:

**Síntomas**:
- Los datos aparecen en una base diferente a la esperada
- Credenciales o configuración no se respetan
- Errores de conexión inesperados

**Diagnóstico**:
```bash
# Verificar configuración MongoDB
python test_mongo_connection.py

# Verificar todas las variables de entorno
python check_config.py

# Diagnosticar estado de la base de datos
python debug_sync.py
```

**Causa común**: Configuración duplicada o hardcodeada en `db/sync.py` que sobrescribe las variables de entorno.

**Solución**: Asegúrate de que `db/sync.py` use únicamente la configuración del `.env` y no tenga conexiones hardcodeadas.

## 🤝 Contribución

### Estructura del Proyecto

```
ubuntu-law-python/
├── scraper/
│   └── legalCaseDetails.py      # Scraper principal
├── custom_parser/
│   ├── parse_actions.py         # Parser de actuaciones
│   ├── parse_notifications.py   # Parser de notificaciones
│   ├── parse_notes.py          # Parser de notas
│   └── parse_participants.py   # Parser de participantes
├── db/
│   └── sync.py                 # Sincronización con MongoDB
├── utils/
│   └── s3_upload.py           # Upload de archivos a S3
├── config.py                  # Configuración general
└── README.md                  # Este archivo
```

### Guías de Desarrollo

1. **🧪 Testing**: Probar cambios en entorno de desarrollo
2. **📝 Documentación**: Actualizar README para nuevas funcionalidades
3. **🔍 Code Review**: Revisar impacto en flujo de procesamiento
4. **⚡ Performance**: Considerar impacto en velocidad de scraping

## 📈 Métricas y Performance

### Velocidades Típicas

- **⚡ Recolección**: ~30-60 expedientes/hora (depende de páginas por expediente)
- **🔄 Procesamiento**: ~100-200 expedientes/hora (procesamiento asíncrono)
- **💾 Sincronización**: ~500-1000 registros/minuto

### Optimizaciones Implementadas

- **🧵 Threading**: Procesamiento paralelo de datos
- **📦 Batch Processing**: Agrupación eficiente de operaciones DB
- **🎯 Filtrado Inteligente**: Recolección selectiva de datos relevantes
- **💨 Navegación Optimizada**: Mínimos cambios de contexto

## 🛠️ Herramientas de Utilidad

### Scripts Disponibles

| Script | Descripción | Uso |
|--------|-------------|-----|
| `run_scraper_safe.py` | Ejecutor seguro con monitoreo | `python run_scraper_safe.py [mode] [workers] [pages]` |
| `monitor_scraper.py` | Monitor de procesos del scraper | `python monitor_scraper.py [--kill\|--force]` |
| `check_config.py` | Validador de configuración completa | `python check_config.py` |
| `test_mongo_connection.py` | Test específico de conexión MongoDB | `python test_mongo_connection.py` |
| `debug_sync.py` | Diagnóstico de base de datos | `python debug_sync.py` |
| `main.py` | Ejecutor principal tradicional | `python main.py [parallel] [workers] [pages]` |

### Comandos Útiles

```bash
# Verificar configuración
python check_config.py

# Test de conexión MongoDB
python test_mongo_connection.py

# Diagnosticar estado de la base de datos
python debug_sync.py

# Ejecutar con monitoreo automático
python run_scraper_safe.py parallel 3 10

# Monitorear procesos en ejecución
python monitor_scraper.py

# Terminar procesos colgados
python monitor_scraper.py --kill

# Ver logs en tiempo real
tail -f sync.log

# Instalar dependencias
pip install -r requirements.txt
playwright install
```

---
# Crear el venv39 (completa la ruta en donde tengas descargado el python version 3.9)
& "C:\Users\USUARIO\AppData\Local\Programs\Python\Python39\python.exe" -m venv venv39

# Activar python version compatible 3.9 con el venv39
.\venv39\Scripts\Activate.ps1

# Ejecutar el script de python
python main.py
## 📞 Soporte

Para reportar bugs o solicitar funcionalidades, crear un issue en el repositorio del proyecto.

****

## Modos de ejecución disponibles

El sistema soporta los siguientes modos de ejecución a través del parámetro `--mode`:

- `full`: Ejecuta el scraping completo (expedientes, actuaciones, notas, etc.) para un solo usuario.
- `parallel`: Ejecuta el scraping en paralelo para múltiples usuarios.
- `notes`: Ejecuta únicamente el scraping y sincronización de notas.
- `actions`: Ejecuta únicamente el scraping y sincronización de actuaciones (acciones).

### Ejemplos de uso

#### Scraping completo (modo legacy)
```bash
python main.py --mode full
```

#### Scraping solo de notas
```bash
python main.py --mode notes
```

#### Scraping solo de actuaciones
```bash
python main.py --mode actions
```

#### Scraping paralelo para múltiples usuarios
```bash
python main.py --mode parallel --workers 3 --pages 10
```

Puedes combinar los parámetros `--username` y `--password` para especificar credenciales si es necesario:

```bash
python main.py --mode actions --username tu_usuario --password tu_contraseña
```