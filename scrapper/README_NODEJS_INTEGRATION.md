# Integración con Backend de Node.js

Este documento explica cómo configurar y usar la integración entre el scraper de Python y el backend de Node.js para importar expedientes PJN de forma asíncrona.

## 🎯 Objetivo

Permitir que el backend de Node.js solicite al scraper de Python que importe un expediente específico, recibiendo notificaciones en tiempo real del progreso y resultado de la operación.

## 🏗️ Arquitectura

```
[Frontend] → [Node.js Backend] → [Python Scraper] → [MongoDB]
                    ↑                     ↓
                [Pusher]  ←────────────────┘
```

1. **Frontend**: Solicita importar un expediente
2. **Node.js Backend**: Recibe la solicitud y llama al endpoint de Python
3. **Python Scraper**: Ejecuta el scraping y notifica progreso a Node.js
4. **Node.js Backend**: Envía notificaciones en tiempo real via Pusher
5. **MongoDB**: Almacena todos los datos scrapeados

## 🔧 Configuración

### Variables de Entorno

Crear un archivo `.env` basado en `env.example` con las siguientes variables:

```bash
# MongoDB
MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/
DB_NAME=ubuntu-law

# Integración Node.js
NODEJS_BACKEND_URL=http://localhost:3000
NODEJS_API_KEY=tu_api_key_secreto

# API Server
PORT=8081

# AWS S3 (para PDFs)
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
AWS_BUCKET_NAME=tu-bucket-name
```

### Instalación

```bash
# Instalar dependencias
pip install -r requirements.txt

# Instalar browsers de Playwright
playwright install chromium
```

## 🚀 Uso

### Iniciar el API Server

```bash
python api_server.py
```

El servidor se iniciará en `http://localhost:8081`

### Endpoint Principal

**POST** `/import-pjn-file`

```json
{
  "pjnFileId": "507f1f77bcf86cd799439011",
  "userId": "507f1f77bcf86cd799439012", 
  "workspaceId": "507f1f77bcf86cd799439013"
}
```

**Headers requeridos:**
```
Content-Type: application/json
X-API-Key: tu_api_key_secreto
```

### Flujo de Notificaciones

1. **START**: Se envía cuando comienza el scraping
2. **END**: Se envía cuando termina exitosamente
3. **ERROR**: Se envía si ocurre un error

## 📊 Estructura de Datos

### Legal Case (Expediente)
```javascript
{
  _id: "ObjectId",
  caseType: {
    typeFields: {
      number: "12345/2023",
      cover: "JUAN PEREZ C/ ACME S.A.",
      jurisdiction: "CIV"
    }
  },
  credentials: [
    {
      id: "credentialId",
      username: "usuario@email.com"
    }
  ],
  importState: "pending|loading|imported|error"
}
```

### Datos Scrapeados

El scraper recolecta:

- **Acciones**: Actuaciones del expediente con fechas, tipos, descripciones y PDFs
- **Participantes**: Partes involucradas en el expediente
- **Notas**: Notas y observaciones del expediente
- **Notificaciones**: Cédulas y notificaciones

## 🔄 Estados de Importación

- `pending`: Expediente pendiente de importar
- `loading`: Importación en progreso
- `imported`: Importación completada exitosamente
- `error`: Error durante la importación

## 🛠️ Desarrollo

### Estructura del Código

```
api_server.py                    # API principal con endpoints
├── notify_nodejs()             # Envía notificaciones a Node.js
├── import_pjn_file()          # Endpoint principal
├── process_pjn_file_scraping() # Lógica de scraping en background
├── save_scraped_data()        # Guarda datos en MongoDB
├── create_assignment()        # Crea asignaciones de usuarios
└── scrape_expediente_with_credentials() # Scraping específico
```

### Parsers Utilizados

- `custom_parser/parse_actions.py`: Parsea actuaciones
- `custom_parser/parse_participants.py`: Parsea participantes  
- `custom_parser/parse_notes.py`: Parsea notas
- `custom_parser/parse_notifications.py`: Parsea notificaciones

### Testing

```bash
# Test del endpoint
curl -X POST http://localhost:8081/import-pjn-file \
  -H "Content-Type: application/json" \
  -H "X-API-Key: tu_api_key" \
  -d '{
    "pjnFileId": "507f1f77bcf86cd799439011",
    "userId": "507f1f77bcf86cd799439012",
    "workspaceId": "507f1f77bcf86cd799439013"
  }'

# Health check
curl http://localhost:8081/health
```

## 🐛 Troubleshooting

### Errores Comunes

1. **"Base de datos no disponible"**
   - Verificar `MONGODB_URI` en `.env`
   - Comprobar conectividad a MongoDB

2. **"Credenciales incompletas"** 
   - Verificar que el usuario tenga credenciales válidas
   - Comprobar formato de credenciales en MongoDB

3. **"Expediente no encontrado"**
   - Verificar que el expediente existe en la base de datos
   - Comprobar que el número de expediente sea correcto

4. **"Error de sesión expirada"**
   - Las credenciales PJN pueden estar vencidas
   - Renovar credenciales en el sistema

### Logs

Los logs incluyen emojis para fácil identificación:

- 🚀 Inicio de operaciones
- ✅ Operaciones exitosas  
- ❌ Errores
- ⚠️ Advertencias
- 🔄 Procesos en progreso

### Monitoreo

El endpoint `/health` proporciona estado de:
- Conexión MongoDB
- Configuración AWS S3
- Acceso al sitio PJN
- Estado del scraper

## 🔗 Integración con Node.js

### Endpoint que debe existir en Node.js

**POST** `{NODEJS_BACKEND_URL}/api/python/import-notification`

```json
{
  "pjnFileId": "507f1f77bcf86cd799439011",
  "status": "START|END|ERROR",
  "workspaceId": "507f1f77bcf86cd799439013",
  "data": {
    "lastActionPdfUrl": "https://s3.amazonaws.com/...",
    "assignees": ["userId1", "userId2"],
    "actionsCount": 25,
    "participantsCount": 4,
    "notesCount": 2
  },
  "fileNotFound": false
}
```

### Headers esperados por Node.js

```
X-API-Key: {NODEJS_API_KEY}
Content-Type: application/json
```

## 📈 Performance

- **Scraping en background**: No bloquea la respuesta HTTP
- **Timeout configurables**: Evita colgamientos
- **Límites de páginas**: Previene bucles infinitos
- **Manejo de errores**: Recuperación automática de sesiones

## 🔒 Seguridad

- **API Key**: Autenticación entre servicios
- **Timeout de requests**: Previene ataques DoS
- **Validación de datos**: Verificación de parámetros de entrada
- **Logging seguro**: No expone credenciales en logs 