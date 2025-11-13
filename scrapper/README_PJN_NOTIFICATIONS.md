# PJN Notifications Scraper

Sistema completo para scrapping de notificaciones desde el portal PJN (`notif.pjn.gov.ar`) e importación a MongoDB.

## 🎯 Propósito

Este scraper resuelve el problema identificado donde las credenciales no tenían notificaciones importadas, causando que el endpoint `/notifications` devolviera vacío para los usuarios.

## 📋 Características

- **Autenticación completa** en el sistema PJN SSO
- **Iteración automática** por todas las credenciales
- **Mapeo preciso** de datos del PJN al formato interno
- **Descarga de PDFs** automática con subida a S3
- **Upsert inteligente** para evitar duplicados
- **Control de importación** con flags de estado
- **Manejo de errores** robusto

## 🚀 Uso

### Procesar todas las credenciales nuevas
```bash
python pjn_notifications_scraper.py
```

### Procesar una credencial específica
```bash
python pjn_notifications_scraper.py 6712a9064b52313cd3a4f34e
```

### Reprocesar todas las credenciales (forzar)
```bash
python pjn_notifications_scraper.py --force
```

### Mostrar ayuda
```bash
python pjn_notifications_scraper.py --help
```

## 🧪 Script de Prueba

Para probar con la credencial específica identificada en el diagnóstico:

```bash
python test_credential_notifications.py
```

## 📡 Flujo del Sistema

### 1. **Autenticación PJN**
```
1. GET /auth/realms/pjn/protocol/openid-connect/auth
2. Extraer tokens (session_code, client_id, tab_id, execution)
3. POST /login-actions/authenticate
4. Seguir redirects hasta portal
```

### 2. **Obtención de Notificaciones**
```
1. GET notif.pjn.gov.ar (establecer sesión)
2. GET /notificaciones/cedulas/find.do (API JSON)
3. Procesar respuesta paginada
```

### 3. **Procesamiento de Datos**
```
1. Mapear estructura PJN → formato interno
2. Extraer jurisdiction/number desde "clave"
3. Convertir fechas ISO → DateTime
4. Upsert por pjnId único
```

### 4. **Descarga de PDFs**
```
1. GET /notificaciones/cedulas/pdf.do?idCedula={pjnId}
2. Verificar content-type PDF
3. Subir a S3 con naming: {pjnId}-{timestamp}.pdf
4. Actualizar registro con pdfUrl
```

## 🗄️ Estructura de Datos

### Input (PJN API Response)
```json
{
  "data": {
    "data": [
      {
        "id": "123456789",
        "fecha": "2024-01-15T10:30:00Z",
        "tipo": "Cédula de Notificación",
        "descripcion": "Notificación de resolución",
        "oficina": "Secretaría Civil",
        "expediente": {
          "clave": "SM 12345/2023",
          "caratula": "CASO EJEMPLO S/ DEMANDA"
        }
      }
    ]
  }
}
```

### Output (MongoDB Document)
```javascript
{
  _id: ObjectId("..."),
  pjnId: "123456789",
  date: ISODate("2024-01-15T10:30:00.000Z"),
  type: "Cédula de Notificación",
  description: "Notificación de resolución",
  office: "Secretaría Civil",
  pjnFile: {
    number: "12345/2023",
    jurisdiction: "SM",
    cover: "CASO EJEMPLO S/ DEMANDA"
  },
  credentials: [ObjectId("6712a9064b52313cd3a4f34e")],
  wasNotified: false,
  pdfWasOpened: false,
  pdfUrl: "https://ubuntu-law-files.s3.amazonaws.com/123456789-1748915254862.pdf",
  createdAt: ISODate("2024-06-09T03:49:49.000Z"),
  updatedAt: ISODate("2024-06-09T03:49:49.000Z")
}
```

## ⚙️ Configuración

### Variables de Entorno Requeridas
```bash
MONGO_CONNECTION_STRING=mongodb+srv://...
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
AWS_BUCKET_NAME=ubuntu-law-files
S3_BUCKET_URL=https://ubuntu-law-files.s3.amazonaws.com
```

### Dependencias
```bash
pip install requests pymongo boto3 python-dotenv
```

## 🔍 Diagnóstico del Problema Original

El análisis reveló que:

1. ✅ Usuario `nelson.imfeld@teracloud.io` existe
2. ✅ Workspace "Juridico" configurado 
3. ✅ Credencial "JUAN MANUEL ARIAS" asignada
4. ❌ **0 notificaciones** para esa credencial
5. ℹ️ 2034 notificaciones existen para otras credenciales

### Solución
Este scraper importa notificaciones específicamente para cada credencial, poblando la colección `pjnnotifications` con los datos necesarios para que el endpoint `/notifications` funcione correctamente.

## 🛡️ Características de Seguridad

- **Passwords encriptadas**: Decodifica automáticamente base64
- **Manejo de sesiones**: Mantiene cookies de autenticación
- **Rate limiting**: Pausa entre credenciales
- **Error handling**: Continúa con siguientes credenciales si una falla
- **Logging detallado**: Para debugging y monitoreo

## 📊 Métricas y Control

### Flags de Control
- `importedNotifications`: Marca credenciales ya procesadas
- `lastNotificationImport`: Timestamp de última importación

### Estadísticas
```bash
🎉 Scraping completado: 45 notificaciones guardadas en total
```

### Verificación Post-Scraping
```bash
# Verificar notificaciones importadas
db.pjnnotifications.countDocuments({credentials: ObjectId("6712a9064b52313cd3a4f34e")})

# Verificar credencial marcada
db.credentials.findOne({_id: ObjectId("6712a9064b52313cd3a4f34e")}, {importedNotifications: 1})
```

## 🔧 Troubleshooting

### Error de Autenticación
- Verificar username/password en BD
- Comprobar si password está en base64
- Revisar estado de credencial en PJN

### Sin Notificaciones
- Credencial puede no tener notificaciones en el rango de fechas
- Verificar acceso de la credencial al sistema de notificaciones
- Ajustar filtro de fechas (`fechaDesde`)

### Errores de PDF
- PDFs pueden no estar disponibles
- Verificar permisos S3
- Continúa procesamiento aunque PDF falle

---

*Este scraper completa el ecosistema de importación PJN, asegurando que todos los usuarios tengan acceso a sus notificaciones através del endpoint `/notifications`.* 