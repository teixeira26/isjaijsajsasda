#!/usr/bin/env python3
"""
API REST para el scraper de Ubuntu Law Python
Proporciona endpoints para consultas públicas sin login y gestión del scraper
"""

from fastapi import FastAPI, HTTPException, BackgroundTasks, Header
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from pydantic import ConfigDict
import traceback
from typing import Optional, Dict, Any, List
import requests
from starlette.concurrency import run_in_threadpool
from bs4 import BeautifulSoup
import uvicorn
import os
import sys
import subprocess
from pathlib import Path
import uuid
from datetime import datetime, timedelta
import logging
import asyncio
from dotenv import load_dotenv
from pymongo import MongoClient
from bson import ObjectId
from utils.s3_upload import upload_pdf_to_s3
# Agregar import del scraper de notificaciones PJN
from pjn_notifications_scraper import PJNNotificationScraper
# Agregar import del procesador de email notifications
from pjn_email_notifications import NotificationProcessor

# Importar servicios de búsqueda pública
from public_search_service import (
    get_search_key_data,
    search_public_case_logic,
    test_public_scraping_logic,
    PublicSearchRequest,
    PublicSearchResponse,
    JURISDICCIONES,
    perform_public_search,  # Importar la versión con Playwright
    scrape_expediente_public_incremental
)
from public_search_scraping import click_ver_historicas_button, click_ver_actuales_button, scrape_actuaciones_historicas

from playwright.async_api import async_playwright
import uuid

# Configuración específica para Docker
from docker_config import get_full_browser_config

# Cargar variables de entorno
load_dotenv()

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Importar configuración
try:
    from config import LOGIN_URL, TESTING_MODE, MAX_PAGES_TESTING
except ImportError:
    LOGIN_URL = "https://portalpjn.pjn.gov.ar/login"
    TESTING_MODE = False
    MAX_PAGES_TESTING = {
        "actions": 2,
        "notifications": 2,
        "notes": 2,
        "participants": 1
    }
    logger.warning("⚠️ config.py no encontrado, usando valores por defecto")

# Configuración para testing - limitar páginas procesadas
# TESTING_MODE y MAX_PAGES_TESTING ahora vienen de config.py

app = FastAPI(
    title="Ubuntu Law Python API",
    description="API REST para consultas públicas del sistema judicial argentino",
    version="1.0.0"
)

# Conexión a MongoDB
try:
    mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
    db_name = os.getenv('MONGO_DATABASE_NAME')
    print(mongo_uri)
    print(db_name)
    if mongo_uri:
        client = MongoClient(mongo_uri)
        db = client[db_name]
        
        # Colecciones
        legal_cases = db.legalcases
        pjn_files = db.pjnfiles
        pjn_actions = db.pjnactions
        pjn_participants = db.pjnparticipants
        pjn_experts = db.pjnexperts
        pjn_prosecutors = db.pjnprosecutors
        pjn_notes = db.pjnnotes
        pjn_notifications = db.pjnnotifications
        assignments = db.assignments
        workspaces = db.workspaces
        users = db.users
        
        logger.info("✅ Conexión a MongoDB establecida")
    else:
        logger.warning("⚠️ MongoDB no configurado - algunas funciones no estarán disponibles")
        db = None
except Exception as e:
    logger.error(f"❌ Error conectando a MongoDB: {e}")
    db = None

def get_database():
    """Retorna la instancia de la base de datos MongoDB"""
    return db

# Configuración para Node.js backend
NODEJS_BACKEND_URL = os.getenv('NODEJS_BACKEND_URL')
NODEJS_API_KEY = os.getenv('NODEJS_API_KEY')
PYTHON_SCRAPPER_X_KEY_TOKEN = os.getenv('PYTHON_SCRAPPER_X_KEY_TOKEN')

# Modelos Pydantic
class PublicSearchRequest(BaseModel):
    jurisdiction: str  # Código de jurisdicción (ej: "1" para CIV)
    number: str        # Número del expediente
    year: str          # Año del expediente
    username: Optional[str] = None  # CUIT del usuario para asociar el expediente (opcional para búsquedas públicas)
    workspace_id: Optional[str] = None  # ID del workspace al que se agregará el caso público (opcional)
    user_id: str  # ID real del usuario para notificaciones
    case_id: Optional[str] = None  # ID del caso existente para actualizaciones
    incremental: Optional[bool] = False  # Flag para actualización incremental

class PublicSearchResponse(BaseModel):
    success: bool
    data: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    timestamp: str

class HealthResponse(BaseModel):
    status: str
    timestamp: str
    version: str
    services: Dict[str, str]

class ImportPjnFileRequest(BaseModel):
    pjnFileId: str
    userId: str
    workspaceId: str

class ScraperConfig(BaseModel):
    mode: str = "full"  # full, parallel, notes, actions, basic
    workers: int = 3
    max_pages: int = 10
    skip_pdfs: bool = False
    processing_timeout: int = 30
    max_expedientes: Optional[int] = None
    verbose: bool = False

class ScraperResponse(BaseModel):
    success: bool
    message: str
    job_id: Optional[str] = None
    timestamp: str

SCRIPTER_PATH = Path("/app/pjn_notifications_scraper.py")
LOG_DIR = Path("/app/logs"); LOG_DIR.mkdir(parents=True, exist_ok=True)

class PJNNotificationsRequest(BaseModel):
    credential_id: str | None = Field(None, alias="credentialId")
    force_reimport: bool = Field(False, alias="force_reimport")
    show_browser: bool = Field(False, alias="show_browser")
    debug_mode: bool = Field(False, alias="debug_mode")
    class Config:
        allow_population_by_field_name = True

class PJNNotificationsResponse(BaseModel):
    success: bool
    message: str
    task_id: Optional[str] = None
    timestamp: str

class EmailNotificationsRequest(BaseModel):
    force_send: bool = False  # Si True, omitir verificaciones y enviar todos los emails pendientes
    test_mode: bool = True    # Si True, usar modo testing (emails a dirección de prueba)

class EmailNotificationsResponse(BaseModel):
    success: bool
    message: str
    task_id: Optional[str] = None
    timestamp: str
    status: str = "started"  # started, busy, completed, error

# Estado global del scraper
scraper_status = {
    "running": False,
    "last_run": None,
    "last_result": None
}

# Estado global del servicio de email notifications
email_notifications_status = {
    "running": False,
    "last_run": None,
    "last_result": None,
    "current_task_id": None
}

# Estado global de operaciones en background
background_operations = {
    "import": {},  # pjn_file_id -> {"status": "running|completed|error", "started": datetime, "error": str}
    "search": {},   # search_key -> {"status": "running|completed|error", "started": datetime, "error": str}
    "notifications": {},   # task_id -> {"status": "running|completed|error", "started": datetime, "error": str, "result": Dict}
    "email_notifications": {}   # task_id -> {"status": "running|completed|error", "started": datetime, "error": str, "result": Dict}
}

# Configuración de timeouts (en segundos)
BACKGROUND_TIMEOUTS = {
    "import": int(os.getenv('IMPORT_TIMEOUT_SECONDS', '300')),  # 5 minutos por defecto
    "search": int(os.getenv('SEARCH_TIMEOUT_SECONDS', '180')),   # 3 minutos por defecto
    "notifications": int(os.getenv('NOTIFICATIONS_TIMEOUT_SECONDS', '600')),   # 10 minutos por defecto
    "email_notifications": int(os.getenv('EMAIL_NOTIFICATIONS_TIMEOUT_SECONDS', '180'))   # 3 minutos por defecto
}

# Mapeo de jurisdicciones
JURISDICCIONES = {
    "0": "CSJ - Corte Suprema de Justicia de la Nación",
    "1": "CIV - Cámara Nacional de Apelaciones en lo Civil",
    "2": "CAF - Cámara Nacional de Apelaciones en lo Contencioso Administrativo Federal",
    "3": "CCF - Cámara Nacional de Apelaciones en lo Civil y Comercial Federal",
    "4": "CNE - Cámara Nacional Electoral",
    "5": "CSS - Camara Federal de la Seguridad Social",
    "6": "CPE - Cámara Nacional de Apelaciones en lo Penal Económico",
    "7": "CNT - Cámara Nacional de Apelaciones del Trabajo",
    "8": "CFP - Camara Criminal y Correccional Federal",
    "9": "CCC - Camara Nacional de Apelaciones en lo Criminal y Correccional",
    "10": "COM - Camara Nacional de Apelaciones en lo Comercial",
    "11": "CPF - Camara Federal de Casación Penal",
    "12": "CPN - Camara Nacional Casacion Penal",
    "13": "FBB - Justicia Federal de Bahia Blanca",
    "14": "FCR - Justicia Federal de Comodoro Rivadavia",
    "15": "FCB - Justicia Federal de Córdoba",
    "16": "FCT - Justicia Federal de Corrientes",
    "17": "FGR - Justicia Federal de General Roca",
    "18": "FLP - Justicia Federal de La Plata",
    "19": "FMP - Justicia Federal de Mar del Plata",
    "20": "FMZ - Justicia Federal de Mendoza",
    "21": "FPO - Justicia Federal de Posadas",
    "22": "FPA - Justicia Federal de Paraná",
    "23": "FRE - Justicia Federal de Resistencia",
    "24": "FSA - Justicia Federal de Salta",
    "25": "FRO - Justicia Federal de Rosario",
    "26": "FSM - Justicia Federal de San Martin",
    "27": "FTU - Justicia Federal de Tucuman"
}

@app.get("/", response_model=Dict[str, str])
async def root():
    """Endpoint raíz con información básica de la API"""
    return {
        "message": "Ubuntu Law Python API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint para monitoreo"""
    try:
        # Verificar conexión a MongoDB
        mongo_status = "ok"
        try:
            if mongo_uri:
                client = MongoClient(mongo_uri, serverSelectionTimeoutMS=5000)
                client.server_info()
                mongo_status = "connected"
            else:
                mongo_status = "no_config"
        except Exception as e:
            mongo_status = f"error: {str(e)[:50]}"

        # Verificar conexión a AWS S3
        s3_status = "ok"
        try:
            import boto3
            aws_key = os.getenv('AWS_ACCESS_KEY_ID')
            if aws_key:
                s3_client = boto3.client('s3')
                s3_status = "configured"
            else:
                s3_status = "no_config"
        except Exception as e:
            s3_status = f"error: {str(e)[:50]}"

        # Verificar acceso al sitio web objetivo
        web_status = "ok"
        try:
            response = requests.get("https://scw.pjn.gov.ar/scw/home.seam", timeout=10)
            web_status = "accessible" if response.status_code == 200 else f"status_{response.status_code}"
        except Exception as e:
            web_status = f"error: {str(e)[:50]}"

        return HealthResponse(
            status="healthy",
            timestamp=datetime.now().isoformat(),
            version="1.0.0",
            services={
                "mongodb": mongo_status,
                "aws_s3": s3_status,
                "target_website": web_status,
                "scraper": "running" if scraper_status["running"] else "idle"
            }
        )
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=500, detail=f"Health check failed: {str(e)}")

def verify_api_key(x_api_key: str = Header(...)):
    """Verificar API key para endpoints protegidos"""
    expected_key = NODEJS_API_KEY
    
    # 🔍 DEBUG: Imprimir keys para debugging
    print(f"🔍 DEBUG API KEY:")
    print(f"   Key recibida: '{x_api_key}' (length: {len(x_api_key) if x_api_key else 0})")
    print(f"   Key esperada: '{expected_key}' (length: {len(expected_key) if expected_key else 0})")
    print(f"   Son iguales: {x_api_key == expected_key}")
    
    if not expected_key:
        print(f"❌ API key no configurada en variables de entorno")
        raise HTTPException(status_code=500, detail="API key not configured")
    
    if x_api_key != expected_key:
        print(f"❌ API key inválida - no coincide")
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    print(f"✅ API key válida")
    return x_api_key

def notify_nodejs(pjn_file_id: str, status: str, workspace_id: str, data: Dict = None, file_not_found: bool = False):
    """Enviar notificación a Node.js para que maneje Pusher"""
    # URL hardcodeada directamente para forzar el cambio
    BACKEND_URL = "https://backend-prod.ubuntulaw.com"
    API_KEY = PYTHON_SCRAPPER_X_KEY_TOKEN or "python-scrapper-2025"

    logger.info(f"🔍 INICIO notify_nodejs - pjn_file_id: {pjn_file_id}, status: {status}")
    logger.info(f"🔍 Variables de entorno:")
    logger.info(f"  NODEJS_BACKEND_URL desde env: {NODEJS_BACKEND_URL}")
    logger.info(f"  BACKEND_URL hardcodeada: {BACKEND_URL}")
    logger.info(f"  API_KEY: {API_KEY}")

    try:
        payload = {
            "pjnFileId": pjn_file_id,
            "status": status,
            "workspaceId": workspace_id,
            "data": data,
            "fileNotFound": file_not_found
        }

        notification_url = f"{BACKEND_URL}/api/python/import-notification"

        logger.info(f"🔍 DEBUG - Enviando notificación:")
        logger.info(f"  URL COMPLETA: {notification_url}")
        logger.info(f"  Payload: {payload}")
        logger.info(f"  Headers X-API-Key: {API_KEY}")

        response = requests.post(
            notification_url,
            json=payload,
            headers={
                "X-API-Key": API_KEY,
                "Content-Type": "application/json"
            },
            timeout=10
        )

        logger.info(f"🔍 Respuesta recibida - Status Code: {response.status_code}")
        logger.info(f"🔍 Respuesta body: {response.text}")

        response.raise_for_status()
        logger.info(f"✅ Notificación enviada a Node.js: {status} para {pjn_file_id}")
    except Exception as e:
        logger.error(f"❌ Error notificando a Node.js: {e}")
        logger.error(f"❌ Tipo de error: {type(e).__name__}")


@app.post("/import-pjn-file")
async def import_pjn_file(
    request: ImportPjnFileRequest, 
    background_tasks: BackgroundTasks,
    api_key: str = Header(..., alias="X-API-Key")
):
    """Endpoint para importar un expediente PJN desde Node.js - Respuesta inmediata"""
    
    # Log de debugging para ver qué llega
    logger.info(f"📥 REQUEST RECIBIDO:")
    logger.info(f"   pjnFileId: {request.pjnFileId}")
    logger.info(f"   userId: {request.userId}")
    logger.info(f"   workspaceId: {request.workspaceId}")
    logger.info(f"   api_key recibido: {'*' * (len(api_key) - 4) + api_key[-4:] if api_key else 'None'}")
    
    # Verificar API key
    try:
        verify_api_key(api_key)
        logger.info(f"✅ API key válido")
    except Exception as e:
        logger.error(f"❌ Error verificando API key: {e}")
        raise
    
    # Verificar database - CORREGIDO
    if db is None:
        logger.error(f"❌ Base de datos no disponible")
        raise HTTPException(status_code=500, detail="Base de datos no disponible")
    
    logger.info(f"✅ Base de datos disponible")
    
    pjn_file_id = request.pjnFileId
    user_id = request.userId
    workspace_id = request.workspaceId
    
    logger.info(f"🚀 Iniciando importación de expediente: {pjn_file_id}")

    # PRIMERO: Limpiar datos existentes del expediente
    try:
        pjn_file_oid = ObjectId(pjn_file_id)

        # Eliminar acciones existentes
        actions_deleted = pjn_actions.delete_many({"pjnFile": pjn_file_oid}).deleted_count
        logger.info(f"🗑️ Pre-scraping: Eliminadas {actions_deleted} acciones existentes")

        # Eliminar notas existentes
        notes_deleted = pjn_notes.delete_many({"pjnFile": pjn_file_oid}).deleted_count
        logger.info(f"🗑️ Pre-scraping: Eliminadas {notes_deleted} notas existentes")

    except Exception as e:
        logger.error(f"❌ Error en limpieza pre-scraping: {e}")

    # ⚡ RESPUESTA INMEDIATA - Solo hacer validaciones básicas rápidas
    try:
        # Conversión rápida de IDs sin buscar en BD
        try:
            legal_case_oid = ObjectId(pjn_file_id)
            user_oid = ObjectId(user_id)
            workspace_oid = ObjectId(workspace_id)
            logger.info(f"✅ IDs convertidos a ObjectId correctamente")
        except Exception as e:
            logger.error(f"❌ Error convirtiendo IDs a ObjectId: {e}")
            raise HTTPException(status_code=400, detail=f"Invalid ID format: {e}")
        
        # Notificar inicio INMEDIATAMENTE (antes de validaciones complejas)
        notify_nodejs(pjn_file_id, "START", workspace_id)
        logger.info(f"📤 Notificación START enviada inmediatamente")
        
        # Procesar TODO en background (incluyendo validaciones)
        background_tasks.add_task(
            process_pjn_file_scraping_with_validation, 
            pjn_file_id, user_id, workspace_id, legal_case_oid, user_oid, workspace_oid
        )
        
        logger.info(f"✅ Importación iniciada en background - Respuesta inmediata")
        
        # 🚀 RESPUESTA INMEDIATA
        return {"success": True, "message": "Import started in background", "pjnFileId": pjn_file_id}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error iniciando importación: {e}")
        notify_nodejs(pjn_file_id, "ERROR", workspace_id, {"error": str(e)})
        raise HTTPException(status_code=500, detail=str(e))

async def process_pjn_file_scraping_with_validation(
    pjn_file_id: str, user_id: str, workspace_id: str, 
    legal_case_oid: ObjectId, user_oid: ObjectId, workspace_oid: ObjectId
):
    """Procesar el scraping del expediente en background CON VALIDACIONES"""
    
    # 📝 REGISTRAR INICIO DE OPERACIÓN
    background_operations["import"][pjn_file_id] = {
        "status": "running",
        "started": datetime.utcnow()
    }
    
    try:
        logger.info(f"🔄 Procesando scraping con validaciones para expediente: {pjn_file_id}")
        
        # 1. Hacer todas las validaciones que antes se hacían en el endpoint
        logger.info(f"🔍 Validando documentos en base de datos...")
        logger.info(f"   Base de datos actual: {db.name}")
        
        # Buscar documentos con ObjectId
        legal_case = legal_cases.find_one({"_id": legal_case_oid})
        logger.info(f"   Legal case encontrado: {legal_case is not None}")
        if legal_case:
            logger.info(f"     Legal case data: {legal_case.get('caseType', {}).get('typeFields', {}).get('number', 'No number')}")
        
        user = users.find_one({"_id": user_oid})
        logger.info(f"   User encontrado: {user is not None}")
        if user:
            logger.info(f"     User data: {user.get('email', 'No email')}")
        
        workspace = workspaces.find_one({"_id": workspace_oid})
        logger.info(f"   Workspace encontrado: {workspace is not None}")
        if workspace:
            logger.info(f"     Workspace data: {workspace.get('name', 'No name')}")
        
        # También intentar buscar como string por si acaso
        if not legal_case:
            logger.info(f"🔍 Intentando buscar legal case como string...")
            legal_case = legal_cases.find_one({"_id": pjn_file_id})
            logger.info(f"   Legal case (string) encontrado: {legal_case is not None}")
        
        if not user:
            logger.info(f"🔍 Intentando buscar user como string...")
            user = users.find_one({"_id": user_id})
            logger.info(f"   User (string) encontrado: {user is not None}")
        
        if not workspace:
            logger.info(f"🔍 Intentando buscar workspace como string...")
            workspace = workspaces.find_one({"_id": workspace_id})
            logger.info(f"   Workspace (string) encontrado: {workspace is not None}")
        
        if not legal_case:
            logger.error(f"❌ Legal case no encontrado: {pjn_file_id}")
            raise Exception("Legal case not found")
        if not user:
            logger.error(f"❌ User no encontrado: {user_id}")
            raise Exception("User not found")
        if not workspace:
            logger.error(f"❌ Workspace no encontrado: {workspace_id}")
            raise Exception("Workspace not found")
        
        logger.info(f"✅ Todos los documentos validados correctamente")
        
        # 2. Actualizar estado a LOADING
        legal_cases.update_one(
            {"_id": legal_case_oid},
            {"$set": {"importState": "loading", "importedBy": user_oid, "importStarted": datetime.utcnow()}}
        )
        
        # 3. Hacer el scraping
        scraped_data = await scrape_pjn_file(legal_case, user, workspace)
        
        # 4. Guardar todos los datos en BD
        await save_scraped_data(pjn_file_id, scraped_data, user_id, workspace_id)
        
        # 5. Notificar éxito
        notify_nodejs(pjn_file_id, "END", workspace_id, {
            "lastActionPdfUrl": scraped_data.get("lastActionPdfUrl"),
            "assignees": scraped_data.get("assignees", []),
            "actionsCount": len(scraped_data.get("actions", [])),
            "participantsCount": len(scraped_data.get("participants", [])),
            "notesCount": len(scraped_data.get("notes", []))
        })
        
        # 📝 MARCAR COMO COMPLETADO
        background_operations["import"][pjn_file_id]["status"] = "completed"
        
        logger.info(f"✅ Importación completada exitosamente: {pjn_file_id}")
        
    except Exception as e:
        logger.error(f"❌ Error en scraping de {pjn_file_id}: {e}")
        
        # 📝 MARCAR COMO ERROR
        background_operations["import"][pjn_file_id]["status"] = "error"
        background_operations["import"][pjn_file_id]["error"] = str(e)
        
        # Actualizar estado a failed
        try:
            legal_cases.update_one(
                {"_id": ObjectId(pjn_file_id)},
                {"$set": {"importState": "failed", "importError": str(e), "importCompleted": datetime.utcnow()}}
            )
        except Exception as update_error:
            logger.error(f"❌ Error actualizando estado de error: {update_error}")
        
        # Determinar si es un "file not found"
        file_not_found = "File not found" in str(e) or "FileNotFoundError" in str(e) or "expediente no encontrado" in str(e).lower()
        notify_nodejs(pjn_file_id, "ERROR", workspace_id, {"error": str(e)}, file_not_found=file_not_found)

@app.get("/jurisdicciones")
async def get_jurisdicciones():
    """Obtener lista de jurisdicciones disponibles"""
    return {
        "jurisdicciones": JURISDICCIONES,
        "total": len(JURISDICCIONES)
    }

@app.post("/search/public/key")
async def get_search_key(request: PublicSearchRequest):
    """Obtener la clave de búsqueda para tracking de operaciones"""
    return get_search_key_data(request)

@app.post("/public/add", response_model=PublicSearchResponse)
async def search_public_case(request: PublicSearchRequest, background_tasks: BackgroundTasks):
    """
    Buscar un expediente público - Respuesta inmediata con procesamiento en background
    """
    # Preparar colecciones de base de datos
    db_collections = {
        "credentials": db.credentials if db is not None else None,
        "users": users,
        "workspaces": workspaces,
        "legal_cases": legal_cases
    }

    # Usar la función del servicio
    return await search_public_case_logic(
        request,
        background_tasks,
        db_collections,
        save_scraped_data,
        create_assignment
    )

# Modelo para el endpoint de scraping completo
class PublicFileCompleteRequest(BaseModel):
    fileId: str
    userId: str
    workspaceId: str
    expedienteData: Dict[str, Any]
    callbackUrl: str

# Funciones auxiliares para el scraping completo
def notify_backend_completion(callback_url: str, status: str, file_id: str, user_id: str, workspace_id: str, scraped_data: Dict = None):
    """
    Notifica al backend cuando el scraping termina
    """
    payload = {
        'status': status,  # 'SUCCESS' o 'ERROR'
        'fileId': file_id,
        'userId': user_id,
        'workspaceId': workspace_id,
        'scrapedData': scraped_data or {}
    }

    try:
        response = requests.post(
            callback_url,
            json=payload,
            headers={
                'Content-Type': 'application/json',
                'X-API-Key': PYTHON_SCRAPPER_X_KEY_TOKEN or 'default-key'
            },
            timeout=30
        )

        if response.status_code == 200:
            logger.info(f"✅ Backend notified successfully for file {file_id}")
        else:
            logger.error(f"❌ Failed to notify backend: {response.status_code}")

    except Exception as e:
        logger.error(f"❌ Error notifying backend: {str(e)}")

async def start_background_scraping(file_id: str, user_id: str, workspace_id: str, expediente_data: Dict, callback_url: str):
    """
    Wrapper para usar la lógica existente de process_public_search_background
    """
    try:
        logger.info(f"🚀 Starting background scraping using existing logic for file {file_id}")

        # Extraer datos del expediente
        jurisdiction = expediente_data.get('jurisdiction')
        number = expediente_data.get('number')
        year = expediente_data.get('year')

        if not all([jurisdiction, number, year]):
            raise Exception("Missing required expediente data: jurisdiction, number, year")

        logger.info(f"📋 Using existing logic for expediente: {jurisdiction} {number}/{year}")

        # Crear request usando la estructura existente
        from public_search_service import PublicSearchRequest, process_public_search_background

        request = PublicSearchRequest(
            jurisdiction=jurisdiction,
            number=number,
            year=year,
            user_id=user_id,
            workspace_id=workspace_id
        )

        search_value = f"{jurisdiction} {number}/{year}"

        # Usar las mismas colecciones que el endpoint original
        db_collections = {
            "credentials": db.credentials if db is not None else None,
            "users": users,
            "workspaces": workspaces,
            "legal_cases": legal_cases
        }

        # Llamar a la función existente que ya funciona
        await process_public_search_background(
            request,
            user_id,
            workspace_id,
            search_value,
            None,  # credential = None para búsquedas públicas
            db_collections,
            save_scraped_data,
            create_assignment
        )

        logger.info(f"✅ Background process completed successfully using existing logic for file {file_id}")

    except Exception as e:
        logger.error(f"❌ Error in background scraping for file {file_id}: {e}")

        # Notificar error al backend
        notify_backend_completion(
            callback_url,
            status='ERROR',
            file_id=file_id,
            user_id=user_id,
            workspace_id=workspace_id,
            scraped_data={'error': str(e)}
        )


@app.post("/scrape-public-file-complete")
async def scrape_public_file_complete(request: PublicFileCompleteRequest, background_tasks: BackgroundTasks):
    """
    Endpoint para iniciar scraping completo de expediente público
    """
    data = request.model_dump()

    file_id = data.get('fileId')
    user_id = data.get('userId')
    workspace_id = data.get('workspaceId')
    expediente_data = data.get('expedienteData', {})
    callback_url = data.get('callbackUrl')

    # Log detallado de los datos recibidos
    logger.info(f"🔍 DATOS RECIBIDOS EN /scrape-public-file-complete:")
    logger.info(f"   fileId: {file_id}")
    logger.info(f"   userId: {user_id}")
    logger.info(f"   workspaceId: {workspace_id}")
    logger.info(f"   expedienteData: {expediente_data}")
    logger.info(f"   expedienteData type: {type(expediente_data)}")
    logger.info(f"   expedienteData keys: {list(expediente_data.keys()) if isinstance(expediente_data, dict) else 'Not a dict'}")
    logger.info(f"   callbackUrl: {callback_url}")
    logger.info(f"   Raw request data: {data}")

    # Iniciar scraping en background
    background_tasks.add_task(
        start_background_scraping,
        file_id,
        user_id,
        workspace_id,
        expediente_data,
        callback_url
    )

    return {
        'success': True,
        'message': 'Scraping initiated',
        'fileId': file_id
    }

def extract_last_action_from_html(public_result: Dict) -> str:
    """
    Extrae la última acción desde el HTML de la búsqueda pública
    Busca específicamente el contenido del <td> con "Detalle:" en la tabla de actuaciones
    """
    try:
        # Primero buscar si ya viene parseado desde perform_public_search
        info = public_result.get("info", {})
        
        # Verificar si ya tenemos el detalle parseado
        if "last_action_detail" in info:
            detail = info["last_action_detail"]
            if detail and detail != "N/A":
                return detail
        
        # Fallback: buscar en structured_info
        structured_info = info.get("structured_info", {})
        
        # Buscar cualquier entrada que pueda ser un detalle de actuación
        possible_details = []
        
        for key, value in structured_info.items():
            value_str = str(value).strip()
            # Filtrar valores que parecen detalles de actuaciones
            if (len(value_str) > 3 and 
                not key.lower().startswith('fecha') and
                not value_str.isdigit() and
                not any(skip in value_str.lower() for skip in ['fecha', 'oficina', 'interviniente', 'movimiento', 'juzgado']) and
                value_str not in ['FECHA', 'INTERVINIENTE', 'Fecha', 'Movimiento']):
                possible_details.append(value_str)
        
        # Devolver el primer detalle válido encontrado
        if possible_details:
            return possible_details[0]
        
        return "N/A"
        
    except Exception as e:
        logger.warning(f"⚠️ Error extrayendo última acción: {e}")
        return "N/A"

@app.post("/public/search")
async def search_public_case_basic(request: PublicSearchRequest):
    """
    Buscar un expediente público - Solo búsqueda básica sin scraping completo
    Devuelve información resumida del expediente
    """
    try:
        logger.info(f"🔍 Búsqueda básica pública: {request.jurisdiction} {request.number}/{request.year}")
        
        # 1. Realizar búsqueda pública básica
        public_result = await perform_public_search(request.jurisdiction, request.number, request.year)
        
        # 2. Verificar si se encontró el expediente
        if not public_result.get("encontrado", False):
            return {
                "success": True,
                "data": {
                    "found": False,
                    "expediente": f"{request.number}/{request.year}",
                    "jurisdiccion": JURISDICCIONES.get(request.jurisdiction, "UNK").split(" - ")[0],
                    "message": "Expediente no encontrado o no disponible para consulta pública"
                }
            }
        
        # 3. Extraer información básica del expediente
        expediente_number = f"{request.number}/{request.year}"
        jurisdiccion_codigo = request.jurisdiction
        
        # Extraer información del resultado de búsqueda pública
        info = public_result.get("info", {})
        expediente_data = info.get("datos_generales", {})
        
        # Buscar en el HTML la tabla de actuaciones para obtener la última acción
        last_action = extract_last_action_from_html(public_result)
        
        # Si no se encontró en la función anterior, usar el que viene del parsing mejorado
        if last_action == "N/A" and info.get("last_action_detail"):
            last_action = info.get("last_action_detail")
        
        # Inicializar valores desde los datos estructurados extraídos
        cover = expediente_data.get("caratula", "N/A")
        status = expediente_data.get("situacion_actual", "N/A")
        
        # Obtener PDF URL de la primera actuación (si existe)
        last_action_pdf_url = None  # Por ahora null como en el ejemplo
        
        # 4. Verificar si ya existe en la base de datos
        case_id = None
        if db is not None:
            try:
                # Buscar caso existente
                existing_case = legal_cases.find_one({
                    "$or": [
                        {"caseType.typeFields.number": expediente_number},
                        {"caseType.typeFields.number": f"{jurisdiccion_codigo} {expediente_number}"}
                    ]
                })
                
                if existing_case:
                    case_id = str(existing_case["_id"])
                    # Si existe, usar información de la BD también
                    case_fields = existing_case.get("caseType", {}).get("typeFields", {})
                    if case_fields.get("cover") and cover == "N/A":
                        cover = case_fields.get("cover")
                    if case_fields.get("status") and status == "N/A":
                        status = case_fields.get("status")
                    if case_fields.get("lastActionPdfUrl"):
                        last_action_pdf_url = case_fields.get("lastActionPdfUrl")
                        
            except Exception as e:
                logger.warning(f"⚠️ Error buscando caso en BD: {e}")
        
        # 5. Preparar respuesta simplificada
        # Buscar el código de jurisdicción corto (ej: "CIV", "CNT", etc.)
        jurisdiccion_corta = "UNK"
        for code, full_name in JURISDICCIONES.items():
            if code == jurisdiccion_codigo:
                # Extraer el código corto del nombre completo (ej: "CIV - Cámara..." -> "CIV")
                jurisdiccion_corta = full_name.split(" - ")[0] if " - " in full_name else full_name
                break
        
        response_data = {
            "found": True,
            "case_id": case_id,
            "expediente": expediente_number,
            "jurisdiccion": jurisdiccion_corta,
            "cover": cover,
            "status": status,
            "scraped_data": {
                "last_action": last_action,
                "last_action_pdf_url": last_action_pdf_url if last_action_pdf_url else ""
            }
        }
        
        logger.info(f"✅ Búsqueda básica completada: {expediente_number} - Encontrado: {case_id is not None}")
        
        return {
            "success": True,
            "data": response_data
        }
        
    except Exception as e:
        logger.error(f"❌ Error en búsqueda básica pública: {e}")
        return {
            "success": False,
            "error": str(e),
            "data": {
                "found": False,
                "expediente": f"{request.number}/{request.year}",
                "jurisdiccion": JURISDICCIONES.get(request.jurisdiction, "UNK").split(" - ")[0]
            }
        }

def extract_last_action_detail_from_soup(soup: BeautifulSoup) -> str:
    """
    Extrae el detalle de la última actuación directamente de la tabla HTML
    Busca la primera fila de la tabla de actuaciones y extrae el contenido de la 5ta columna (Detalle)
    """
    try:
        # Buscar todas las filas de tabla
        rows = soup.find_all('tr')
        
        for row in rows:
            cells = row.find_all('td')
            if len(cells) >= 5:  # Debe tener al menos 5 columnas
                # Verificar si esta fila tiene la estructura esperada de actuaciones
                # Columna 5 (índice 4) debe contener el detalle
                detail_cell = cells[4]
                
                # Buscar span con "Detalle:" y el siguiente span con el contenido
                spans = detail_cell.find_all('span')
                for i, span in enumerate(spans):
                    if span.get_text(strip=True) == "Detalle:":
                        # El siguiente span debería tener el contenido
                        if i + 1 < len(spans):
                            detail_content = spans[i + 1].get_text(strip=True)
                            if detail_content and len(detail_content) > 1:
                                return detail_content
                
                # Si no encontró con el método de spans, buscar directamente contenido útil
                all_text = detail_cell.get_text(strip=True)
                if "Detalle:" in all_text:
                    # Extraer el texto después de "Detalle:"
                    parts = all_text.split("Detalle:")
                    if len(parts) > 1:
                        detail_content = parts[1].strip()
                        if detail_content and len(detail_content) > 1:
                            return detail_content
        
        return "N/A"
        
    except Exception as e:
        logger.warning(f"⚠️ Error extrayendo detalle de actuación: {e}")
        return "N/A"

async def perform_public_search_OLD_WITHOUT_BROWSER(jurisdiction: str, number: str, year: str) -> Dict[str, Any]:
    """
    DEPRECATED - Usa la versión con Playwright importada de public_search_service.py
    Realiza la búsqueda pública en el sitio web del PJN usando 2Captcha (sin navegador visible)
    """
    session = requests.Session()
    
    try:
        logger.info(f"🌐 Iniciando búsqueda pública: {jurisdiction} {number}/{year}")
        
        # 1. Obtener la página inicial para extraer el ViewState
        initial_url = "https://scw.pjn.gov.ar/scw/home.seam"
        response = session.get(initial_url, timeout=30)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Extraer ViewState
        viewstate_input = soup.find('input', {'name': 'javax.faces.ViewState'})
        if not viewstate_input:
            raise Exception("No se pudo obtener el ViewState de la página")
        
        viewstate = viewstate_input.get('value')
        logger.info(f"✅ ViewState obtenido: {viewstate[:50]}...")
        
        # 2. Resolver CAPTCHA usando 2Captcha
        logger.info("🔐 Resolviendo CAPTCHA con 2Captcha...")
        from utils.captcha_solver import solve_recaptcha_v2

        # Site key del PJN para reCAPTCHA v2
        google_site_key = os.getenv("GOOGLE_RECAPTCHA_SITE_KEY")
        captcha_response = solve_recaptcha_v2(google_site_key, initial_url)
        logger.info(f"✅ CAPTCHA resuelto: {captcha_response[:50]}...")
        
        # 3. Preparar datos para la búsqueda
        search_data = {
            'formPublica': 'formPublica',
            'formPublica:expedienteTab-value': 'porExpediente',
            'formPublica:camaraNumAni': jurisdiction,
            'formPublica:numero': number,
            'formPublica:anio': year,
            'g-recaptcha-response': captcha_response,
            'javax.faces.ViewState': viewstate,
            'formPublica:buscarPorNumeroButton': 'formPublica:buscarPorNumeroButton',
            'conversationPropagation': 'join'
        }
        
        # 4. Realizar la búsqueda
        logger.info(f"🔍 Enviando búsqueda: {jurisdiction} {number}/{year}")
        search_response = session.post(
            initial_url,
            data=search_data,
            timeout=30,
            headers={
                'Content-Type': 'application/x-www-form-urlencoded',
                'Referer': initial_url
            }
        )
        
        search_response.raise_for_status()
        
        # 5. Verificar si se encontró el expediente
        if "No se han encontrado expedientes" in search_response.text:
            logger.info("❌ No se encontraron expedientes")
            return {
                "expediente": f"{number}/{year}",
                "jurisdiccion": JURISDICCIONES.get(jurisdiction, "Desconocida"),
                "jurisdiccion_codigo": jurisdiction,
                "encontrado": False,
                "info": {
                    "error": "Expediente no encontrado o no disponible para consulta pública"
                },
                "url_consulta": initial_url
            }
        
        # 6. Parsear los resultados
        result_soup = BeautifulSoup(search_response.content, 'html.parser')
        
        # Buscar información del expediente usando el método mejorado
        expediente_info = extract_expediente_info_enhanced(result_soup)
        
        # Extraer último detalle de actuación directamente de la tabla HTML
        last_action_detail = extract_last_action_detail_from_soup(result_soup)
        if last_action_detail:
            expediente_info["last_action_detail"] = last_action_detail
        
        logger.info(f"✅ Búsqueda completada. Encontrado: {expediente_info.get('encontrado', False)}")
        
        return {
            "expediente": f"{number}/{year}",
            "jurisdiccion": JURISDICCIONES.get(jurisdiction, "Desconocida"),
            "jurisdiccion_codigo": jurisdiction,
            "encontrado": expediente_info.get("encontrado", False),
            "info": expediente_info,
            "url_consulta": initial_url,
            "timestamp": datetime.now().isoformat()
        }
        
    except requests.RequestException as e:
        logger.error(f"❌ Error de conexión: {e}")
        raise Exception(f"Error de conexión: {str(e)}")
    except Exception as e:
        logger.error(f"❌ Error en la búsqueda: {e}")
        raise Exception(f"Error en la búsqueda: {str(e)}")

def extract_expediente_info_enhanced(soup: BeautifulSoup) -> Dict[str, Any]:
    """
    Extrae información del expediente de la respuesta HTML de manera mejorada
    Parsea los datos estructurados de la página de detalles del expediente
    """
    info = {
        "encontrado": False,
        "detalles": {},
        "actuaciones": [],
        "partes": [],
        "structured_info": {},
        "error": None,
        "last_action_detail": "N/A",
        "expediente_data": {}
    }
    
    try:
        # Extraer texto completo para análisis
        text_content = soup.get_text()
        
        # Verificar si hay mensajes de error específicos
        if "expediente inexistente" in text_content.lower() or "no disponible para su consulta pública" in text_content.lower():
            info["error"] = "Expediente inexistente o no disponible para consulta pública"
            return info
        
        if "el valor \"jurisdicción\" debe de ser un entero" in text_content.lower():
            info["error"] = "Error en formato de jurisdicción"
            return info
        
        # PARTE 1: Extraer datos generales del expediente
        # Buscar spans específicos con información estructurada
        
        # Carátula
        caratula_span = soup.find('span', {'id': lambda x: x and 'detailCover' in x})
        if caratula_span:
            info["expediente_data"]["caratula"] = caratula_span.get_text(strip=True)
            info["encontrado"] = True
        
        # Situación actual
        situacion_span = soup.find('span', {'id': lambda x: x and 'detailSituation' in x})
        if situacion_span:
            info["expediente_data"]["situacion_actual"] = situacion_span.get_text(strip=True)
            info["encontrado"] = True
        
        # Dependencia
        dependencia_span = soup.find('span', {'id': lambda x: x and 'detailDependencia' in x})
        if dependencia_span:
            info["expediente_data"]["dependencia"] = dependencia_span.get_text(strip=True)
            info["encontrado"] = True
        
        # Jurisdicción
        jurisdiccion_span = soup.find('span', {'id': lambda x: x and 'detailCamera' in x})
        if jurisdiccion_span:
            info["expediente_data"]["jurisdiccion"] = jurisdiccion_span.get_text(strip=True)
            info["encontrado"] = True
        
        # PARTE 2: Extraer la primera actuación de la tabla de actuaciones
        # Buscar tabla con id que contenga 'action-table'
        action_table = soup.find('table', {'id': lambda x: x and 'action-table' in x})
        if action_table:
            tbody = action_table.find('tbody')
            if tbody:
                first_row = tbody.find('tr')
                if first_row:
                    cells = first_row.find_all('td')
                    if len(cells) >= 5:
                        # Extraer detalle de la 5ta columna (índice 4)
                        detail_cell = cells[4]
                        # Buscar el span que contiene el detalle
                        detail_spans = detail_cell.find_all('span')
                        for span in detail_spans:
                            span_text = span.get_text(strip=True)
                            if span_text and span_text != "Detalle:" and len(span_text) > 1:
                                info["last_action_detail"] = span_text
                                info["encontrado"] = True
                                break
        
        # PARTE 3: Para compatibilidad, mantener el parsing anterior como fallback
        # Buscar tablas con información estructurada (formato anterior)
        tables = soup.find_all('table')
        for table in tables:
            rows = table.find_all('tr')
            for row in rows:
                cells = row.find_all(['td', 'th'])
                if len(cells) >= 2:
                    key = cells[0].get_text(strip=True)
                    value = cells[1].get_text(strip=True)
                    if key and value and len(key) > 2 and len(value) > 2:
                        info["structured_info"][key] = value
                        info["encontrado"] = True
        
        # Si encontramos datos del expediente, copiarlos al structured_info también
        if info["expediente_data"]:
            info["structured_info"].update(info["expediente_data"])
        
        # Obtener información adicional del texto si es necesario
        if info["encontrado"]:
            # Extraer líneas relevantes del texto como fallback
            lines = text_content.split('\n')
            relevant_lines = [line.strip() for line in lines if line.strip() and len(line.strip()) > 10]
            
            # Filtrar líneas que parecen ser navegación o elementos de UI
            filtered_lines = []
            skip_phrases = ['sistema de consulta', 'nueva consulta', 'registrarse', 'iniciar sesión', 
                          'por expediente', 'jurisdicción', 'seleccione', 'actualizar', 'ver histórica']
            
            for line in relevant_lines:
                if not any(skip.lower() in line.lower() for skip in skip_phrases):
                    if len(line) > 15:  # Solo líneas con contenido sustancial
                        filtered_lines.append(line)
            
            info["detalles"]["contenido_relevante"] = filtered_lines[:10]  # Máximo 10 líneas
        
    except Exception as e:
        info["error"] = f"Error al parsear resultados: {str(e)}"
    
    return info

@app.get("/scraper/status", response_model=Dict[str, Any])
async def get_scraper_status(api_key: str = Header(..., alias="X-API-Key")):
    """Obtiene el estado actual del scraper"""
    verify_api_key(api_key)
    return {
        **scraper_status,
        "timestamp": datetime.now().isoformat()
    }

@app.post("/scraper/start", response_model=ScraperResponse)
async def start_scraper(
    config: ScraperConfig,
    background_tasks: BackgroundTasks,
    api_key: str = Header(..., alias="X-API-Key")
):
    """Inicia el scraper con la configuración especificada"""
    verify_api_key(api_key)
    
    if scraper_status["running"]:
        return ScraperResponse(
            success=False,
            message="El scraper ya está en ejecución",
            timestamp=datetime.now().isoformat()
        )
    
    # Generar ID único para este job
    job_id = str(uuid.uuid4())
    
    # Configurar variables de entorno
    os.environ['PROCESSING_TIMEOUT_MINUTES'] = str(config.processing_timeout)
    if config.max_expedientes:
        os.environ['MAX_EXPEDIENTES_PER_USER'] = str(config.max_expedientes)
    
    # Agregar tarea en background
    background_tasks.add_task(
        run_scraper_background_with_config,
        job_id=job_id,
        config=config
    )
    
    return ScraperResponse(
        success=True,
        message=f"Scraper iniciado en modo {config.mode}",
        job_id=job_id,
        timestamp=datetime.now().isoformat()
    )

async def run_scraper_background_with_config(job_id: str, config: ScraperConfig):
    """Ejecuta el scraper en background con la configuración especificada"""
    try:
        scraper_status["running"] = True
        scraper_status["last_run"] = datetime.now().isoformat()
        scraper_status["current_job"] = job_id
        scraper_status["config"] = config.dict()
        
        # Importar y ejecutar el scraper según el modo
        if config.mode == "full":
            from main import run_single_user
            result = await run_single_user()
        elif config.mode == "parallel":
            from main import run_multi_user
            result = await run_multi_user(
                max_workers=config.workers,
                max_pages_per_user=config.max_pages
            )
        elif config.mode == "basic":
            from main import run_multi_user_basic_by_workspaces
            # Si max_pages es 0, pasar None para indicar sin límite
            max_pages_param = None if config.max_pages == 0 else config.max_pages
            result = await run_multi_user_basic_by_workspaces(
                max_pages_per_user=max_pages_param
            )
        elif config.mode == "notes":
            from scraper.notes_scraper import run_notes_scraper
            result = await run_notes_scraper()
        elif config.mode == "actions":
            from main import run_subscribed_imports
            result = await run_subscribed_imports()
        else:
            raise ValueError(f"Modo de scraper inválido: {config.mode}")
        
        scraper_status["last_result"] = "success"
        logger.info(f"Scraper completado exitosamente (job_id: {job_id})")
        
    except Exception as e:
        scraper_status["last_result"] = f"error: {str(e)}"
        logger.error(f"Error en scraper (job_id: {job_id}): {e}")
    finally:
        scraper_status["running"] = False
        scraper_status["current_job"] = None
        scraper_status["config"] = None

@app.post("/scraper/stop", response_model=ScraperResponse)
async def stop_scraper(api_key: str = Header(..., alias="X-API-Key")):
    """Detiene el scraper si está en ejecución"""
    verify_api_key(api_key)
    
    if not scraper_status["running"]:
        return ScraperResponse(
            success=False,
            message="El scraper no está en ejecución",
            timestamp=datetime.now().isoformat()
        )
    
    # Marcar para detención
    scraper_status["should_stop"] = True
    
    return ScraperResponse(
        success=True,
        message="Solicitud de detención enviada al scraper",
        timestamp=datetime.now().isoformat()
    )

@app.post("/scrape-mock-expediente")
async def scrape_mock_expediente(background_tasks: BackgroundTasks):
    """
    Endpoint para ejecutar scraping mock con credenciales simplificadas en background
    Útil para testing y desarrollo
    """

    try:
        logger.info("🚀 Iniciando scraping mock en background desde endpoint")

        # PRIMERO: Limpiar datos existentes del expediente 026108/2023
        expediente_id = "687fb9a8cbe8ac016475e206"  # ID del caso 026108/2023
        try:
            pjn_file_oid = ObjectId(expediente_id)

            # Eliminar acciones existentes
            actions_deleted = pjn_actions.delete_many({"pjnFile": pjn_file_oid}).deleted_count
            logger.info(f"🗑️ Pre-scraping: Eliminadas {actions_deleted} acciones existentes")

            # Eliminar notas existentes
            notes_deleted = pjn_notes.delete_many({"pjnFile": pjn_file_oid}).deleted_count
            logger.info(f"🗑️ Pre-scraping: Eliminadas {notes_deleted} notas existentes")

            # Eliminar notificaciones existentes
            notifications_deleted = pjn_notifications.delete_many({"pjnFile": pjn_file_oid}).deleted_count
            logger.info(f"🗑️ Pre-scraping: Eliminadas {notifications_deleted} notificaciones existentes")

            # Eliminar intervinientes existentes
            participants_deleted = pjn_participants.delete_many({"pjnFile": pjn_file_oid}).deleted_count
            logger.info(f"🗑️ Pre-scraping: Eliminados {participants_deleted} intervinientes existentes")

            # Eliminar peritos existentes
            experts_deleted = pjn_experts.delete_many({"pjnFile": pjn_file_oid}).deleted_count
            logger.info(f"🗑️ Pre-scraping: Eliminados {experts_deleted} peritos existentes")

            # Eliminar fiscales existentes
            prosecutors_deleted = pjn_prosecutors.delete_many({"pjnFile": pjn_file_oid}).deleted_count
            logger.info(f"🗑️ Pre-scraping: Eliminados {prosecutors_deleted} fiscales existentes")

        except Exception as e:
            logger.error(f"❌ Error en limpieza pre-scraping: {e}")

        # Generar job_id único para tracking
        import uuid
        job_id = str(uuid.uuid4())

        # Datos mock para testing
        mock_legal_case = {
            "expedienteNumber": "026108/2023",
            "jurisdiction": "CNT"
        }
        mock_user = {}
        mock_workspace = {}

        # Agregar la tarea en background
        background_tasks.add_task(
            run_mock_scraping_background,
            job_id,
            mock_legal_case,
            mock_user,
            mock_workspace
        )

        logger.info(f"✅ Tarea de scraping mock iniciada en background con job_id: {job_id}")

        return {
            "success": True,
            "message": "Scraping mock iniciado en background",
            "job_id": job_id,
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error iniciando scraping mock: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Error iniciando scraping mock: {str(e)}"
        )

async def run_mock_scraping_background(job_id: str, legal_case: Dict, user: Dict, workspace: Dict):
    """
    Función que ejecuta el scraping mock en background
    """
    try:
        logger.info(f"🔄 Ejecutando scraping mock en background para job_id: {job_id}")

        # Ejecutar la función mock
        result = await scrape_pjn_file_with_all_mocked_data(
            legal_case=legal_case,
            user=user,
            workspace=workspace
        )

        logger.info(f"✅ Scraping mock completado exitosamente para job_id: {job_id}")
        logger.info(f"📊 Resultado: {len(result.get('actions', []))} acciones, {len(result.get('notes', []))} notas")

        # Guardar los datos scrapeados en BD
        case_id = "687fb9a8cbe8ac016475e206"  # ID del caso 026108/2023
        user_id = "687fa70d22aa607a09a63e07"   # ID del usuario importedBy
        workspace_id = "689279173d476b63575f262f"  # ID del workspace

        logger.info(f"💾 Guardando datos scrapeados en BD...")
        await save_scraped_data(case_id, result, user_id, workspace_id)
        logger.info(f"✅ Datos guardados exitosamente en BD")

    except Exception as e:
        logger.error(f"❌ Error en scraping mock background para job_id {job_id}: {e}")
        raise


@app.post("/scrape-missing-data")
async def scrape_missing_data(background_tasks: BackgroundTasks):
    """
    Endpoint para actualizar notas, participantes, peritos y fiscales en expedientes
    que ya tienen acciones pero les faltan estos datos complementarios
    """

    try:
        logger.info("🔍 Buscando expedientes con datos faltantes...")

        # Buscar expedientes importados que tengan acciones pero les falten otros datos
        pipeline = [
            {
                "$match": {
                    "isImported": True,
                    "caseType.typeFields.actionsImported": True
                }
            },
            {
                "$lookup": {
                    "from": "pjnactions",
                    "localField": "_id",
                    "foreignField": "pjnFile",
                    "as": "actions"
                }
            },
            {
                "$lookup": {
                    "from": "pjnnotes",
                    "localField": "_id",
                    "foreignField": "pjnFile",
                    "as": "notes"
                }
            },
            {
                "$lookup": {
                    "from": "pjnparticipants",
                    "localField": "_id",
                    "foreignField": "pjnFile",
                    "as": "participants"
                }
            },
            {
                "$match": {
                    "actions.0": {"$exists": True},  # Tiene al menos 1 acción
                    "$or": [
                        {"notes": {"$size": 0}},  # Sin notas
                        {"participants": {"$size": 0}}  # Sin participantes
                    ]
                }
            },
            {
                "$project": {
                    "_id": 1,
                    "caseType.typeFields.number": 1,
                    "caseType.typeFields.jurisdiction": 1,
                    "credentials": 1,
                    "actions_count": {"$size": "$actions"},
                    "notes_count": {"$size": "$notes"},
                    "participants_count": {"$size": "$participants"}
                }
            }
        ]

        cases_with_missing_data = list(legal_cases.aggregate(pipeline))

        if not cases_with_missing_data:
            logger.info("✅ No hay expedientes con datos faltantes")
            return {
                "success": True,
                "message": "No hay expedientes con datos faltantes",
                "total_cases": 0
            }

        logger.info(f"📋 Encontrados {len(cases_with_missing_data)} expedientes con datos faltantes")

        # Generar job_id único
        import uuid
        job_id = str(uuid.uuid4())

        # Agregar tarea en background
        background_tasks.add_task(
            run_scrape_missing_data_background,
            job_id,
            cases_with_missing_data
        )

        logger.info(f"✅ Tarea de actualización de datos faltantes iniciada con job_id: {job_id}")

        return {
            "success": True,
            "message": f"Actualización de {len(cases_with_missing_data)} expedientes iniciada",
            "job_id": job_id,
            "total_cases": len(cases_with_missing_data),
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error iniciando scraping de datos faltantes: {e}")
        raise HTTPException(status_code=500, detail=str(e))


async def run_scrape_missing_data_background(job_id: str, cases_list: list):
    """
    Actualiza solo notas, participantes, peritos y fiscales para casos que ya tienen acciones
    """
    try:
        logger.info(f"🔄 Ejecutando actualización de datos faltantes para job_id: {job_id}")

        # Importar parsers
        from custom_parser.parse_notes import parse_notes
        from custom_parser.parse_participants import parse_participants
        from custom_parser.parse_experts import parse_experts
        from custom_parser.parse_prosecutors import parse_prosecutors

        total_cases = len(cases_list)
        successful = 0
        failed = 0

        for idx, case_data in enumerate(cases_list, 1):
            try:
                case_id = str(case_data["_id"])
                case_number = case_data.get("caseType", {}).get("typeFields", {}).get("number", "Sin número")
                jurisdiction = case_data.get("caseType", {}).get("typeFields", {}).get("jurisdiction", "CNT")

                logger.info(f"📋 [{idx}/{total_cases}] Procesando {jurisdiction} {case_number}")

                # Obtener credenciales del caso
                credentials = case_data.get("credentials", [])
                if not credentials:
                    logger.warning(f"⚠️ Expediente {case_number} sin credenciales")
                    failed += 1
                    continue

                # Buscar la credencial en BD para obtener el password
                cred_username = credentials[0].get("username")
                credential_doc = db.credentials.find_one({"credentialType.typeFields.username": cred_username})

                if not credential_doc:
                    logger.warning(f"⚠️ Credencial {cred_username} no encontrada en BD")
                    failed += 1
                    continue

                # Decodificar password
                import base64
                password_b64 = credential_doc.get("credentialType", {}).get("typeFields", {}).get("password", "")
                try:
                    password = base64.b64decode(password_b64).decode('utf-8')
                except:
                    logger.warning(f"⚠️ No se pudo decodificar password para {cred_username}")
                    failed += 1
                    continue

                credential = {
                    "username": cred_username,
                    "password": password
                }

                # Construir expediente completo
                full_expediente = f"{jurisdiction} {case_number}"

                logger.info(f"🕷️ Scrapeando datos complementarios de {case_number}...")
                scraped_html_data = await scrape_only_notes_and_participants(full_expediente, credential)

                if not scraped_html_data:
                    raise Exception(f"Scraping falló para {full_expediente}")

                # Parsear solo los datos que faltan
                notes = []
                participants = []
                experts = []
                prosecutors = []

                if scraped_html_data.get('notes_pages'):
                    notes = parse_notes(scraped_html_data['notes_pages'])
                    logger.info(f"✅ Parseadas {len(notes)} notas")

                if scraped_html_data.get('participants_pages'):
                    participants = parse_participants(scraped_html_data['participants_pages'])
                    logger.info(f"✅ Parseados {len(participants)} participantes")

                    experts = parse_experts(scraped_html_data['participants_pages'])
                    logger.info(f"✅ Parseados {len(experts)} peritos")

                    prosecutors = parse_prosecutors(scraped_html_data['participants_pages'])
                    logger.info(f"✅ Parseados {len(prosecutors)} fiscales")

                # Guardar solo los datos complementarios
                pjn_file_oid = ObjectId(case_id)

                # Guardar notas
                if notes:
                    notes_to_insert = []
                    for note in notes:
                        existing = pjn_notes.find_one({
                            "pjnFile": pjn_file_oid,
                            "date": note.get('date'),
                            "intervener": note.get('intervener'),
                            "detail": note.get('detail')
                        })
                        if not existing:
                            note['pjnFile'] = pjn_file_oid
                            note['createdAt'] = datetime.utcnow()
                            notes_to_insert.append(note)

                    if notes_to_insert:
                        pjn_notes.insert_many(notes_to_insert)
                        logger.info(f"✅ Insertadas {len(notes_to_insert)} notas")

                # Guardar participantes
                if participants:
                    participants_to_insert = []
                    for participant in participants:
                        existing = pjn_participants.find_one({
                            "pjnFile": pjn_file_oid,
                            "name": participant.get('name'),
                            "type": participant.get('type')
                        })
                        if not existing:
                            participant['pjnFile'] = pjn_file_oid
                            participant['createdAt'] = datetime.utcnow()
                            participants_to_insert.append(participant)

                    if participants_to_insert:
                        pjn_participants.insert_many(participants_to_insert)
                        logger.info(f"✅ Insertados {len(participants_to_insert)} participantes")

                # Guardar peritos
                if experts:
                    experts_to_insert = []
                    for expert in experts:
                        existing = pjn_experts.find_one({
                            "pjnFile": pjn_file_oid,
                            "name": expert.get('name')
                        })
                        if not existing:
                            expert['pjnFile'] = pjn_file_oid
                            expert['createdAt'] = datetime.utcnow()
                            experts_to_insert.append(expert)

                    if experts_to_insert:
                        pjn_experts.insert_many(experts_to_insert)
                        logger.info(f"✅ Insertados {len(experts_to_insert)} peritos")

                # Guardar fiscales
                if prosecutors:
                    prosecutors_to_insert = []
                    for prosecutor in prosecutors:
                        existing = pjn_prosecutors.find_one({
                            "pjnFile": pjn_file_oid,
                            "name": prosecutor.get('name')
                        })
                        if not existing:
                            prosecutor['pjnFile'] = pjn_file_oid
                            prosecutor['createdAt'] = datetime.utcnow()
                            prosecutors_to_insert.append(prosecutor)

                    if prosecutors_to_insert:
                        pjn_prosecutors.insert_many(prosecutors_to_insert)
                        logger.info(f"✅ Insertados {len(prosecutors_to_insert)} fiscales")

                successful += 1
                logger.info(f"✅ [{idx}/{total_cases}] Expediente {case_number} actualizado")

            except Exception as e:
                failed += 1
                logger.error(f"❌ [{idx}/{total_cases}] Error en {case_number}: {e}")
                continue

        logger.info(f"🎉 Actualización completada para job_id {job_id}")
        logger.info(f"📊 Total: {total_cases} | Exitosos: {successful} | Fallidos: {failed}")

    except Exception as e:
        logger.error(f"❌ Error crítico en actualización de datos faltantes: {e}")
        raise


@app.post("/scrape-missing-expedientes")
async def scrape_missing_expedientes(background_tasks: BackgroundTasks):
    """
    Endpoint para procesar los 26 expedientes faltantes del último reporte
    Procesa cada expediente en secuencia con sus credenciales correspondientes
    """

    # Lista de expedientes faltantes con sus datos (jurisdicciones corregidas desde BD)
    MISSING_EXPEDIENTES = [
        {"_id": "687e51efcbe8ac016475da66", "number": "005033/2018", "username": "20397589405", "jurisdiction": "CCF"},
        {"_id": "687fb9a9cbe8ac016475e2b3", "number": "038595/1990", "username": "20173968524", "jurisdiction": "CNT"},
        {"_id": "687fb9aacbe8ac016475e326", "number": "030944/2021", "username": "20173968524", "jurisdiction": "CNT"},
        {"_id": "6893534d761c107950ae3711", "number": "054915/2020", "username": "20204100854", "jurisdiction": "CIV"},
        {"_id": "689b8d1d054d8945302e6f9d", "number": "006478/2025", "username": "20397589405", "jurisdiction": "CCF"},
        {"_id": "68c08910052974035337f42e", "number": "017584/2023", "username": "20390751223", "jurisdiction": "COM"},
    ]

    try:
        logger.info(f"🚀 Iniciando scraping de {len(MISSING_EXPEDIENTES)} expedientes faltantes")

        # Generar job_id único para tracking
        import uuid
        job_id = str(uuid.uuid4())

        # Agregar la tarea en background
        background_tasks.add_task(
            run_missing_expedientes_background,
            job_id,
            MISSING_EXPEDIENTES
        )

        logger.info(f"✅ Tarea de scraping de expedientes faltantes iniciada con job_id: {job_id}")

        return {
            "success": True,
            "message": f"Scraping de {len(MISSING_EXPEDIENTES)} expedientes faltantes iniciado en background",
            "job_id": job_id,
            "total_expedientes": len(MISSING_EXPEDIENTES),
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error iniciando scraping de expedientes faltantes: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Error iniciando scraping: {str(e)}"
        )


async def run_missing_expedientes_background(job_id: str, expedientes_list: list):
    """
    Función que ejecuta el scraping de múltiples expedientes en background
    """
    try:
        logger.info(f"🔄 Ejecutando scraping de expedientes faltantes para job_id: {job_id}")

        # SECURITY: Credenciales deben ser obtenidas desde la base de datos
        # NO hardcodear credenciales aquí. Este mapeo se usa solo para desarrollo.
        # En producción, las credenciales deben venir de la BD o variables de entorno.

        # TODO: Obtener credenciales desde la base de datos en lugar de hardcodearlas
        # Por ejemplo: credentials = get_credentials_from_db(username)

        CREDENTIALS_MAP = {}  # VACÍO - configurar según tu entorno

        # Si necesitas usar este endpoint, configura las credenciales en tu .env:
        # Formato: CREDENTIALS_JSON='{"username1": "password1", "username2": "password2"}'
        import json
        credentials_json = os.getenv("CREDENTIALS_JSON", "{}")
        try:
            CREDENTIALS_MAP = json.loads(credentials_json)
        except json.JSONDecodeError:
            logger.warning("⚠️ CREDENTIALS_JSON no está configurado o tiene formato inválido")

        # Importar parsers necesarios
        from custom_parser.parse_actions import parse_actions_with_pdfs
        from custom_parser.parse_notes import parse_notes
        from custom_parser.parse_participants import parse_participants
        from custom_parser.parse_notifications import parse_notifications
        from custom_parser.parse_experts import parse_experts
        from custom_parser.parse_prosecutors import parse_prosecutors

        total_expedientes = len(expedientes_list)
        successful = 0
        failed = 0

        for idx, expediente_data in enumerate(expedientes_list, 1):
            expediente_id = expediente_data["_id"]
            expediente_number = expediente_data["number"]
            username = expediente_data["username"]
            jurisdiction = expediente_data.get("jurisdiction", "CNT")  # Default CNT si no está especificado

            logger.info(f"📋 [{idx}/{total_expedientes}] Procesando expediente {jurisdiction} {expediente_number} (ID: {expediente_id})")

            try:
                # NO limpiar datos existentes - solo agregar nuevos con detección de duplicados
                pjn_file_oid = ObjectId(expediente_id)

                # Obtener credencial para este username
                password = CREDENTIALS_MAP.get(username)
                if not password:
                    logger.error(f"❌ No se encontró password para username {username}")
                    failed += 1
                    continue

                credential = {
                    "username": username,
                    "password": password
                }

                # Construir el expediente completo con jurisdicción
                full_expediente = f"{jurisdiction} {expediente_number}"

                # Ejecutar scraping REAL con las credenciales correspondientes
                logger.info(f"🕷️ Scrapeando expediente {expediente_number} con credencial {username}...")
                scraped_html_data = await scrape_expediente_with_credentials(full_expediente, credential)

                if not scraped_html_data or not scraped_html_data.get('actions_pages'):
                    raise Exception(f"El scraping con credencial {username} no pudo acceder al expediente {full_expediente}")

                logger.info(f"✅ Scraping HTML completado - parseando datos...")

                # Parsear los datos usando los parsers existentes
                actions = []
                notes = []
                participants = []
                notifications = []
                experts = []
                prosecutors = []

                if scraped_html_data.get('actions_pages'):
                    pdf_downloads = scraped_html_data.get('pdf_downloads', [])
                    actions = parse_actions_with_pdfs(scraped_html_data['actions_pages'], pdf_downloads)
                    logger.info(f"✅ Parseadas {len(actions)} acciones")

                if scraped_html_data.get('notes_pages'):
                    notes = parse_notes(scraped_html_data['notes_pages'])
                    logger.info(f"✅ Parseadas {len(notes)} notas")

                if scraped_html_data.get('participants_pages'):
                    participants = parse_participants(scraped_html_data['participants_pages'])
                    logger.info(f"✅ Parseados {len(participants)} participantes")

                    # Los peritos y fiscales están en las mismas páginas que los participantes
                    experts = parse_experts(scraped_html_data['participants_pages'])
                    logger.info(f"✅ Parseados {len(experts)} peritos")

                    prosecutors = parse_prosecutors(scraped_html_data['participants_pages'])
                    logger.info(f"✅ Parseados {len(prosecutors)} fiscales")

                if scraped_html_data.get('notifications_pages'):
                    notifications = parse_notifications(scraped_html_data['notifications_pages'])
                    logger.info(f"✅ Parseadas {len(notifications)} notificaciones")

                # Obtener la última acción y su PDF
                last_action = None
                last_action_pdf_url = None

                if actions:
                    # Ordenar por fecha para obtener la más reciente
                    sorted_actions = sorted(actions, key=lambda x: x.get('loadDate', datetime.min), reverse=True)
                    if sorted_actions:
                        last_action = sorted_actions[0].get('loadDate')
                        last_action_pdf_url = sorted_actions[0].get('pdfUrl')

                # Construir resultado
                result = {
                    'actions': actions,
                    'notes': notes,
                    'participants': participants,
                    'notifications': notifications,
                    'experts': experts,
                    'prosecutors': prosecutors,
                    'involvedFiles': scraped_html_data.get('involved_files', []),
                    'lastAction': last_action,
                    'lastActionPdfUrl': last_action_pdf_url
                }

                # Obtener user y workspace igual que en run_fully_imported_cases_updates
                legal_case = legal_cases.find_one({"_id": pjn_file_oid})
                if not legal_case:
                    logger.error(f"❌ No se encontró el expediente {expediente_id} en legalcases")
                    failed += 1
                    continue

                # Buscar credencial por username desde el legal case
                case_credentials = legal_case.get('credentials', [])
                logger.info(f"🔍 Credenciales encontradas en caso: {len(case_credentials)}")

                if not case_credentials:
                    logger.warning(f"⚠️ Expediente {expediente_number} no tiene credenciales asociadas")
                    failed += 1
                    continue

                # Tomar la primera credencial
                case_credential = case_credentials[0]
                cred_username = case_credential.get('username')
                cred_id = case_credential.get('id')

                logger.info(f"🔑 Procesando credencial: username={cred_username}, id={cred_id}")

                if not cred_username:
                    logger.warning(f"⚠️ Credencial del expediente {expediente_number} no tiene username")
                    failed += 1
                    continue

                # Buscar la credencial por username en la colección credentials
                credential_doc = db.credentials.find_one({"credentialType.typeFields.username": cred_username})
                logger.info(f"🔍 Credencial en BD encontrada por username: {credential_doc is not None}")

                if not credential_doc:
                    logger.warning(f"⚠️ Credencial con username {cred_username} no encontrada en BD para expediente {expediente_number}")
                    failed += 1
                    continue

                # Buscar usuario usando el array lawyers de la credencial
                lawyers_ids = credential_doc.get('lawyers', [])
                logger.info(f"👥 Lawyers encontrados en credencial: {len(lawyers_ids)}")

                if not lawyers_ids:
                    logger.warning(f"⚠️ Credencial con username {cred_username} no tiene lawyers asociados para expediente {expediente_number}")
                    failed += 1
                    continue

                # Tomar el primer lawyer
                lawyer_id = lawyers_ids[0]
                user = users.find_one({"_id": lawyer_id})
                logger.info(f"👤 Usuario encontrado por lawyer_id: {user is not None}")

                if not user:
                    logger.warning(f"⚠️ No se encontró usuario con ID {lawyer_id} para expediente {expediente_number}")
                    failed += 1
                    continue

                # Los datos scrapeados (actions, notes, participants) solo necesitan
                # referencia a pjnFile, no necesitan user_id ni workspace_id
                user_id = str(user['_id']) if user else None

                logger.info(f"💾 Guardando datos de {expediente_number} en BD...")
                logger.info(f"🔑 Usuario: {user_id}")
                await save_scraped_data(expediente_id, result, user_id, None)

                successful += 1
                logger.info(f"✅ [{idx}/{total_expedientes}] Expediente {expediente_number} completado - {len(actions)} acciones, {len(notes)} notas")

            except Exception as e:
                failed += 1
                logger.error(f"❌ [{idx}/{total_expedientes}] Error procesando expediente {expediente_number}: {e}")
                continue

        logger.info(f"🎉 Scraping completado para job_id {job_id}")
        logger.info(f"📊 Total: {total_expedientes} | Exitosos: {successful} | Fallidos: {failed}")

    except Exception as e:
        logger.error(f"❌ Error crítico en scraping background para job_id {job_id}: {e}")
        raise

async def save_scraped_data(pjn_file_id: str, scraped_data: Dict, user_id: str, workspace_id: str):
    """Guardar todos los datos del scrapping en la base de datos con detección de duplicados"""
    
    logger.info(f"💾 Guardando datos scrapeados para {pjn_file_id}")
    
    # ================================
    # 🔍 DEBUG: Información de datos recibidos
    # ================================
    logger.info("🔍 === DEBUG: Datos recibidos en save_scraped_data ===")
    logger.info(f"🔍 scraped_data keys: {list(scraped_data.keys())}")
    logger.info(f"🔍 actions count: {len(scraped_data.get('actions', []))}")
    logger.info(f"🔍 participants count: {len(scraped_data.get('participants', []))}")
    logger.info(f"🔍 experts count: {len(scraped_data.get('experts', []))}")
    logger.info(f"🔍 prosecutors count: {len(scraped_data.get('prosecutors', []))}")
    logger.info(f"🔍 notes count: {len(scraped_data.get('notes', []))}")
    logger.info(f"🔍 notifications count: {len(scraped_data.get('notifications', []))}")
    logger.info(f"🔍 pdf_downloads count: {len(scraped_data.get('pdf_downloads', []))}")
    
    # Mostrar algunos ejemplos de peritos y fiscales si existen
    if scraped_data.get('experts'):
        logger.info(f"🔍 Primer perito: {scraped_data['experts'][0]}")
    if scraped_data.get('prosecutors'):
        logger.info(f"🔍 Primer fiscal: {scraped_data['prosecutors'][0]}")
    
    # Convertir IDs a ObjectId
    try:
        pjn_file_oid = ObjectId(pjn_file_id)
        user_oid = ObjectId(user_id) if user_id else None
        workspace_oid = ObjectId(workspace_id) if workspace_id else None
    except Exception as e:
        logger.error(f"❌ Error convirtiendo IDs en save_scraped_data: {e}")
        return
    
    # 1. Insertar acciones con detección de duplicados
    if scraped_data.get('actions'):
        logger.info(f"📊 Intentando guardar {len(scraped_data['actions'])} acciones")
        actions_to_insert = []
        duplicates_skipped = 0

        for action in scraped_data['actions']:
            # Verificar si ya existe una acción con los mismos datos
            # Usamos loadDate + description + type para matching robusto
            existing_action = pjn_actions.find_one({
                "pjnFile": pjn_file_oid,
                "loadDate": action.get('loadDate'),
                "description": action.get('description'),
                "type": action.get('type')
            })

            if existing_action:
                duplicates_skipped += 1
                continue

            action_copy = action.copy()
            action_copy['pjnFile'] = pjn_file_oid
            action_copy['createdAt'] = datetime.utcnow()
            actions_to_insert.append(action_copy)

        # Insertar todas las nuevas acciones
        if actions_to_insert:
            try:
                result = pjn_actions.insert_many(actions_to_insert)
                logger.info(f"✅ Insertadas {len(result.inserted_ids)} nuevas acciones en pjnActions")
            except Exception as e:
                logger.error(f"❌ Error insertando acciones: {e}")
                raise

        if duplicates_skipped > 0:
            logger.info(f"⏭️ Omitidas {duplicates_skipped} acciones duplicadas")
    else:
        logger.warning(f"⚠️ No hay acciones para guardar")
    
    # 2. Insertar participantes (con detección de duplicados)
    if scraped_data.get('participants'):
        participants_to_insert = []
        duplicates_skipped = 0
        
        for participant in scraped_data['participants']:
            # Verificar si ya existe un participante con el mismo nombre y tipo
            existing_participant = pjn_participants.find_one({
                "pjnFile": pjn_file_oid,
                "name": participant.get('name'),
                "type": participant.get('type')
            })
            
            if existing_participant:
                duplicates_skipped += 1
                continue
            
            participant['pjnFile'] = pjn_file_oid
            participant['createdAt'] = datetime.utcnow()
            participants_to_insert.append(participant)
        
        if participants_to_insert:
            pjn_participants.insert_many(participants_to_insert)
            logger.info(f"✅ Insertados {len(participants_to_insert)} nuevos participantes")
        
        if duplicates_skipped > 0:
            logger.info(f"⏭️ Omitidos {duplicates_skipped} participantes duplicados")
    
    # 3. Insertar expertos (con detección de duplicados)
    if scraped_data.get('experts'):
        logger.info(f"👨‍🔬 Intentando guardar {len(scraped_data['experts'])} peritos")
        experts_to_insert = []
        duplicates_skipped = 0
        
        for expert in scraped_data['experts']:
            existing_expert = pjn_experts.find_one({
                "pjnFile": pjn_file_oid,
                "name": expert.get('name')
            })
            
            if existing_expert:
                duplicates_skipped += 1
                continue
            
            expert['pjnFile'] = pjn_file_oid
            expert['createdAt'] = datetime.utcnow()
            experts_to_insert.append(expert)
        
        if experts_to_insert:
            pjn_experts.insert_many(experts_to_insert)
            logger.info(f"✅ Insertados {len(experts_to_insert)} nuevos peritos")
        
        if duplicates_skipped > 0:
            logger.info(f"⏭️ Omitidos {duplicates_skipped} peritos duplicados")
    else:
        logger.info(f"ℹ️ No hay peritos para guardar")
    
    # 4. Insertar fiscales (con detección de duplicados)
    if scraped_data.get('prosecutors'):
        logger.info(f"⚖️ Intentando guardar {len(scraped_data['prosecutors'])} fiscales")
        prosecutors_to_insert = []
        duplicates_skipped = 0
        
        for prosecutor in scraped_data['prosecutors']:
            existing_prosecutor = pjn_prosecutors.find_one({
                "pjnFile": pjn_file_oid,
                "name": prosecutor.get('name')
            })
            
            if existing_prosecutor:
                duplicates_skipped += 1
                continue
            
            prosecutor['pjnFile'] = pjn_file_oid
            prosecutor['createdAt'] = datetime.utcnow()
            prosecutors_to_insert.append(prosecutor)
        
        if prosecutors_to_insert:
            pjn_prosecutors.insert_many(prosecutors_to_insert)
            logger.info(f"✅ Insertados {len(prosecutors_to_insert)} nuevos fiscales")
        
        if duplicates_skipped > 0:
            logger.info(f"⏭️ Omitidos {duplicates_skipped} fiscales duplicados")
    else:
        logger.info(f"ℹ️ No hay fiscales para guardar")
    
    # 5. Insertar notas (con detección de duplicados)
    if scraped_data.get('notes'):
        notes_to_insert = []
        duplicates_skipped = 0

        for i, note in enumerate(scraped_data['notes']):
            # Log detallado para debugging - solo las primeras 5 y últimas 5
            if i < 5 or i >= len(scraped_data['notes']) - 5:
                logger.info(f"🔍 NOTA {i+1}/714: {note}")

            existing_note = pjn_notes.find_one({
                "pjnFile": pjn_file_oid,
                "date": note.get('date'),
                "intervener": note.get('intervener'),
                "detail": note.get('detail')
            })

            if existing_note:
                if i < 5 or i >= len(scraped_data['notes']) - 5:
                    logger.warning(f"❌ DUPLICADA - NOTA {i+1}: fecha={note.get('date')}, intervener={note.get('intervener')}")
                duplicates_skipped += 1
                continue
            else:
                if i < 5 or i >= len(scraped_data['notes']) - 5:
                    logger.info(f"✅ NUEVA - NOTA {i+1}: fecha={note.get('date')}, intervener={note.get('intervener')}")
            
            note['pjnFile'] = pjn_file_oid
            note['createdAt'] = datetime.utcnow()
            notes_to_insert.append(note)
        
        if notes_to_insert:
            pjn_notes.insert_many(notes_to_insert)
            logger.info(f"✅ Insertadas {len(notes_to_insert)} nuevas notas")
        
        if duplicates_skipped > 0:
            logger.info(f"⏭️ Omitidas {duplicates_skipped} notas duplicadas")

    # 6. Insertar notificaciones (con detección de duplicados)
    if scraped_data.get('notifications'):
        notifications_to_insert = []
        duplicates_skipped = 0

        for notification in scraped_data['notifications']:
            existing_notification = pjn_notifications.find_one({
                "pjnFile": pjn_file_oid,
                "date": notification.get('date'),
                "description": notification.get('description'),
                "recipient": notification.get('recipient')
            })

            if existing_notification:
                duplicates_skipped += 1
                continue

            notification['pjnFile'] = pjn_file_oid
            notification['createdAt'] = datetime.utcnow()
            notifications_to_insert.append(notification)

        if notifications_to_insert:
            pjn_notifications.insert_many(notifications_to_insert)
            logger.info(f"✅ Insertadas {len(notifications_to_insert)} nuevas notificaciones")

        if duplicates_skipped > 0:
            logger.info(f"⏭️ Omitidas {duplicates_skipped} notificaciones duplicadas")

    # 7. CONSOLIDAR DUPLICADOS - mantener el más actualizado
    case_info = legal_cases.find_one({"_id": pjn_file_oid})
    if case_info:
        case_number = case_info.get('caseType', {}).get('typeFields', {}).get('number')
        case_workspace = case_info.get('workspace')
        is_public_search = case_info.get('caseType', {}).get('typeFields', {}).get('isPublicSearch', False)

        logger.info(f"🔍 === DEBUG CONSOLIDACIÓN DUPLICADOS ===")
        logger.info(f"🔍 case_number: {case_number}")
        logger.info(f"🔍 case_workspace: {case_workspace}")
        logger.info(f"🔍 is_public_search: {is_public_search}")
        logger.info(f"🔍 pjn_file_oid: {pjn_file_oid}")

        if case_number:
            # Construir query de búsqueda de duplicados
            duplicate_query = {
                "caseType.typeFields.number": case_number,
                "_id": {"$ne": pjn_file_oid}
            }

            # CRÍTICO: Para expedientes públicos, buscar duplicados considerando workspace
            if is_public_search and case_workspace:
                # Buscar duplicados en el mismo workspace O sin workspace (para limpiar registros huérfanos)
                duplicate_query["$or"] = [
                    {"workspace": case_workspace},
                    {"workspace": {"$exists": False}},
                    {"workspace": None}
                ]
                logger.info(f"🔍 Buscando duplicados públicos en workspace {case_workspace} o sin workspace")
            else:
                logger.info(f"🔍 Buscando duplicados globales (expediente NO público)")

            logger.info(f"🔍 Query de búsqueda de duplicados: {duplicate_query}")

            duplicate = legal_cases.find_one(duplicate_query)

            if duplicate:
                logger.info(f"🔄 DUPLICADO ENCONTRADO: {case_number}")
                logger.info(f"🔄 Duplicado ID: {duplicate['_id']}")
                logger.info(f"🔄 Duplicado workspace: {duplicate.get('workspace')}")
                logger.info(f"🔄 Duplicado isPublicSearch: {duplicate.get('caseType', {}).get('typeFields', {}).get('isPublicSearch', False)}")

                # Verificar el estado de importación del caso actual y del duplicado
                current_import_state = case_info.get('importState', 'pending')
                duplicate_import_state = duplicate.get('importState', 'pending')

                logger.info(f"🔄 Estado caso actual: {current_import_state}")
                logger.info(f"🔄 Estado duplicado: {duplicate_import_state}")

                # CRÍTICO: Mantener el caso inicial y transferir datos si hay duplicado
                if current_import_state == 'loading':
                    # El caso actual se está importando - transferir datos del duplicado si existen
                    logger.warning(f"⚠️ 🔄 TRANSFIRIENDO datos del duplicado (ID: {duplicate['_id']}) al caso actual")
                    
                    # Transferir datos útiles del duplicado al caso actual antes de eliminarlo
                    if duplicate.get('isImported'):
                        logger.info(f"📋 Duplicado tiene datos importados - transfiriendo al caso actual")
                        # Aquí se podrían transferir datos específicos si fuera necesario
                    
                    # Eliminar el duplicado y mantener el caso actual
                    legal_cases.delete_one({"_id": duplicate['_id']})
                    logger.info(f"✅ Duplicado eliminado - manteniendo caso actual {pjn_file_oid}")
                    
                elif duplicate_import_state == 'loading':
                    # El duplicado se está importando - NO hacer nada, dejar que termine
                    logger.warning(f"⚠️ ⏸️ DUPLICADO EN PROCESO - No se modificará ningún caso")
                    logger.warning(f"⚠️ Caso actual ID: {case_info['_id']}, Duplicado ID: {duplicate['_id']}")
                else:
                    # Ninguno está en loading - mantener el más reciente
                    current_date = case_info.get('updatedAt', case_info.get('createdAt', datetime.min))
                    duplicate_date = duplicate.get('updatedAt', duplicate.get('createdAt', datetime.min))

                    logger.info(f"🔄 Fecha caso actual: {current_date}")
                    logger.info(f"🔄 Fecha duplicado: {duplicate_date}")

                    if duplicate_date > current_date:
                        # El duplicado es más reciente - transferir datos y eliminar el actual
                        logger.warning(f"⚠️ 🔄 DUPLICADO MÁS RECIENTE - transfiriendo datos y eliminando caso actual")
                        legal_cases.delete_one({"_id": pjn_file_oid})  # Eliminar el caso actual
                        pjn_file_oid = duplicate['_id']  # Usar el duplicado como target
                    else:
                        # El actual es más reciente - eliminar el duplicado
                        logger.warning(f"⚠️ 🔄 CASO ACTUAL MÁS RECIENTE - eliminando duplicado")
                        legal_cases.delete_one({"_id": duplicate['_id']})  # Eliminar el duplicado
            else:
                logger.info(f"✅ No se encontraron duplicados para: {case_number}")

    # 8. Actualizar el caso legal principal (solo si no hay duplicados)
    update_fields = {
        "isImported": True,
        "importState": "success",
        "importCompleted": datetime.utcnow(),
        "caseType.typeFields.lastActionsUpdateDate": datetime.utcnow(),
        "caseType.typeFields.actionsImported": True,
        "caseType.typeFields.notesImported": True
    }
    
    # Para expedientes públicos, actualizar la carátula solo si viene en los datos scrapeados
    # Si no viene, preservar la carátula original
    if scraped_data.get('caratula_publica'):
        update_fields["caseType.typeFields.cover"] = scraped_data['caratula_publica']
        logger.info(f"🔍 Actualizando carátula de expediente público: {scraped_data['caratula_publica']}")
    else:
        # Para expedientes públicos, preservar la carátula original
        current_case = legal_cases.find_one({"_id": pjn_file_oid})
        if current_case and current_case.get('caseType', {}).get('typeFields', {}).get('isPublicSearch'):
            original_cover = current_case.get('caseType', {}).get('typeFields', {}).get('cover')
            if original_cover:
                logger.info(f"🔍 Preservando carátula original de expediente público: {original_cover}")
                # No agregar cover a update_fields para preservar el original
    
    if scraped_data.get('involvedFiles'):
        update_fields["caseType.typeFields.involvedFiles"] = scraped_data['involvedFiles']
    
    if scraped_data.get('lastAction'):
        update_fields["caseType.typeFields.lastAction"] = scraped_data['lastAction']
    
    if scraped_data.get('lastActionPdfUrl'):
        update_fields["caseType.typeFields.lastActionPdfUrl"] = scraped_data['lastActionPdfUrl']
    
    legal_cases.update_one(
        {"_id": pjn_file_oid},
        {"$set": update_fields}
    )
    
    # 8. Actualizar workspace (solo si existe)
    if workspace_oid:
        # Para expedientes públicos, mantener en publicCases además de importedCases
        update_operation = {
            "$pull": {"pendingCases": pjn_file_oid},
            "$addToSet": {"importedCases": pjn_file_oid}
        }

        # Verificar si es un expediente público
        if case_info and case_info.get('caseType', {}).get('typeFields', {}).get('isPublicSearch', False):
            update_operation["$addToSet"]["publicCases"] = pjn_file_oid
            logger.info(f"📋 Manteniendo caso público en publicCases del workspace")

        workspaces.update_one(
            {"_id": workspace_oid},
            update_operation
        )
    
    # 9. Crear assignment (solo si hay usuario y workspace)
    assignee_ids = []
    if user_id and workspace_id:
        assignee_ids = await create_assignment(pjn_file_id, user_id, workspace_id)
    
    # Agregar assignees a los datos devueltos
    scraped_data['assignees'] = assignee_ids
    
    logger.info(f"✅ Guardado completo para {pjn_file_id} con detección de duplicados")

async def create_assignment(legal_case_id: str, user_id: str, workspace_id: str):
    """Crear assignment como hace Node.js"""
    
    logger.info(f"👥 Creando assignment para {legal_case_id}")
    
    # Convertir IDs a ObjectId
    try:
        legal_case_oid = ObjectId(legal_case_id)
        user_oid = ObjectId(user_id)
        workspace_oid = ObjectId(workspace_id)
    except Exception as e:
        logger.error(f"❌ Error convirtiendo IDs en create_assignment: {e}")
        return [user_id]
    
    # Buscar el caso legal
    legal_case = legal_cases.find_one({"_id": legal_case_oid})
    if not legal_case:
        logger.warning(f"⚠️ Caso legal no encontrado: {legal_case_id}")
        return [user_id]
    
    # Obtener credential IDs del caso
    credential_ids = []
    credentials = legal_case.get('credentials', [])
    for cred in credentials:
        if isinstance(cred, dict) and 'id' in cred:
            credential_ids.append(cred['id'])
        elif isinstance(cred, str):
            credential_ids.append(cred)
    
    # Buscar usuarios relacionados con las credenciales del caso
    assignee_ids = [user_id]  # El usuario que importó
    
    if credential_ids:
        related_users = users.find({
            "workspace": workspace_oid,
            "credentials": {"$in": credential_ids}
        })
        
        for user_doc in related_users:
            assignee_ids.append(str(user_doc['_id']))
    
    # Remover duplicados
    assignee_ids = list(set(assignee_ids))
    
    # Crear o actualizar assignment
    assignments.update_one(
        {"legalCase": legal_case_oid, "workspace": workspace_oid},
        {
            "$set": {
                "legalCase": legal_case_oid,
                "workspace": workspace_oid,
                "assignees": [ObjectId(aid) for aid in assignee_ids],
                "createdAt": datetime.utcnow(),
                "updatedAt": datetime.utcnow()
            }
        },
        upsert=True
    )
    
    logger.info(f"✅ Assignment creado con {len(assignee_ids)} assignees")
    return assignee_ids

async def scrape_pjn_file_safe(legal_case: Dict, user: Dict, workspace: Dict, skip_notifications: bool = False) -> Dict:
    """
    Versión segura de scrape_pjn_file que usa save_scraped_data_safe
    MISMO comportamiento que scrape_pjn_file pero sin crear duplicados

    Args:
        skip_notifications: Si es True, no recolecta páginas de notificaciones
    """
    try:
        case_id = str(legal_case.get('_id', 'Unknown'))
        logger.info(f"🔍 Iniciando scraping para expediente: {case_id}")

        scraped_data = await scrape_pjn_file(legal_case, user, workspace, skip_notifications=skip_notifications)
        
        return scraped_data

    except Exception as e:
        logger.error(f"❌ Error en scraping seguro: {e}")
        raise

async def update_scraped_data_only(pjn_file_id: str, scraped_data: Dict):
    """
    Actualiza SOLO los datos scrapeados sin tocar el legalCase principal
    """
    logger.info(f"💾 Actualizando datos scrapeados para {pjn_file_id} (sin duplicar caso)")
    
    try:
        pjn_file_oid = ObjectId(pjn_file_id)
    except Exception as e:
        logger.error(f"❌ Error convirtiendo ID: {e}")
        return
    
    # 1. Actualizar acciones (con detección de duplicados)
    if scraped_data.get('actions'):
        actions_to_insert = []
        for action in scraped_data['actions']:
            existing_action = pjn_actions.find_one({
                "pjnFile": pjn_file_oid,
                "loadDate": action.get('loadDate'),
                "description": action.get('description')
            })
            
            if not existing_action:
                action['pjnFile'] = pjn_file_oid
                action['createdAt'] = datetime.utcnow()
                actions_to_insert.append(action)
        
        if actions_to_insert:
            pjn_actions.insert_many(actions_to_insert)
            logger.info(f"✅ {len(actions_to_insert)} nuevas acciones agregadas")
    
    # 2. Actualizar notas (con detección de duplicados)
    if scraped_data.get('notes'):
        notes_to_insert = []
        for note in scraped_data['notes']:
            existing_note = pjn_notes.find_one({
                "pjnFile": pjn_file_oid,
                "date": note.get('date'),
                "content": note.get('content')
            })
            
            if not existing_note:
                note['pjnFile'] = pjn_file_oid
                note['createdAt'] = datetime.utcnow()
                notes_to_insert.append(note)
        
        if notes_to_insert:
            pjn_notes.insert_many(notes_to_insert)
            logger.info(f"✅ {len(notes_to_insert)} nuevas notas agregadas")
    
    # 3. Actualizar solo campos específicos del legalCase (NO crear nuevo)
    update_fields = {
        "caseType.typeFields.lastActionsUpdateDate": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    }
    
    if scraped_data.get('lastAction'):
        update_fields["caseType.typeFields.lastAction"] = scraped_data['lastAction']
    
    if scraped_data.get('lastActionPdfUrl'):
        update_fields["caseType.typeFields.lastActionPdfUrl"] = scraped_data['lastActionPdfUrl']
    
    legal_cases.update_one(
        {"_id": pjn_file_oid},
        {"$set": update_fields}
    )
    
    logger.info(f"✅ Datos actualizados para {pjn_file_id} sin crear duplicados")

async def scrape_pjn_file(legal_case: Dict, user: Dict, workspace: Dict, skip_notifications: bool = False) -> Dict:
    """Función principal de scraping que integra la lógica existente

    Args:
        skip_notifications: Si es True, no recolecta páginas de notificaciones
    """
    
    try:
        # Convertir ObjectId a string para logging
        case_id = str(legal_case.get('_id', 'Unknown'))
        logger.info(f"🔍 Iniciando scraping para expediente: {case_id}")
        
        # Extraer información del expediente
        case_info = legal_case.get('caseType', {}).get('typeFields', {})
        expediente_number = case_info.get('number', '')
        jurisdiction = case_info.get('jurisdiction', '')
        
        if not expediente_number:
            raise Exception("Número de expediente no encontrado en el caso legal")
        
        # Construir el expediente completo con jurisdicción si está disponible
        if jurisdiction:
            full_expediente = f"{jurisdiction} {expediente_number}"
            logger.info(f"🔍 Expediente completo con jurisdicción: {full_expediente}")
        else:
            full_expediente = expediente_number
            logger.info(f"🔍 Expediente sin jurisdicción: {full_expediente}")
        
        # También conservar el número solo para comparación alternativa
        expediente_number_only = expediente_number

        # Importar parsers necesarios
        from custom_parser.parse_actions import parse_actions, parse_actions_with_pdfs
        from custom_parser.parse_notes import parse_notes
        from custom_parser.parse_participants import parse_participants
        from custom_parser.parse_notifications import parse_notifications
        from custom_parser.parse_experts import parse_experts
        from custom_parser.parse_prosecutors import parse_prosecutors
        
        # Realizar el scraping usando las credenciales del usuario/workspace
        # Intentar primero las credenciales del legal case (más completas)
        legal_case_credentials = legal_case.get('credentials', [])
        logger.info(f"🔐 Legal case credentials found: {type(legal_case_credentials)} = {legal_case_credentials}")
        
        user_credentials = user.get('credentials', [])
        logger.info(f"🔐 User credentials found: {type(user_credentials)} = {user_credentials}")
        
        workspace_credentials = workspace.get('credentials', [])
        logger.info(f"🔐 Workspace credentials found: {type(workspace_credentials)} = {workspace_credentials}")
        
        # Priorizar credenciales del legal case
        if legal_case_credentials:
            selected_credentials = legal_case_credentials
        # Probar con cada credencial hasta encontrar una que funcione
        scraped_html_data = None
        last_error = None
        
        logger.info(f"🔄 Intentando scraping con {len(selected_credentials)} credenciales disponibles...")
        
        for i, credential_item in enumerate(selected_credentials):
            try:
                logger.info(f"🔐 Intento {i+1}/{len(selected_credentials)} - Procesando credencial...")
                
                # Procesar credencial (misma lógica que antes)
                if isinstance(credential_item, ObjectId):
                    credential_id = str(credential_item)
                elif isinstance(credential_item, str):
                    credential_id = credential_item
                elif isinstance(credential_item, dict):
                    if 'id' in credential_item and 'username' in credential_item and 'password' not in credential_item:
                        # Formato del legal case
                        username = credential_item.get('username')
                        cred_id = credential_item.get('id')
                        if isinstance(cred_id, ObjectId):
                            cred_id = str(cred_id)
                        
                        logger.info(f"🔐 Probando credencial: {username}")
                        
                        # Buscar credencial en BD
                        credential_oid = ObjectId(cred_id)
                        credential_doc = db.credentials.find_one({"_id": credential_oid})
                        
                        if not credential_doc:
                            logger.warning(f"⚠️ Credencial {cred_id} no encontrada en BD - saltando")
                            continue
                        
                        credential_type = credential_doc.get('credentialType', {})
                        type_fields = credential_type.get('typeFields', {})
                        
                        password = type_fields.get('password')
                        active = type_fields.get('active', True)
                        
                        if not username or not password:
                            logger.warning(f"⚠️ Credencial incompleta - saltando")
                            continue
                        
                        if not active:
                            logger.warning(f"⚠️ Credencial {username} marcada como inactiva - pero intentando...")
                        
                        # Decodificar password
                        try:
                            import base64
                            decoded_password = base64.b64decode(password).decode('utf-8')
                            password = decoded_password
                        except:
                            pass
                        
                        credential_data = {
                            "username": username,
                            "password": password
                        }
                        
                        # Intentar scraping con esta credencial
                        logger.info(f"🚀 Intentando scraping con credencial: {username}")
                        scraped_html_data = await scrape_expediente_with_credentials(full_expediente, credential_data)
                        
                        if scraped_html_data and scraped_html_data.get('actions_pages'):
                            logger.info(f"✅ ¡Scraping exitoso con credencial {username}!")
                            break
                        else:
                            logger.warning(f"⚠️ Scraping con {username} no devolvió datos - probando siguiente credencial")
                            
                    elif (credential_item.get('username') or credential_item.get('email')) and credential_item.get('password'):
                        # Credencial directa con username/password
                        username = credential_item.get('username') or credential_item.get('email')
                        logger.info(f"🔐 Probando credencial directa: {username}")
                        scraped_html_data = await scrape_expediente_with_credentials(full_expediente, credential_item)
                        
                        if scraped_html_data and scraped_html_data.get('actions_pages'):
                            logger.info(f"✅ ¡Scraping exitoso con credencial directa {username}!")
                            break
                    else:
                        logger.warning(f"⚠️ Formato de credencial no reconocido - saltando")
                        continue
                else:
                    # ID de credencial para buscar en BD
                    try:
                        credential_oid = ObjectId(credential_item if isinstance(credential_item, str) else str(credential_item))
                        credential_doc = db.credentials.find_one({"_id": credential_oid})
                        
                        if not credential_doc:
                            logger.warning(f"⚠️ Credencial {credential_oid} no encontrada en BD - saltando")
                            continue
                        
                        credential_type = credential_doc.get('credentialType', {})
                        type_fields = credential_type.get('typeFields', {})
                        
                        username = type_fields.get('username')
                        password = type_fields.get('password')
                        active = type_fields.get('active', True)
                        
                        if not username or not password:
                            logger.warning(f"⚠️ Credencial {credential_oid} incompleta - saltando")
                            continue
                        
                        if not active:
                            logger.warning(f"⚠️ Credencial {username} marcada como inactiva - pero intentando...")
                        
                        # Decodificar password
                        try:
                            import base64
                            decoded_password = base64.b64decode(password).decode('utf-8')
                            password = decoded_password
                        except:
                            pass
                        
                        credential_data = {
                            "username": username,
                            "password": password
                        }
                        
                        logger.info(f"🚀 Intentando scraping con credencial de BD: {username}")
                        scraped_html_data = await scrape_expediente_with_credentials(full_expediente, credential_data)
                        
                        if scraped_html_data and scraped_html_data.get('actions_pages'):
                            logger.info(f"✅ ¡Scraping exitoso con credencial {username}!")
                            break
                        else:
                            logger.warning(f"⚠️ Scraping con {username} no devolvió datos - probando siguiente credencial")
                            
                    except Exception as e:
                        logger.warning(f"⚠️ Error procesando credencial {credential_item}: {e}")
                        continue
                        
            except Exception as e:
                logger.warning(f"⚠️ Error con credencial {i+1}: {e}")
                last_error = e
                continue
        
        # Verificar si alguna credencial funcionó
        if not scraped_html_data or not scraped_html_data.get('actions_pages'):
            error_msg = f"Ninguna de las {len(selected_credentials)} credenciales pudo acceder al expediente {full_expediente}"
            if last_error:
                error_msg += f". Último error: {last_error}"
            raise Exception(error_msg)
        
        logger.info(f"✅ Scraping completado exitosamente con una de las credenciales")

        # Parsear los datos usando los parsers existentes
        actions = []
        notes = []
        participants = []
        notifications = []
        experts = []
        prosecutors = []
        
        if scraped_html_data.get('actions_pages'):
            # Pasar los PDFs descargados al parser
            pdf_downloads = scraped_html_data.get('pdf_downloads', [])
            actions = parse_actions_with_pdfs(scraped_html_data['actions_pages'], pdf_downloads)
            logger.info(f"✅ Parseadas {len(actions)} acciones")
        
        
        notes = parse_notes(scraped_html_data['notes_pages'])
        logger.info(f"✅ Parseadas {len(notes)} notas")

        if scraped_html_data.get('participants_pages'):
            participants = parse_participants(scraped_html_data['participants_pages'])
            logger.info(f"✅ Parseados {len(participants)} participantes")

            # Los peritos y fiscales están en las mismas páginas que los participantes
            experts = parse_experts(scraped_html_data['participants_pages'])
            logger.info(f"✅ Parseados {len(experts)} peritos")

            prosecutors = parse_prosecutors(scraped_html_data['participants_pages'])
            logger.info(f"✅ Parseados {len(prosecutors)} fiscales")



        # Obtener la última acción y su PDF
        last_action = None
        last_action_pdf_url = None
        
        if actions:
            # Ordenar por fecha para obtener la más reciente
            sorted_actions = sorted(actions, key=lambda x: x.get('loadDate', datetime.min), reverse=True)
            if sorted_actions:
                last_action = sorted_actions[0].get('loadDate')
                last_action_pdf_url = sorted_actions[0].get('pdfUrl')
        
        return {
            "actions": actions,
            "notes": notes,
            "participants": participants,
            "notifications": notifications,
            "experts": experts,
            "prosecutors": prosecutors,
            "involvedFiles": scraped_html_data.get('involved_files', []),
            "lastAction": last_action,
            "lastActionPdfUrl": last_action_pdf_url,
            "assignees": []  # Se calculará en create_assignment
        }
        
    except Exception as e:
        logger.error(f"❌ Error en scraping: {e}")
        raise




async def scrape_pjn_file_with_all_mocked_data(legal_case: Dict, user: Dict, workspace: Dict) -> Dict:
    """Función simplificada de scraping con credencial mock para búsqueda"""

    try:
        expediente_number = "026108/2023"
        jurisdiction = "CNT"

        logger.info(f"🔍 Mock scraping para expediente: {jurisdiction} {expediente_number}")

        # Credencial mock para testing - REEMPLAZAR con credenciales reales desde .env
        mock_credential = {
            "username": os.getenv("PJN_USERNAME", "MOCK_USERNAME"),
            "password": os.getenv("PJN_PASSWORD", "MOCK_PASSWORD")
        }

        logger.info(f"🔐 Usando credencial mock: {mock_credential['username']}")

        # Ejecutar scraping real con la credencial mock
        full_expediente = f"{jurisdiction} {expediente_number}"

        logger.info(f"🚀 Ejecutando scraping REAL con credencial: {mock_credential['username']}")

        # Importar parsers necesarios
        from custom_parser.parse_actions import parse_actions, parse_actions_with_pdfs
        from custom_parser.parse_notes import parse_notes
        from custom_parser.parse_participants import parse_participants
        from custom_parser.parse_notifications import parse_notifications
        from custom_parser.parse_experts import parse_experts
        from custom_parser.parse_prosecutors import parse_prosecutors

        # Realizar scraping real usando la credencial mock
        scraped_html_data = await scrape_expediente_with_credentials(full_expediente, mock_credential)

        if not scraped_html_data or not scraped_html_data.get('actions_pages'):
            raise Exception(f"El scraping con credencial {mock_credential['username']} no pudo acceder al expediente {full_expediente}")

        logger.info(f"✅ Scraping completado exitosamente con credencial mock")

        # Parsear los datos usando los parsers existentes
        actions = []
        notes = []
        participants = []
        notifications = []
        experts = []
        prosecutors = []

        if scraped_html_data.get('actions_pages'):
            # Pasar los PDFs descargados al parser
            pdf_downloads = scraped_html_data.get('pdf_downloads', [])
            actions = parse_actions_with_pdfs(scraped_html_data['actions_pages'], pdf_downloads)
            logger.info(f"✅ Parseadas {len(actions)} acciones")

        if scraped_html_data.get('notes_pages'):
            notes = parse_notes(scraped_html_data['notes_pages'])
            logger.info(f"✅ Parseadas {len(notes)} notas")

        if scraped_html_data.get('participants_pages'):
            participants = parse_participants(scraped_html_data['participants_pages'])
            logger.info(f"✅ Parseados {len(participants)} participantes")

            # Los peritos y fiscales están en las mismas páginas que los participantes
            experts = parse_experts(scraped_html_data['participants_pages'])
            logger.info(f"✅ Parseados {len(experts)} peritos")

            prosecutors = parse_prosecutors(scraped_html_data['participants_pages'])
            logger.info(f"✅ Parseados {len(prosecutors)} fiscales")

        # Obtener la última acción y su PDF
        last_action = None
        last_action_pdf_url = None

        if actions:
            # Ordenar por fecha para obtener la más reciente
            from datetime import datetime
            sorted_actions = sorted(actions, key=lambda x: x.get('loadDate', datetime.min), reverse=True)
            if sorted_actions:
                last_action = sorted_actions[0].get('loadDate')
                last_action_pdf_url = sorted_actions[0].get('pdfUrl')

        return {
            "actions": actions,
            "notes": notes,
            "participants": participants,
            "notifications": notifications,
            "experts": experts,
            "prosecutors": prosecutors,
            "involvedFiles": scraped_html_data.get('involved_files', []),
            "lastAction": last_action,
            "lastActionPdfUrl": last_action_pdf_url,
            "assignees": []
        }
        
    except Exception as e:
        logger.error(f"❌ Error en scraping: {e}")
        raise
    
async def scrape_only_notes_and_participants(expediente_number: str, credentials: Dict) -> Dict:
    """
    Scrapea SOLO notas y participantes de un expediente (sin actuaciones/PDFs)
    Función ligera para actualizar datos complementarios sin descargar PDFs
    """
    logger.info(f"📝 Scraping SOLO notas/participantes de {expediente_number}")

    try:
        username = credentials.get('username')
        password = credentials.get('password')

        if not username or not password:
            raise Exception("Credenciales incompletas")

        expediente_parts = parse_expediente_number(expediente_number)
        if not expediente_parts:
            raise Exception(f"Formato de expediente inválido: {expediente_number}")

        collected_data = {
            "notes_pages": [],
            "participants_pages": []
        }

        async with async_playwright() as p:
            browser_config = get_full_browser_config()
            # browser_config['headless'] = False  # Removido: usar configuración de docker_config
            browser = await p.chromium.launch(**browser_config)
            context = await browser.new_context()
            page = await context.new_page()

            async def handle_dialog(dialog):
                await dialog.accept()
            page.on("dialog", handle_dialog)

            try:
                # Login
                logger.info("🔑 Realizando login...")
                await page.goto(LOGIN_URL)
                await page.fill('input[name="username"]', username)
                await page.fill('input[name="password"]', password)
                await page.click('input[type="submit"]')

                try:
                    await page.wait_for_url("**/portalpjn.pjn.gov.ar/**", timeout=15000)
                    await page.wait_for_load_state("networkidle", timeout=10000)
                    logger.info(f"✅ Login exitoso")
                except Exception as e:
                    logger.error(f"❌ Login falló: {e}")
                    raise Exception(f"Login falló para usuario {username}")

                # Navegar a página de consulta
                logger.info("🔍 Navegando a página de consulta...")
                await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam", wait_until="networkidle", timeout=20000)

                # Buscar expediente usando el formulario interno
                logger.info(f"🔎 Buscando expediente {expediente_number}...")

                # Abrir panel de búsqueda
                logger.info("🔽 Buscando botón Personalizar Resultados...")
                personalizar_btn = await page.query_selector('a[href="#collapseOne"]')
                if not personalizar_btn:
                    raise Exception("Botón 'Personalizar Resultados' no encontrado")

                logger.info("🔽 Haciendo click en Personalizar Resultados...")
                await personalizar_btn.click()
                await page.wait_for_selector('#collapseOne', timeout=10000)
                await page.wait_for_timeout(2000)

                # Llenar formulario de búsqueda
                logger.info("📝 Llenando formulario...")

                if expediente_parts.get('jurisdiccion_codigo'):
                    logger.info(f"🏛️ Seleccionando jurisdicción: {expediente_parts['jurisdiccion_codigo']}")
                    await page.select_option('select[id="j_idt83:consultaExpediente:camara"]', expediente_parts['jurisdiccion_codigo'])
                    logger.info(f"   ✅ Jurisdicción seleccionada: {expediente_parts['jurisdiccion_codigo']}")

                if expediente_parts.get('numero'):
                    logger.info(f"🔢 Ingresando número: {expediente_parts['numero']}")
                    # Selector dinámico que busca por el patrón del name en lugar de ID fijo
                    await page.fill('input[name*="consultaExpediente"][name$=":numero"]', expediente_parts['numero'])
                    logger.info(f"   ✅ Número ingresado: {expediente_parts['numero']}")

                if expediente_parts.get('anio'):
                    logger.info(f"📅 Ingresando año: {expediente_parts['anio']}")
                    # Selector dinámico que busca por el patrón del name en lugar de ID fijo
                    await page.fill('input[name*="consultaExpediente"][name$=":anio"]', expediente_parts['anio'])
                    logger.info(f"   ✅ Año ingresado: {expediente_parts['anio']}")

                # Hacer clic en Consultar
                logger.info("🔍 Buscando botón Consultar...")
                consultar_btn = await page.query_selector('input[id="j_idt83:consultaExpediente:consultaFiltroSearchButtonSAU"]')
                if not consultar_btn:
                    raise Exception("Botón 'Consultar' no encontrado")

                logger.info("🔍 Haciendo click en Consultar...")
                await consultar_btn.click()

                logger.info("⏳ Esperando resultados de búsqueda...")
                await page.wait_for_selector('table[id$="dataTable"]', timeout=30000)
                await page.wait_for_timeout(3000)

                # Verificar que se encontró el expediente en los resultados
                logger.info("🔍 Verificando resultados de búsqueda...")
                rows = await page.query_selector_all('table[id$="dataTable"] tbody tr')

                target_row = None
                for row in rows:
                    expediente_cell = await row.query_selector("td")
                    if expediente_cell:
                        expediente_text = await expediente_cell.inner_text()
                        expediente_text = expediente_text.strip()

                        # Buscar el expediente que coincida
                        if expediente_parts['numero'] in expediente_text and expediente_parts['anio'] in expediente_text:
                            target_row = row
                            logger.info(f"✅ Expediente encontrado: {expediente_text}")
                            break

                if not target_row:
                    raise Exception(f"Expediente {expediente_number} no encontrado en los resultados de búsqueda")

                # Hacer clic en el botón de detalle
                logger.info("👁️ Abriendo detalles del expediente...")
                eye_link = await target_row.query_selector('a.btn.btn-default.btn-sm.no-margin')
                if not eye_link:
                    raise Exception("Botón de detalle no encontrado")

                await eye_link.click()
                await page.wait_for_selector("td[id$='actuaciones:header:active']", timeout=10000)

                # Recolectar páginas de notas
                logger.info("📄 Recolectando páginas de notas...")
                try:
                    max_notes_pages = 50

                    # Intentar buscar tabla de notas con timeout más corto
                    notas_encontradas = False
                    try:
                        await page.wait_for_selector("table[id$='notas-table']", timeout=8000)
                        html_content = await page.content()
                        collected_data["notes_pages"].append(html_content)
                        logger.info("✅ Tabla de notas encontrada")
                        notas_encontradas = True
                    except:
                        logger.warning("⚠️ No se encontró tabla de notas - continuando sin notas")

                    # Solo recolectar páginas adicionales si se encontraron notas
                    if notas_encontradas:
                        pages_collected = 1
                        while pages_collected < max_notes_pages:
                            try:
                                next_notas_span = await page.wait_for_selector('ul.pagination a > span[title="Siguiente"]', timeout=5000)
                                if not next_notas_span:
                                    break
                                await next_notas_span.click()
                                await page.wait_for_selector("table[id$='notas-table']", timeout=8000)
                                await page.wait_for_timeout(1000)

                                html_content = await page.content()
                                collected_data["notes_pages"].append(html_content)
                                pages_collected += 1
                                logger.info(f"  📄 Página de notas {pages_collected} recolectada")
                            except:
                                logger.info("  ➡️ No hay más páginas de notas")
                                break

                        logger.info(f"✅ Recolectadas {pages_collected} páginas de notas")
                except Exception as e:
                    logger.warning(f"⚠️ Error recolectando notas: {e}")

                # Recolectar páginas de participantes
                logger.info("📄 Recolectando páginas de participantes...")
                try:
                    await close_any_modal_async(page)
                    if await wait_for_overlay_to_disappear_async(page, timeout=8000):
                        intervinientes_tab = await page.query_selector('td[id$="j_idt270:header:inactive"] span.rf-tab-lbl')
                        if intervinientes_tab:
                            await intervinientes_tab.click()
                            await page.wait_for_timeout(1500)

                        try:
                            await page.wait_for_selector("table[id$='participantsTable']", timeout=8000)
                            html_content = await page.content()
                            collected_data["participants_pages"].append(html_content)
                            logger.info(f"✅ Recolectadas {len(collected_data['participants_pages'])} páginas de participantes")
                        except:
                            logger.warning("⚠️ No se encontró tabla de participantes - continuando sin participantes")
                    else:
                        logger.warning("⚠️ No se pudo acceder a participantes debido a overlay persistente")
                except Exception as e:
                    logger.warning(f"⚠️ Error recolectando participantes: {e}")

                logger.info(f"✅ Scraping completado: {len(collected_data['notes_pages'])} páginas de notas, {len(collected_data['participants_pages'])} páginas de participantes")

            finally:
                await browser.close()

        return collected_data

    except Exception as e:
        logger.error(f"❌ Error en scraping ligero: {e}")
        raise


async def scrape_expediente_with_credentials(expediente_number: str, credentials: Dict, skip_actions: bool = False) -> Dict:
    """
    Ejecuta el scraping de un expediente específico usando credenciales dadas
    Usa el buscador interno del PJN en lugar de búsqueda paginada

    Args:
        expediente_number: Número del expediente (ej: "CCF 005033/2018")
        credentials: Dict con username y password
        skip_actions: Si True, NO descarga actuaciones/PDFs (solo notas y participantes)
    """
    
    logger.info(f"🔐 Scraping expediente {expediente_number} con credenciales usando buscador interno")
    
    # Mostrar modo de testing activo
    if TESTING_MODE:
        logger.info(f"🧪 MODO TESTING ACTIVO - Límites: Actuaciones={MAX_PAGES_TESTING['actions']}, Notificaciones={MAX_PAGES_TESTING['notifications']}, Notas={MAX_PAGES_TESTING['notes']}")
    else:
        logger.info("🏭 MODO PRODUCCIÓN - Sin límites de páginas")
    
    try:
        # Extraer credenciales
        username = credentials.get('username') or credentials.get('email')
        password = credentials.get('password')
        
        if not username or not password:
            raise Exception("Credenciales incompletas")
        
        # Parsear el número de expediente para extraer componentes
        expediente_parts = parse_expediente_number(expediente_number)
        if not expediente_parts:
            raise Exception(f"Formato de expediente inválido: {expediente_number}")
        
        # Estructura para recolectar datos
        collected_data = {
            "actions_pages": [],
            "notes_pages": [],
            "participants_pages": [],
            "notifications_pages": [],
            "involved_files": []
        }
        
        async with async_playwright() as p:
            # Usar configuración específica para Docker
            browser_config = get_full_browser_config()
            # browser_config['headless'] = False  # Removido: usar configuración de docker_config
            browser = await p.chromium.launch(**browser_config)
            context = await browser.new_context()
            page = await context.new_page()

            # Configurar manejador para diálogos JavaScript
            async def handle_dialog(dialog):
                logger.info(f"🔔 Diálogo detectado: {dialog.type} - {dialog.message}")
                await dialog.accept()

            page.on("dialog", handle_dialog)

            try:
                # 1. Login
                logger.info("🔑 Realizando login...")
                await page.goto(LOGIN_URL)
                await page.fill('input[name="username"]', username)
                await page.fill('input[name="password"]', password)
                await page.click('input[type="submit"]')

                # Esperar y verificar login exitoso
                try:
                    await page.wait_for_url("**/portalpjn.pjn.gov.ar/**", timeout=15000)
                    # Esperar a que termine cualquier navegación adicional
                    await page.wait_for_load_state("networkidle", timeout=10000)
                    current_url_after_login = page.url
                    logger.info(f"✅ Login exitoso - URL: {current_url_after_login}")
                except Exception as e:
                    logger.error(f"❌ Login falló o redirigió a lugar inesperado: {e}")
                    await page.screenshot(path="debug_login_failed.png")
                    raise Exception(f"Login falló para usuario {username}")

                # Screenshot inicial para debugging
                await page.screenshot(path="debug_01_after_login.png")
                logger.info("📸 Screenshot tomado: debug_01_after_login.png")

                # 2. Navegar a la página de consulta
                logger.info("🔍 Navegando a página de consulta...")
                try:
                    response = await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam", wait_until="networkidle", timeout=20000)
                    logger.info(f"📡 Respuesta de navegación: status={response.status if response else 'None'}")

                    # Verificar si fue redirigido de vuelta al login
                    if "login" in page.url.lower():
                        logger.error("❌ Redirigido al login - Sesión no válida")
                        await page.screenshot(path="debug_redirected_to_login.png")
                        raise Exception(f"Sesión no válida para usuario {username} - redirigido al login")

                    await page.wait_for_selector("table", timeout=10000)
                except Exception as e:
                    logger.error(f"❌ Error navegando a consultaListaRelacionados: {e}")
                    await page.screenshot(path="debug_consulta_error.png")
                    raise
                
                # Screenshot después de iniciar sesión para debugging
                await page.screenshot(path="debug_02_consulta_page.png")
                logger.info("📸 Screenshot tomado: debug_02_consulta_page.png")
                
                # 3. Usar el buscador interno para filtrar el expediente específico
                logger.info(f"🔎 Usando buscador interno para expediente {expediente_number}...")
                
                # Verificar que estamos en la página correcta
                current_url = page.url
                logger.info(f"🌐 URL actual: {current_url}")
                
                # Abrir el panel de personalizar resultados
                logger.info("🔽 Buscando botón Personalizar Resultados...")
                
                # Intentar múltiples selectores para el botón
                personalizar_btn = None
                button_selectors = [
                    'a.btn.background-gradient-blue.btn-filter[href="#collapseOne"]',
                    'a[href="#collapseOne"]',
                    'a[data-toggle="collapse"][href="#collapseOne"]',
                    'a.btn-filter[href="#collapseOne"]'
                ]
                
                for selector in button_selectors:
                    personalizar_btn = await page.query_selector(selector)
                    if personalizar_btn:
                        logger.info(f"✅ Botón encontrado con selector: {selector}")
                        break
                    else:
                        logger.info(f"❌ Selector no funcionó: {selector}")
                
                if not personalizar_btn:
                    # Si no encontramos el botón, hacer screenshot para debug
                    # await page.screenshot(path="debug_no_button.png")
                    logger.error("❌ Botón 'Personalizar Resultados' no encontrado en ningún selector")
                    raise Exception("Botón 'Personalizar Resultados' no encontrado")
                
                logger.info("🔽 Haciendo click en Personalizar Resultados...")
                await personalizar_btn.click()
                
                # Esperar a que se abra el panel
                logger.info("⏳ Esperando que se abra el panel...")
                try:
                    await page.wait_for_selector('#collapseOne.panel-collapse', timeout=10000)
                    await page.wait_for_timeout(2000)
                except Exception as e:
                    logger.warning(f"⚠️ Panel no se abrió como esperado: {e}")
                    # Intentar selector alternativo
                    await page.wait_for_selector('#collapseOne', timeout=5000)
                    await page.wait_for_timeout(2000)
                
                logger.info("✅ Panel abierto, verificando formulario...")
                
                # Verificar que el formulario está visible
                form_visible = await page.is_visible('form[id="j_idt83:consultaExpediente"]')
                logger.info(f"📋 Formulario visible: {form_visible}")
                
                if not form_visible:
                    # await page.screenshot(path="debug_form_not_visible.png")
                    raise Exception("Formulario de búsqueda no está visible")
                
                # Llenar el formulario de búsqueda
                logger.info("📝 Llenando formulario...")
                
                if expediente_parts.get('jurisdiccion_codigo'):
                    logger.info(f"🏛️ Seleccionando jurisdicción: {expediente_parts['jurisdiccion_codigo']}")
                    try:
                        # Primero, listar las opciones disponibles
                        options = await page.eval_on_selector('select[id="j_idt83:consultaExpediente:camara"]',
                            '''(select) => Array.from(select.options).map(opt => ({value: opt.value, text: opt.text}))''')
                        logger.info(f"📋 Opciones de jurisdicción disponibles: {options}")

                        # Verificar si la jurisdicción existe
                        available_values = [opt['value'] for opt in options if opt['value']]
                        if expediente_parts['jurisdiccion_codigo'] not in available_values:
                            logger.error(f"❌ Jurisdicción {expediente_parts['jurisdiccion_codigo']} NO disponible para este usuario")
                            logger.error(f"   Disponibles: {available_values}")
                            await page.screenshot(path="debug_jurisdiccion_no_disponible.png")
                            raise Exception(f"Jurisdicción {expediente_parts['jurisdiccion_codigo']} no disponible para usuario {username}")

                        await page.select_option('select[id="j_idt83:consultaExpediente:camara"]', expediente_parts['jurisdiccion_codigo'])
                        logger.info(f"   ✅ Jurisdicción seleccionada: {expediente_parts['jurisdiccion_codigo']}")
                    except Exception as e:
                        logger.error(f"   ❌ Error seleccionando jurisdicción: {e}")
                        await page.screenshot(path="debug_error_jurisdiccion.png")
                        raise
                
                if expediente_parts.get('numero'):
                    logger.info(f"🔢 Ingresando número: {expediente_parts['numero']}")
                    try:
                        # Selector dinámico que busca por el patrón del name en lugar de ID fijo
                        await page.fill('input[name*="consultaExpediente"][name$=":numero"]', expediente_parts['numero'])
                        logger.info(f"   ✅ Número ingresado: {expediente_parts['numero']}")
                    except Exception as e:
                        logger.warning(f"   ⚠️ Error ingresando número: {e}")

                if expediente_parts.get('anio'):
                    logger.info(f"📅 Ingresando año: {expediente_parts['anio']}")
                    try:
                        # Selector dinámico que busca por el patrón del name en lugar de ID fijo
                        await page.fill('input[name*="consultaExpediente"][name$=":anio"]', expediente_parts['anio'])
                        logger.info(f"   ✅ Año ingresado: {expediente_parts['anio']}")
                    except Exception as e:
                        logger.warning(f"   ⚠️ Error ingresando año: {e}")
                
                # Hacer la búsqueda
                logger.info("🔍 Buscando botón Consultar...")
                consultar_btn = await page.query_selector('input[id="j_idt83:consultaExpediente:consultaFiltroSearchButtonSAU"]')
                if not consultar_btn:
                    # await page.screenshot(path="debug_no_consultar_button.png")
                    raise Exception("Botón 'Consultar' no encontrado")
                
                logger.info("🔍 Haciendo click en Consultar...")
                await consultar_btn.click()
                
                # Esperar a que se procese la búsqueda y aparezcan los resultados
                logger.info("⏳ Esperando resultados de búsqueda...")
                await page.wait_for_selector('table[id$="dataTable"]', timeout=30000)
                await page.wait_for_timeout(3000)  # Dar tiempo adicional para que carguen los resultados
                
                # Screenshot después de realizar la búsqueda para debugging
                # await page.screenshot(path="debug_03_search_results.png")
                logger.info("📸 Debug screenshots disabled for production")
                
                # 4. Verificar que se encontró el expediente en los resultados
                logger.info("🔍 Verificando resultados de búsqueda...")
                rows = await page.query_selector_all('table[id$="dataTable"] tbody tr')
                
                target_row = None
                for row in rows:
                    expediente_cell = await row.query_selector("td")
                    if expediente_cell:
                        expediente_text = await expediente_cell.inner_text()
                        expediente_text = expediente_text.strip()
                        
                        if is_matching_expediente(expediente_text, expediente_number):
                            target_row = row
                            logger.info(f"✅ Expediente encontrado: {expediente_text}")
                            break
                
                if not target_row:
                    raise Exception(f"Expediente {expediente_number} no encontrado en los resultados de búsqueda")
                
                # 5. Hacer clic en el botón de detalle
                logger.info("👁️ Abriendo detalles del expediente...")
                eye_link = await target_row.query_selector('a.btn.btn-default.btn-sm.no-margin')
                if not eye_link:
                    raise Exception("Botón de detalle no encontrado")
                
                await eye_link.click()
                await page.wait_for_selector("td[id$='actuaciones:header:active']", timeout=10000)
                
                # Screenshot después de abrir detalles del expediente para debugging
                # await page.screenshot(path="debug_04_case_details.png")
                logger.info("📸 Debug screenshots disabled for production")
                
                # A partir de aquí, el resto del código permanece igual para recolectar actuaciones, notas, etc.
                # Pero primero verificar si estamos en la página correcta de detalles

                # 5. Recolectar páginas de actuaciones con paginación completa Y descargar PDFs
                logger.info("📄 Recolectando actuaciones...")
                
                # Aplicar límites de testing si está habilitado
                if TESTING_MODE:
                    max_pages = MAX_PAGES_TESTING["actions"]
                    logger.info(f"🧪 MODO TESTING: Limitando a {max_pages} páginas de actuaciones")
                else:
                    max_pages = 200  # Aumentado para casos con muchas actuaciones
                
                # Obtener la última actuación ya guardada para este expediente
                last_scraped_action = await get_last_scraped_action_date(expediente_number)
                if last_scraped_action:
                    last_scraped_date = last_scraped_action.get('loadDate')
                    logger.info(f"📅 Última actuación scrapeada: {last_scraped_date.strftime('%d/%m/%Y') if last_scraped_date else 'N/A'}")
                    logger.info("🧠 Usando scraping inteligente - se detendrá al encontrar actuaciones ya procesadas")
                else:
                    last_scraped_date = None
                    logger.info("🆕 Primera vez scrapeando este expediente - procesando todas las actuaciones")
                
                page_count = 0
                pdf_downloads = []  # Para almacenar PDFs descargados
                found_existing_action = False
                
                while page_count < max_pages and not found_existing_action:
                    try:
                        # Esperar a que cargue la tabla - usar selectores más genéricos para consulta pública
                        table_found = False
                        possible_selectors = [
                            "table[id$='action-table']",  # Selector original
                            "table",  # Selector genérico
                            ".table",  # Clase CSS
                            "[class*='table']"  # Cualquier elemento con 'table' en la clase
                        ]
                        
                        for selector in possible_selectors:
                            try:
                                await page.wait_for_selector(selector, timeout=3000)
                                table_found = True
                                logger.info(f"✅ Tabla encontrada con selector: {selector}")
                                break
                            except:
                                continue
                        
                        if not table_found:
                            logger.warning("⚠️ No se encontró tabla de actuaciones, intentando continuar...")
                            # Tomar screenshot para debugging
                            # await page.screenshot(path=f"debug_no_table_page_{page_count}.png")
                            break
                        
                        # Descargar PDFs de esta página SIEMPRE (incluye actuaciones nuevas y existentes)
                        await download_pdfs_from_current_page(page, pdf_downloads)

                        # Si tenemos fecha de última actuación, verificar si ya llegamos a actuaciones procesadas
                        if last_scraped_action:
                            found_existing_action = await check_for_existing_actions_on_page(page, last_scraped_action)
                            if found_existing_action:
                                logger.info("⏹️ Encontradas actuaciones ya procesadas en esta página - continuando para filtrado posterior")

                        # Obtener HTML de la página actual (siempre, para filtrado posterior)
                        html_content = await page.content()
                        collected_data["actions_pages"].append(html_content)
                        page_count += 1

                        logger.info(f"  📄 Página de actuaciones {page_count} recolectada")

                        # Si encontramos actuaciones existentes, detener inmediatamente
                        if found_existing_action:
                            logger.info("✅ Deteniendo scraping - llegamos a actuaciones ya procesadas")
                            break
                        
                        # Buscar botón "siguiente" con retry
                        pagination_success = False
                        for retry_attempt in range(3):  # 3 intentos máximo
                            try:
                                logger.info(f"🔄 Buscando página siguiente (intento {retry_attempt + 1}/3)...")
                                next_act_span = await page.wait_for_selector('ul.pagination a > span[title="Siguiente"]', timeout=15000)
                                if not next_act_span:
                                    logger.info("  ➡️ No hay más páginas de actuaciones")
                                    break

                                next_act_link = await next_act_span.evaluate_handle('el => el.parentElement')
                                if not next_act_link:
                                    logger.info("  ➡️ Botón siguiente no encontrado - fin de actuaciones")
                                    break

                                await next_act_link.click()
                                await page.wait_for_timeout(3000)
                                pagination_success = True
                                logger.info(f"✅ Paginación exitosa (intento {retry_attempt + 1})")
                                break

                            except Exception as e:
                                logger.warning(f"⚠️ Error en paginación intento {retry_attempt + 1}: {e}")

                                if retry_attempt < 2:  # No es el último intento
                                    logger.info("🔄 Reintentando en 3 segundos...")
                                    await page.wait_for_timeout(3000)

                                    # Intentar selectores alternativos en lugar de refresh
                                    if retry_attempt == 1:
                                        logger.info("🔍 Intentando selectores alternativos...")
                                        try:
                                            # Probar diferentes selectores para paginación
                                            alternative_selectors = [
                                                'a[onclick*="next"]',
                                                'a[title="Siguiente"]',
                                                '.pagination a:contains(">")',
                                                'input[value="Siguiente"]'
                                            ]
                                            for alt_selector in alternative_selectors:
                                                try:
                                                    alt_button = await page.query_selector(alt_selector)
                                                    if alt_button:
                                                        logger.info(f"✅ Encontrado selector alternativo: {alt_selector}")
                                                        await alt_button.click()
                                                        await page.wait_for_timeout(3000)
                                                        pagination_success = True
                                                        break
                                                except:
                                                    continue

                                            if pagination_success:
                                                logger.info("✅ Selector alternativo funcionó - continuando")
                                                break  # Salir del bucle de retry
                                        except:
                                            logger.warning("⚠️ Selectores alternativos fallaron")
                                else:
                                    logger.warning("❌ Todos los reintentos fallaron")

                        if not pagination_success and retry_attempt >= 2:
                            # Si todos los retries fallaron, verificar si es realmente la última página
                            logger.warning(f"❌ Paginación falló después de 3 intentos en página {page_count + 1}")

                            # Verificar si existe botón "Anterior" para determinar si estamos al final
                            try:
                                prev_button = await page.query_selector('ul.pagination a > span[title="Anterior"]')
                                if prev_button:
                                    logger.info("✅ Botón 'Anterior' encontrado - probablemente llegamos al final de las páginas")
                                    logger.info("🏁 Finalizando scraping: se alcanzó la última página")
                                    break
                                else:
                                    logger.info("⚠️ No se encontró botón 'Anterior' - posiblemente problema de sesión")
                            except:
                                logger.info("⚠️ Error verificando botón anterior - asumiendo problema de sesión")

                            # Si llegamos aquí, es probable que sea problema de sesión, no fin de páginas
                            logger.info("🔄 REINICIO DE SESIÓN: Cerrando navegadores y creando sesión limpia...")

                            try:
                                # Cerrar navegador actual y hacer reinicio limpio
                                await browser.close()

                                # Matar procesos para sesión completamente nueva
                                import subprocess
                                subprocess.run(["pkill", "-f", "chromium"], capture_output=True)
                                subprocess.run(["pkill", "-f", "playwright"], capture_output=True)

                                # Esperar un poco
                                await asyncio.sleep(5)
                                logger.info("🗝️ Procesos cerrados, reanudando desde este punto...")

                                # En lugar de navegar hasta la página específica, terminar este scraping
                                # El sistema incremental se encargará de obtener las páginas faltantes
                                logger.info("💡 Terminando scraping actual - sistema incremental completará las páginas faltantes")
                                logger.info(f"📊 Progreso actual: {page_count + 1} páginas procesadas exitosamente")
                                break

                            except Exception as restart_error:
                                logger.error(f"❌ Error en reinicio de sesión: {restart_error}")
                                logger.info("💔 Terminando scraping por fallo en reinicio")
                                break

                        if not pagination_success and retry_attempt < 2:
                            continue  # Continuar con el siguiente retry
                        elif pagination_success:
                            # Éxito en paginación o re-login, continuar scraping
                            pass
                        else:
                            # Falló todo, incluyendo re-login
                            logger.info("  ✅ Fin del paginado de actuaciones (error persistente)")
                            break
                        
                    except Exception as e:
                        logger.warning(f"  ⚠️ Error en página {page_count + 1}: {e}")
                        break

                if found_existing_action:
                    logger.info(f"🧠 Scraping inteligente completado: {len(collected_data['actions_pages'])} páginas (detenido al encontrar actuaciones existentes)")
                else:
                    logger.info(f"✅ Recolectadas {len(collected_data['actions_pages'])} páginas de actuaciones (todas las páginas procesadas)")
                
                logger.info(f"📎 Descargados {len(pdf_downloads)} PDFs de actuaciones normales")

                # Almacenar PDFs para procesamiento posterior
                collected_data["pdf_downloads"] = pdf_downloads

#                 # 6.5. Intentar hacer click en "Ver históricas" DESPUÉS de scrapear actuaciones normales
#                 logger.info("📜 Intentando acceder a actuaciones históricas...")
#                 historicas_clicked = await click_ver_historicas_button(page)
#                 
#                 if historicas_clicked:
#                     logger.info("✅ Click en 'Ver históricas' exitoso - verificando contenido...")
#                     await page.wait_for_timeout(2000)  # Esperar que cargue la página
#                 else:
#                     logger.info("ℹ️ No se pudo hacer click en 'Ver históricas' - continuando sin históricas")
# 
#                 # 6.6. Scrapear actuaciones HISTÓRICAS si se clickeó "Ver históricas"
#                 logger.info("📜 Verificando si hay actuaciones históricas disponibles...")
#                 try:
#                     # Verificar si existe el mensaje "no posee actuaciones historicas"
#                     no_historicas_msg = await page.query_selector("div.alert:has-text('no posee actuaciones historicas')")
#                     if no_historicas_msg:
#                         logger.info("ℹ️ El expediente no posee actuaciones históricas - continuando sin históricas")
#                         # Continuar sin scrapear históricas
#                     else:
#                         # Verificar si estamos en la vista de históricas con tabla
#                         historical_table = await page.query_selector("table[id='expediente:action-historic-table']")
#                         if historical_table:
#                             logger.info("✅ Vista de históricas detectada - iniciando scraping de históricas")
# 
#                             # Aplicar límites de testing si está habilitado
#                             if TESTING_MODE:
#                                 max_pages_historicas = MAX_PAGES_TESTING["actions"]
#                                 logger.info(f"🧪 MODO TESTING: Limitando a {max_pages_historicas} páginas de históricas")
#                             else:
#                                 max_pages_historicas = 200
# 
#                             historical_pages = await scrape_actuaciones_historicas(
#                                 page,
#                                 collected_data,
#                                 collected_data["pdf_downloads"],
#                                 max_pages=max_pages_historicas
#                             )
# 
#                             logger.info(f"✅ Scraping de históricas completado: {historical_pages} páginas adicionales")
#                             logger.info(f"📎 Total PDFs (normales + históricas): {len(collected_data['pdf_downloads'])}")
#                             
#                             # Hacer click en "Ver actuales" para volver a la página normal
#                             logger.info("🔄 Regresando a actuaciones normales...")
#                             await click_ver_actuales_button(page)
#                         else:
#                             logger.info("ℹ️ No hay vista de históricas - solo se scrapearon actuaciones normales")
#                 except Exception as e:
#                     logger.warning(f"⚠️ Error al verificar/scrapear históricas: {e}")
#                     logger.info("ℹ️ Continuando con el resto del scraping...")
#                     
#                     # Intentar volver a actuales en caso de error
#                     try:
#                         await click_ver_actuales_button(page)
#                     except:
#                         pass  # Si falla, continuamos

                # 7. Recolectar páginas de notificaciones
                # TODO: Por ahora saltamos siempre las notificaciones ya que el parser retorna 0
                logger.info("⏭️ Saltando recolección de notificaciones (parser no funciona correctamente)")
                # if not skip_notifications:
                #     try:
                #         if await activate_notifications_filter_async(page):
#                            # Aplicar límites de testing si está habilitado
#                            if TESTING_MODE:
#                                max_pages_notif = MAX_PAGES_TESTING["notifications"]
#                                logger.info(f"🧪 MODO TESTING: Limitando a {max_pages_notif} páginas de notificaciones")
#                            else:
#                                max_pages_notif = 150  # Aumentado para casos con muchas notificaciones
#
#                            page_count = 0
#
#                            while page_count < max_pages_notif:
#                                logger.info(f"  📄 Página de notificaciones {page_count + 1}")
#
#                                try:
#                                    await page.wait_for_selector("table[id$='action-table']", timeout=8000)
#                                    html_content = await page.content()
#                                    collected_data["notifications_pages"].append(html_content)
#                                except Exception as e:
#                                    logger.warning(f"❌ Error recolectando página de notificaciones: {e}")
#                                    break
#
#                                # Buscar siguiente página con retry system
#                                notif_pagination_success = False
#                                for notif_retry_attempt in range(3):  # 3 intentos máximo
#                                    try:
#                                        logger.info(f"🔄 Buscando página siguiente de notificaciones (intento {notif_retry_attempt + 1}/3)...")
#                                        next_notif_span = await page.wait_for_selector('ul.pagination a > span[title="Siguiente"]', timeout=15000)
#                                        if not next_notif_span:
#                                            logger.info("✅ No hay más páginas de notificaciones")
#                                            return  # Salir del bucle while
#
#                                        next_notif_link = await next_notif_span.evaluate_handle('el => el.parentElement')
#                                        if not next_notif_link:
#                                            logger.info("✅ Botón siguiente no encontrado - fin de notificaciones")
#                                            return  # Salir del bucle while
#
#                                        await next_notif_link.click()
#                                        await page.wait_for_timeout(3000)
#                                        notif_pagination_success = True
#                                        page_count += 1
#                                        logger.info(f"✅ Paginación de notificaciones exitosa (intento {notif_retry_attempt + 1})")
#                                        break
#
#                                    except Exception as e:
#                                        logger.warning(f"⚠️ Error en paginación de notificaciones intento {notif_retry_attempt + 1}: {e}")
#
#                                        if notif_retry_attempt < 2:  # No es el último intento
#                                            logger.info("🔄 Reintentando en 3 segundos...")
#                                            await page.wait_for_timeout(3000)
#
#                                            # Intentar selectores alternativos en el segundo intento
#                                            if notif_retry_attempt == 1:
#                                                logger.info("🔍 Intentando selectores alternativos para notificaciones...")
#                                                try:
#                                                alternative_selectors = [
#                                                    'a[onclick*="next"]',
#                                                    'a[title="Siguiente"]',
#                                                    '.pagination a:contains(">")',
#                                                    'input[value="Siguiente"]'
#                                                ]
#                                                for alt_selector in alternative_selectors:
#                                                    try:
#                                                        alt_button = await page.query_selector(alt_selector)
#                                                        if alt_button:
#                                                            logger.info(f"✅ Encontrado selector alternativo para notificaciones: {alt_selector}")
#                                                            await alt_button.click()
#                                                            await page.wait_for_timeout(3000)
#                                                            notif_pagination_success = True
#                                                            page_count += 1
#                                                            break
#                                                    except:
#                                                        continue
#
#                                                if notif_pagination_success:
#                                                    logger.info("✅ Selector alternativo funcionó - continuando con notificaciones")
#                                                    break
#                                            except:
#                                                logger.warning("⚠️ Selectores alternativos fallaron para notificaciones")
#                                    else:
#                                        logger.warning("❌ Todos los reintentos de notificaciones fallaron")
#
#                            if not notif_pagination_success and notif_retry_attempt >= 2:
#                                # Verificar si es fin natural o problema de sesión
#                                logger.warning(f"❌ Paginación de notificaciones falló después de 3 intentos en página {page_count + 1}")
#
#                                try:
#                                    prev_button = await page.query_selector('ul.pagination a > span[title="Anterior"]')
#                                    if prev_button:
#                                        logger.info("✅ Botón 'Anterior' encontrado en notificaciones - fin natural")
#                                        logger.info("🏁 Finalizando notificaciones: se alcanzó la última página")
#                                        break
#                                    else:
#                                        logger.info("⚠️ Problema de sesión detectado en notificaciones - terminando sección")
#                                        logger.info("💡 Sistema incremental completará las notificaciones faltantes")
#                                        break
#                                except:
#                                    logger.info("⚠️ Error verificando estado de sesión en notificaciones - terminando sección")
#                                    break
#
#                            if not notif_pagination_success:
#                                break  # Salir del bucle while si falló todo
#                        
#                        logger.info(f"✅ Recolectadas {len(collected_data['notifications_pages'])} páginas de notificaciones")
#                        await restore_all_filters_async(page)
#                    else:
#                        logger.warning("⚠️ No se pudo activar el filtro de notificaciones")
#                        
#                except Exception as e:
#                    logger.warning(f"⚠️ Error recolectando notificaciones: {e}")

                # 8. Recolectar páginas de notas
                logger.info("📄 Recolectando páginas de notas...")
                try:
                    # Aplicar límites SOLO en modo testing
                    max_pages_notes = None  # Sin límite en producción
                    if TESTING_MODE:
                        max_pages_notes = MAX_PAGES_TESTING["notes"]
                        logger.info(f"🧪 MODO TESTING: Limitando a {max_pages_notes} páginas de notas")
                    else:
                        logger.info("🏭 MODO PRODUCCIÓN: Sin límite de páginas - se traerán todas las notas")

                    # Obtener la última nota ya guardada para este expediente
                    last_scraped_note = await get_last_scraped_note(expediente_number)
                    if last_scraped_note:
                        last_scraped_note_date = last_scraped_note.get('date')
                        logger.info(f"📅 Última nota scrapeada: {last_scraped_note_date.strftime('%d/%m/%Y') if last_scraped_note_date else 'N/A'}")
                        logger.info("🧠 Usando scraping inteligente - se detendrá al encontrar notas ya procesadas")
                    else:
                        logger.info("🆕 Primera vez scrapeando notas de este expediente - procesando todas")

                    # Intentar buscar tabla de notas con timeout más corto
                    notas_encontradas = False
                    found_existing_note = False
                    try:
                        await page.wait_for_selector("table[id$='notas-table']", timeout=8000)

                        # Verificar si la primera página ya tiene notas procesadas
                        if last_scraped_note:
                            found_existing_note = await check_for_existing_notes_on_page(page, last_scraped_note)
                            if found_existing_note:
                                logger.info("⏹️ Encontradas notas ya procesadas en primera página - continuando con scraping parcial")

                        html_content = await page.content()
                        collected_data["notes_pages"].append(html_content)
                        logger.info("✅ Tabla de notas encontrada")
                        notas_encontradas = True
                    except:
                        logger.warning("⚠️ No se encontró tabla de notas - continuando sin notas")
                        # Continuar con el resto del scraping aunque no haya notas

                    # Solo recolectar páginas adicionales si se encontraron notas Y no encontramos notas existentes
                    if notas_encontradas and not found_existing_note:
                        # Recolectar páginas adicionales de notas con retry system
                        pages_collected = 1  # Ya recolectamos la primera página
                        successful_notas_selector = "primary"  # Empezar con selector principal
                        while max_pages_notes is None or pages_collected < max_pages_notes:
                            # Buscar siguiente página con selector exitoso recordado
                            notas_pagination_success = False
                            notas_retry_attempt = 0
                            max_retry_attempts = 3

                            while not notas_pagination_success and notas_retry_attempt < max_retry_attempts:
                                # Intentar con el selector que ya funcionó antes primero
                                if successful_notas_selector == "primary" and not notas_pagination_success:
                                    try:
                                        next_notas_span = await page.wait_for_selector('ul.pagination a > span[title="Siguiente"]', timeout=15000)
                                        await next_notas_span.click()
                                        await page.wait_for_selector("table[id$='notas-table']", timeout=8000)

                                        # Verificar si encontramos notas ya procesadas
                                        if last_scraped_note:
                                            found_existing_note = await check_for_existing_notes_on_page(page, last_scraped_note)
                                            if found_existing_note:
                                                logger.info("⏹️ Encontradas notas ya procesadas en esta página")

                                        html_content = await page.content()
                                        collected_data["notes_pages"].append(html_content)
                                        pages_collected += 1
                                        notas_pagination_success = True

                                        # Log con o sin límite según el modo
                                        if TESTING_MODE:
                                            logger.info(f"  📄 Página de notas {pages_collected}/{max_pages_notes} recolectada")
                                        else:
                                            logger.info(f"  📄 Página de notas {pages_collected} recolectada")

                                        # Si encontramos notas existentes, detener después de guardar la página
                                        if found_existing_note:
                                            logger.info("✅ Deteniendo paginación de notas - llegamos a notas ya procesadas")
                                            break  # Salir del while de retry

                                    except Exception as e:
                                        logger.warning(f"⚠️ Selector principal falló para notas: {e}")

                                # Si el selector principal falló, intentar con el alternativo
                                if not notas_pagination_success and (successful_notas_selector == "alternative" or successful_notas_selector == "primary"):
                                    try:
                                        logger.info("🔄 Usando selector alternativo para notas...")
                                        active_page_notas = await page.query_selector('div[id$="j_idt256:j_idt258"] ul.pagination li.active')
                                        if active_page_notas:
                                            active_span_notas = await active_page_notas.query_selector('span')
                                            if active_span_notas:
                                                active_number_text_notas = await active_span_notas.inner_text()
                                                active_number_notas = int(active_number_text_notas)
                                                next_page_notas = await page.query_selector(f'div[id$="j_idt256:j_idt258"] ul.pagination li:nth-child({active_number_notas + 1}) a')
                                                if next_page_notas:
                                                    await next_page_notas.click()
                                                    await page.wait_for_timeout(1500)
                                                    await page.wait_for_selector("table[id$='notas-table']", timeout=5000)
                                                    html_content = await page.content()
                                                    collected_data["notes_pages"].append(html_content)
                                                    pages_collected += 1
                                                    notas_pagination_success = True
                                                    successful_notas_selector = "alternative"  # Recordar que este funcionó

                                                    # Log con o sin límite según el modo
                                                    if TESTING_MODE:
                                                        logger.info(f"  📄 Página de notas {pages_collected}/{max_pages_notes} recolectada (selector alternativo)")
                                                    else:
                                                        logger.info(f"  📄 Página de notas {pages_collected} recolectada (selector alternativo)")
                                    except Exception as alt_e:
                                        logger.warning(f"⚠️ Selector alternativo también falló para notas: {alt_e}")

                                # Si ambos selectores fallaron, intentar detección de sesión
                                if not notas_pagination_success:
                                    notas_retry_attempt += 1
                                    if notas_retry_attempt == 2:  # En el tercer intento, verificar si hay sesión válida
                                        try:
                                            # Verificar si podemos encontrar el botón "Anterior"
                                            anterior_btn_notas = await page.query_selector('ul.pagination a > span[title="Anterior"]')
                                            if anterior_btn_notas:
                                                logger.info("🔄 Se puede navegar hacia atrás, probablemente se llegó al final de páginas de notas")
                                                break
                                            else:
                                                logger.warning("⚠️ No se encontró botón 'Anterior' para notas - posible pérdida de sesión")
                                                logger.info("🔄 Reintentando login para continuar con notas...")
                                                # Re-login
                                                await page.goto(LOGIN_URL)
                                                await page.fill('input[name="username"]', username)
                                                await page.fill('input[name="password"]', password)
                                                await page.click('input[type="submit"]')
                                                await page.wait_for_url("**/portalpjn.pjn.gov.ar/**", timeout=15000)

                                                # Re-navegar al expediente
                                                await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
                                                await page.wait_for_selector("table", timeout=10000)

                                                # Buscar expediente específico
                                                search_query = f"{expediente_parts['codigo']}/{expediente_parts['year']}"
                                                search_input = await page.wait_for_selector('input[placeholder="Buscar expediente..."]', timeout=10000)
                                                await search_input.fill(search_query)
                                                await page.wait_for_timeout(2000)

                                                # Click en el expediente encontrado
                                                expediente_row = await page.wait_for_selector(f'td:has-text("{search_query}")', timeout=10000)
                                                expediente_link = await expediente_row.query_selector('xpath=../td/a')
                                                await expediente_link.click()
                                                await page.wait_for_selector('a[href="#notas"]', timeout=10000)

                                                # Navegar a notas después del login
                                                await page.click('a[href="#notas"]')
                                                await page.wait_for_selector("table[id$='notas-table']", timeout=8000)
                                                continue
                                        except Exception as session_e:
                                            logger.error(f"❌ Error verificando sesión para notas: {session_e}")
                                            break

                            if not notas_pagination_success:
                                logger.warning("⚠️ Se agotaron los intentos para obtener siguiente página de notas")
                                break

                            # Si encontramos notas existentes, salir del loop principal
                            if found_existing_note:
                                logger.info("🧠 Scraping inteligente completado para notas: detenido al encontrar notas ya procesadas")
                                break

                    logger.info(f"✅ Recolectadas {len(collected_data['notes_pages'])} páginas de notas")
                except Exception as e:
                    logger.warning(f"⚠️ Error recolectando notas: {e}")

                # 9. Recolectar páginas de participantes
                logger.info("📄 Recolectando páginas de participantes...")
                try:
                    await close_any_modal_async(page)
                    if await wait_for_overlay_to_disappear_async(page, timeout=8000):
                        intervinientes_tab = await page.query_selector('td[id$="j_idt270:header:inactive"] span.rf-tab-lbl')
                        if intervinientes_tab:
                            await intervinientes_tab.click()
                            await page.wait_for_timeout(1500)

                        try:
                            await page.wait_for_selector("table[id$='participantsTable']", timeout=8000)
                            html_content = await page.content()
                            collected_data["participants_pages"].append(html_content)
                            logger.info(f"✅ Recolectadas {len(collected_data['participants_pages'])} páginas de participantes")
                        except:
                            logger.warning("⚠️ No se encontró tabla de participantes - continuando sin participantes")
                    else:
                        logger.warning("⚠️ No se pudo acceder a participantes debido a overlay persistente")
                except Exception as e:
                    logger.warning(f"⚠️ Error recolectando participantes: {e}")

                # USAR EXACTAMENTE LA MISMA LÓGICA QUE EXPEDIENTES PÚBLICOS
                logger.info("📜 === USANDO LÓGICA DE HISTÓRICAS DE EXPEDIENTES PÚBLICOS ===")
                
                # CRÍTICO: Volver a pestaña Actuaciones antes de buscar históricas
                logger.info("🔄 Volviendo a pestaña 'Actuaciones' antes de buscar históricas...")
                try:
                    actuaciones_selectors = [
                        'td[id$="actuaciones:header:inactive"] span.rf-tab-lbl',
                        'span.rf-tab-lbl:has-text("Actuaciones")',
                        'td:has(span:has-text("Actuaciones"))',
                        'a:has-text("Actuaciones"), span:has-text("Actuaciones")'
                    ]

                    actuaciones_clicked = False
                    for selector in actuaciones_selectors:
                        try:
                            actuaciones_tab = await page.query_selector(selector)
                            if actuaciones_tab:
                                await actuaciones_tab.click()
                                await page.wait_for_timeout(2000)
                                logger.info("✅ Vuelta a pestaña 'Actuaciones' exitosa")
                                actuaciones_clicked = True
                                break
                        except Exception as e:
                            logger.debug(f"Selector actuaciones {selector} falló: {e}")
                            continue
                    
                    if not actuaciones_clicked:
                        logger.warning("⚠️ No se pudo volver a pestaña Actuaciones")
                        
                except Exception as e:
                    logger.warning(f"⚠️ Error volviendo a Actuaciones: {e}")
                
                try:
                    logger.info("📜 Intentando acceder a actuaciones históricas...")
                    historicas_clicked = await click_ver_historicas_button(page)
                    
                    if historicas_clicked:
                        logger.info("✅ Click en 'Ver históricas' exitoso - verificando contenido...")
                        await page.wait_for_timeout(2000)
                        
                        # Verificar si hay históricas usando la misma lógica que públicos
                        no_historicas_msg = await page.query_selector("div.alert:has-text('no posee actuaciones historicas')")
                        if no_historicas_msg:
                            logger.info("ℹ️ El expediente no posee actuaciones históricas")
                        else:
                            historical_table = await page.query_selector("table[id='expediente:action-historic-table']")
                            if historical_table:
                                logger.info("✅ Vista de históricas detectada - usando función de públicos")
                                
                                # Usar EXACTAMENTE la misma función que expedientes públicos
                                max_pages_historicas = 200 if not TESTING_MODE else MAX_PAGES_TESTING["actions"]
                                
                                historical_pages = await scrape_actuaciones_historicas(
                                    page,
                                    collected_data,
                                    collected_data["pdf_downloads"],
                                    max_pages=max_pages_historicas
                                )

                                logger.info(f"✅ Scraping de históricas completado: {historical_pages} páginas adicionales")
                                logger.info(f"📎 Total PDFs (normales + históricas): {len(collected_data['pdf_downloads'])}")
                                
                                # Volver a actuales usando la misma función que públicos
                                logger.info("🔄 Regresando a actuaciones normales...")
                                await click_ver_actuales_button(page)
                            else:
                                logger.info("ℹ️ No hay vista de históricas")
                    else:
                        logger.info("ℹ️ No se encontró botón 'Ver históricas'")
                        
                except Exception as e:
                    logger.warning(f"⚠️ Error al scrapear históricas: {e}")
                    logger.info("ℹ️ Continuando sin históricas...")
                    # Intentar volver a actuales en caso de error
                    try:
                        await click_ver_actuales_button(page)
                    except:
                        pass

                # CRÍTICO: Asegurar que este log aparezca siempre
                logger.info("🔍 DEBUG: Punto final antes del log de completado")

                logger.info(f"✅ Scraping completado usando buscador interno: {len(collected_data['actions_pages'])} páginas de actuaciones, {len(collected_data['notes_pages'])} páginas de notas, {len(collected_data['participants_pages'])} páginas de participantes, {len(collected_data['notifications_pages'])} páginas de notificaciones")
                
            finally:
                await browser.close()
        
        return collected_data
        
    except Exception as e:
        logger.error(f"❌ Error en scraping específico: {e}")
        raise Exception(f"Error en scraping del expediente {expediente_number}: {str(e)}")

def parse_expediente_number(expediente_number: str) -> dict:
    """
    Parsea el número de expediente para extraer sus componentes
    Formatos esperados:
    - "CNT 046618/2009"
    - "046618/2009"  
    - "7 046618/2009" (código numérico de jurisdicción)
    - "CNT 025479/2020/1" (con sufijo adicional)
    """
    try:
        parts = {}
        expediente_clean = expediente_number.strip()
        
        # Mapeo de códigos de jurisdicción textual a numérico
        jurisdiction_mapping = {
            "CSJ": "0", "CIV": "1", "CAF": "2", "CCF": "3", "CNE": "4",
            "CSS": "5", "CPE": "6", "CNT": "7", "CFP": "8", "CCC": "9",
            "COM": "10", "CPF": "11", "CPN": "12", "FBB": "13", "FCR": "14",
            "FCB": "15", "FCT": "16", "FGR": "17", "FLP": "18", "FMP": "19",
            "FMZ": "20", "FPO": "21", "FPA": "22", "FRE": "23", "FSA": "24",
            "FRO": "25", "FSM": "26", "FTU": "27"
        }
        
        # Si tiene prefijo de jurisdicción textual (ej: "CNT 046618/2009")
        if ' ' in expediente_clean and any(expediente_clean.startswith(j + ' ') for j in jurisdiction_mapping.keys()):
            jurisdiction_text, number_year = expediente_clean.split(' ', 1)
            parts['jurisdiccion_codigo'] = jurisdiction_mapping.get(jurisdiction_text)
            parts['jurisdiccion_texto'] = jurisdiction_text
        # Si tiene prefijo numérico (ej: "7 046618/2009") 
        elif ' ' in expediente_clean and expediente_clean.split(' ')[0].isdigit():
            jurisdiction_code, number_year = expediente_clean.split(' ', 1)
            parts['jurisdiccion_codigo'] = jurisdiction_code
        # Si no tiene prefijo, solo número/año
        else:
            number_year = expediente_clean
        
        # Parsear número/año (manejando sufijos adicionales como /1, /2, etc.)
        if '/' in number_year:
            # Dividir por '/' y tomar los primeros dos elementos como número y año
            # El resto se considera como sufijo adicional
            split_parts = number_year.split('/')
            parts['numero'] = split_parts[0].strip()
            parts['anio'] = split_parts[1].strip()
            
            # Si hay más de 2 partes, guardar el sufijo adicional
            if len(split_parts) > 2:
                parts['sufijo'] = '/'.join(split_parts[2:]).strip()
                logger.info(f"📋 Expediente con sufijo adicional detectado: {parts['sufijo']}")
        
        logger.info(f"📋 Expediente parseado: {parts}")
        return parts
        
    except Exception as e:
        logger.error(f"❌ Error parseando expediente {expediente_number}: {e}")
        return None

def is_matching_expediente(found_expediente: str, target_expediente: str) -> bool:
    """
    Verifica si dos expedientes coinciden usando múltiples estrategias de comparación
    Expedientes con diferentes sufijos (ej: /1 vs /2) son considerados diferentes
    Solo son equivalentes cuando uno tiene sufijo y el otro no (compatibilidad)
    """
    found_clean = found_expediente.strip()
    target_clean = target_expediente.strip()
    
    # 1. Comparación directa
    if found_clean == target_clean:
        return True
    
    # 2. Función helper para extraer componentes
    def extract_components(expediente):
        """Extrae jurisdicción, número, año y sufijo por separado"""
        parts = expediente.strip()
        jurisdiction = ""
        number_year = parts
        
        # Extraer jurisdicción si existe
        if ' ' in parts:
            jurisdiction, number_year = parts.split(' ', 1)
        
        # Extraer número, año y sufijo
        number = ""
        year = ""
        suffix = ""
        
        if '/' in number_year:
            split_parts = number_year.split('/')
            if len(split_parts) >= 2:
                number = split_parts[0]
                year = split_parts[1]
                # Si hay más de 2 partes, el resto es sufijo
                if len(split_parts) > 2:
                    suffix = '/'.join(split_parts[2:])
        
        return {
            'jurisdiction': jurisdiction,
            'number': number,
            'year': year,
            'suffix': suffix,
            'base': f"{number}/{year}" if number and year else number_year
        }
    
    # 3. Extraer componentes de ambos expedientes
    found_parts = extract_components(found_clean)
    target_parts = extract_components(target_clean)
    
    # 4. Comparar componentes base (número/año)
    if found_parts['base'] != target_parts['base']:
        return False  # Si número/año son diferentes, definitivamente no coinciden
    
    # 5. Si tienen la misma base (número/año), verificar sufijos
    found_suffix = found_parts['suffix']
    target_suffix = target_parts['suffix']

    # Solo coinciden si los sufijos son exactamente iguales
    # (incluyendo cuando ambos son vacíos)
    return found_suffix == target_suffix

async def activate_notifications_filter_async(page):
    """
    Activa el filtro de notificaciones marcando el checkbox y haciendo click en Aplicar
    """
    try:
        logger.info("🔔 Activando filtro de notificaciones...")
        
        # Primero desmarca todos los otros checkboxes
        despachos_checkbox = await page.query_selector('input[id$="checkBoxDespachosYEscritosId"]')
        if despachos_checkbox and await despachos_checkbox.is_checked():
            await despachos_checkbox.uncheck()
            
        info_checkbox = await page.query_selector('input[id$="checkBoxInformacionesId"]')
        if info_checkbox and await info_checkbox.is_checked():
            await info_checkbox.uncheck()
            
        otros_checkbox = await page.query_selector('input[id$="checkBoxOtrasActuacionesId"]')
        if otros_checkbox and await otros_checkbox.is_checked():
            await otros_checkbox.uncheck()
        
        # Marca el checkbox de notificaciones
        notif_checkbox = await page.query_selector('input[id$="checkBoxnotaelEctronicasYPapelId"]')
        if notif_checkbox:
            if not await notif_checkbox.is_checked():
                await notif_checkbox.check()
            logger.info("✅ Checkbox de notificaciones marcado")
        else:
            logger.warning("⚠️ No se encontró el checkbox de notificaciones")
            return False
            
        # Hace click en el botón Aplicar
        aplicar_btn = await page.query_selector('input[id$="filtrarActuacionesBtn"]')
        if aplicar_btn:
            logger.info("🔄 Haciendo click en Aplicar...")
            await aplicar_btn.click()
            
            # Espera a que se actualice la tabla
            await page.wait_for_timeout(3000)
            logger.info("✅ Filtro de notificaciones aplicado")
            return True
        else:
            logger.warning("⚠️ No se encontró el botón Aplicar")
            return False
            
    except Exception as e:
        logger.error(f"❌ Error activando filtro de notificaciones: {e}")
        return False

async def restore_all_filters_async(page):
    """
    Restaura todos los filtros para mostrar todas las actuaciones
    """
    try:
        logger.info("🔄 Restaurando filtros a mostrar todo...")
        
        # Marca el checkbox "Ver Todos"
        todos_checkbox = await page.query_selector('input[id$="checkBoxOtrasActuacionesId"]')
        if todos_checkbox:
            await todos_checkbox.check()
            
            # Hace click en Aplicar
            aplicar_btn = await page.query_selector('input[id$="filtrarActuacionesBtn"]')
            if aplicar_btn:
                await aplicar_btn.click()
                await page.wait_for_timeout(2000)
                logger.info("✅ Filtros restaurados")
                return True
                
    except Exception as e:
        logger.error(f"❌ Error restaurando filtros: {e}")
        return False

async def close_any_modal_async(page):
    """
    Intenta cerrar modales conocidos con Escape (versión async)
    """
    try:
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(1000)
    except Exception:
        pass

async def wait_for_overlay_to_disappear_async(page, timeout=30000):
    """
    Espera hasta que el overlay desaparezca (versión async)
    """
    try:
        # Espera hasta que el overlay desaparezca (no esté visible)
        await page.wait_for_selector('div.ui-widget-overlay', state='detached', timeout=timeout)
        return True
    except Exception:
        logger.warning('⚠️ Overlay no desapareció a tiempo')
        return False

async def download_pdfs_from_current_page(page, pdf_downloads):
    """
    Descarga todos los PDFs de la página actual de actuaciones
    """
    try:
        from utils.s3_upload import upload_pdf_to_s3
        import aiohttp
        
        # Buscar tabla de actuaciones
        table = await page.query_selector("table[id$='action-table']")
        if not table:
            return
        
        # Buscar todas las filas
        rows = await table.query_selector_all("tbody > tr")
        
        for i, row in enumerate(rows):
            try:
                columns = await row.query_selector_all("td")
                if len(columns) >= 6:
                    # Extraer información básica
                    first_column = columns[0]
                    date_column = columns[2]
                    type_column = columns[3]
                    description_column = columns[4]  # Para obtener la descripción

                    date_text = await date_column.inner_text()
                    date_str = date_text.replace("Fecha:", "").strip()

                    type_text = await type_column.inner_text()
                    tipo = type_text.replace("Tipo actuacion:", "").strip()

                    # Extraer descripción para generar ID único
                    description_text = await description_column.inner_text()
                    descripcion = description_text.replace("Detalle:", "").strip()

                    # LOG: Mostrar toda actuación encontrada
                    logger.info(f"🔍 FILA {i+1}: {tipo} - {date_str} - {descripcion}")

                    # Buscar enlaces PDF en la primera columna
                    pdf_links = await first_column.query_selector_all("a")

                    if not pdf_links:
                        logger.info(f"  ⚪ Sin PDFs asociados")
                    else:
                        logger.info(f"  📎 {len(pdf_links)} enlaces encontrados")
                    
                    for j, link in enumerate(pdf_links):
                        href = await link.get_attribute("href")
                        link_text = await link.inner_text()
                        logger.info(f"    🔗 Enlace {j+1}: href='{href}' text='{link_text.strip()}'")

                        if href and ("viewer.seam" in href or "documentTasaJusticia.seam" in href or "documentBonoLetrado.seam" in href):
                            # Solo procesar enlaces de descarga (no los de "ver")
                            # documentBonoLetrado.seam siempre es descarga directa (no tiene download=true)
                            if "download=true" in href or "documentBonoLetrado.seam" in href:
                                try:
                                    logger.info(f"  📎 ✅ Descargando PDF válido: {tipo} - {date_str} - {descripcion[:50]}...")

                                    # Obtener URL completa
                                    full_url = f"https://scw.pjn.gov.ar{href}"

                                    # Obtener cookies de la sesión actual para la descarga
                                    cookies = await page.context.cookies()
                                    cookie_header = "; ".join([f"{cookie['name']}={cookie['value']}" for cookie in cookies])

                                    # Hacer la descarga con las cookies de la sesión
                                    timeout = aiohttp.ClientTimeout(total=30)
                                    async with aiohttp.ClientSession(timeout=timeout) as session:
                                        headers = {
                                            "Cookie": cookie_header,
                                            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"
                                        }
                                        async with session.get(full_url, headers=headers) as response:
                                            if response.status == 200:
                                                pdf_content = await response.read()

                                                # Subir a S3 con descripción para generar ID único
                                                s3_url = upload_pdf_to_s3(pdf_content, tipo, date_str, descripcion=descripcion)

                                                # Almacenar información del PDF
                                                pdf_downloads.append({
                                                    "tipo": tipo,
                                                    "fecha": date_str,
                                                    "descripcion": descripcion,
                                                    "s3_url": s3_url,
                                                    "original_url": href
                                                })

                                                logger.info(f"  ✅ PDF guardado: {s3_url}")
                                            else:
                                                logger.warning(f"  ⚠️ Error descargando PDF: HTTP {response.status}")

                                    # Delay de 10 segundos después de procesar cada archivo
                                    logger.info("⏱️ Esperando 10 segundos antes del siguiente archivo...")
                                    # await asyncio.sleep(10)

                                except Exception as e:
                                    logger.warning(f"  ⚠️ Error procesando PDF {href}: {e}")
                            else:
                                logger.info(f"    ⚪ Enlace de 'ver' ignorado (solo procesamos enlaces de descarga)")
                        else:
                            logger.info(f"    ❌ Enlace no válido (no es viewer.seam, documentTasaJusticia.seam ni documentBonoLetrado.seam)")
                                
            except Exception as e:
                logger.warning(f"  ⚠️ Error procesando fila {i}: {e}")

        # Resumen final
        total_actuaciones = len(rows)
        total_pdfs = len(pdf_downloads)
        logger.info(f"📊 RESUMEN PÁGINA: {total_actuaciones} actuaciones procesadas, {total_pdfs} PDFs descargados")

    except Exception as e:
        logger.error(f"❌ Error en download_pdfs_from_current_page: {e}")

async def get_last_scraped_action_date(expediente_number: str) -> Optional[Dict]:
    """
    Obtiene la última actuación scrapeada para un expediente específico
    Retorna el objeto completo de la actuación (con type, description, loadDate) para matching robusto
    """
    try:
        if db is None:
            logger.warning("⚠️ Base de datos no disponible - no se puede usar scraping inteligente")
            return None

        # Buscar el caso legal por número de expediente
        legal_case = legal_cases.find_one({
            "$or": [
                {"caseType.typeFields.number": expediente_number},
                {"caseType.typeFields.number": expediente_number.split(' ')[-1] if ' ' in expediente_number else expediente_number}
            ]
        })

        if not legal_case:
            logger.info(f"📋 Caso legal no encontrado en BD para expediente: {expediente_number}")
            return None

        # Buscar la actuación más reciente por fecha
        last_action = pjn_actions.find_one(
            {"pjnFile": legal_case["_id"]},
            sort=[("loadDate", -1)]  # Ordenar por fecha descendente
        )

        if last_action and 'loadDate' in last_action:
            logger.info(f"✅ Última actuación encontrada: {last_action.get('type', 'N/A')} - {last_action.get('description', 'N/A')[:50]} - Fecha: {last_action['loadDate'].strftime('%d/%m/%Y') if last_action['loadDate'] else 'N/A'}")
            # Convertir ObjectId a string para evitar errores
            if '_id' in last_action:
                last_action['_id'] = str(last_action['_id'])
            if 'pjnFile' in last_action:
                last_action['pjnFile'] = str(last_action['pjnFile'])
            return last_action

        return None

    except Exception as e:
        logger.error(f"❌ Error obteniendo última fecha de actuación: {e}")
        return None

async def get_last_scraped_notification(expediente_number: str) -> Optional[Dict]:
    """
    Obtiene la última notificación scrapeada para un expediente específico
    Retorna el objeto completo (con date, description, recipient) para matching robusto
    """
    try:
        if db is None:
            logger.warning("⚠️ Base de datos no disponible")
            return None

        # Buscar el caso legal por número de expediente
        legal_case = legal_cases.find_one({
            "$or": [
                {"caseType.typeFields.number": expediente_number},
                {"caseType.typeFields.number": expediente_number.split(' ')[-1] if ' ' in expediente_number else expediente_number}
            ]
        })

        if not legal_case:
            return None

        # Buscar la notificación más reciente por fecha
        last_notification = pjn_notifications.find_one(
            {"pjnFile": legal_case["_id"]},
            sort=[("date", -1)]
        )

        if last_notification and 'date' in last_notification:
            logger.info(f"✅ Última notificación encontrada: {last_notification.get('description', 'N/A')[:50]} - Fecha: {last_notification['date'].strftime('%d/%m/%Y') if last_notification['date'] else 'N/A'}")
            # Convertir ObjectId a string para evitar errores
            if '_id' in last_notification:
                last_notification['_id'] = str(last_notification['_id'])
            if 'pjnFile' in last_notification:
                last_notification['pjnFile'] = str(last_notification['pjnFile'])
            return last_notification

        return None

    except Exception as e:
        logger.error(f"❌ Error obteniendo última notificación: {e}")
        return None

async def get_last_scraped_note(expediente_number: str) -> Optional[Dict]:
    """
    Obtiene la última nota scrapeada para un expediente específico
    Retorna el objeto completo (con date, intervener, detail) para matching robusto
    """
    try:
        if db is None:
            logger.warning("⚠️ Base de datos no disponible")
            return None

        # Buscar el caso legal por número de expediente
        legal_case = legal_cases.find_one({
            "$or": [
                {"caseType.typeFields.number": expediente_number},
                {"caseType.typeFields.number": expediente_number.split(' ')[-1] if ' ' in expediente_number else expediente_number}
            ]
        })

        if not legal_case:
            return None

        # Buscar la nota más reciente por fecha
        last_note = pjn_notes.find_one(
            {"pjnFile": legal_case["_id"]},
            sort=[("date", -1)]
        )

        if last_note and 'date' in last_note:
            logger.info(f"✅ Última nota encontrada: {last_note.get('intervener', 'N/A')} - {last_note.get('detail', 'N/A')[:50]} - Fecha: {last_note['date'].strftime('%d/%m/%Y') if last_note['date'] else 'N/A'}")
            # Convertir ObjectId a string para evitar errores
            if '_id' in last_note:
                last_note['_id'] = str(last_note['_id'])
            if 'pjnFile' in last_note:
                last_note['pjnFile'] = str(last_note['pjnFile'])
            return last_note

        return None

    except Exception as e:
        logger.error(f"❌ Error obteniendo última nota: {e}")
        return None

async def get_last_scraped_participant(expediente_number: str) -> Optional[Dict]:
    """
    Obtiene el último interviniente scrapeado para un expediente específico
    Retorna el objeto completo (con name, type) para matching robusto
    """
    try:
        if db is None:
            logger.warning("⚠️ Base de datos no disponible")
            return None

        # Buscar el caso legal por número de expediente
        legal_case = legal_cases.find_one({
            "$or": [
                {"caseType.typeFields.number": expediente_number},
                {"caseType.typeFields.number": expediente_number.split(' ')[-1] if ' ' in expediente_number else expediente_number}
            ]
        })

        if not legal_case:
            return None

        # Buscar el interviniente más reciente (por _id ya que no tienen fecha)
        last_participant = pjn_participants.find_one(
            {"pjnFile": legal_case["_id"]},
            sort=[("_id", -1)]
        )

        if last_participant:
            logger.info(f"✅ Último interviniente encontrado: {last_participant.get('name', 'N/A')} - {last_participant.get('type', 'N/A')}")
            # Convertir ObjectId a string para evitar errores
            if '_id' in last_participant:
                last_participant['_id'] = str(last_participant['_id'])
            if 'pjnFile' in last_participant:
                last_participant['pjnFile'] = str(last_participant['pjnFile'])
            return last_participant

        return None

    except Exception as e:
        logger.error(f"❌ Error obteniendo último interviniente: {e}")
        return None

async def get_last_scraped_expert(expediente_number: str) -> Optional[Dict]:
    """
    Obtiene el último perito/experto scrapeado para un expediente específico
    Retorna el objeto completo (con name) para matching robusto
    """
    try:
        if db is None:
            logger.warning("⚠️ Base de datos no disponible")
            return None

        # Buscar el caso legal por número de expediente
        legal_case = legal_cases.find_one({
            "$or": [
                {"caseType.typeFields.number": expediente_number},
                {"caseType.typeFields.number": expediente_number.split(' ')[-1] if ' ' in expediente_number else expediente_number}
            ]
        })

        if not legal_case:
            return None

        # Buscar el experto más reciente (por _id ya que no tienen fecha)
        last_expert = pjn_experts.find_one(
            {"pjnFile": legal_case["_id"]},
            sort=[("_id", -1)]
        )

        if last_expert:
            logger.info(f"✅ Último perito/experto encontrado: {last_expert.get('name', 'N/A')}")
            # Convertir ObjectId a string para evitar errores
            if '_id' in last_expert:
                last_expert['_id'] = str(last_expert['_id'])
            if 'pjnFile' in last_expert:
                last_expert['pjnFile'] = str(last_expert['pjnFile'])
            return last_expert

        return None

    except Exception as e:
        logger.error(f"❌ Error obteniendo último perito/experto: {e}")
        return None

async def check_for_existing_notes_on_page(page, last_scraped_note: Dict) -> bool:
    """
    Verifica si en la página actual hay notas que ya fueron procesadas
    Usa matching robusto comparando date, intervener y detail
    """
    try:
        last_date = last_scraped_note.get('date')
        last_intervener = last_scraped_note.get('intervener', '')
        last_detail = last_scraped_note.get('detail', '')

        # Buscar todas las filas de notas en la página
        rows = await page.query_selector_all('table[id$="action-table"] tbody tr')

        for row in rows:
            try:
                # Extraer interviniente (columna 1)
                intervener_cell = await row.query_selector('td:nth-child(1)')
                if not intervener_cell:
                    continue
                note_intervener = (await intervener_cell.inner_text()).strip()

                # Extraer detalle (columna 2)
                detail_cell = await row.query_selector('td:nth-child(2)')
                if not detail_cell:
                    continue
                note_detail = (await detail_cell.inner_text()).strip()

                # Extraer fecha (columna 3)
                date_cell = await row.query_selector('td:nth-child(3)')
                if not date_cell:
                    continue

                date_text = await date_cell.inner_text()
                date_text = date_text.replace("Fecha:", "").strip()

                # Parsear la fecha
                note_date = parse_date_from_page(date_text)
                if not note_date:
                    continue

                # Matching robusto
                if (note_intervener == last_intervener and
                    note_detail == last_detail and
                    note_date == last_date):
                    logger.info(f"🎯 Encontrada coincidencia exacta de última nota procesada:")
                    logger.info(f"   Interviniente: {note_intervener}")
                    logger.info(f"   Detalle: {note_detail[:50]}...")
                    logger.info(f"   Fecha: {note_date.strftime('%d/%m/%Y')}")
                    return True

                # Fallback: si encontramos fecha anterior o igual
                if note_date <= last_date:
                    logger.info(f"🎯 Encontrada nota con fecha <= última procesada: {date_text}")
                    return True

            except Exception as e:
                logger.warning(f"⚠️ Error procesando fila de nota: {e}")
                continue

        return False

    except Exception as e:
        logger.error(f"❌ Error verificando notas existentes en página: {e}")
        return False

async def check_for_existing_actions_on_page(page, last_scraped_action: Dict) -> bool:
    """
    Verifica si en la página actual hay actuaciones que ya fueron procesadas
    Usa matching robusto comparando type, description y loadDate
    """
    try:
        last_date = last_scraped_action.get('loadDate')
        last_type = last_scraped_action.get('type', '')
        last_desc = last_scraped_action.get('description', '')

        # Buscar todas las filas de actuaciones en la página
        rows = await page.query_selector_all('table[id$="action-table"] tbody tr')

        for row in rows:
            try:
                # Extraer tipo (columna 1)
                type_cell = await row.query_selector('td:nth-child(1)')
                if not type_cell:
                    continue
                action_type = (await type_cell.inner_text()).strip()

                # Extraer descripción (columna 2)
                desc_cell = await row.query_selector('td:nth-child(2)')
                if not desc_cell:
                    continue
                action_desc = (await desc_cell.inner_text()).strip()

                # Extraer fecha (columna 3)
                date_cell = await row.query_selector('td:nth-child(3)')
                if not date_cell:
                    continue

                date_text = await date_cell.inner_text()
                date_text = date_text.replace("Fecha:", "").strip()

                # Parsear la fecha del formato DD/MM/YYYY
                action_date = parse_date_from_page(date_text)
                if not action_date:
                    continue

                # Matching robusto: comparar type, description y fecha
                if (action_type == last_type and
                    action_desc == last_desc and
                    action_date == last_date):
                    logger.info(f"🎯 Encontrada coincidencia exacta de última actuación procesada:")
                    logger.info(f"   Tipo: {action_type}")
                    logger.info(f"   Descripción: {action_desc[:50]}...")
                    logger.info(f"   Fecha: {action_date.strftime('%d/%m/%Y')}")
                    return True

                # Fallback: si encontramos fecha anterior o igual, probablemente ya procesamos
                if action_date <= last_date:
                    logger.info(f"🎯 Encontrada actuación con fecha <= última procesada: {date_text}")
                    return True

            except Exception as e:
                logger.warning(f"⚠️ Error procesando fila de actuación: {e}")
                continue

        return False

    except Exception as e:
        logger.error(f"❌ Error verificando actuaciones existentes en página: {e}")
        return False

def parse_date_from_page(date_text: str) -> Optional[datetime]:
    """
    Parsea una fecha del formato DD/MM/YYYY a datetime
    """
    try:
        # Limpiar el texto y extraer solo la fecha
        date_clean = date_text.strip()
        
        # Buscar patrón DD/MM/YYYY
        import re
        date_pattern = r'(\d{1,2})/(\d{1,2})/(\d{4})'
        match = re.search(date_pattern, date_clean)
        
        if match:
            day, month, year = match.groups()
            return datetime(int(year), int(month), int(day))
        
        return None
        
    except Exception as e:
        logger.warning(f"⚠️ Error parseando fecha '{date_text}': {e}")
        return None

@app.get("/testing/toggle")
async def toggle_testing_mode():
    """Toggle testing mode on/off"""
    global TESTING_MODE
    
    # Actualizar config.py
    try:
        with open('config.py', 'r') as f:
            lines = f.readlines()
        
        with open('config.py', 'w') as f:
            for line in lines:
                if line.startswith('TESTING_MODE ='):
                    f.write(f'TESTING_MODE = {not TESTING_MODE}  # Cambiar a False para scraping completo\n')
                else:
                    f.write(line)
        
        # Actualizar variable global
        TESTING_MODE = not TESTING_MODE
        
        logger.info(f"✅ Modo testing {'activado' if TESTING_MODE else 'desactivado'}")
        return {
            "success": True,
            "message": f"Modo testing {'activado' if TESTING_MODE else 'desactivado'}",
            "testing_mode": TESTING_MODE,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"❌ Error al actualizar config.py: {str(e)}")
        return {
            "success": False,
            "message": f"Error al actualizar configuración: {str(e)}",
            "testing_mode": TESTING_MODE,
            "timestamp": datetime.now().isoformat()
        }

@app.get("/testing/status")
async def get_testing_status():
    """Obtener estado actual del modo testing"""
    return {
        "testing_mode": TESTING_MODE,
        "page_limits": MAX_PAGES_TESTING if TESTING_MODE else {"all": "Sin límites"},
        "description": "Modo testing limita las páginas procesadas para pruebas rápidas"
    }

@app.get("/credentials/toggle-inactive")
async def toggle_inactive_credentials():
    """Toggle para incluir/excluir credenciales inactivas"""
    try:
        from config import INCLUDE_INACTIVE_CREDENTIALS
        
        # Actualizar config.py
        with open('config.py', 'r') as f:
            lines = f.readlines()
        
        with open('config.py', 'w') as f:
            for line in lines:
                if line.startswith('INCLUDE_INACTIVE_CREDENTIALS ='):
                    f.write(f'INCLUDE_INACTIVE_CREDENTIALS = {not INCLUDE_INACTIVE_CREDENTIALS}  # Cambiar a True para incluir credenciales inactivas\n')
                else:
                    f.write(line)
        
        new_value = not INCLUDE_INACTIVE_CREDENTIALS
        
        logger.info(f"✅ Configuración de credenciales inactivas {'activada' if new_value else 'desactivada'}")
        return {
            "success": True,
            "message": f"Credenciales inactivas {'incluidas' if new_value else 'excluidas'}",
            "include_inactive_credentials": new_value,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"❌ Error al actualizar configuración de credenciales: {str(e)}")
        return {
            "success": False,
            "message": f"Error al actualizar configuración: {str(e)}",
            "timestamp": datetime.now().isoformat()
        }

@app.get("/credentials/status")
async def get_credentials_status():
    """Obtener estado actual de la configuración de credenciales"""
    try:
        from config import INCLUDE_INACTIVE_CREDENTIALS
        return {
            "include_inactive_credentials": INCLUDE_INACTIVE_CREDENTIALS,
            "description": "Configuración para incluir credenciales inactivas en el scraping"
        }
    except ImportError:
        return {
            "include_inactive_credentials": False,
            "description": "Configuración por defecto (solo credenciales activas)"
        }

@app.post("/test/public-scraping")
async def test_public_scraping(jurisdiction: str, number: str, year: str):
    """Endpoint de prueba para scraping público sin guardar en BD"""
    return await test_public_scraping_logic(jurisdiction, number, year)

@app.get("/test/db-debug")
async def test_db_debug():
    """Debug de conexión a base de datos"""
    try:
        # Información de conexión
        db_name = db.name
        
        # Contar documentos en legalCases
        legal_cases = db['legalCases']
        total_cases = legal_cases.count_documents({})
        
        # Buscar el documento específico
        specific_case = legal_cases.find_one({"_id": ObjectId("687fb9a8cbe8ac016475e266")})
        
        # Buscar algunos casos de ejemplo
        sample_cases = list(legal_cases.find().limit(3))
        sample_info = []
        for case in sample_cases:
            sample_info.append({
                "id": str(case.get('_id')),
                "jurisdiction": case.get('caseType', {}).get('typeFields', {}).get('jurisdiction'),
                "number": case.get('caseType', {}).get('typeFields', {}).get('number')
            })
        
        return {
            "database_name": db_name,
            "total_legal_cases": total_cases,
            "specific_case_found": specific_case is not None,
            "specific_case_id": str(specific_case.get('_id')) if specific_case else None,
            "sample_cases": sample_info
        }
    except Exception as e:
        return {"error": str(e)}


@app.post("/test/update-expediente")
async def test_update_expediente(expediente_number: str = "687fb9a8cbe8ac016475e266", case_id: str = None):
    try:


     
        
        if not legal_case:
            # Buscar directamente por el ID conocido del expediente CNT 007434/2025
            if "CNT" in expediente_number and "007434/2025" in expediente_number:
                logger.info("🔍 Buscando por ID conocido: 687fb9a8cbe8ac016475e266")
                legal_case = legal_cases.find_one({"_id": ObjectId("687fb9a8cbe8ac016475e266")})
                if legal_case:
                    logger.info("✅ Encontrado por ID específico!")
            
            if not legal_case:
                raise HTTPException(status_code=404, detail=f"Expediente {expediente_number} no encontrado")
        
        # Crear objetos mock para user y workspace (necesarios para scrape_pjn_file)
        mock_user = {"_id": ObjectId(), "credentials": []}
        mock_workspace = {"_id": ObjectId(), "credentials": []}
        
        logger.info(f"📁 Legal case encontrado: {legal_case.get('_id')}")
        logger.info(f"🔐 Credenciales en legal case: {len(legal_case.get('credentials', []))}")
        
        case_id = str(legal_case.get('_id'))
        
 
        logger.info("⚠️ No se encontró usuario con este caso, usando mock objects")
        scraped_data = await scrape_pjn_file(legal_case, mock_user, mock_workspace)
        
        if not scraped_data or not scraped_data.get('actions_pages'):
            return {
                "success": False,
                "message": "No se pudo obtener información del expediente",
                "expediente": expediente_number
            }
        
        # Estructura de respuesta con resumen de datos obtenidos
        response = {
            "success": True,
            "message": f"Expediente {expediente_number} actualizado exitosamente",
            "expediente": expediente_number,
            "legal_case_id": str(legal_case.get('_id')),
            "data_summary": {
                "actions_pages": len(scraped_data.get('actions_pages', [])),
                "notes_pages": len(scraped_data.get('notes_pages', [])),
                "participants_pages": len(scraped_data.get('participants_pages', [])),
                "notifications_pages": len(scraped_data.get('notifications_pages', [])),
                "involved_files": len(scraped_data.get('involved_files', []))
            },
            "scraped_data": scraped_data
        }
        
        return response
        
    except Exception as e:
        logger.error(f"❌ Error actualizando expediente {expediente_number}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error actualizando expediente: {str(e)}")

async def create_legal_case_from_public_search_original(request: PublicSearchRequest, public_result: Dict, credential: Dict, user_id: str, workspace: Dict) -> str:
    """
    Crear un nuevo caso legal a partir de una búsqueda pública (versión original)
    """
    try:
        logger.info("📝 Creando caso legal desde búsqueda pública22...")
        
        # Extraer información básica
        expediente_number = f"{request.number}/{request.year}"
        jurisdiction_name = JURISDICCIONES.get(request.jurisdiction, "Desconocida")
        
        # Intentar extraer carátula de la búsqueda pública
        caratula = "Consulta Pública"
        public_info = public_result.get("info", {})
        
        # Buscar carátula en la información estructurada
        structured_info = public_info.get("structured_info", {})
        content_lines = public_info.get("detalles", {}).get("contenido_relevante", [])
        
        # Buscar carátula en las líneas de contenido
        for line in content_lines:
            if " c/ " in line or " S/ " in line.upper() or len(line) > 30:
                caratula = line.strip()
                break
        
        # Si no encontramos carátula, usar una por defecto
        if caratula == "Consulta Pública":
            caratula = f"Expediente {request.jurisdiction} {expediente_number}"
        
        logger.info(f"📋 Carátula determinada: {caratula}")
        
        # Crear estructura del caso legal
        case_data = {
            "caseType": {
                "type": "pjnFile",
                "typeFields": {
                    "jurisdiction": request.jurisdiction,
                    "number": expediente_number,
                    "cover": caratula,
                    "dependence": jurisdiction_name,
                    "status": "ACTIVO",
                    "notesImported": False,
                    "actionsImported": False,
                    "isPublicSearch": True,  # Marcador para indicar que viene de búsqueda pública
                    "publicSearchDate": datetime.utcnow()
                }
            },
            "credentials": [
                {
                    "id": credential["_id"],
                    "fullName": credential.get('fullName', 'N/A'),
                    "username": request.username,
                    "isPublic": True,
                    "isMarkedAsFavorite": False,
                    "createdAt": datetime.utcnow(),
                    "updatedAt": datetime.utcnow()
                }
            ],
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
            "importState": "loading",  # Será actualizado después del scraping
            "isImported": False,
            "isArchived": False
        }
        
        # Agregar createdBy solo si hay usuario
        if user_id:
            case_data["createdBy"] = ObjectId(user_id)
        
        # Agregar workspace solo si existe
        if workspace:
            case_data["workspace"] = workspace["_id"]
        
        # Insertar en la base de datos
        result = legal_cases.insert_one(case_data)
        case_id = str(result.inserted_id)
        
        logger.info(f"✅ Caso legal creado con ID: {case_id}")
        
        # Actualizar workspace para agregar el caso a pendingCases (solo si hay workspace)
        if workspace:
            workspaces.update_one(
                {"_id": workspace["_id"]},
                {"$addToSet": {"pendingCases": result.inserted_id}}
            )
        
        return case_id
        
    except Exception as e:
        logger.error(f"❌ Error creando caso legal: {e}")
        raise Exception(f"Error creando caso legal: {str(e)}")

async def scrape_expediente_public(jurisdiction: str, number: str, year: str) -> Dict:
    """
    Ejecuta el scraping completo de un expediente usando SOLO consulta pública (sin login)
    Usa la misma lógica que perform_public_search pero luego continúa con scraping completo
    """
    
    logger.info(f"🌐 Scraping público completo para expediente {jurisdiction} {number}/{year}")
    
    # Mostrar modo de testing activo
    if TESTING_MODE:
        logger.info(f"🧪 MODO TESTING ACTIVO - Límites: Actuaciones={MAX_PAGES_TESTING['actions']}, Notificaciones={MAX_PAGES_TESTING['notifications']}, Notas={MAX_PAGES_TESTING['notes']}")
    else:
        logger.info("🏭 MODO PRODUCCIÓN - Sin límites de páginas")
    
    try:
        # Estructura para recolectar datos
        collected_data = {
            "actions_pages": [],
            "notes_pages": [],
            "participants_pages": [],
            "notifications_pages": [],
            "involved_files": [],
            "pdf_downloads": []
        }
        
        # PARTE 1: Hacer la búsqueda inicial con requests (igual que perform_public_search)
        session = requests.Session()
        logger.info("🌐 Realizando búsqueda inicial con formulario público...")
        
        # 1. Obtener la página inicial para extraer el ViewState
        initial_url = "https://scw.pjn.gov.ar/scw/home.seam"
        response = session.get(initial_url, timeout=30)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Extraer ViewState
        viewstate_input = soup.find('input', {'name': 'javax.faces.ViewState'})
        if not viewstate_input:
            raise Exception("No se pudo obtener el ViewState de la página")
        
        viewstate = viewstate_input.get('value')
        logger.info(f"✅ ViewState obtenido: {viewstate[:50]}...")
        
        # 2. Resolver CAPTCHA usando 2Captcha
        logger.info("🔐 Resolviendo CAPTCHA con 2Captcha...")
        from utils.captcha_solver import solve_recaptcha_v2

        google_site_key = os.getenv("GOOGLE_RECAPTCHA_SITE_KEY")
        captcha_response = solve_recaptcha_v2(google_site_key, initial_url)
        logger.info(f"✅ CAPTCHA resuelto: {captcha_response[:50]}...")
        
        # 3. Preparar datos para la búsqueda
        search_data = {
            'formPublica': 'formPublica',
            'formPublica:expedienteTab-value': 'porExpediente',
            'formPublica:camaraNumAni': jurisdiction,
            'formPublica:numero': number,
            'formPublica:anio': year,
            'g-recaptcha-response': captcha_response,
            'javax.faces.ViewState': viewstate,
            'formPublica:buscarPorNumeroButton': 'formPublica:buscarPorNumeroButton',
            'conversationPropagation': 'join'
        }
        
        # 4. Realizar la búsqueda
        logger.info(f"🔍 Enviando búsqueda: {jurisdiction} {number}/{year}")
        search_response = session.post(
            initial_url,
            data=search_data,
            timeout=30,
            headers={
                'Content-Type': 'application/x-www-form-urlencoded',
                'Referer': initial_url
            }
        )
        
        search_response.raise_for_status()
        
        # 5. Verificar que se encontró el expediente
        if "No se han encontrado expedientes" in search_response.text:
            logger.warning("❌ No se encontraron expedientes en consulta pública")
            return {
                "actions": [],
                "notes": [],
                "participants": [],
                "notifications": [],
                "experts": [],
                "prosecutors": [],
                "involvedFiles": [],
                "lastAction": None,
                "lastActionPdfUrl": None,
                "assignees": []
            }
        
        logger.info("✅ Expediente encontrado en consulta pública")
        
        # PARTE 2: Usar Playwright para navegar en la página de resultados y hacer scraping
        async with async_playwright() as p:
            # Usar configuración específica para Docker
            browser_config = get_full_browser_config()
            browser = await p.chromium.launch(**browser_config)
            context = await browser.new_context()
            
            # Transferir cookies de requests session a Playwright
            cookies = []
            for cookie in session.cookies:
                cookies.append({
                    'name': cookie.name,
                    'value': cookie.value,
                    'domain': cookie.domain,
                    'path': cookie.path
                })
            await context.add_cookies(cookies)

            page = await context.new_page()

            # Configurar manejador para diálogos JavaScript
            async def handle_dialog(dialog):
                logger.info(f"🔔 Diálogo detectado: {dialog.type} - {dialog.message}")
                await dialog.accept()

            page.on("dialog", handle_dialog)
            
            try:
                # 6. Navegar a la URL con los resultados
                # Usar el HTML de la respuesta para crear la página de resultados
                await page.set_content(search_response.text)
                
                # Screenshot para debugging
                # await page.screenshot(path="debug_public_01_search_results.png")
                logger.info("📸 Debug screenshots disabled for production")
                
                # 7. Recolectar páginas de actuaciones
                logger.info("📄 Recolectando actuaciones desde consulta pública...")
                
                if TESTING_MODE:
                    max_pages = MAX_PAGES_TESTING["actions"]
                    logger.info(f"🧪 MODO TESTING: Limitando a {max_pages} páginas de actuaciones")
                else:
                    max_pages = 200  # Aumentado para casos con muchas actuaciones
                
                page_count = 0
                
                while page_count < max_pages:
                    try:
                        # Esperar a que cargue la tabla
                        table_found = False
                        possible_selectors = [
                            "table",  # Selector genérico para consulta pública
                            ".table",  # Clase CSS
                            "[class*='table']"  # Cualquier elemento con 'table' en la clase
                        ]
                        
                        for selector in possible_selectors:
                            try:
                                await page.wait_for_selector(selector, timeout=3000)
                                table_found = True
                                logger.info(f"✅ Tabla encontrada con selector: {selector}")
                                break
                            except:
                                continue
                        
                        if not table_found:
                            logger.warning("⚠️ No se encontró tabla de actuaciones")
                            break
                        
                        # Descargar PDFs de esta página antes de guardar HTML
                        await download_pdfs_from_current_page_public(page, collected_data["pdf_downloads"])
                        
                        # Obtener HTML de la página actual
                        html_content = await page.content()
                        collected_data["actions_pages"].append(html_content)
                        page_count += 1
                        
                        logger.info(f"  📄 Página de actuaciones {page_count} recolectada")
                        
                        # Buscar botón "siguiente" - adaptar selectores para consulta pública
                        try:
                            # Intentar varios selectores para paginación en consulta pública
                            next_selectors = [
                                'a[title="Siguiente"]',
                                'span[title="Siguiente"]',
                                'ul.pagination a > span[title="Siguiente"]',
                                '.pagination .next',
                                'a:contains("Siguiente")',
                                'button:contains(">")'
                            ]
                            
                            next_found = False
                            for selector in next_selectors:
                                try:
                                    next_element = await page.query_selector(selector)
                                    if next_element:
                                        await next_element.click()
                                        await page.wait_for_timeout(1500)
                                        next_found = True
                                        break
                                except:
                                    continue
                            
                            if not next_found:
                                logger.info("  ➡️ No hay más páginas de actuaciones")
                                break
                                
                        except Exception:
                            logger.info("  ✅ Fin del paginado de actuaciones")
                            break
                        
                    except Exception as e:
                        logger.warning(f"  ⚠️ Error en página {page_count + 1}: {e}")
                        break
                
                logger.info(f"✅ Recolectadas {len(collected_data['actions_pages'])} páginas de actuaciones")
                logger.info(f"📎 Descargados {len(collected_data['pdf_downloads'])} PDFs")
                
                # Para consulta pública, puede que no tengamos acceso a todas las secciones
                # (notas, participantes, notificaciones). Intentamos pero no es crítico.
                
                # 8. Intentar recolectar notas (si están disponibles en consulta pública)
                logger.info("📄 Intentando recolectar notas desde consulta pública...")
                try:
                    # Buscar sección de notas en consulta pública
                    notes_selectors = [
                        'table[id*="notas"]',
                        'table[id*="notes"]',
                        '.notas-table',
                        '#notas'
                    ]
                    
                    notes_found = False
                    for selector in notes_selectors:
                        try:
                            await page.wait_for_selector(selector, timeout=2000)
                            html_content = await page.content()
                            collected_data["notes_pages"].append(html_content)
                            notes_found = True
                            logger.info("✅ Sección de notas encontrada en consulta pública")
                            break
                        except:
                            continue
                    
                    if not notes_found:
                        logger.info("ℹ️ Notas no disponibles en consulta pública")
                        
                except Exception as e:
                    logger.info(f"ℹ️ Notas no disponibles en consulta pública: {e}")
                
                # 9. Intentar recolectar participantes (si están disponibles)
                logger.info("📄 Intentando recolectar participantes desde consulta pública...")
                try:
                    participants_selectors = [
                        'table[id*="participantes"]',
                        'table[id*="participants"]',
                        'table[id*="intervinientes"]',
                        '.participants-table'
                    ]
                    
                    participants_found = False
                    for selector in participants_selectors:
                        try:
                            await page.wait_for_selector(selector, timeout=2000)
                            html_content = await page.content()
                            collected_data["participants_pages"].append(html_content)
                            participants_found = True
                            logger.info("✅ Sección de participantes encontrada en consulta pública")
                            break
                        except:
                            continue
                    
                    if not participants_found:
                        logger.info("ℹ️ Participantes no disponibles en consulta pública")
                        
                except Exception as e:
                    logger.info(f"ℹ️ Participantes no disponibles en consulta pública: {e}")
                
                logger.info(f"✅ Scraping público completado: {len(collected_data['actions_pages'])} páginas de actuaciones, {len(collected_data['notes_pages'])} páginas de notas, {len(collected_data['participants_pages'])} páginas de participantes")
                
            finally:
                await browser.close()
        
        # PARTE 3: Parsear los datos usando los parsers existentes
        from custom_parser.parse_actions import parse_actions, parse_actions_with_pdfs
        from custom_parser.parse_notes import parse_notes
        from custom_parser.parse_participants import parse_participants
        from custom_parser.parse_notifications import parse_notifications
        
        actions = []
        notes = []
        participants = []
        notifications = []
        
        if collected_data.get('actions_pages'):
            # Pasar los PDFs descargados al parser
            pdf_downloads = collected_data.get('pdf_downloads', [])
            actions = parse_actions_with_pdfs(collected_data['actions_pages'], pdf_downloads)
            logger.info(f"✅ Parseadas {len(actions)} acciones desde consulta pública")
        
        if collected_data.get('notes_pages'):
            notes = parse_notes(collected_data['notes_pages'])
            logger.info(f"✅ Parseadas {len(notes)} notas desde consulta pública")
        
        if collected_data.get('participants_pages'):
            participants = parse_participants(collected_data['participants_pages'])
            logger.info(f"✅ Parseados {len(participants)} participantes desde consulta pública")
            
        if collected_data.get('notifications_pages'):
            notifications = parse_notifications(collected_data['notifications_pages'])
            logger.info(f"✅ Parseadas {len(notifications)} notificaciones desde consulta pública")
        
        # Obtener la última acción y su PDF
        last_action = None
        last_action_pdf_url = None
        
        if actions:
            # Ordenar por fecha para obtener la más reciente
            sorted_actions = sorted(actions, key=lambda x: x.get('loadDate', datetime.min), reverse=True)
            if sorted_actions:
                last_action = sorted_actions[0].get('loadDate')
                last_action_pdf_url = sorted_actions[0].get('pdfUrl')
        
        return {
            "actions": actions,
            "notes": notes,
            "participants": participants,
            "notifications": notifications,
            "experts": [],  # No disponible en consulta pública
            "prosecutors": [],  # No disponible en consulta pública
            "involvedFiles": collected_data.get('involved_files', []),
            "lastAction": last_action,
            "lastActionPdfUrl": last_action_pdf_url,
            "assignees": []  # Se calculará en create_assignment
        }
        
    except Exception as e:
        logger.error(f"❌ Error en scraping público: {e}")
        raise Exception(f"Error en scraping público del expediente {jurisdiction} {number}/{year}: {str(e)}")

async def download_pdfs_from_current_page_public(page, pdf_downloads):
    """
    Descarga PDFs de la página actual en consulta pública
    Adaptado para selectores de consulta pública
    """
    try:
        from utils.s3_upload import upload_pdf_to_s3
        import aiohttp
        
        # En consulta pública, los selectores pueden ser diferentes
        # Buscar tabla genérica
        table = await page.query_selector("table")
        if not table:
            return
        
        # Buscar todas las filas
        rows = await table.query_selector_all("tr")
        
        for i, row in enumerate(rows):
            try:
                # Buscar enlaces PDF en cualquier columna
                pdf_links = await row.query_selector_all("a")
                
                for link in pdf_links:
                    href = await link.get_attribute("href")
                    if href and ("viewer.seam" in href or "documentTasaJusticia.seam" in href or ".pdf" in href.lower()):
                        try:
                            logger.info(f"  📎 Descargando PDF desde consulta pública...")
                            
                            # Obtener URL completa
                            if href.startswith('/'):
                                full_url = f"https://scw.pjn.gov.ar{href}"
                            else:
                                full_url = href
                            
                            # Obtener cookies de la sesión actual para la descarga
                            cookies = await page.context.cookies()
                            cookie_header = "; ".join([f"{cookie['name']}={cookie['value']}" for cookie in cookies])
                            
                            # Hacer la descarga con las cookies de la sesión
                            timeout = aiohttp.ClientTimeout(total=30)
                            async with aiohttp.ClientSession(timeout=timeout) as session:
                                headers = {
                                    "Cookie": cookie_header,
                                    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"
                                }
                                async with session.get(full_url, headers=headers) as response:
                                    if response.status == 200:
                                        pdf_content = await response.read()
                                        
                                        # Extraer información básica para el PDF
                                        tipo = "Consulta Pública"
                                        fecha = datetime.now().strftime("%d/%m/%Y")
                                        descripcion = f"PDF_{i}_{len(pdf_downloads)}"
                                        
                                        # Subir a S3
                                        s3_url = upload_pdf_to_s3(pdf_content, tipo, fecha, descripcion=descripcion)
                                        
                                        # Almacenar información del PDF
                                        pdf_downloads.append({
                                            "tipo": tipo,
                                            "fecha": fecha,
                                            "descripcion": descripcion,
                                            "s3_url": s3_url,
                                            "original_url": href
                                        })
                                        
                                        logger.info(f"  ✅ PDF guardado desde consulta pública: {s3_url}")
                                    else:
                                        logger.warning(f"  ⚠️ Error descargando PDF: HTTP {response.status}")
                                        
                        except Exception as e:
                            logger.warning(f"  ⚠️ Error procesando PDF {href}: {e}")
                            
            except Exception as e:
                logger.warning(f"  ⚠️ Error procesando fila {i}: {e}")
                
    except Exception as e:
        logger.error(f"❌ Error en download_pdfs_from_current_page_public: {e}")

@app.get("/operations/import/{pjn_file_id}/status")
async def get_import_status(pjn_file_id: str):
    """Consultar estado de una operación de importación"""
    if pjn_file_id in background_operations["import"]:
        operation = background_operations["import"][pjn_file_id]
        return {
            "pjnFileId": pjn_file_id,
            "status": operation["status"],
            "started": operation["started"].isoformat(),
            "error": operation.get("error"),
            "elapsed_seconds": (datetime.utcnow() - operation["started"]).total_seconds()
        }
    else:
        raise HTTPException(status_code=404, detail="Import operation not found")

@app.get("/operations/search/{search_key}/status")
async def get_search_status(search_key: str):
    """Consultar estado de una operación de búsqueda"""
    if search_key in background_operations["search"]:
        operation = background_operations["search"][search_key]
        return {
            "searchKey": search_key,
            "status": operation["status"],
            "started": operation["started"].isoformat(),
            "error": operation.get("error"),
            "elapsed_seconds": (datetime.utcnow() - operation["started"]).total_seconds()
        }
    else:
        raise HTTPException(status_code=404, detail="Search operation not found")

@app.get("/operations/status")
async def get_all_operations_status():
    """Consultar estado de todas las operaciones en background"""
    current_time = datetime.utcnow()
    
    def process_operations(operations, operation_type):
        result = []
        for key, operation in operations.items():
            elapsed = (current_time - operation["started"]).total_seconds()
            timeout = BACKGROUND_TIMEOUTS[operation_type]
            
            result.append({
                "key": key,
                "type": operation_type,
                "status": operation["status"],
                "started": operation["started"].isoformat(),
                "elapsed_seconds": elapsed,
                "timeout_seconds": timeout,
                "is_timeout": elapsed > timeout and operation["status"] == "running",
                "error": operation.get("error")
            })
        return result
    
    all_operations = []
    all_operations.extend(process_operations(background_operations["import"], "import"))
    all_operations.extend(process_operations(background_operations["search"], "search"))
    all_operations.extend(process_operations(background_operations["notifications"], "notifications"))
    all_operations.extend(process_operations(background_operations["email_notifications"], "email_notifications"))
    
    # Ordenar por tiempo de inicio (más recientes primero)
    all_operations.sort(key=lambda x: x["started"], reverse=True)
    
    return {
        "operations": all_operations,
        "counts": {
            "total": len(all_operations),
            "running": sum(1 for op in all_operations if op["status"] == "running"),
            "completed": sum(1 for op in all_operations if op["status"] == "completed"),
            "error": sum(1 for op in all_operations if op["status"] == "error"),
            "timeout": sum(1 for op in all_operations if op["is_timeout"])
        }
    }

@app.post("/pjn-notifications", response_model=PJNNotificationsResponse)
async def run_pjn_notifications_scraper(
    request: PJNNotificationsRequest,
    background_tasks: BackgroundTasks,
    api_key: str = Header(..., alias="X-API-Key"),
):
    verify_api_key(api_key)

    task_id = str(uuid.uuid4())
    log_file = LOG_DIR / f"pjn_notifications_{task_id}.log"
    background_operations["notifications"][task_id] = {
        "status": "running",
        "started": datetime.utcnow(),
        "result": {},
        "log": str(log_file),
    }

    background_tasks.add_task(
        _start_scraper_subprocess,
        task_id,
        request.credential_id,
        request.force_reimport,
        request.show_browser,
        request.debug_mode,     # <= pásalo
    )

    return PJNNotificationsResponse(
        success=True,
        message="PJN Notifications scraper started in background",
        task_id=task_id,
        timestamp=datetime.utcnow().isoformat(),
    )

def _start_scraper_subprocess(task_id: str,
                              credential_id: str | None,
                              force_reimport: bool,
                              show_browser: bool,
                              debug_mode: bool):
    # cmd
    args = [sys.executable, "-u", str(SCRIPTER_PATH)]
    if credential_id: args.append(credential_id)
    if force_reimport: args.append("--force")
    if show_browser: args.append("--show-browser")
    if debug_mode: args.append("--debug")

    # entorno
    env = os.environ.copy()
    env.setdefault("PYTHONUNBUFFERED", "1")
    cwd = "/app"  # para que load_dotenv vea .env y funcionen imports relativos
    env["PYTHONPATH"] = "/app" + (os.pathsep + env.get("PYTHONPATH",""))

    # log
    log_path = Path(background_operations["notifications"][task_id]["log"])
    with open(log_path, "ab", buffering=0) as lf:
        lf.write(f"\n=== START {datetime.utcnow().isoformat()} ===\n"
                 f"SCRIPT: {SCRIPTER_PATH}\nCWD: {cwd}\nCMD: {' '.join(args)}\n"
                 f"PYTHONPATH: {env['PYTHONPATH']}\n".encode())
        proc = subprocess.Popen(args, stdout=lf, stderr=subprocess.STDOUT, env=env, cwd=cwd)
        background_operations["notifications"][task_id]["pid"] = proc.pid
        rc = proc.wait()

    background_operations["notifications"][task_id].update({
        "status": "completed" if rc == 0 else "error",
        "exit_code": rc,
        "finished": datetime.utcnow()
    })

@app.get("/operations/notifications/{task_id}/status")
async def get_notifications_status(task_id: str):
    """Consultar estado de una operación de scraping de notificaciones PJN"""
    if task_id in background_operations["notifications"]:
        operation = background_operations["notifications"][task_id]
        return {
            "taskId": task_id,
            "status": operation["status"],
            "started": operation["started"].isoformat(),
            "error": operation.get("error"),
            "result": operation.get("result", {}),
            "elapsed_seconds": (datetime.utcnow() - operation["started"]).total_seconds()
        }
    else:
        raise HTTPException(status_code=404, detail="Notifications operation not found")

@app.get("/pjn-notifications/status")
async def get_pjn_notifications_scraper_status():
    """Obtener estado general del scraper de notificaciones PJN"""
    try:
        # Contar operaciones activas
        running_operations = sum(1 for op in background_operations["notifications"].values() if op["status"] == "running")
        
        # Obtener última operación
        last_operation = None
        if background_operations["notifications"]:
            last_task_id = max(background_operations["notifications"].keys(), 
                              key=lambda k: background_operations["notifications"][k]["started"])
            last_operation = background_operations["notifications"][last_task_id]
            last_operation["task_id"] = last_task_id
        
        return {
            "scraper_name": "PJN Notifications Scraper",
            "running_operations": running_operations,
            "total_operations": len(background_operations["notifications"]),
            "last_operation": last_operation,
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"❌ Error obteniendo estado del scraper: {e}")
        raise HTTPException(status_code=500, detail=f"Error getting scraper status: {str(e)}")

@app.post("/email-notifications", response_model=EmailNotificationsResponse)
async def run_email_notifications_service(
    request: EmailNotificationsRequest,
    background_tasks: BackgroundTasks,
    api_key: str = Header(..., alias="X-API-Key")
):
    """Ejecutar servicio de envío de emails de notificaciones"""
    
    # Verificar API key
    verify_api_key(api_key)
    
    try:
        # 🔒 CONTROL DE CONCURRENCIA: Verificar si ya se está ejecutando
        if email_notifications_status["running"]:
            logger.warning(f"⚠️ Servicio de email notifications ya está en ejecución (Task ID: {email_notifications_status['current_task_id']})")
            return EmailNotificationsResponse(
                success=False,
                message="Email notifications service is already running. Please wait for current execution to complete.",
                task_id=email_notifications_status["current_task_id"],
                timestamp=datetime.utcnow().isoformat(),
                status="busy"
            )
        
        # Generar ID único para esta tarea
        task_id = str(uuid.uuid4())
        
        # 🔒 MARCAR COMO EJECUTÁNDOSE INMEDIATAMENTE
        email_notifications_status["running"] = True
        email_notifications_status["current_task_id"] = task_id
        email_notifications_status["last_run"] = datetime.utcnow()
        
        # Inicializar estado de la operación ANTES de agregar el task
        background_operations["email_notifications"][task_id] = {
            "status": "starting",
            "started": datetime.utcnow(),
            "progress": "Iniciando proceso en background...",
            "result": {}
        }
        
        # Log inmediato
        logger.info(f"📧 Servicio de email notifications iniciado: {task_id}")
        
        # Agregar a background tasks DESPUÉS de preparar todo
        background_tasks.add_task(
            run_email_notifications_background,
            task_id,
            request.force_send,
            request.test_mode
        )
        
        # Respuesta inmediata
        response = EmailNotificationsResponse(
            success=True,
            message="Email notifications service started successfully in background",
            task_id=task_id,
            timestamp=datetime.utcnow().isoformat(),
            status="started"
        )
        
        logger.info(f"✅ Respuesta inmediata enviada para task: {task_id}")
        return response
        
    except Exception as e:
        # 🔓 LIBERAR LOCK EN CASO DE ERROR
        email_notifications_status["running"] = False
        email_notifications_status["current_task_id"] = None
        
        logger.error(f"❌ Error iniciando servicio de email notifications: {e}")
        raise HTTPException(status_code=500, detail=f"Error starting email notifications service: {str(e)}")

async def run_email_notifications_background(task_id: str, force_send: bool, test_mode: bool):
    """Ejecutar servicio de email notifications en background"""
    try:
        logger.info(f"📧 Iniciando servicio de email notifications - Task ID: {task_id}")
        
        # Configurar variables de entorno temporalmente si es necesario
        original_testing_mode = os.getenv('TESTING_MODE')
        if test_mode:
            os.environ['TESTING_MODE'] = 'true'
        else:
            os.environ['TESTING_MODE'] = 'false'
        
        try:
            # Marcar como iniciado
            background_operations["email_notifications"][task_id]["status"] = "processing"
            background_operations["email_notifications"][task_id]["progress"] = "Inicializando procesador..."
            
            # Inicializar procesador de notificaciones de forma asíncrona
            logger.info("📧 Inicializando NotificationProcessor...")
            
            # Ejecutar el procesamiento de notificaciones en un executor separado
            # para evitar que bloquee el event loop
            import asyncio
            import concurrent.futures
            
            def process_notifications_sync():
                """Función síncrona para procesar notificaciones"""
                try:
                    processor = NotificationProcessor()
                    processor.process_all_users_notifications()
                    
                    # Obtener estadísticas finales
                    pending_notifications = processor.db.pjnnotifications.count_documents({
                        'wasNotified': False
                    })
                    total_users = processor.db.users.count_documents({})
                    
                    # Cerrar conexión explícitamente
                    processor.db_client.close()
                    
                    return {
                        "success": True,
                        "total_users_processed": total_users,
                        "remaining_pending_notifications": pending_notifications
                    }
                    
                except Exception as e:
                    logger.error(f"❌ Error en process_notifications_sync: {e}")
                    return {
                        "success": False,
                        "error": str(e)
                    }
            
            # Actualizar progreso
            background_operations["email_notifications"][task_id]["progress"] = "Procesando notificaciones..."
            
            # Ejecutar el procesamiento con timeout de 10 minutos
            loop = asyncio.get_event_loop()
            with concurrent.futures.ThreadPoolExecutor() as executor:
                try:
                    result = await asyncio.wait_for(
                        loop.run_in_executor(executor, process_notifications_sync),
                        timeout=600.0  # 10 minutos timeout
                    )
                except asyncio.TimeoutError:
                    raise Exception("Timeout: El procesamiento de emails tardó más de 10 minutos")
            
            if result["success"]:
                # Actualizar estado a completado
                background_operations["email_notifications"][task_id]["status"] = "completed"
                background_operations["email_notifications"][task_id]["result"] = {
                    "total_users_processed": result["total_users_processed"],
                    "remaining_pending_notifications": result["remaining_pending_notifications"],
                    "test_mode_used": test_mode,
                    "force_send_used": force_send,
                    "completed_at": datetime.utcnow().isoformat()
                }
                
                # 🔓 LIBERAR LOCK
                email_notifications_status["running"] = False
                email_notifications_status["current_task_id"] = None
                email_notifications_status["last_result"] = {
                    "success": True,
                    "total_users_processed": result["total_users_processed"],
                    "remaining_pending_notifications": result["remaining_pending_notifications"],
                    "completed_at": datetime.utcnow().isoformat()
                }
                
                logger.info(f"✅ Servicio de email notifications completado: {result['total_users_processed']} usuarios procesados, {result['remaining_pending_notifications']} notificaciones pendientes restantes")
            else:
                raise Exception(result["error"])
            
        finally:
            # Restaurar variable de entorno original
            if original_testing_mode:
                os.environ['TESTING_MODE'] = original_testing_mode
            elif 'TESTING_MODE' in os.environ:
                del os.environ['TESTING_MODE']
        
    except Exception as e:
        logger.error(f"❌ Error en servicio de email notifications: {e}")
        
        # Actualizar estado a error
        background_operations["email_notifications"][task_id]["status"] = "error"
        background_operations["email_notifications"][task_id]["error"] = str(e)
        
        # 🔓 LIBERAR LOCK
        email_notifications_status["running"] = False
        email_notifications_status["current_task_id"] = None
        email_notifications_status["last_result"] = {
            "success": False,
            "error": str(e),
            "completed_at": datetime.utcnow().isoformat()
        }

@app.get("/operations/email-notifications/{task_id}/status")
async def get_email_notifications_status(task_id: str):
    """Consultar estado de una operación de envío de emails de notificaciones"""
    if task_id in background_operations["email_notifications"]:
        operation = background_operations["email_notifications"][task_id]
        elapsed_seconds = (datetime.utcnow() - operation["started"]).total_seconds()
        
        # Calcular tiempo estimado restante basado en el progreso
        estimated_total_time = None
        if operation["status"] == "processing" and elapsed_seconds > 30:
            # Estimación básica: emails suelen tomar 2-5 minutos
            estimated_total_time = 300  # 5 minutos máximo
        
        return {
            "taskId": task_id,
            "status": operation["status"],
            "started": operation["started"].isoformat(),
            "progress": operation.get("progress", "En proceso..."),
            "error": operation.get("error"),
            "result": operation.get("result", {}),
            "elapsed_seconds": elapsed_seconds,
            "estimated_total_seconds": estimated_total_time,
            "is_completed": operation["status"] in ["completed", "error"],
            "is_running": operation["status"] in ["starting", "processing"]
        }
    else:
        raise HTTPException(status_code=404, detail="Email notifications operation not found")

@app.get("/email-notifications/status")
async def get_email_notifications_service_status():
    """Obtener el estado actual del servicio de email notifications"""
    try:
        return {
            "service_running": email_notifications_status["running"],
            "current_task_id": email_notifications_status["current_task_id"],
            "last_run": email_notifications_status["last_run"].isoformat() if email_notifications_status["last_run"] else None,
            "last_result": email_notifications_status["last_result"],
            "total_background_tasks": len(background_operations["email_notifications"])
        }
    except Exception as e:
        logger.error(f"❌ Error obteniendo estado del servicio de email notifications: {e}")
        raise HTTPException(status_code=500, detail=f"Error getting email notifications service status: {str(e)}")

@app.get("/email-notifications/testing-config")
async def get_email_testing_config():
    """Obtener la configuración actual del modo testing para emails"""
    try:
        # Leer configuración actual del environment
        testing_mode = os.getenv('TESTING_MODE', 'true').lower() == 'true'
        testing_email = os.getenv('TESTING_EMAIL', 'nelson.imfeld@teracloud.io')
        skip_if_no_pdf = os.getenv('SKIP_IF_NO_PDF', 'true').lower() == 'true'
        
        return {
            "testing_mode": testing_mode,
            "testing_email": testing_email,
            "skip_if_no_pdf": skip_if_no_pdf,
            "mailchimp_from_email": os.getenv('MAILCHIMP_EMAIL_FROM'),
            "mailchimp_from_name": os.getenv('MAILCHIMP_NAME_FROM'),
            "environment_check": {
                "TESTING_MODE": os.getenv('TESTING_MODE'),
                "TESTING_EMAIL": os.getenv('TESTING_EMAIL'),
                "SKIP_IF_NO_PDF": os.getenv('SKIP_IF_NO_PDF')
            }
        }
    except Exception as e:
        logger.error(f"❌ Error obteniendo configuración de testing: {e}")
        raise HTTPException(status_code=500, detail=f"Error getting testing configuration: {str(e)}")

@app.post("/email-notifications/set-testing-mode")
async def set_email_testing_mode(
    testing_mode: bool = True,
    testing_email: str = "nelson.imfeld@teracloud.io"
):
    """Configurar el modo testing para emails (temporal para esta sesión)"""
    try:
        # Configurar variables de entorno temporalmente
        os.environ['TESTING_MODE'] = 'true' if testing_mode else 'false'
        os.environ['TESTING_EMAIL'] = testing_email
        
        logger.info(f"🧪 Configuración de testing actualizada: TESTING_MODE={testing_mode}, TESTING_EMAIL={testing_email}")
        
        return {
            "success": True,
            "message": "Testing configuration updated for this session",
            "testing_mode": testing_mode,
            "testing_email": testing_email,
            "note": "This configuration is temporary and will reset when the server restarts"
        }
    except Exception as e:
        logger.error(f"❌ Error configurando modo testing: {e}")
        raise HTTPException(status_code=500, detail=f"Error setting testing mode: {str(e)}")

@app.get("/test-mailchimp")
async def test_mailchimp():
    """Endpoint de prueba para verificar configuración de Mailchimp"""
    try:
        await send_update_report(1, 1)  # Datos de prueba
        return {
            "success": True,
            "message": "Email de prueba enviado exitosamente a kurosaki.math@gmail.com",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }

@app.post("/run-particular-notifications-updates")
async def run_particular_notifications_updates(
    background_tasks: BackgroundTasks,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """Ejecutar actualización de expedientes basado en particularNotifications de usuarios"""
    
    # Verificar API key
    verify_api_key(x_api_key)
    
    # Verificar que no se esté ejecutando ya
    if scraper_status["running"]:
        return {
            "success": False,
            "message": "El proceso ya está en ejecución",
            "timestamp": datetime.now().isoformat()
        }
    
    # Generar ID único para este job
    job_id = str(uuid.uuid4())
    
    # Agregar tarea en background
    background_tasks.add_task(
        run_particular_notifications_updates_background,
        job_id=job_id
    )
    
    return {
        "success": True,
        "message": "Proceso de actualización basado en particularNotifications iniciado",
        "job_id": job_id,
        "timestamp": datetime.now().isoformat()
    }

@app.post("/run-public-cases-updates")
async def run_public_cases_updates(
    background_tasks: BackgroundTasks,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """Ejecutar actualización de expedientes públicos previamente descargados"""

    # Verificar API key
    verify_api_key(x_api_key)

    # Verificar que no se esté ejecutando ya
    if scraper_status["running"]:
        return {
            "success": False,
            "message": "El proceso ya está en ejecución",
            "timestamp": datetime.now().isoformat()
        }

    # Generar ID único para este job
    job_id = str(uuid.uuid4())

    # Agregar tarea en background
    background_tasks.add_task(
        run_public_cases_updates_background,
        job_id=job_id
    )

    return {
        "success": True,
        "message": "Proceso de actualización de expedientes públicos iniciado",
        "job_id": job_id,
        "timestamp": datetime.now().isoformat()
    }

@app.post("/run-incomplete-imports-updates")
async def run_incomplete_imports_updates(
    background_tasks: BackgroundTasks,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """Ejecutar actualización de expedientes que no están completamente importados"""
    
    # Verificar API key
    verify_api_key(x_api_key)
    
    # Verificar que no se esté ejecutando ya
    if scraper_status["running"]:
        return {
            "success": False,
            "message": "El proceso ya está en ejecución",
            "timestamp": datetime.now().isoformat()
        }
    
    # Generar ID único para este job
    job_id = str(uuid.uuid4())
    
    # Agregar tarea en background
    background_tasks.add_task(
        run_incomplete_imports_updates_background,
        job_id=job_id
    )
    
    return {
        "success": True,
        "message": "Proceso de actualización de expedientes incompletos iniciado",
        "job_id": job_id,
        "timestamp": datetime.now().isoformat()
    }

@app.get("/get-fully-imported-cases")
async def get_fully_imported_cases(
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """Obtener todos los expedientes que cumplen las condiciones de importación completa"""
    
    # Verificar API key
    verify_api_key(x_api_key)
    
    try:
        # Buscar expedientes que cumplen todas las condiciones
        query = {
            "isImported": True,
            "importState": "success",
            "caseType.typeFields.notesImported": True,
            "caseType.typeFields.actionsImported": True
        }
        
        fully_imported_cases = list(legal_cases.find(query))
        
        # Preparar respuesta con información básica de cada caso
        cases_info = []
        for case in fully_imported_cases:
            case_info = {
                "_id": str(case.get('_id')),
                "number": case.get('caseType', {}).get('typeFields', {}).get('number', 'Sin número'),
                "court": case.get('caseType', {}).get('typeFields', {}).get('court', 'Sin tribunal'),
                "isImported": case.get('isImported'),
                "importState": case.get('importState'),
                "notesImported": case.get('caseType', {}).get('typeFields', {}).get('notesImported'),
                "actionsImported": case.get('caseType', {}).get('typeFields', {}).get('actionsImported'),
                "createdAt": case.get('createdAt', '').isoformat() if case.get('createdAt') else None,
                "updatedAt": case.get('updatedAt', '').isoformat() if case.get('updatedAt') else None
            }
            cases_info.append(case_info)
        
        return {
            "success": True,
            "message": f"Se encontraron {len(fully_imported_cases)} expedientes completamente importados",
            "count": len(fully_imported_cases),
            "cases": cases_info,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"❌ Error obteniendo expedientes completamente importados: {e}")
        return {
            "success": False,
            "message": f"Error obteniendo expedientes: {str(e)}",
            "timestamp": datetime.now().isoformat()
        }

@app.get("/debug-legal-cases-conditions")
async def debug_legal_cases_conditions(
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """Debug endpoint para analizar las condiciones de los legal cases"""
    
    # Verificar API key
    verify_api_key(x_api_key)
    
    try:
        # Contar casos con cada condición individualmente
        total_cases = legal_cases.count_documents({})
        
        condition_counts = {
            "total_cases": total_cases,
            "isImported_true": legal_cases.count_documents({"isImported": True}),
            "isImported_exists": legal_cases.count_documents({"isImported": {"$exists": True}}),
            "importState_success": legal_cases.count_documents({"importState": "success"}),
            "importState_exists": legal_cases.count_documents({"importState": {"$exists": True}}),
            "notesImported_true": legal_cases.count_documents({"caseType.typeFields.notesImported": True}),
            "notesImported_exists": legal_cases.count_documents({"caseType.typeFields.notesImported": {"$exists": True}}),
            "actionsImported_true": legal_cases.count_documents({"caseType.typeFields.actionsImported": True}),
            "actionsImported_exists": legal_cases.count_documents({"caseType.typeFields.actionsImported": {"$exists": True}}),
        }
        
        # Consulta paso a paso
        step_by_step = {}
        
        # Paso 1: isImported: true
        query1 = {"isImported": True}
        step1_cases = list(legal_cases.find(query1).limit(5))
        step_by_step["step1_isImported_true"] = {
            "count": len(step1_cases),
            "sample_cases": [
                {
                    "_id": str(case.get('_id')),
                    "number": case.get('caseType', {}).get('typeFields', {}).get('number', 'Sin número'),
                    "isImported": case.get('isImported'),
                    "importState": case.get('importState'),
                    "notesImported": case.get('caseType', {}).get('typeFields', {}).get('notesImported'),
                    "actionsImported": case.get('caseType', {}).get('typeFields', {}).get('actionsImported'),
                } for case in step1_cases
            ]
        }
        
        # Paso 2: + importState: "success"
        query2 = {"isImported": True, "importState": "success"}
        step2_cases = list(legal_cases.find(query2).limit(5))
        step_by_step["step2_plus_importState"] = {
            "count": legal_cases.count_documents(query2),
            "sample_cases": [
                {
                    "_id": str(case.get('_id')),
                    "number": case.get('caseType', {}).get('typeFields', {}).get('number', 'Sin número'),
                    "isImported": case.get('isImported'),
                    "importState": case.get('importState'),
                    "notesImported": case.get('caseType', {}).get('typeFields', {}).get('notesImported'),
                    "actionsImported": case.get('caseType', {}).get('typeFields', {}).get('actionsImported'),
                } for case in step2_cases
            ]
        }
        
        # Paso 3: + notesImported: true
        query3 = {"isImported": True, "importState": "success", "caseType.typeFields.notesImported": True}
        step3_count = legal_cases.count_documents(query3)
        step_by_step["step3_plus_notesImported"] = {"count": step3_count}
        
        # Paso 4: + actionsImported: true (consulta completa)
        query4 = {
            "isImported": True,
            "importState": "success",
            "caseType.typeFields.notesImported": True,
            "caseType.typeFields.actionsImported": True
        }
        final_count = legal_cases.count_documents(query4)
        step_by_step["step4_final_query"] = {"count": final_count}
        
        return {
            "success": True,
            "condition_counts": condition_counts,
            "step_by_step": step_by_step,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"❌ Error en debug de condiciones: {e}")
        return {
            "success": False,
            "message": f"Error en debug: {str(e)}",
            "timestamp": datetime.now().isoformat()
        }

@app.post("/run-fully-imported-cases-updates")
async def run_fully_imported_cases_updates(
    background_tasks: BackgroundTasks,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """Ejecutar actualización de todos los expedientes completamente importados"""
    
    # Verificar API key
    verify_api_key(x_api_key)
    
    # Verificar que no se esté ejecutando ya
    if scraper_status["running"]:
        return {
            "success": False,
            "message": "El proceso ya está en ejecución",
            "timestamp": datetime.now().isoformat()
        }
    
    # Generar ID único para este job
    job_id = str(uuid.uuid4())
    
    # Agregar tarea en background
    background_tasks.add_task(
        run_fully_imported_cases_updates_background,
        job_id=job_id
    )
    
    return {
        "success": True,
        "message": "Proceso de actualización de expedientes completamente importados iniciado",
        "job_id": job_id,
        "timestamp": datetime.now().isoformat()
    }

async def run_fully_imported_cases_updates_background(job_id: str):
    """Ejecuta la actualización de todos los expedientes completamente importados"""
    try:
        scraper_status["running"] = True
        scraper_status["last_run"] = datetime.now().isoformat()
        scraper_status["current_job"] = job_id
        
        logger.info(f"🔄 Iniciando actualización de expedientes completamente importados (job_id: {job_id})")
        
        # Buscar expedientes que cumplen todas las condiciones
        query = {
            "isImported": True,
            "caseType.typeFields.notesImported": True,
            "caseType.typeFields.actionsImported": True
        }
        
        fully_imported_cases = list(legal_cases.find(query))
        
        if not fully_imported_cases:
            logger.info("✅ No hay expedientes completamente importados para procesar")
            await send_report_email("success", 0, 0)
            return
        
        logger.info(f"📋 Encontrados {len(fully_imported_cases)} expedientes completamente importados")

        # Listar TODOS los casos que se van a procesar
        logger.info("📋 LISTA COMPLETA de casos a procesar:")
        for i, case in enumerate(fully_imported_cases):
            case_info = case.get('caseType', {}).get('typeFields', {})
            case_number = case_info.get('number', 'Sin número')
            case_id = str(case.get('_id'))
            case_credentials = case.get('credentials', [])

            # Información de credenciales
            cred_info = "Sin credenciales"
            if case_credentials:
                cred_usernames = [cred.get('username', 'N/A') for cred in case_credentials]
                cred_info = f"{len(case_credentials)} creds: {', '.join(cred_usernames)}"

            logger.info(f"  📁 #{i+1:3d}: {case_number:15s} | ID: {case_id} | {cred_info}")

        logger.info(f"🎯 Total: {len(fully_imported_cases)} expedientes listos para procesar")

        # Contadores para monitoreo
        total_cases_processed = 0
        total_cases_failed = 0
        total_cases_timeout = 0
        total_cases_skipped = 0
        process_start_time = datetime.now()

        # Contadores para reinicio de sesión
        cases_since_last_restart = 0
        CASES_BEFORE_SESSION_RESTART = 10  # Reiniciar sesión cada 10 casos

        # Procesar cada expediente completamente importado
        for i, legal_case in enumerate(fully_imported_cases):
            case_id = "ID_NO_DISPONIBLE"
            case_number = "NÚMERO_NO_DISPONIBLE"

            try:
                case_id = str(legal_case.get('_id'))
                case_info = legal_case.get('caseType', {}).get('typeFields', {})
                case_number = case_info.get('number', 'Sin número')

                logger.info(f"  📁 Procesando expediente: {case_number} (ID: {case_id})")

                # Verificar si necesitamos reiniciar sesión para evitar bloqueos de PJN
                if cases_since_last_restart >= CASES_BEFORE_SESSION_RESTART:
                    logger.info(f"🔄 REINICIO DE SESIÓN: Procesados {cases_since_last_restart} casos - reiniciando para evitar bloqueos de PJN")

                    # Cerrar navegadores activos si existen (limpieza)
                    try:
                        import subprocess
                        # Matar procesos de Playwright/Chromium para forzar sesión limpia
                        subprocess.run(["pkill", "-f", "chromium"], capture_output=True)
                        subprocess.run(["pkill", "-f", "playwright"], capture_output=True)
                        logger.info("🧹 Navegadores cerrados - sesión será completamente nueva")
                    except Exception as e:
                        logger.warning(f"⚠️ No se pudieron cerrar navegadores: {e}")

                    # Esperar un poco antes del siguiente caso
                    await asyncio.sleep(5)
                    cases_since_last_restart = 0
                    logger.info("✅ Reinicio completado - continuando con sesión fresca")

                # Buscar credencial por username desde el legal case
                case_credentials = legal_case.get('credentials', [])
                logger.info(f"    🔍 Credenciales encontradas en caso: {len(case_credentials)}")
                
                if not case_credentials:
                    logger.warning(f"⚠️ Expediente {case_number} no tiene credenciales asociadas")
                    continue
                
                # Tomar la primera credencial (debería haber solo una)
                case_credential = case_credentials[0]
                cred_username = case_credential.get('username')
                cred_id = case_credential.get('id')
                
                logger.info(f"    🔑 Procesando credencial: username={cred_username}, id={cred_id}")
                
                if not cred_username:
                    logger.warning(f"⚠️ Credencial del expediente {case_number} no tiene username")
                    continue
                
                # Buscar la credencial por username en la colección credentials
                credential_doc = db.credentials.find_one({"credentialType.typeFields.username": cred_username})
                logger.info(f"    🔍 Credencial en BD encontrada por username: {credential_doc is not None}")
                
                if not credential_doc:
                    logger.warning(f"⚠️ Credencial con username {cred_username} no encontrada en BD para expediente {case_number}")
                    continue
                
                # Buscar usuario usando el array lawyers de la credencial
                lawyers_ids = credential_doc.get('lawyers', [])
                logger.info(f"    👥 Lawyers encontrados en credencial: {len(lawyers_ids)}")
                
                if not lawyers_ids:
                    logger.warning(f"⚠️ Credencial con username {cred_username} no tiene lawyers asociados para expediente {case_number}")
                    continue
                
                # Tomar el primer lawyer (debería haber solo uno en la mayoría de casos)
                lawyer_id = lawyers_ids[0]
                user = users.find_one({"_id": lawyer_id})
                logger.info(f"    👤 Usuario encontrado por lawyer_id: {user is not None}")
                
                if not user:
                    logger.warning(f"⚠️ No se encontró usuario con ID {lawyer_id} para expediente {case_number}")
                    continue
                
                # Obtener workspace del usuario
                workspace = None
                if user.get('workspace'):
                    workspace = workspaces.find_one({"_id": user['workspace']})
                
                logger.info(f"    🏢 Workspace encontrado: {workspace is not None}")
                
                if not workspace:
                    logger.warning(f"⚠️ Usuario {user.get('email', 'sin email')} no tiene workspace válido")
                    continue

                # Obtener última fecha de actuación para scraping incremental
                last_action_obj = await get_last_scraped_action_date(case_number)

                if not last_action_obj:
                    logger.info(f"    ℹ️ Expediente {case_number} no tiene actuaciones previas - saltando")
                    total_cases_skipped += 1
                    cases_since_last_restart += 1
                    continue

                last_action_date = last_action_obj.get('loadDate')
                logger.info(f"    📅 Última actuación guardada: {last_action_date.strftime('%d/%m/%Y') if last_action_date else 'N/A'} - buscando actuaciones más recientes")

                # Scraping incremental con timeout
                case_start_time = datetime.now()
                try:
                    # Scraping incremental - solo actuaciones nuevas
                    scraped_data = await scrape_pjn_file_incremental(legal_case, user, workspace, last_action_obj)

                    # Timeout de 2 minutos para guardado en BD
                    await asyncio.wait_for(
                        save_scraped_data(case_id, scraped_data, str(user['_id']), str(workspace['_id'])),
                        timeout=120.0  # 2 minutos
                    )

                    total_cases_processed += 1
                    cases_since_last_restart += 1
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    logger.info(f"  ✅ Expediente {case_number} actualizado incrementalmente en {case_duration:.1f}s")

                except asyncio.TimeoutError:
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    total_cases_timeout += 1
                    cases_since_last_restart += 1  # También incrementar para timeouts
                    logger.error(f"  ⏰⏰⏰ TIMEOUT EN BASE DE DATOS ⏰⏰⏰")
                    logger.error(f"  📁 Expediente: {case_number} (ID: {case_id})")
                    logger.error(f"  ⏱️ Duración: {case_duration:.1f} segundos ({case_duration/60:.1f} minutos)")
                    logger.error(f"  🚨 TIMEOUT EN GUARDADO DE BD (2 minutos) - Continuando con el siguiente caso")
                    logger.error(f"  ⏰⏰⏰ FIN TIMEOUT BD ⏰⏰⏰")

                except asyncio.CancelledError:
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    total_cases_failed += 1
                    cases_since_last_restart += 1  # También incrementar para cancelados
                    logger.error(f"  🚫🚫🚫 PROCESO CANCELADO EXTERNAMENTE 🚫🚫🚫")
                    logger.error(f"  📁 Expediente: {case_number} (ID: {case_id})")
                    logger.error(f"  ⏱️ Duración antes de cancelar: {case_duration:.1f} segundos ({case_duration/60:.1f} minutos)")
                    logger.error(f"  🚨 POSIBLES CAUSAS: Cliente desconectado, navegador cerrado, sistema sobrecargado")
                    logger.error(f"  ✅ CONTINUANDO CON EL SIGUIENTE CASO - El proceso general NO se detiene")
                    logger.error(f"  🚫🚫🚫 FIN PROCESO CANCELADO 🚫🚫🚫")

            except Exception as e:
                total_cases_failed += 1
                cases_since_last_restart += 1  # También incrementar para errores
                logger.error(f"  ❌ Error procesando expediente {case_id}: {e}")
                continue

            # Progreso cada 10 casos procesados
            total_processed_so_far = total_cases_processed + total_cases_failed + total_cases_timeout
            if total_processed_so_far > 0 and total_processed_so_far % 10 == 0:
                elapsed = (datetime.now() - process_start_time).total_seconds()
                logger.info(f"📊 Progreso: {total_processed_so_far}/{len(fully_imported_cases)} casos | ✅ {total_cases_processed} éxito | ❌ {total_cases_failed} error | ⏰ {total_cases_timeout} timeout | {elapsed:.1f}s transcurridos")
        
        process_duration = (datetime.now() - process_start_time).total_seconds()
        total_processed_final = total_cases_processed + total_cases_failed + total_cases_timeout

        scraper_status["last_result"] = "success"
        logger.info(f"✅ Actualización de expedientes completamente importados completada en {process_duration:.1f}s")
        logger.info(f"📊 Estadísticas finales:")
        logger.info(f"  📋 Total casos encontrados: {len(fully_imported_cases)}")
        logger.info(f"  ✅ Casos procesados exitosamente: {total_cases_processed}")
        logger.info(f"  ❌ Casos con errores: {total_cases_failed}")
        logger.info(f"  ⏰ Casos con timeout: {total_cases_timeout}")
        logger.info(f"  🔄 Total procesados: {total_processed_final}")

        # Determinar status del reporte basado en los resultados
        if total_cases_timeout > 0 or total_cases_failed > 0:
            report_status = "partial_success"
            report_message = f"Proceso completado con issues: {total_cases_failed} errores, {total_cases_timeout} timeouts"
        else:
            report_status = "success"
            report_message = f"Proceso completado exitosamente: {total_cases_processed} casos procesados"

        # Enviar reporte con estadísticas detalladas
        if report_status == "success":
            await send_report_email("success", len(fully_imported_cases), total_cases_processed)
        else:
            await send_report_email("partial_success", len(fully_imported_cases), total_cases_processed,
                                   f"Issues encontrados: {total_cases_failed} errores, {total_cases_timeout} timeouts de {len(fully_imported_cases)} casos totales")
        
    except Exception as e:
        scraper_status["last_result"] = f"error: {str(e)}"
        logger.error(f"❌ Error en actualización de expedientes completamente importados (job_id: {job_id}): {e}")
        
        # Enviar reporte de error
        await send_report_email("error", 0, 0, str(e))
    finally:
        scraper_status["running"] = False
        scraper_status["current_job"] = None

@app.post("/run-fully-imported-cases-full-reimport")
async def run_fully_imported_cases_full_reimport(
    background_tasks: BackgroundTasks,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """Ejecutar reimportación completa (desde cero) de todos los expedientes completamente importados"""

    # Verificar API key
    verify_api_key(x_api_key)

    # Verificar que no se esté ejecutando ya
    if scraper_status["running"]:
        return {
            "success": False,
            "message": "El proceso ya está en ejecución",
            "timestamp": datetime.now().isoformat()
        }

    # Generar ID único para este job
    job_id = str(uuid.uuid4())

    # Agregar tarea en background
    background_tasks.add_task(
        run_fully_imported_cases_full_reimport_background,
        job_id=job_id
    )

    return {
        "success": True,
        "message": "Proceso de reimportación completa de expedientes completamente importados iniciado",
        "job_id": job_id,
        "timestamp": datetime.now().isoformat()
    }

async def run_fully_imported_cases_full_reimport_background(job_id: str):
    """Ejecuta la reimportación completa (desde cero) de todos los expedientes completamente importados"""
    try:
        scraper_status["running"] = True
        scraper_status["last_run"] = datetime.now().isoformat()
        scraper_status["current_job"] = job_id

        logger.info(f"🔄 Iniciando reimportación COMPLETA de expedientes completamente importados (job_id: {job_id})")

        # Buscar expedientes que cumplen todas las condiciones
        query = {
            "isImported": True,
            "caseType.typeFields.notesImported": True,
            "caseType.typeFields.actionsImported": True
        }

        fully_imported_cases = list(legal_cases.find(query))

        if not fully_imported_cases:
            logger.info("✅ No hay expedientes completamente importados para procesar")
            await send_report_email("success", 0, 0)
            return

        logger.info(f"📋 Encontrados {len(fully_imported_cases)} expedientes completamente importados")

        # Listar TODOS los casos que se van a procesar
        logger.info("📋 LISTA COMPLETA de casos a procesar:")
        for i, case in enumerate(fully_imported_cases):
            case_info = case.get('caseType', {}).get('typeFields', {})
            case_number = case_info.get('number', 'Sin número')
            case_id = str(case.get('_id'))
            case_credentials = case.get('credentials', [])

            # Información de credenciales
            cred_info = "Sin credenciales"
            if case_credentials:
                cred_usernames = [cred.get('username', 'N/A') for cred in case_credentials]
                cred_info = f"{len(case_credentials)} creds: {', '.join(cred_usernames)}"

            logger.info(f"  📁 #{i+1:3d}: {case_number:15s} | ID: {case_id} | {cred_info}")

        logger.info(f"🎯 Total: {len(fully_imported_cases)} expedientes listos para procesar")

        # Contadores para monitoreo
        total_cases_processed = 0
        total_cases_failed = 0
        total_cases_timeout = 0
        total_cases_skipped = 0
        process_start_time = datetime.now()

        # Contadores para reinicio de sesión
        cases_since_last_restart = 0
        CASES_BEFORE_SESSION_RESTART = 10  # Reiniciar sesión cada 10 casos

        # Procesar cada expediente completamente importado
        for i, legal_case in enumerate(fully_imported_cases):
            case_id = "ID_NO_DISPONIBLE"
            case_number = "NÚMERO_NO_DISPONIBLE"

            try:
                case_id = str(legal_case.get('_id'))
                case_info = legal_case.get('caseType', {}).get('typeFields', {})
                case_number = case_info.get('number', 'Sin número')

                logger.info(f"  📁 Procesando expediente: {case_number} (ID: {case_id})")

                # PRIMERO: Limpiar datos existentes del expediente
                try:
                    pjn_file_oid = ObjectId(case_id)

                    # Eliminar acciones existentes
                    actions_deleted = pjn_actions.delete_many({"pjnFile": pjn_file_oid}).deleted_count
                    logger.info(f"    🗑️ Eliminadas {actions_deleted} acciones existentes")

                    # Eliminar notas existentes
                    notes_deleted = pjn_notes.delete_many({"pjnFile": pjn_file_oid}).deleted_count
                    logger.info(f"    🗑️ Eliminadas {notes_deleted} notas existentes")

                    # Eliminar notificaciones existentes
                    notifications_deleted = pjn_notifications.delete_many({"pjnFile": pjn_file_oid}).deleted_count
                    logger.info(f"    🗑️ Eliminadas {notifications_deleted} notificaciones existentes")

                    # Eliminar participantes existentes
                    participants_deleted = pjn_participants.delete_many({"pjnFile": pjn_file_oid}).deleted_count
                    logger.info(f"    🗑️ Eliminados {participants_deleted} participantes existentes")

                    # Eliminar expertos existentes
                    experts_deleted = pjn_experts.delete_many({"pjnFile": pjn_file_oid}).deleted_count
                    logger.info(f"    🗑️ Eliminados {experts_deleted} expertos existentes")

                except Exception as e:
                    logger.error(f"    ❌ Error en limpieza de datos: {e}")

                # Verificar si necesitamos reiniciar sesión para evitar bloqueos de PJN
                if cases_since_last_restart >= CASES_BEFORE_SESSION_RESTART:
                    logger.info(f"🔄 REINICIO DE SESIÓN: Procesados {cases_since_last_restart} casos - reiniciando para evitar bloqueos de PJN")

                    # Cerrar navegadores activos si existen (limpieza)
                    try:
                        import subprocess
                        # Matar procesos de Playwright/Chromium para forzar sesión limpia
                        subprocess.run(["pkill", "-f", "chromium"], capture_output=True)
                        subprocess.run(["pkill", "-f", "playwright"], capture_output=True)
                        logger.info("🧹 Navegadores cerrados - sesión será completamente nueva")
                    except Exception as e:
                        logger.warning(f"⚠️ No se pudieron cerrar navegadores: {e}")

                    # Esperar un poco antes del siguiente caso
                    await asyncio.sleep(5)
                    cases_since_last_restart = 0
                    logger.info("✅ Reinicio completado - continuando con sesión fresca")

                # Buscar credencial por username desde el legal case
                case_credentials = legal_case.get('credentials', [])
                logger.info(f"    🔍 Credenciales encontradas en caso: {len(case_credentials)}")

                if not case_credentials:
                    logger.warning(f"⚠️ Expediente {case_number} no tiene credenciales asociadas")
                    total_cases_skipped += 1
                    continue

                # Tomar la primera credencial (debería haber solo una)
                case_credential = case_credentials[0]
                cred_username = case_credential.get('username')
                cred_id = case_credential.get('id')

                logger.info(f"    🔑 Procesando credencial: username={cred_username}, id={cred_id}")

                if not cred_username:
                    logger.warning(f"⚠️ Credencial del expediente {case_number} no tiene username")
                    total_cases_skipped += 1
                    continue

                # Buscar la credencial por username en la colección credentials
                credential_doc = db.credentials.find_one({"credentialType.typeFields.username": cred_username})
                logger.info(f"    🔍 Credencial en BD encontrada por username: {credential_doc is not None}")

                if not credential_doc:
                    logger.warning(f"⚠️ Credencial con username {cred_username} no encontrada en BD para expediente {case_number}")
                    total_cases_skipped += 1
                    continue

                # Buscar usuario usando el array lawyers de la credencial
                lawyers_ids = credential_doc.get('lawyers', [])
                logger.info(f"    👥 Lawyers encontrados en credencial: {len(lawyers_ids)}")

                if not lawyers_ids:
                    logger.warning(f"⚠️ Credencial con username {cred_username} no tiene lawyers asociados para expediente {case_number}")
                    total_cases_skipped += 1
                    continue

                # Tomar el primer lawyer (debería haber solo uno en la mayoría de casos)
                lawyer_id = lawyers_ids[0]
                user = users.find_one({"_id": lawyer_id})
                logger.info(f"    👤 Usuario encontrado por lawyer_id: {user is not None}")

                if not user:
                    logger.warning(f"⚠️ No se encontró usuario con ID {lawyer_id} para expediente {case_number}")
                    total_cases_skipped += 1
                    continue

                # Obtener workspace del usuario
                workspace = None
                if user.get('workspace'):
                    workspace = workspaces.find_one({"_id": user['workspace']})

                logger.info(f"    🏢 Workspace encontrado: {workspace is not None}")

                if not workspace:
                    logger.warning(f"⚠️ Usuario {user.get('email', 'sin email')} no tiene workspace válido")
                    total_cases_skipped += 1
                    continue

                # Scraping completo (sin incremental) con timeout
                case_start_time = datetime.now()
                try:
                    # Scraping COMPLETO desde cero - sin skip_notifications
                    scraped_data = await scrape_pjn_file_safe(legal_case, user, workspace, skip_notifications=False)

                    # Timeout de 2 minutos para guardado en BD
                    await asyncio.wait_for(
                        save_scraped_data(case_id, scraped_data, str(user['_id']), str(workspace['_id'])),
                        timeout=120.0  # 2 minutos
                    )

                    total_cases_processed += 1
                    cases_since_last_restart += 1
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    logger.info(f"  ✅ Expediente {case_number} reimportado completamente en {case_duration:.1f}s")

                except asyncio.TimeoutError:
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    total_cases_timeout += 1
                    cases_since_last_restart += 1  # También incrementar para timeouts
                    logger.error(f"  ⏰⏰⏰ TIMEOUT EN BASE DE DATOS ⏰⏰⏰")
                    logger.error(f"  📁 Expediente: {case_number} (ID: {case_id})")
                    logger.error(f"  ⏱️ Duración: {case_duration:.1f} segundos ({case_duration/60:.1f} minutos)")
                    logger.error(f"  🚨 TIMEOUT EN GUARDADO DE BD (2 minutos) - Continuando con el siguiente caso")
                    logger.error(f"  ⏰⏰⏰ FIN TIMEOUT BD ⏰⏰⏰")

                except asyncio.CancelledError:
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    total_cases_failed += 1
                    cases_since_last_restart += 1  # También incrementar para cancelados
                    logger.error(f"  🚫🚫🚫 PROCESO CANCELADO EXTERNAMENTE 🚫🚫🚫")
                    logger.error(f"  📁 Expediente: {case_number} (ID: {case_id})")
                    logger.error(f"  ⏱️ Duración antes de cancelar: {case_duration:.1f} segundos ({case_duration/60:.1f} minutos)")
                    logger.error(f"  🚨 POSIBLES CAUSAS: Cliente desconectado, navegador cerrado, sistema sobrecargado")
                    logger.error(f"  ✅ CONTINUANDO CON EL SIGUIENTE CASO - El proceso general NO se detiene")
                    logger.error(f"  🚫🚫🚫 FIN PROCESO CANCELADO 🚫🚫🚫")

            except Exception as e:
                total_cases_failed += 1
                cases_since_last_restart += 1  # También incrementar para errores
                logger.error(f"  ❌ Error procesando expediente {case_id}: {e}")
                continue

            # Progreso cada 10 casos procesados
            total_processed_so_far = total_cases_processed + total_cases_failed + total_cases_timeout
            if total_processed_so_far > 0 and total_processed_so_far % 10 == 0:
                elapsed = (datetime.now() - process_start_time).total_seconds()
                logger.info(f"📊 Progreso: {total_processed_so_far}/{len(fully_imported_cases)} casos | ✅ {total_cases_processed} éxito | ❌ {total_cases_failed} error | ⏰ {total_cases_timeout} timeout | {elapsed:.1f}s transcurridos")

        process_duration = (datetime.now() - process_start_time).total_seconds()
        total_processed_final = total_cases_processed + total_cases_failed + total_cases_timeout

        scraper_status["last_result"] = "success"
        logger.info(f"✅ Reimportación completa de expedientes completamente importados completada en {process_duration:.1f}s")
        logger.info(f"📊 Estadísticas finales:")
        logger.info(f"  📋 Total casos encontrados: {len(fully_imported_cases)}")
        logger.info(f"  ✅ Casos procesados exitosamente: {total_cases_processed}")
        logger.info(f"  ❌ Casos con errores: {total_cases_failed}")
        logger.info(f"  ⏰ Casos con timeout: {total_cases_timeout}")
        logger.info(f"  ⏭️ Casos saltados: {total_cases_skipped}")
        logger.info(f"  🔄 Total procesados: {total_processed_final}")

        # Determinar status del reporte basado en los resultados
        if total_cases_timeout > 0 or total_cases_failed > 0:
            report_status = "partial_success"
            report_message = f"Proceso completado con issues: {total_cases_failed} errores, {total_cases_timeout} timeouts"
        else:
            report_status = "success"
            report_message = f"Proceso completado exitosamente: {total_cases_processed} casos procesados"

        # Enviar reporte con estadísticas detalladas
        if report_status == "success":
            await send_report_email("success", len(fully_imported_cases), total_cases_processed)
        else:
            await send_report_email("partial_success", len(fully_imported_cases), total_cases_processed,
                                   f"Issues encontrados: {total_cases_failed} errores, {total_cases_timeout} timeouts de {len(fully_imported_cases)} casos totales")

    except Exception as e:
        scraper_status["last_result"] = f"error: {str(e)}"
        logger.error(f"❌ Error en reimportación completa de expedientes completamente importados (job_id: {job_id}): {e}")

        # Enviar reporte de error
        await send_report_email("error", 0, 0, str(e))
    finally:
        scraper_status["running"] = False
        scraper_status["current_job"] = None

@app.post("/run-incremental-cases-updates")
async def run_incremental_cases_updates(
    background_tasks: BackgroundTasks,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """
    Actualización incremental de expedientes: solo carga actuaciones nuevas
    desde la última fecha guardada en BD (loadDate)
    """

    # Verificar API key
    verify_api_key(x_api_key)

    # Verificar que no se esté ejecutando ya
    if scraper_status["running"]:
        return {
            "success": False,
            "message": "El proceso ya está en ejecución",
            "timestamp": datetime.now().isoformat()
        }

    # Generar ID único para este job
    job_id = str(uuid.uuid4())

    # Agregar tarea en background
    background_tasks.add_task(
        run_incremental_cases_updates_background,
        job_id=job_id
    )

    return {
        "success": True,
        "message": "Proceso de actualización incremental de expedientes iniciado",
        "job_id": job_id,
        "timestamp": datetime.now().isoformat()
    }

async def run_incremental_cases_updates_background(job_id: str):
    """Ejecuta la actualización incremental de expedientes completamente importados"""
    try:
        scraper_status["running"] = True
        scraper_status["last_run"] = datetime.now().isoformat()
        scraper_status["current_job"] = job_id

        logger.info(f"🔄 Iniciando actualización INCREMENTAL de expedientes (job_id: {job_id})")

        # Buscar expedientes que cumplen todas las condiciones (mismo criterio que el completo)
        query = {
            "isImported": True,
            "importState": "success",
            "caseType.typeFields.notesImported": True,
            "caseType.typeFields.actionsImported": True
        }

        fully_imported_cases = list(legal_cases.find(query))

        if not fully_imported_cases:
            logger.info("✅ No hay expedientes completamente importados para procesar")
            await send_report_email("success", 0, 0)
            return

        logger.info(f"📋 Encontrados {len(fully_imported_cases)} expedientes para actualización incremental")

        # Listar TODOS los casos que se van a procesar
        logger.info("📋 LISTA COMPLETA de casos para actualización incremental:")
        for i, case in enumerate(fully_imported_cases):
            case_info = case.get('caseType', {}).get('typeFields', {})
            case_number = case_info.get('number', 'Sin número')
            case_id = str(case.get('_id'))
            case_credentials = case.get('credentials', [])

            # Información de credenciales
            cred_info = "Sin credenciales"
            if case_credentials:
                cred_usernames = [cred.get('username', 'N/A') for cred in case_credentials]
                cred_info = f"{len(case_credentials)} creds: {', '.join(cred_usernames)}"

            logger.info(f"  📁 #{i+1:3d}: {case_number:15s} | ID: {case_id} | {cred_info}")

        logger.info(f"🎯 Total: {len(fully_imported_cases)} expedientes listos para actualización incremental")

        # Contadores para monitoreo
        total_cases_processed = 0
        total_cases_failed = 0
        total_cases_timeout = 0
        total_cases_skipped = 0  # Casos sin actuaciones nuevas
        process_start_time = datetime.now()

        # Contadores para reinicio de sesión
        cases_since_last_restart = 0
        CASES_BEFORE_SESSION_RESTART = 10  # Reiniciar sesión cada 10 casos

        # Procesar cada expediente completamente importado
        for i, legal_case in enumerate(fully_imported_cases):
            case_id = "ID_NO_DISPONIBLE"
            case_number = "NÚMERO_NO_DISPONIBLE"

            try:
                case_id = str(legal_case.get('_id'))
                case_info = legal_case.get('caseType', {}).get('typeFields', {})
                case_number = case_info.get('number', 'Sin número')

                logger.info(f"  📁 Procesando expediente incremental: {case_number} (ID: {case_id})")

                # Verificar si necesitamos reiniciar sesión para evitar bloqueos de PJN
                if cases_since_last_restart >= CASES_BEFORE_SESSION_RESTART:
                    logger.info(f"🔄 REINICIO DE SESIÓN: Procesados {cases_since_last_restart} casos - reiniciando para evitar bloqueos de PJN")

                    # Cerrar navegadores activos si existen (limpieza)
                    try:
                        import subprocess
                        # Matar procesos de Playwright/Chromium para forzar sesión limpia
                        subprocess.run(["pkill", "-f", "chromium"], capture_output=True)
                        subprocess.run(["pkill", "-f", "playwright"], capture_output=True)
                        logger.info("🧹 Navegadores cerrados - sesión será completamente nueva")
                    except Exception as e:
                        logger.warning(f"⚠️ No se pudieron cerrar navegadores: {e}")

                    # Esperar un poco antes del siguiente caso
                    await asyncio.sleep(5)
                    cases_since_last_restart = 0
                    logger.info("✅ Reinicio completado - continuando con sesión fresca")

                # Verificar última fecha de actuación para este expediente
                last_action_obj = await get_last_scraped_action_date(case_number)

                if not last_action_obj:
                    logger.info(f"  ℹ️ Expediente {case_number} no tiene actuaciones previas - solo procesando notificaciones y notas")
                    # Sin actuaciones previas, solo chequear notificaciones y notas
                    await process_notes_and_notifications_only(legal_case, case_id)
                    total_cases_skipped += 1
                    cases_since_last_restart += 1
                    continue

                last_action_date = last_action_obj.get('loadDate')
                logger.info(f"  📅 Última actuación guardada: {last_action_date.strftime('%d/%m/%Y') if last_action_date else 'N/A'} - buscando actuaciones más recientes")

                # Buscar credenciales del caso
                case_credentials = legal_case.get('credentials', [])
                logger.info(f"    🔍 Credenciales encontradas en caso: {len(case_credentials)}")

                if not case_credentials:
                    logger.warning(f"⚠️ Expediente {case_number} no tiene credenciales asociadas - solo procesando notificaciones y notas")
                    await process_notes_and_notifications_only(legal_case, case_id)
                    total_cases_skipped += 1
                    cases_since_last_restart += 1
                    continue

                # Tomar la primera credencial
                case_credential = case_credentials[0]
                cred_username = case_credential.get('username')

                if not cred_username:
                    logger.warning(f"⚠️ Credencial del expediente {case_number} no tiene username - solo procesando notificaciones y notas")
                    await process_notes_and_notifications_only(legal_case, case_id)
                    total_cases_skipped += 1
                    cases_since_last_restart += 1
                    continue

                # Buscar la credencial por username en la colección credentials
                credential_doc = db.credentials.find_one({"credentialType.typeFields.username": cred_username})

                if not credential_doc:
                    logger.warning(f"⚠️ Credencial con username {cred_username} no encontrada en BD")
                    await process_notes_and_notifications_only(legal_case, case_id)
                    total_cases_skipped += 1
                    cases_since_last_restart += 1
                    continue

                # Buscar usuario usando el array lawyers de la credencial
                lawyers_ids = credential_doc.get('lawyers', [])

                if not lawyers_ids:
                    logger.warning(f"⚠️ Credencial con username {cred_username} no tiene lawyers asociados")
                    await process_notes_and_notifications_only(legal_case, case_id)
                    total_cases_skipped += 1
                    cases_since_last_restart += 1
                    continue

                # Tomar el primer lawyer
                lawyer_id = lawyers_ids[0]
                user = users.find_one({"_id": lawyer_id})

                if not user:
                    logger.warning(f"⚠️ No se encontró usuario con ID {lawyer_id}")
                    await process_notes_and_notifications_only(legal_case, case_id)
                    total_cases_skipped += 1
                    cases_since_last_restart += 1
                    continue

                # Obtener workspace del usuario
                workspace = None
                if user.get('workspace'):
                    workspace = workspaces.find_one({"_id": user['workspace']})

                if not workspace:
                    logger.warning(f"⚠️ Usuario {user.get('email', 'sin email')} no tiene workspace válido")
                    await process_notes_and_notifications_only(legal_case, case_id)
                    total_cases_skipped += 1
                    cases_since_last_restart += 1
                    continue

                # Realizar scraping incremental con timeout de 30 minutos
                case_start_time = datetime.now()
                try:
                    # Sin timeout general - dejar que complete casos grandes
                    scraped_data = await scrape_pjn_file_incremental(legal_case, user, workspace, last_action_date)

                    # Timeout de 2 minutos para guardado en BD
                    await asyncio.wait_for(
                        save_scraped_data(case_id, scraped_data, str(user['_id']), str(workspace['_id'])),
                        timeout=120.0  # 2 minutos
                    )

                    total_cases_processed += 1
                    cases_since_last_restart += 1
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    logger.info(f"  ✅ Expediente {case_number} actualizado incrementalmente en {case_duration:.1f}s")

                except asyncio.TimeoutError:
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    total_cases_timeout += 1
                    cases_since_last_restart += 1
                    logger.error(f"  ⏰⏰⏰ TIMEOUT EN BASE DE DATOS ⏰⏰⏰")
                    logger.error(f"  📁 Expediente: {case_number} (ID: {case_id})")
                    logger.error(f"  ⏱️ Duración: {case_duration:.1f} segundos ({case_duration/60:.1f} minutos)")
                    logger.error(f"  🚨 TIMEOUT EN GUARDADO DE BD (2 minutos) - Continuando con el siguiente caso")
                    logger.error(f"  ⏰⏰⏰ FIN TIMEOUT BD ⏰⏰⏰")

                except asyncio.CancelledError:
                    case_duration = (datetime.now() - case_start_time).total_seconds()
                    total_cases_failed += 1
                    cases_since_last_restart += 1
                    logger.error(f"  🚫🚫🚫 PROCESO CANCELADO EXTERNAMENTE 🚫🚫🚫")
                    logger.error(f"  📁 Expediente: {case_number} (ID: {case_id})")
                    logger.error(f"  ⏱️ Duración antes de cancelar: {case_duration:.1f} segundos ({case_duration/60:.1f} minutos)")
                    logger.error(f"  🚨 POSIBLES CAUSAS: Cliente desconectado, navegador cerrado, sistema sobrecargado")
                    logger.error(f"  ✅ CONTINUANDO CON EL SIGUIENTE CASO - El proceso general NO se detiene")
                    logger.error(f"  🚫🚫🚫 FIN PROCESO CANCELADO 🚫🚫🚫")

            except Exception as e:
                total_cases_failed += 1
                cases_since_last_restart += 1
                logger.error(f"  ❌ Error procesando expediente {case_id}: {e}")
                continue

            # Progreso cada 10 casos procesados
            total_processed_so_far = total_cases_processed + total_cases_failed + total_cases_timeout + total_cases_skipped
            if total_processed_so_far > 0 and total_processed_so_far % 10 == 0:
                elapsed = (datetime.now() - process_start_time).total_seconds()
                logger.info(f"📊 Progreso incremental: {total_processed_so_far}/{len(fully_imported_cases)} casos | ✅ {total_cases_processed} actualizado | ❌ {total_cases_failed} error | ⏰ {total_cases_timeout} timeout | ⏭️ {total_cases_skipped} saltado | {elapsed:.1f}s transcurridos")

        process_duration = (datetime.now() - process_start_time).total_seconds()
        total_processed_final = total_cases_processed + total_cases_failed + total_cases_timeout + total_cases_skipped

        scraper_status["last_result"] = "success"
        logger.info(f"✅ Actualización incremental de expedientes completada en {process_duration:.1f}s")
        logger.info(f"📊 Estadísticas finales:")
        logger.info(f"  📋 Total casos encontrados: {len(fully_imported_cases)}")
        logger.info(f"  ✅ Casos actualizados exitosamente: {total_cases_processed}")
        logger.info(f"  ❌ Casos con errores: {total_cases_failed}")
        logger.info(f"  ⏰ Casos con timeout: {total_cases_timeout}")
        logger.info(f"  ⏭️ Casos saltados (sin actuaciones nuevas): {total_cases_skipped}")
        logger.info(f"  🔄 Total procesados: {total_processed_final}")

        # Determinar status del reporte basado en los resultados
        if total_cases_timeout > 0 or total_cases_failed > 0:
            report_status = "partial_success"
        else:
            report_status = "success"

        # Enviar reporte con estadísticas detalladas
        if report_status == "success":
            await send_report_email("success", len(fully_imported_cases), total_cases_processed)
        else:
            await send_report_email("partial_success", len(fully_imported_cases), total_cases_processed,
                                   f"Issues encontrados: {total_cases_failed} errores, {total_cases_timeout} timeouts, {total_cases_skipped} saltados de {len(fully_imported_cases)} casos totales")

    except Exception as e:
        scraper_status["last_result"] = f"error: {str(e)}"
        logger.error(f"❌ Error en actualización incremental de expedientes (job_id: {job_id}): {e}")

        # Enviar reporte de error
        await send_report_email("error", 0, 0, str(e))
    finally:
        scraper_status["running"] = False
        scraper_status["current_job"] = None

async def scrape_pjn_file_incremental(legal_case: Dict, user: Dict, workspace: Dict, last_action_obj: Dict):
    """
    Scraping incremental: solo carga elementos nuevos comparando con los últimos procesados
    Usa matching robusto para evitar duplicados en:
    - Actuaciones (type, description, loadDate)
    - Notificaciones (date, description, recipient)
    - Notas (date, intervener, detail)
    - Intervinientes (name, type)
    - Peritos/Expertos (name)
    """
    expediente_number = legal_case.get('caseType', {}).get('typeFields', {}).get('number', '')

    # Obtener últimos elementos procesados de cada tipo
    last_action_date = last_action_obj.get('loadDate')
    last_action_type = last_action_obj.get('type', '')
    last_action_desc = last_action_obj.get('description', '')

    logger.info(f"🔄 Iniciando scraping incremental desde: {last_action_type} - {last_action_date.strftime('%d/%m/%Y') if last_action_date else 'N/A'}")

    # Obtener últimos elementos de otros tipos
    last_notification_obj = await get_last_scraped_notification(expediente_number)
    last_note_obj = await get_last_scraped_note(expediente_number)
    last_participant_obj = await get_last_scraped_participant(expediente_number)
    last_expert_obj = await get_last_scraped_expert(expediente_number)

    # Usar la función normal de scraping (sin notificaciones para el incremental)
    scraped_data = await scrape_pjn_file_safe(legal_case, user, workspace, skip_notifications=True)

    # DEBUG: Ver qué retornó el scraping
    logger.info(f"🔍 DEBUG scrape_pjn_file_safe retornó:")
    logger.info(f"   - Actuaciones: {len(scraped_data.get('actions', []))}")
    logger.info(f"   - Notificaciones: {len(scraped_data.get('notifications', []))}")
    logger.info(f"   - Notas: {len(scraped_data.get('notes', []))}")
    logger.info(f"   - Intervinientes: {len(scraped_data.get('participants', []))}")
    logger.info(f"   - Expertos: {len(scraped_data.get('experts', []))}")

    # === FILTRAR ACTUACIONES ===
    if scraped_data.get('actions'):
        original_count = len(scraped_data['actions'])
        filtered_actions = []
        found_last_action = False

        for action in scraped_data['actions']:
            action_date = action.get('loadDate')
            action_type = action.get('type', '')
            action_desc = action.get('description', '')

            # Matching robusto: comparar type, description y loadDate
            if (action_type == last_action_type and
                action_desc == last_action_desc and
                action_date == last_action_date):
                found_last_action = True
                logger.info(f"✅ Encontrada última actuación procesada: {action_type} - {action_date.strftime('%d/%m/%Y') if action_date else 'N/A'}")
                break

            # Agregar actuaciones más recientes
            if action_date and isinstance(action_date, datetime) and last_action_date:
                if action_date > last_action_date:
                    filtered_actions.append(action)

        scraped_data['actions'] = filtered_actions

        if found_last_action:
            logger.info(f"📊 Actuaciones filtradas: {original_count} total → {len(filtered_actions)} nuevas")
        else:
            logger.warning(f"⚠️ No se encontró coincidencia exacta de última actuación. Usando filtrado por fecha: {len(filtered_actions)} nuevas")

    # === FILTRAR NOTIFICACIONES ===
    if scraped_data.get('notifications') and last_notification_obj:
        original_count = len(scraped_data['notifications'])
        filtered_notifications = []
        found_last_notification = False

        last_notif_date = last_notification_obj.get('date')
        last_notif_desc = last_notification_obj.get('description', '')
        last_notif_recipient = last_notification_obj.get('recipient', '')

        for notification in scraped_data['notifications']:
            notif_date = notification.get('date')
            notif_desc = notification.get('description', '')
            notif_recipient = notification.get('recipient', '')

            # Matching robusto
            if (notif_date == last_notif_date and
                notif_desc == last_notif_desc and
                notif_recipient == last_notif_recipient):
                found_last_notification = True
                logger.info(f"✅ Encontrada última notificación procesada: {notif_date.strftime('%d/%m/%Y') if notif_date else 'N/A'}")
                break

            # Agregar notificaciones más recientes
            if notif_date and isinstance(notif_date, datetime) and last_notif_date:
                if notif_date > last_notif_date:
                    filtered_notifications.append(notification)

        scraped_data['notifications'] = filtered_notifications
        logger.info(f"📊 Notificaciones filtradas: {original_count} total → {len(filtered_notifications)} nuevas")

    # === FILTRAR NOTAS ===
    if scraped_data.get('notes') and last_note_obj:
        original_count = len(scraped_data['notes'])
        filtered_notes = []
        found_last_note = False

        last_note_date = last_note_obj.get('date')
        last_note_intervener = last_note_obj.get('intervener', '')
        last_note_detail = last_note_obj.get('detail', '')

        for note in scraped_data['notes']:
            note_date = note.get('date')
            note_intervener = note.get('intervener', '')
            note_detail = note.get('detail', '')

            # Matching robusto
            if (note_date == last_note_date and
                note_intervener == last_note_intervener and
                note_detail == last_note_detail):
                found_last_note = True
                logger.info(f"✅ Encontrada última nota procesada: {note_date.strftime('%d/%m/%Y') if note_date else 'N/A'}")
                break

            # Agregar notas más recientes
            if note_date and isinstance(note_date, datetime) and last_note_date:
                if note_date > last_note_date:
                    filtered_notes.append(note)

        scraped_data['notes'] = filtered_notes
        logger.info(f"📊 Notas filtradas: {original_count} total → {len(filtered_notes)} nuevas")

    # === FILTRAR INTERVINIENTES ===
    if scraped_data.get('participants') and last_participant_obj:
        original_count = len(scraped_data['participants'])
        filtered_participants = []

        last_participant_name = last_participant_obj.get('name', '')
        last_participant_type = last_participant_obj.get('type', '')

        existing_found = False
        for participant in scraped_data['participants']:
            participant_name = participant.get('name', '')
            participant_type = participant.get('type', '')

            # Matching robusto
            if (participant_name == last_participant_name and
                participant_type == last_participant_type):
                existing_found = True
                logger.info(f"✅ Encontrado último interviniente procesado: {participant_name}")
                continue  # Saltar este y anteriores

            # Solo agregar si aún no encontramos el último procesado
            if not existing_found:
                filtered_participants.append(participant)

        scraped_data['participants'] = filtered_participants if existing_found else scraped_data['participants']
        if existing_found:
            logger.info(f"📊 Intervinientes filtrados: {original_count} total → {len(filtered_participants)} nuevos")

    # === FILTRAR PERITOS/EXPERTOS ===
    if scraped_data.get('experts') and last_expert_obj:
        original_count = len(scraped_data['experts'])
        filtered_experts = []

        last_expert_name = last_expert_obj.get('name', '')

        existing_found = False
        for expert in scraped_data['experts']:
            expert_name = expert.get('name', '')

            # Matching robusto
            if expert_name == last_expert_name:
                existing_found = True
                logger.info(f"✅ Encontrado último perito/experto procesado: {expert_name}")
                continue  # Saltar este y anteriores

            # Solo agregar si aún no encontramos el último procesado
            if not existing_found:
                filtered_experts.append(expert)

        scraped_data['experts'] = filtered_experts if existing_found else scraped_data['experts']
        if existing_found:
            logger.info(f"📊 Peritos/expertos filtrados: {original_count} total → {len(filtered_experts)} nuevos")

    return scraped_data

async def process_notes_and_notifications_only(legal_case: Dict, case_id: str):
    """
    Procesa solo notificaciones y notas para casos sin credenciales válidas
    """
    logger.info(f"📝 Procesando solo notificaciones y notas para caso: {case_id}")

    try:
        # Para casos sin credenciales, intentar scraping público si es posible
        case_info = legal_case.get('caseType', {}).get('typeFields', {})
        jurisdiction = case_info.get('jurisdiction', '')
        number = case_info.get('number', '')
        year = case_info.get('year', '')

        if jurisdiction and number and year:
            logger.info(f"🌐 Intentando scraping público para {jurisdiction} {number}/{year}")
            try:
                # Intentar scraping público solo para notas y notificaciones
                from public_search_service import search_public_case
                public_result = await search_public_case(jurisdiction, number, year)

                if public_result and public_result.get('success'):
                    # Procesar solo notas del resultado público
                    public_data = public_result.get('data', {})
                    if public_data.get('notes'):
                        await save_scraped_data(case_id, {'notes': public_data['notes']}, None, None)
                        logger.info(f"✅ Notas públicas procesadas para {jurisdiction} {number}/{year}")
                    else:
                        logger.info(f"ℹ️ No se encontraron notas públicas para {jurisdiction} {number}/{year}")
                else:
                    logger.info(f"ℹ️ Scraping público no disponible para {jurisdiction} {number}/{year}")

            except Exception as e:
                logger.warning(f"⚠️ Error en scraping público: {e}")
        else:
            logger.info("ℹ️ Datos insuficientes para scraping público")

    except Exception as e:
        logger.error(f"❌ Error procesando notas y notificaciones: {e}")

async def run_subscribed_updates_background(job_id: str):
    """Ejecuta la actualización de expedientes suscritos en background"""
    try:
        scraper_status["running"] = True
        scraper_status["last_run"] = datetime.now().isoformat()
        scraper_status["current_job"] = job_id
        
        logger.info(f"🔄 Iniciando actualización de expedientes suscritos (job_id: {job_id})")
        
        # Importar y ejecutar la función de expedientes suscritos
        from main import run_subscribed_imports
        result = await run_subscribed_imports()
        
        scraper_status["last_result"] = "success"
        logger.info(f"✅ Actualización de expedientes suscritos completada (job_id: {job_id})")
        
    except Exception as e:
        scraper_status["last_result"] = f"error: {str(e)}"
        logger.error(f"❌ Error en actualización de expedientes suscritos (job_id: {job_id}): {e}")
    finally:
        scraper_status["running"] = False
        scraper_status["current_job"] = None

async def run_incomplete_imports_updates_background(job_id: str):
    """Ejecuta la actualización de expedientes que no están completamente importados"""
    try:
        scraper_status["running"] = True
        scraper_status["last_run"] = datetime.now().isoformat()
        scraper_status["current_job"] = job_id
        
        logger.info(f"🔄 Iniciando actualización de expedientes incompletos (job_id: {job_id})")
        
        # Buscar expedientes que no están completamente importados
        incomplete_cases = list(legal_cases.find({
            "$or": [
                {"isImported": {"$ne": True}},
                {"caseType.typeFields.actionsImported": {"$ne": True}},
                {"caseType.typeFields.notesImported": {"$ne": True}}
            ]
        }))
        
        if not incomplete_cases:
            logger.info("✅ No hay expedientes incompletos para procesar")
            await send_report_email("success", 0, 0)
            return
        
        logger.info(f"📋 Encontrados {len(incomplete_cases)} expedientes incompletos")
        
        total_cases_processed = 0
        
        # Procesar cada expediente incompleto
        for legal_case in incomplete_cases:
            try:
                case_id = str(legal_case.get('_id'))
                case_info = legal_case.get('caseType', {}).get('typeFields', {})
                case_number = case_info.get('number', 'Sin número')
                
                logger.info(f"  📁 Procesando expediente incompleto: {case_number} (ID: {case_id})")
                
                # Buscar usuario y workspace asociados
                user = None
                workspace = None
                
                # Buscar por createdBy si existe
                if legal_case.get('createdBy'):
                    user = users.find_one({"_id": legal_case['createdBy']})
                
                # Buscar por workspace si existe
                if legal_case.get('workspace'):
                    workspace = workspaces.find_one({"_id": legal_case['workspace']})
                
                # Si no encontramos usuario/workspace, buscar por credenciales
                if not user or not workspace:
                    credentials = legal_case.get('credentials', [])
                    if credentials:
                        # Buscar usuario que tenga estas credenciales
                        for cred in credentials:
                            cred_username = cred.get('username')
                            if cred_username:
                                user = users.find_one({"credentials": {"$elemMatch": {"username": cred_username}}})
                                if user:
                                    workspace = workspaces.find_one({"_id": user.get('workspace')})
                                    break
                
                if not user or not workspace:
                    logger.warning(f"⚠️ No se encontró usuario/workspace para expediente {case_number}")
                    continue
                
                # Procesar el expediente
                await scrape_pjn_file_safe(legal_case, user, workspace)
                total_cases_processed += 1
                
                logger.info(f"  ✅ Expediente {case_number} procesado exitosamente")
                
            except Exception as e:
                logger.error(f"  ❌ Error procesando expediente {case_id}: {e}")
                continue
        
        scraper_status["last_result"] = "success"
        logger.info(f"✅ Actualización de expedientes incompletos completada")
        logger.info(f"📊 Estadísticas finales: {total_cases_processed} expedientes procesados")
        
        # Enviar reporte de éxito
        await send_report_email("success", len(incomplete_cases), total_cases_processed)
        
    except Exception as e:
        scraper_status["last_result"] = f"error: {str(e)}"
        logger.error(f"❌ Error en actualización de expedientes incompletos (job_id: {job_id}): {e}")
        
        # Enviar reporte de error
        await send_report_email("error", 0, 0, str(e))
    finally:
        scraper_status["running"] = False
        scraper_status["current_job"] = None

async def run_particular_notifications_updates_background(job_id: str):
    """Ejecuta la actualización basada en particularNotifications de usuarios"""
    try:
        scraper_status["running"] = True
        scraper_status["last_run"] = datetime.now().isoformat()
        scraper_status["current_job"] = job_id
        
        logger.info(f"🔄 Iniciando actualización basada en particularNotifications (job_id: {job_id})")
        
        # Buscar usuarios con particularNotifications
        users_with_notifications = list(users.find({
            "particularNotifications": {"$exists": True, "$ne": []}
        }))
        
        if not users_with_notifications:
            logger.info("✅ No hay usuarios con particularNotifications configuradas")
            return
        
        logger.info(f"📋 Encontrados {len(users_with_notifications)} usuarios con particularNotifications")
        
        total_cases_processed = 0
        
        # Procesar cada usuario
        for user in users_with_notifications:
            try:

                user_id = user.get('_id')
                user_email = user.get('email', 'Sin email')
                particular_notifications = user.get('particularNotifications', [])
                
                logger.info(f"👤 Procesando usuario: {user_email} ({len(particular_notifications)} notificaciones)")
                
                # Obtener workspace del usuario
                workspace = None
                if user.get('workspace'):
                    workspace = workspaces.find_one({"_id": user['workspace']})
                
                if not workspace:
                    logger.warning(f"⚠️ Usuario {user_email} no tiene workspace válido")
                    continue
                
                # Procesar cada expediente en particularNotifications
                for notification in particular_notifications:
                    try:

                        case_id = notification.get('_id')
                        if not case_id:
                            continue
                        
                        # Buscar el legal case por ID (LÓGICA ORIGINAL)
                        legal_case = legal_cases.find_one({"_id": ObjectId(case_id)})
                        if not legal_case:
                            logger.warning(f"⚠️ Expediente {case_id} no encontrado")
                            continue
                        
                        case_info = legal_case.get('caseType', {}).get('typeFields', {})
                        case_number = case_info.get('number', 'Sin número')
                        
                        logger.info(f"  📁 Actualizando expediente: {case_number} (ID: {case_id})")
                        
                        # Verificar que el legal case tenga credenciales asociadas
                        case_credentials = legal_case.get('credentials', [])
                        if not case_credentials:
                            logger.warning(f"⚠️ Expediente {case_number} no tiene credenciales asociadas - saltando")
                            continue
                        
                        # Verificar que alguna credencial del caso coincida con las del usuario
                        case_usernames = {cred.get('username') for cred in case_credentials if cred.get('username')}
                                                               
                        try:
                            logger.info(f"  🔍 Obteniendo última actuación para {case_number}")
                            last_action_obj = await get_last_scraped_action_date(case_number)
                            logger.info(f"  📊 Resultado get_last_scraped_action_date: {type(last_action_obj)} - {last_action_obj}")
                        except Exception as e:
                            logger.error(f"  ❌ Error en get_last_scraped_action_date: {e}")
                            last_action_obj = None
                        
                        if not last_action_obj:
                            logger.info(f"  ℹ️ Expediente {case_number} no tiene actuaciones previas - usando scraping completo")
                            scraped_data = await scrape_pjn_file_safe(legal_case, user, workspace)
                        else:
                            logger.info(f"  🔄 Usando scraping incremental para expediente {case_number}")
                            scraped_data = await scrape_pjn_file_incremental(legal_case, user, workspace, last_action_obj)
                        
                        # Guardar los datos scrapeados en la base de datos
                        await save_scraped_data(case_id, scraped_data, str(user['_id']), str(workspace['_id']))
                        
                        total_cases_processed += 1
                        
                        logger.info(f"  ✅ Expediente {case_number} actualizado exitosamente")
                        
                    except Exception as e:
                        logger.error(f"  ❌ Error actualizando expediente {case_id}: {e}")
                        continue
                        
            except Exception as e:
                logger.error(f"❌ Error procesando usuario {user_email}: {e}")
                continue
        
        scraper_status["last_result"] = "success"
        logger.info(f"✅ Actualización basada en particularNotifications completada")
        logger.info(f"📊 Estadísticas finales: {total_cases_processed} expedientes procesados")
        
        # Enviar reporte de éxito
        await send_report_email("success", len(users_with_notifications), total_cases_processed)
        
    except Exception as e:
        scraper_status["last_result"] = f"error: {str(e)}"
        logger.error(f"❌ Error en actualización basada en particularNotifications (job_id: {job_id}): {e}")
        
        # Enviar reporte de error
        await send_report_email("error", 0, 0, str(e))
    finally:
        scraper_status["running"] = False
        scraper_status["current_job"] = None

async def run_public_cases_updates_background(job_id: str):
    """Ejecuta la actualización de expedientes públicos previamente descargados"""
    try:
        scraper_status["running"] = True
        scraper_status["last_run"] = datetime.now().isoformat()
        scraper_status["current_job"] = job_id

        logger.info(f"🔄 Iniciando actualización de expedientes públicos (job_id: {job_id})")

        # Buscar todos los expedientes públicos previamente importados
        public_cases_query = {
            "isImported": True,
            "caseType.typeFields.isPublicSearch": True,
            "$or": [
                {"credentials": {"$exists": False}},
                {"credentials": []},
                {"credentials": None},
                {"credentials.isPublic": True}
            ]
        }

        public_cases = list(legal_cases.find(public_cases_query))

        if not public_cases:
            logger.info("✅ No hay expedientes públicos para actualizar")
            return

        logger.info(f"📋 Encontrados {len(public_cases)} expedientes públicos para actualizar")

        total_cases_processed = 0
        total_cases_failed = 0

        # Importar la función de scraping público
        from public_search_service import scrape_expediente_public_incremental, perform_public_search

        # Procesar cada expediente público
        for case in public_cases:
            try:
                case_id = str(case.get('_id'))
                case_info = case.get('caseType', {}).get('typeFields', {})
                case_number = case_info.get('number', 'Sin número')
                jurisdiction = case_info.get('jurisdiction', '')

                logger.info(f"  📁 Actualizando expediente público: {case_number} (ID: {case_id})")

                # Extraer número y año del expediente
                # Formato: "CNT 046618/2009" o "046618/2009"
                if '/' in case_number:
                    parts = case_number.split('/')
                    if len(parts) == 2:
                        number_part = parts[0].strip().split()[-1]  # Tomar la última parte antes de /
                        year_part = parts[1].strip()

                        logger.info(f"  🔍 Scraping: jurisdiction={jurisdiction}, number={number_part}, year={year_part}")

                        # Hacer scraping público incremental
                        scraped_data = await scrape_expediente_public_incremental(
                            case_id=case_id,
                            jurisdiction=jurisdiction,
                            number=number_part,
                            year=year_part
                        )

                        # Verificar si el scraping fue exitoso
                        if scraped_data and scraped_data.get("success", False):
                            # Guardar solo los datos nuevos (la función incremental ya filtra duplicados)
                            await save_scraped_data(case_id, scraped_data, None, None)

                            total_cases_processed += 1
                            logger.info(f"  ✅ Expediente público {case_number} actualizado exitosamente")
                        else:
                            logger.warning(f"  ⚠️ Expediente público {case_number} no encontrado o sin datos")
                            total_cases_failed += 1
                    else:
                        logger.warning(f"  ⚠️ Formato de número de expediente inválido: {case_number}")
                        total_cases_failed += 1
                else:
                    logger.warning(f"  ⚠️ Número de expediente sin formato estándar: {case_number}")
                    total_cases_failed += 1

            except Exception as e:
                logger.error(f"  ❌ Error actualizando expediente público {case_id}: {e}")
                import traceback
                logger.error(f"  ❌ Traceback: {traceback.format_exc()}")
                total_cases_failed += 1
                continue

        scraper_status["last_result"] = "success"
        logger.info(f"✅ Actualización de expedientes públicos completada")
        logger.info(f"📊 Estadísticas finales:")
        logger.info(f"   - Expedientes procesados: {total_cases_processed}")
        logger.info(f"   - Expedientes fallidos: {total_cases_failed}")
        logger.info(f"   - Total expedientes: {len(public_cases)}")

        # Enviar reporte de éxito (adaptado para expedientes públicos)
        await send_public_cases_report_email("success", len(public_cases), total_cases_processed, total_cases_failed)

    except Exception as e:
        scraper_status["last_result"] = f"error: {str(e)}"
        logger.error(f"❌ Error en actualización de expedientes públicos (job_id: {job_id}): {e}")
        import traceback
        logger.error(f"❌ Traceback: {traceback.format_exc()}")

        # Enviar reporte de error
        await send_public_cases_report_email("error", 0, 0, 0, str(e))
    finally:
        scraper_status["running"] = False
        scraper_status["current_job"] = None

async def send_public_cases_report_email(status, total_cases, cases_processed, cases_failed, error_msg=None):
    """Envía reporte por email para actualización de expedientes públicos"""
    import requests

    try:
        api_key = os.getenv('MAILCHIMP_API_KEY')
        if not api_key:
            logger.warning("⚠️ MAILCHIMP_API_KEY no configurado - saltando envío de email")
            return

        if status == "success":
            html_content = f"""
            <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2c3e50;">📋 Reporte de Actualización de Expedientes Públicos</h2>
                <p><strong>Fecha:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>

                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                    <h3 style="color: #495057;">📊 Resumen de la Operación:</h3>
                    <ul style="list-style-type: none; padding: 0;">
                        <li style="padding: 5px 0;">📁 <strong>Total expedientes:</strong> {total_cases}</li>
                        <li style="padding: 5px 0;">✅ <strong>Actualizados exitosamente:</strong> {cases_processed}</li>
                        <li style="padding: 5px 0;">❌ <strong>Fallidos:</strong> {cases_failed}</li>
                        <li style="padding: 5px 0;">🔄 <strong>Proceso:</strong> Actualización incremental de expedientes públicos</li>
                    </ul>
                </div>

                <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0;">
                    <h3 style="color: #155724;">✅ Estado:</h3>
                    <p style="color: #155724; font-weight: bold;">Actualización completada exitosamente</p>
                    <p>Se han actualizado todos los expedientes públicos previamente importados.</p>
                </div>

                <div style="background-color: #e8f4fd; padding: 15px; border-radius: 5px; margin: 20px 0;">
                    <h3 style="color: #0c5460;">🔄 Detalles del Proceso:</h3>
                    <p>• Se procesaron expedientes públicos sin credenciales</p>
                    <p>• Se actualizaron solo las actuaciones más recientes (incremental)</p>
                    <p>• Se actualizaron notas, peritos y fiscales</p>
                    <p>• Se aplicó detección de duplicados automática</p>
                </div>

                <hr style="margin: 30px 0;">
                <p style="color: #6c757d; font-size: 12px;"><em>Este es un reporte automático del sistema de actualización de expedientes públicos de Ubuntu Law.</em></p>
            </body>
            </html>
            """
            subject = f"📋 Reporte de Actualización de Expedientes Públicos - {datetime.now().strftime('%Y-%m-%d %H:%M')}"
        else:
            html_content = f"""
            <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #dc3545;">❌ Error en Actualización de Expedientes Públicos</h2>
                <p><strong>Fecha:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>

                <div style="background-color: #f8d7da; padding: 20px; border-radius: 5px; margin: 20px 0;">
                    <h3 style="color: #721c24;">❌ Error:</h3>
                    <p style="color: #721c24;">{error_msg}</p>
                </div>

                <hr style="margin: 30px 0;">
                <p style="color: #6c757d; font-size: 12px;"><em>Este es un reporte automático del sistema de actualización de expedientes públicos de Ubuntu Law.</em></p>
            </body>
            </html>
            """
            subject = f"❌ Error en Actualización de Expedientes Públicos - {datetime.now().strftime('%Y-%m-%d %H:%M')}"

        url = "https://mandrillapp.com/api/1.0/messages/send"

        data = {
            "key": api_key,
            "message": {
                "html": html_content,
                "subject": subject,
                "from_email": "noreply@ubuntulaw.com",
                "from_name": "Ubuntu Law System",
                "to": [
                    {
                        "email": "kurosaki.math@gmail.com",
                        "name": "Matheus Oliveira",
                        "type": "to"
                    }
                ]
            }
        }

        response = requests.post(url, json=data)

        if response.status_code == 200:
            logger.info("✅ Reporte de expedientes públicos enviado exitosamente")
        else:
            logger.error(f"❌ Error enviando reporte: {response.status_code} - {response.text}")

    except Exception as e:
        logger.error(f"❌ Error enviando email de reporte de expedientes públicos: {e}")

async def send_report_email(status, users_processed, cases_processed, error_msg=None):
    """Envía reporte por email - tanto para éxito como para error"""
    try:
        if status == "success":
            await send_update_report(users_processed, cases_processed)
            logger.info("✅ Reporte de éxito enviado a kurosaki.math@gmail.com")
        else:
            await send_error_report(error_msg)
            logger.info("✅ Reporte de error enviado a kurosaki.math@gmail.com")
    except Exception as e:
        logger.error(f"❌ Error enviando email: {e}")

async def send_update_report(users_processed, cases_processed):
    """Envía reporte de actualización por email usando Mandrill"""
    import requests
    
    # Configuración Mandrill
    api_key = os.getenv('MAILCHIMP_API_KEY')
    if not api_key:
        raise Exception("MAILCHIMP_API_KEY no configurado en variables de entorno")
    
    # Cuerpo del email HTML
    html_content = f"""
    <html>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c3e50;">📋 Reporte de Actualización de Expedientes</h2>
        <p><strong>Fecha:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
        
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #495057;">📊 Resumen de la Operación:</h3>
            <ul style="list-style-type: none; padding: 0;">
                <li style="padding: 5px 0;">👥 <strong>Usuarios procesados:</strong> {users_processed}</li>
                <li style="padding: 5px 0;">📁 <strong>Expedientes actualizados:</strong> {cases_processed}</li>
                <li style="padding: 5px 0;">🔄 <strong>Proceso:</strong> Actualización basada en particularNotifications</li>
            </ul>
        </div>
        
        <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #155724;">✅ Estado:</h3>
            <p style="color: #155724; font-weight: bold;">Actualización completada exitosamente</p>
            <p>Se han actualizado todos los expedientes configurados en particularNotifications de los usuarios activos.</p>
        </div>
        
        <div style="background-color: #e8f4fd; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #0c5460;">🔄 Detalles del Proceso:</h3>
            <p>• Se procesaron usuarios con particularNotifications configuradas</p>
            <p>• Se actualizaron acciones, notas y participantes de cada expediente</p>
            <p>• Se descargaron PDFs de nuevas actuaciones</p>
            <p>• Se aplicó detección de duplicados automática</p>
        </div>
        
        <hr style="margin: 30px 0;">
        <p style="color: #6c757d; font-size: 12px;"><em>Este es un reporte automático del sistema de actualización de expedientes de Ubuntu Law.</em></p>
    </body>
    </html>
    """
    
    # URL de Mandrill API
    url = "https://mandrillapp.com/api/1.0/messages/send"
    
    data = {
        "key": api_key,
        "message": {
            "html": html_content,
            "subject": f"📋 Reporte de Actualización de Expedientes - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
            "from_email": "noreply@ubuntulaw.com",
            "from_name": "Ubuntu Law System",
            "to": [
                {
                    "email": "kurosaki.math@gmail.com",
                    "name": "Matheus Oliveira",
                    "type": "to"
                }
            ]
        }
    }
    
    # Enviar email
    response = requests.post(url, json=data)
    
    if response.status_code != 200:
        raise Exception(f"Error enviando email: {response.status_code} - {response.text}")

async def send_error_report(error_msg):
    """Envía reporte de error por email usando Mandrill"""
    import requests
    
    api_key = os.getenv('MAILCHIMP_API_KEY')
    if not api_key:
        raise Exception("MAILCHIMP_API_KEY no configurado")
    
    html_content = f"""
    <html>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc3545;">❌ Error en Actualización de Expedientes</h2>
        <p><strong>Fecha:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
        
        <div style="background-color: #f8d7da; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #dc3545;">
            <h3 style="color: #721c24;">⚠️ Error Detectado:</h3>
            <p style="color: #721c24; font-family: monospace; background-color: #fff; padding: 10px; border-radius: 3px;">{error_msg}</p>
        </div>
        
        <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #856404;">🔧 Acción Requerida:</h3>
            <p>El proceso de actualización de expedientes ha fallado. Se requiere revisión manual.</p>
        </div>
        
        <hr style="margin: 30px 0;">
        <p style="color: #6c757d; font-size: 12px;"><em>Reporte automático de error - Ubuntu Law System</em></p>
    </body>
    </html>
    """
    
    url = "https://mandrillapp.com/api/1.0/messages/send"
    
    data = {
        "key": api_key,
        "message": {
            "html": html_content,
            "subject": f"❌ ERROR - Actualización de Expedientes - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
            "from_email": "noreply@ubuntulaw.com",
            "from_name": "Ubuntu Law System",
            "to": [
                {
                    "email": "kurosaki.math@gmail.com",
                    "name": "Matheus Oliveira",
                    "type": "to"
                }
            ]
        }
    }
    
    response = requests.post(url, json=data)
    
    if response.status_code != 200:
        raise Exception(f"Error enviando email de error: {response.status_code} - {response.text}")

@app.get("/check-missing-updates")
async def check_missing_updates(
    hours_ago: int = 24,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """Identifica expedientes que NO fueron actualizados en las últimas X horas"""

    verify_api_key(x_api_key)

    try:
        # Fecha límite (hace X horas)
        cutoff_date = datetime.utcnow() - timedelta(hours=hours_ago)

        # Buscar expedientes completamente importados
        query = {
            "isImported": True,
            "caseType.typeFields.notesImported": True,
            "caseType.typeFields.actionsImported": True
        }

        all_cases = list(legal_cases.find(query))

        # Separar en actualizados vs no actualizados
        updated_cases = []
        missing_cases = []

        for case in all_cases:
            last_update = case.get('caseType', {}).get('typeFields', {}).get('lastActionsUpdateDate')
            case_credentials = case.get('credentials', [])

            # Verificar si tiene datos en BD
            case_id = case.get('_id')
            actions_count = pjn_actions.count_documents({"pjnFile": case_id})
            notes_count = pjn_notes.count_documents({"pjnFile": case_id})
            participants_count = pjn_participants.count_documents({"pjnFile": case_id})

            case_info = {
                "_id": str(case_id),
                "number": case.get('caseType', {}).get('typeFields', {}).get('number', 'Sin número'),
                "jurisdiction": case.get('caseType', {}).get('typeFields', {}).get('jurisdiction', 'Sin jurisdicción'),
                
                "cover": case.get('caseType', {}).get('typeFields', {}).get('cover', 'Sin carátula'),
                "lastActionsUpdateDate": last_update.isoformat() if last_update else None,
                "credentials_count": len(case_credentials),
                "has_credentials": len(case_credentials) > 0,
                "credentials_usernames": [c.get('username', 'N/A') for c in case_credentials],
                "data_in_db": {
                    "actions": actions_count,
                    "notes": notes_count,
                    "participants": participants_count
                },
                "potential_issues": []
            }

            # Detectar posibles problemas
            if len(case_credentials) == 0:
                case_info["potential_issues"].append("Sin credenciales")
            if actions_count == 0:
                case_info["potential_issues"].append("Sin acciones en BD")
            if notes_count == 0:
                case_info["potential_issues"].append("Sin notas en BD")
            if participants_count == 0:
                case_info["potential_issues"].append("Sin participantes en BD")

            if last_update and last_update >= cutoff_date:
                updated_cases.append(case_info)
            else:
                missing_cases.append(case_info)

        return {
            "success": True,
            "cutoff_date": cutoff_date.isoformat(),
            "hours_ago": hours_ago,
            "total_cases": len(all_cases),
            "updated_count": len(updated_cases),
            "missing_count": len(missing_cases),
            "updated_cases": updated_cases,
            "missing_cases": missing_cases,
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error verificando actualizaciones faltantes: {e}")
        return {
            "success": False,
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8081))
    uvicorn.run(app, host="0.0.0.0", port=port)

@app.post("/legalCases/public/updateAll")
async def update_all_public_cases(background_tasks: BackgroundTasks):
    """Actualizar todos los expedientes públicos del sistema"""
    try:
        # Buscar todos los expedientes públicos
        public_cases = list(legal_cases.find({
            "caseType.typeFields.isPublicSearch": True,
            "isArchived": False
        }))
        
        if not public_cases:
            return {"success": True, "message": "No public cases found", "totalCases": 0}
        
        logger.info(f"📋 Encontrados {len(public_cases)} expedientes públicos para actualizar")
        
        # Programar actualización en background
        background_tasks.add_task(update_all_public_cases_background, public_cases)
        
        return {
            "success": True,
            "message": f"Update scheduled for {len(public_cases)} public cases",
            "totalCases": len(public_cases)
        }
        
    except Exception as e:
        logger.error(f"Error scheduling public cases update: {e}")
        return {"success": False, "error": str(e)}

async def update_all_public_cases_background(public_cases: List[Dict]):
    """Actualizar expedientes públicos en background"""
    try:
        for i, case in enumerate(public_cases):
            try:
                case_id = str(case["_id"])
                number = case["caseType"]["typeFields"]["number"]
                jurisdiction = case["caseType"]["typeFields"]["jurisdiction"]
                
                logger.info(f"🔄 [{i+1}/{len(public_cases)}] Actualizando expediente público: {jurisdiction} {number}")
                
                # Extraer number y year
                parts = number.split('/')
                if len(parts) != 2:
                    logger.error(f"Invalid number format: {number}")
                    continue
                
                # Actualización incremental
                result = await scrape_expediente_public_incremental(case_id, jurisdiction, parts[0], parts[1])
                
                if result.get("success"):
                    # Actualizar BD con datos incrementales
                    await save_scraped_data(case_id, result, None, None, None)
                    logger.info(f"✅ Expediente {number} actualizado incrementalmente")
                else:
                    logger.error(f"❌ Error actualizando {number}: {result.get('error')}")
                
                # Delay entre actualizaciones
                if i < len(public_cases) - 1:
                    await asyncio.sleep(2)
                    
            except Exception as e:
                logger.error(f"❌ Error procesando expediente {case.get('_id')}: {e}")
                continue
        
        logger.info(f"✅ Actualización masiva de expedientes públicos completada")
        
    except Exception as e:
        logger.error(f"❌ Error en actualización masiva: {e}")
