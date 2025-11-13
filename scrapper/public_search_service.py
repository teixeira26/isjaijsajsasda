#!/usr/bin/env python3
"""
Servicio de búsqueda pública para Ubuntu Law Python
Contiene toda la funcionalidad relacionada con la búsqueda pública de expedientes
"""

import os
import requests
from bs4 import BeautifulSoup
import re
import logging
from datetime import datetime
from typing import Optional, Dict, Any, List
from bson import ObjectId
from playwright.async_api import async_playwright
import aiohttp
from fastapi import HTTPException, BackgroundTasks
from pydantic import BaseModel

# Configurar logging
logger = logging.getLogger(__name__)

# Mapeo de jurisdicciones (importado del archivo principal)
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

# Configuración para testing
try:
    from config import TESTING_MODE, MAX_PAGES_TESTING
except ImportError:
    TESTING_MODE = False
    MAX_PAGES_TESTING = {
        "actions": 2,
        "notifications": 2,
        "notes": 2,
        "participants": 1
    }

# Configuración para Docker
try:
    from docker_config import get_full_browser_config
except ImportError:
    def get_full_browser_config():
        return {"headless": True}

# Configuración para Node.js backend
NODEJS_BACKEND_URL = os.getenv('NODEJS_BACKEND_URL')
PYTHON_SCRAPPER_X_KEY_TOKEN = os.getenv('PYTHON_SCRAPPER_X_KEY_TOKEN')

# Modelos Pydantic para búsqueda pública
class PublicSearchRequest(BaseModel):
    jurisdiction: str  # Código de jurisdicción (ej: "1" para CIV)
    number: str        # Número del expediente
    year: str          # Año del expediente
    username: Optional[str] = None  # CUIT del usuario para asociar el expediente (opcional para búsquedas públicas)
    workspace_id: Optional[str] = None  # ID del workspace al que se agregará el caso público (opcional)
    user_id: str  # ID real del usuario para notificaciones
    case_id: Optional[str] = None  # ID del caso ya creado en Node.js (para actualizar en lugar de crear)

class PublicSearchResponse(BaseModel):
    success: bool
    data: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    timestamp: str 

def notify_nodejs_public_search(user_id: str, workspace_id: str, search_value: str, status: str, data: Dict = None, error: str = None):
    """Enviar notificación a Node.js para búsqueda pública"""
    logger.warning("🔕 Notificaciones temporalmente deshabilitadas - endpoint no disponible")
    return
    
    if not NODEJS_BACKEND_URL or not PYTHON_SCRAPPER_X_KEY_TOKEN:
        logger.warning("⚠️ Node.js backend no configurado - notificación omitida")
        return

    try:
        payload = {
            "userId": user_id,
            "workspaceId": workspace_id,
            "searchValue": search_value,
            "status": status  # SUCCESS, NOT_FOUND, ERROR
        }

        if data:
            payload["data"] = data

        if error:
            payload["error"] = error

        response = requests.post(
            f"{NODEJS_BACKEND_URL}/api/python/public-search-notification",
            json=payload,
            headers={
                "X-API-Key": PYTHON_SCRAPPER_X_KEY_TOKEN,
                "Content-Type": "application/json"
            },
            timeout=10
        )
        response.raise_for_status()
        logger.info(f"✅ Notificación de búsqueda pública enviada a Node.js: {status}")
    except Exception as e:
        logger.error(f"❌ Error notificando búsqueda pública a Node.js: {e}")

def notify_nodejs_public_add(user_id: str, workspace_id: str, case_id: str, status: str, error: str = None, last_action_pdf_url: str = None, assignees: list = None):
    """Enviar notificación a Node.js cuando termina de agregar expediente público"""
    logger.warning("🔕 Notificaciones public-add temporalmente deshabilitadas - endpoint no disponible")
    return
    
    if not NODEJS_BACKEND_URL or not PYTHON_SCRAPPER_X_KEY_TOKEN:
        logger.warning("⚠️ Node.js backend no configurado - notificación omitida")
        logger.warning(f"⚠️ NODEJS_BACKEND_URL: {NODEJS_BACKEND_URL}")
        logger.warning(f"⚠️ PYTHON_SCRAPPER_X_KEY_TOKEN: {'*' * 10 if PYTHON_SCRAPPER_X_KEY_TOKEN else 'None'}")
        return

    try:
        payload = {
            "userId": user_id,
            "workspaceId": workspace_id,
            "caseId": case_id,
            "status": status  # SUCCESS, ERROR, LOADING
        }

        if error:
            payload["error"] = error

        # Agregar datos adicionales cuando el scraping es exitoso (como expedientes no públicos)
        if status == "SUCCESS":
            payload["lastActionPdfUrl"] = last_action_pdf_url
            payload["assignees"] = assignees if assignees else []
            payload["importState"] = "success"  # Incluir estado final para actualizar el listado

        url = f"{NODEJS_BACKEND_URL}/api/python/public-add-notification"
        logger.info(f"📤 === ENVIANDO NOTIFICACIÓN PUBLIC-ADD ===")
        logger.info(f"📤 URL: {url}")
        logger.info(f"📤 Payload: {payload}")
        logger.info(f"📤 Headers: X-API-Key: {'*' * 10}")

        response = requests.post(
            url,
            json=payload,
            headers={
                "X-API-Key": PYTHON_SCRAPPER_X_KEY_TOKEN,
                "Content-Type": "application/json"
            },
            timeout=10
        )

        logger.info(f"📤 Respuesta status code: {response.status_code}")
        logger.info(f"📤 Respuesta body: {response.text[:200]}")

        response.raise_for_status()
        logger.info(f"✅ Notificación de adición pública enviada a Node.js: {status}")
    except requests.exceptions.ConnectionError as e:
        logger.error(f"❌ ERROR DE CONEXIÓN - Node.js backend no está accesible: {e}")
        logger.error(f"❌ URL intentada: {NODEJS_BACKEND_URL}")
        logger.error(f"❌ ¿Está corriendo el backend de Node.js en {NODEJS_BACKEND_URL}?")
    except requests.exceptions.Timeout as e:
        logger.error(f"❌ TIMEOUT - Node.js backend no respondió en 10 segundos: {e}")
    except requests.exceptions.HTTPError as e:
        logger.error(f"❌ ERROR HTTP - Node.js respondió con error: {e}")
        logger.error(f"❌ Status code: {response.status_code}")
        logger.error(f"❌ Response: {response.text}")
    except Exception as e:
        logger.error(f"❌ Error notificando adición pública a Node.js: {e}")
        logger.error(f"❌ Tipo de error: {type(e)}")
        import traceback
        logger.error(f"❌ Traceback: {traceback.format_exc()}")
        # Re-lanzar el error solo si es crítico
        if status == "LOADING":
            logger.warning("⚠️ Error en notificación LOADING - continuando")
        else:
            logger.warning("⚠️ Error en notificación - continuando sin fallar el proceso")

def get_search_key_data(request: PublicSearchRequest) -> Dict[str, str]:
    """Obtener la clave de búsqueda para tracking de operaciones"""
    username_part = request.username if request.username else "anonymous"
    search_key = f"{request.jurisdiction}_{request.number}_{request.year}_{username_part}"
    return {
        "search_key": search_key,
        "expediente": f"{request.number}/{request.year}",
        "jurisdiccion": JURISDICCIONES.get(request.jurisdiction, "Desconocida"),
        "username": request.username
    }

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
    # Los sufijos deben coincidir exactamente (o ambos no tener sufijo)
    found_suffix = found_parts['suffix']
    target_suffix = target_parts['suffix']

    # Solo coinciden si los sufijos son exactamente iguales
    # (incluyendo cuando ambos son vacíos)
    return found_suffix == target_suffix 

def extract_expediente_info_enhanced(soup: BeautifulSoup) -> Dict[str, Any]:
    """
    Extrae información del expediente de la respuesta HTML de manera mejorada
    Adaptado para consulta pública basado en la estructura de /import-pjn-file
    """
    info = {
        "encontrado": False,
        "detalles": {},
        "actuaciones": [],
        "partes": [],
        "structured_info": {},
        "datos_generales": {},
        "error": None
    }
    
    try:
        # ================================
        # 🔍 DEBUG: Información del HTML procesado
        # ================================
        logger.info("🔍 === DEBUG: Procesando HTML ===")
        
        # Extraer texto completo para análisis
        text_content = soup.get_text()
        logger.info(f"🔍 Longitud del texto HTML: {len(text_content)} caracteres")
        
        # Verificar si hay mensajes de error específicos
        logger.info("🔍 === DEBUG: Verificando errores ===")
        if "expediente inexistente" in text_content.lower():
            logger.info("🔍 ERROR: Expediente inexistente detectado")
            info["error"] = "Expediente inexistente o no disponible para consulta pública"
            return info
            
        if "no disponible para su consulta pública" in text_content.lower():
            logger.info("🔍 ERROR: No disponible para consulta pública")
            info["error"] = "Expediente inexistente o no disponible para consulta pública"
            return info
        
        if "el valor \"jurisdicción\" debe de ser un entero" in text_content.lower():
            logger.info("🔍 ERROR: Error en formato de jurisdicción")
            info["error"] = "Error en formato de jurisdicción"
            return info
        
        # ================================
        # 🔍 DEBUG: Extraer Datos Generales del Expediente
        # ================================
        logger.info("🔍 === DEBUG: Extrayendo Datos Generales ===")
        
        # Buscar los datos generales en la sección correspondiente
        datos_generales = {}
        
        # Buscar el expediente
        expediente_span = soup.find('span', string=lambda text: text and 'CAF' in text and '/' in text)
        if not expediente_span:
            # Buscar patrón más general
            for span in soup.find_all('span'):
                if span.string and '/' in span.string and any(code in span.string for code in ['CAF', 'CNT', 'CIV', 'CSJ']):
                    expediente_span = span
                    break
        
        if expediente_span:
            datos_generales["expediente"] = expediente_span.get_text(strip=True)
            logger.info(f"🔍 ✅ Expediente encontrado: {datos_generales['expediente']}")
        
        # Buscar jurisdicción
        jurisdiccion_span = soup.find('span', id='expediente:j_idt99:detailCamera')
        if jurisdiccion_span:
            datos_generales["jurisdiccion"] = jurisdiccion_span.get_text(strip=True)
            logger.info(f"🔍 ✅ Jurisdicción encontrada: {datos_generales['jurisdiccion']}")
        
        # Buscar dependencia
        dependencia_span = soup.find('span', id='expediente:j_idt99:detailDependencia')
        if dependencia_span:
            datos_generales["dependencia"] = dependencia_span.get_text(strip=True)
            logger.info(f"🔍 ✅ Dependencia encontrada: {datos_generales['dependencia']}")
        
        # Buscar situación actual
        situacion_span = soup.find('span', id='expediente:j_idt99:detailSituation')
        if situacion_span:
            datos_generales["situacion_actual"] = situacion_span.get_text(strip=True)
            logger.info(f"🔍 ✅ Situación actual encontrada: {datos_generales['situacion_actual']}")
        
        # Buscar carátula (la más importante)
        # Probar múltiples selectores para mayor robustez
        caratula_span = soup.find('span', id='expediente:j_idt99:detailCover')
        if not caratula_span:
            # Selector alternativo más genérico
            caratula_span = soup.find('span', string=lambda text: text and 'c/' in text and 's/' in text.upper())
        if not caratula_span:
            # Buscar en cualquier span que contenga texto de carátula
            for span in soup.find_all('span'):
                text = span.get_text(strip=True)
                if text and ' c/ ' in text and (' s/' in text.upper() or ' S/' in text):
                    caratula_span = span
                    break
        
        if caratula_span:
            datos_generales["caratula"] = caratula_span.get_text(strip=True)
            logger.info(f"🔍 ✅ Carátula encontrada: {datos_generales['caratula']}")
            logger.info(f"🔍 ✅ Carátula HTML: {str(caratula_span)}")
        else:
            logger.warning("🔍 ⚠️ No se pudo encontrar la carátula con ningún selector")
            # Debug: mostrar todo el HTML para encontrar el problema
            logger.info("🔍 DEBUG: Buscando spans con texto de carátula...")
            for span in soup.find_all('span'):
                text = span.get_text(strip=True)
                if text and (' c/ ' in text or ' C/ ' in text):
                    logger.info(f"🔍 Posible carátula encontrada: {text}")
                    datos_generales["caratula"] = text
                    break
        
        # Agregar datos generales al resultado
        info["datos_generales"] = datos_generales
        
        # ================================
        # 🔍 DEBUG: Extraer Tabla de Actuaciones
        # ================================
        logger.info("🔍 === DEBUG: Extrayendo Actuaciones ===")
        
        actuaciones = []  # Inicializar aquí
        
        # Buscar la tabla de actuaciones
        action_table = soup.find('table', id='expediente:action-table')
        if action_table:
            logger.info("🔍 ✅ Tabla de actuaciones encontrada")
            
            rows = action_table.find('tbody').find_all('tr') if action_table.find('tbody') else []
            logger.info(f"🔍 Filas de actuaciones encontradas: {len(rows)}")
            
            actuaciones = []
            for i, row in enumerate(rows):
                try:
                    cells = row.find_all('td')
                    if len(cells) >= 6:  # Debe tener al menos 6 columnas
                        
                        # Extraer información de cada celda
                        # Columna 0: Botones de descarga/ver
                        descargar_links = []
                        ver_links = []
                        buttons_cell = cells[0]
                        for link in buttons_cell.find_all('a'):
                            href = link.get('href')
                            if href:
                                if 'download=true' in href:
                                    descargar_links.append(href)
                                else:
                                    ver_links.append(href)
                        
                        # Columna 1: Oficina (puede tener font-color-black o font-negrita)
                        oficina_span = cells[1].find('span', class_=['font-color-black', 'font-negrita'])
                        if not oficina_span:
                            oficina_span = cells[1].find('span')
                        oficina = oficina_span.get_text(strip=True) if oficina_span else cells[1].get_text(strip=True)

                        # Columna 2: Fecha
                        fecha_span = cells[2].find('span', class_=['font-color-black', 'font-negrita'])
                        if not fecha_span:
                            fecha_span = cells[2].find('span')
                        fecha = fecha_span.get_text(strip=True) if fecha_span else cells[2].get_text(strip=True)

                        # Columna 3: Tipo
                        tipo_span = cells[3].find('span', class_=['font-color-black', 'font-negrita'])
                        if not tipo_span:
                            tipo_span = cells[3].find('span')
                        tipo = tipo_span.get_text(strip=True) if tipo_span else cells[3].get_text(strip=True)

                        # Columna 4: Descripción/Detalle
                        detalle_span = cells[4].find('span', class_=['font-color-black', 'font-negrita'])
                        if not detalle_span:
                            detalle_span = cells[4].find('span')
                        detalle = detalle_span.get_text(strip=True) if detalle_span else cells[4].get_text(strip=True)

                        # Columna 5: Fojas
                        fojas_span = cells[5].find('span', class_=['font-color-black', 'font-negrita'])
                        if not fojas_span:
                            fojas_span = cells[5].find('span')
                        fojas = fojas_span.get_text(strip=True) if fojas_span else cells[5].get_text(strip=True)
                        
                        actuacion = {
                            "oficina": oficina,
                            "fecha": fecha,
                            "tipo": tipo,
                            "detalle": detalle,
                            "fojas": fojas,
                            "descargar_links": descargar_links,
                            "ver_links": ver_links,
                            "tiene_archivo": len(descargar_links) > 0 or len(ver_links) > 0
                        }
                        
                        actuaciones.append(actuacion)
                        logger.info(f"🔍 ✅ Actuación {i+1}: {fecha} - {tipo} - {detalle[:50]}...")
                        
                except Exception as e:
                    logger.error(f"🔍 ❌ Error procesando actuación {i+1}: {e}")
                    continue
            
            info["actuaciones"] = actuaciones
            logger.info(f"🔍 ✅ Total actuaciones procesadas: {len(actuaciones)}")
        
        # ================================
        # 🔍 DEBUG: Verificar si encontramos información
        # ================================
        if datos_generales or actuaciones:
            info["encontrado"] = True
            logger.info("🔍 ✅ Información del expediente encontrada")
        else:
            logger.info("🔍 ❌ No se encontró información del expediente")
        
        # ================================
        # 🔍 DEBUG: Procesando tablas adicionales (legacy)
        # ================================
        logger.info("🔍 === DEBUG: Procesando tablas adicionales ===")
        tables = soup.find_all('table')
        logger.info(f"🔍 Número de tablas encontradas: {len(tables)}")
        
        for table_idx, table in enumerate(tables):
            if table.get('id') == 'expediente:action-table':
                continue  # Ya procesamos esta tabla
                
            logger.info(f"🔍 Procesando tabla {table_idx + 1}")
            rows = table.find_all('tr')
            logger.info(f"🔍 Tabla {table_idx + 1} tiene {len(rows)} filas")
            
            for row_idx, row in enumerate(rows):
                cells = row.find_all(['td', 'th'])
                logger.info(f"🔍 Fila {row_idx + 1} tiene {len(cells)} celdas")
                
                if len(cells) >= 2:
                    key = cells[0].get_text(strip=True)
                    value = cells[1].get_text(strip=True)
                    logger.info(f"🔍 Celda clave: '{key}' | Celda valor: '{value}'")
                    
                    if key and value and len(key) > 2 and len(value) > 2:
                        info["structured_info"][key] = value
                        logger.info(f"🔍 ✅ Información estructurada agregada: {key} = {value}")
        
        # ================================
        # 🔍 DEBUG: Buscando patrones con regex (legacy)
        # ================================
        logger.info("🔍 === DEBUG: Buscando patrones con regex ===")
        patterns = [
            r'Oficina:\s*([^\\n]+)',
            r'Fecha:\s*(\d{2}/\d{2}/\d{4})',
            r'Interviniente:\s*([^\\n]+)',
            r'Tipo actuacion:\s*([^\\n]+)',  
            r'Detalle:\s*([^\\n]+)'
        ]
        
        for pattern in patterns:
            logger.info(f"🔍 Buscando patrón: {pattern}")
            matches = re.findall(pattern, text_content, re.IGNORECASE)
            logger.info(f"🔍 Coincidencias encontradas: {len(matches)}")
            
            if matches:
                pattern_name = pattern.split(':')[0].replace('\\s*', '').replace('([^\\\\n]+)', '')
                info["detalles"][pattern_name] = matches
                logger.info(f"🔍 ✅ Patrón agregado: {pattern_name} = {matches}")
        
        # ================================
        # 🔍 DEBUG: Procesando contenido relevante
        # ================================
        logger.info("🔍 === DEBUG: Procesando contenido relevante ===")
        if info["encontrado"]:
            # Extraer líneas relevantes del texto
            lines = text_content.split('\n')
            logger.info(f"🔍 Total de líneas en el texto: {len(lines)}")
            
            relevant_lines = [line.strip() for line in lines if line.strip() and len(line.strip()) > 15]
            logger.info(f"🔍 Líneas relevantes (>15 chars): {len(relevant_lines)}")
            
            # Filtrar líneas que parecen ser navegación o elementos de UI
            filtered_lines = []
            skip_phrases = [
                'sistema de consulta', 'nueva consulta', 'registrarse', 'iniciar sesión', 
                'por expediente', 'jurisdicción', 'seleccione', 'consulta en proceso',
                'confirma dejar nota', 'libro de notas', 'javascript', 'richfaces',
                'fa fa-', 'btn btn-', 'ui-', 'rf-', 'class=', 'style=', 'margin', 'padding'
            ]
            
            for line_idx, line in enumerate(relevant_lines):
                should_skip = any(skip.lower() in line.lower() for skip in skip_phrases)
                
                if not should_skip:
                    if len(line) > 20:  # Solo líneas con contenido más sustancial
                        filtered_lines.append(line)
                        logger.info(f"🔍 ✅ Línea agregada: '{line}'")
                
                # Limitar para no saturar logs
                if line_idx > 50:
                    break
            
            info["detalles"]["contenido_relevante"] = filtered_lines[:10]  # Máximo 10 líneas
            logger.info(f"🔍 ✅ Contenido relevante final: {len(info['detalles']['contenido_relevante'])} líneas")
        
        # ================================
        # 🔍 DEBUG: Resultado final
        # ================================
        logger.info("🔍 === DEBUG: Resultado final de extract_expediente_info_enhanced ===")
        logger.info(f"🔍 info keys: {list(info.keys())}")
        logger.info(f"🔍 info['encontrado']: {info['encontrado']}")
        logger.info(f"🔍 info['datos_generales']: {info['datos_generales']}")
        logger.info(f"🔍 info['actuaciones'] count: {len(info['actuaciones'])}")
        logger.info(f"🔍 info['detalles'] keys: {list(info['detalles'].keys())}")
        logger.info(f"🔍 info['structured_info'] keys: {list(info['structured_info'].keys())}")
        logger.info(f"🔍 info['partes'] count: {len(info['partes'])}")
        logger.info(f"🔍 info['error']: {info['error']}")
        
    except Exception as e:
        logger.error(f"🔍 ❌ Error en extract_expediente_info_enhanced: {e}")
        info["error"] = f"Error al parsear resultados: {str(e)}"
    
    return info

async def perform_public_search(jurisdiction: str, number: str, year: str) -> Dict[str, Any]:
    """
    Realiza la búsqueda pública en el sitio web del PJN usando 2Captcha con Playwright
    """
    from playwright.async_api import async_playwright
    from docker_config import get_full_browser_config

    try:
        logger.info(f"🌐 🖥️ Iniciando búsqueda pública CON NAVEGADOR VISIBLE: {jurisdiction} {number}/{year}")

        initial_url = "https://scw.pjn.gov.ar/scw/home.seam"

        async with async_playwright() as p:
            # Configurar navegador VISIBLE
            browser_config = get_full_browser_config()
            logger.info(f"🔧 Config navegador: headless={browser_config.get('headless', True)}")

            browser = await p.chromium.launch(**browser_config)
            context = await browser.new_context()
            page = await context.new_page()

            # 1. Navegar a la página inicial
            logger.info(f"🌐 Navegando a {initial_url}")
            await page.goto(initial_url, wait_until='networkidle', timeout=60000)

            # 2. Extraer ViewState
            viewstate = await page.eval_on_selector(
                'input[name="javax.faces.ViewState"]',
                'el => el.value'
            )
            logger.info(f"✅ ViewState obtenido: {viewstate[:50]}...")

            # 3. Llenar formulario automáticamente
            logger.info(f"📝 Llenando formulario: {jurisdiction}/{number}/{year}")
            await page.select_option('select[id*="camaraNumAni"]', jurisdiction)
            await page.fill('input[id*="numero"]', number)
            await page.fill('input[id*="anio"]', year)

            # 4. RESOLVER CAPTCHA AUTOMÁTICAMENTE CON 2CAPTCHA (CON REINTENTOS)
            logger.info("=" * 80)
            logger.info("🤖 RESOLVIENDO CAPTCHA DEL PJN AUTOMÁTICAMENTE CON 2CAPTCHA")
            logger.info("=" * 80)

            # Función auxiliar para verificar si el captcha falló
            async def captcha_failed(captcha_frame) -> bool:
                """
                Verifica si el captcha falló buscando el botón de reintento.
                El nuevo captcha muestra un botón "Aceptar" con clase "accept-challenge-button" cuando falla.
                """
                try:
                    # Buscar el botón de reintento que aparece cuando falla
                    retry_button = await captcha_frame.query_selector('button.accept-challenge-button')
                    if retry_button:
                        logger.info("🔍 Botón de reintento detectado - CAPTCHA FALLÓ")
                        return True

                    # También verificar por el texto "Aceptar" en botones con loading-button
                    loading_buttons = await captcha_frame.query_selector_all('button.loading-button')
                    for button in loading_buttons:
                        text = await button.inner_text()
                        if "Aceptar" in text or "aceptar" in text:
                            logger.info("🔍 Botón 'Aceptar' encontrado - CAPTCHA FALLÓ")
                            return True

                    return False
                except Exception as e:
                    logger.warning(f"⚠️ Error verificando fallo de captcha: {e}")
                    return False

            async def captcha_succeeded(captcha_frame) -> bool:
                """
                Verifica si el captcha fue resuelto exitosamente.
                Múltiples indicadores:
                1. Presencia del texto "desafío aprobado" o "desafio aprobado"
                2. Ausencia del botón de reintento
                3. Presencia de elementos de éxito (success-path visible)
                """
                try:
                    # Indicador 1: Buscar texto de éxito
                    frame_content = await captcha_frame.content()
                    if "desafío aprobado" in frame_content.lower() or "desafio aprobado" in frame_content.lower():
                        logger.info("✅ Indicador 1: Texto 'desafío aprobado' encontrado")
                        return True

                    # Indicador 2: Verificar que NO existe el botón de reintento
                    retry_button = await captcha_frame.query_selector('button.accept-challenge-button')
                    if not retry_button:
                        logger.info("✅ Indicador 2: Botón de reintento NO presente")

                        # Indicador 3: Verificar si hay path de éxito visible
                        success_path = await captcha_frame.query_selector('path.success-path')
                        if success_path:
                            visibility = await success_path.get_attribute('style')
                            if visibility and 'hidden' not in visibility:
                                logger.info("✅ Indicador 3: Path de éxito visible")
                                return True

                        # Si no hay botón de reintento, asumimos éxito
                        logger.info("✅ Captcha exitoso: No hay botón de reintento")
                        return True

                    return False
                except Exception as e:
                    logger.warning(f"⚠️ Error verificando éxito de captcha: {e}")
                    return False

            # Intentar resolver el captcha con reintentos
            max_captcha_attempts = 20
            captcha_resolved = False

            for attempt in range(1, max_captcha_attempts + 1):
                try:
                    logger.info(f"🔄 Intento {attempt}/{max_captcha_attempts} de resolución de CAPTCHA")

                    # Esperar a que el iframe del captcha se cargue
                    await page.wait_for_timeout(3000)
                    logger.info("🔍 Buscando iframe del CAPTCHA...")

                    # Obtener el iframe del captcha
                    captcha_frame = page.frame(name="captcha-frame")
                    if not captcha_frame:
                        logger.warning("⚠️ No se encontró el iframe del captcha por nombre, buscando por selector...")
                        frame_element = await page.query_selector('iframe[name="captcha-frame"]')
                        if frame_element:
                            captcha_frame = await frame_element.content_frame()

                    if not captcha_frame:
                        logger.error("❌ No se pudo encontrar el iframe del CAPTCHA - Captcha no inicializado")
                        logger.warning("⚠️ Refresheando la página porque el captcha no se inicializó...")
                        await page.reload(wait_until='networkidle', timeout=60000)
                        logger.info("✅ Página refresheada")
                        # Volver a llenar el formulario
                        await page.select_option('select[id*="camaraNumAni"]', jurisdiction)
                        await page.fill('input[id*="numero"]', number)
                        await page.fill('input[id*="anio"]', year)
                        await page.wait_for_timeout(3000)
                        # Reintentar en el siguiente ciclo
                        continue

                    logger.info("✅ Iframe del CAPTCHA encontrado")

                    # Verificar que el iframe tiene contenido válido
                    try:
                        frame_content = await captcha_frame.content()
                        if not frame_content or len(frame_content) < 100:
                            logger.error("❌ El iframe del CAPTCHA está vacío o no tiene contenido suficiente")
                            logger.warning("⚠️ Refresheando la página porque el captcha no tiene contenido...")
                            await page.reload(wait_until='networkidle', timeout=60000)
                            logger.info("✅ Página refresheada")
                            # Volver a llenar el formulario
                            await page.select_option('select[id*="camaraNumAni"]', jurisdiction)
                            await page.fill('input[id*="numero"]', number)
                            await page.fill('input[id*="anio"]', year)
                            await page.wait_for_timeout(3000)
                            # Reintentar en el siguiente ciclo
                            continue
                    except Exception as content_error:
                        logger.warning(f"⚠️ Error verificando contenido del iframe: {content_error}")
                        # Continuar de todas formas

                    # Si es un reintento, verificar si necesitamos hacer clic en "Ver desafío" nuevamente
                    if attempt == 1:
                        # Primer intento: hacer clic en "Ver desafío"
                        logger.info("🖱️ Haciendo clic en 'Ver desafío'...")
                        try:
                            await captcha_frame.click('button:has-text("Ver desafío"), button:has-text("Ver Desafío"), a:has-text("Ver desafío"), button:has-text("ver desafío")', timeout=10000)
                        except:
                            # Intentar con selector más genérico
                            await captcha_frame.click('button, a[role="button"]', timeout=10000)
                    else:
                        # Reintentos: el botón "Aceptar" ya debería estar visible
                        logger.info("🔄 Reintento: La imagen del captcha debería estar visible")

                    # Esperar a que aparezca la imagen del captcha
                    await page.wait_for_timeout(3000)
                    logger.info("⏳ Esperando a que aparezca la imagen del CAPTCHA...")

                    # Capturar la imagen del captcha
                    captcha_image_base64 = await captcha_frame.evaluate("""
                        () => {
                            const img = document.querySelector('img[alt*="captcha"], img[alt*="CAPTCHA"], img.captcha-image, img[src*="captcha"], img');
                            if (!img) return null;

                            const canvas = document.createElement('canvas');
                            canvas.width = img.naturalWidth || img.width;
                            canvas.height = img.naturalHeight || img.height;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0);

                            return canvas.toDataURL('image/png').split(',')[1];
                        }
                    """)

                    if not captcha_image_base64:
                        logger.warning("⚠️ No se pudo extraer la imagen del CAPTCHA, haciendo screenshot del iframe...")
                        # Los frames no tienen screenshot(), necesitamos hacer screenshot del elemento iframe en la página principal
                        iframe_element = await page.query_selector('iframe[name="captcha-frame"]')
                        if iframe_element:
                            screenshot_bytes = await iframe_element.screenshot()
                            import base64
                            captcha_image_base64 = base64.b64encode(screenshot_bytes).decode('utf-8')
                        else:
                            logger.error("❌ No se pudo obtener el elemento iframe para screenshot")
                            raise Exception("No se pudo capturar la imagen del CAPTCHA")

                    logger.info("✅ Imagen del CAPTCHA capturada")

                    # Enviar a 2Captcha para resolver
                    logger.info("📤 Enviando imagen a 2Captcha para resolución...")
                    from utils.captcha_solver import solve_image_captcha
                    
                    try:
                        # Usar timeout corto para evitar que se venza el CAPTCHA del PJN
                        captcha_solution = solve_image_captcha(captcha_image_base64, max_retries=8, delay=3)  # Máximo 24 segundos
                        logger.info(f"✅ CAPTCHA resuelto por 2Captcha: {captcha_solution}")
                    except Exception as e:
                        error_msg = str(e)
                        if "ERROR_CAPTCHA_UNSOLVABLE" in error_msg or "TimeoutError" in error_msg:
                            logger.warning("⚠️ CAPTCHA no resoluble o timeout - recargando página para obtener nuevo CAPTCHA...")
                            await page.reload(wait_until='networkidle', timeout=30000)
                            await asyncio.sleep(2)
                            # Reintentar el proceso completo
                            continue
                        else:
                            # Re-lanzar otros errores
                            raise e

                    # Ingresar la solución en el campo de texto
                    logger.info("⌨️ Ingresando solución del CAPTCHA...")
                    input_selector = 'input[type="text"], input[name*="captcha"], input[id*="captcha"]'
                    await captcha_frame.fill(input_selector, captcha_solution, timeout=5000)

                    # Hacer clic en "Aceptar" o "Verificar"
                    logger.info("🖱️ Haciendo clic en 'Aceptar'...")
                    try:
                        await captcha_frame.click('button:has-text("Aceptar"), button:has-text("Verificar"), button:has-text("aceptar"), button[type="submit"]', timeout=5000)
                    except:
                        # Intentar botón genérico
                        buttons = await captcha_frame.query_selector_all('button')
                        if len(buttons) > 1:
                            await buttons[1].click()  # Segundo botón suele ser "Aceptar"

                    # Esperar a que se procese el CAPTCHA
                    await page.wait_for_timeout(3000)

                    # Verificar si el CAPTCHA fue resuelto correctamente
                    logger.info("🔍 Verificando resultado del CAPTCHA...")

                    if await captcha_succeeded(captcha_frame):
                        logger.info("✅ CAPTCHA RESUELTO EXITOSAMENTE!")
                        captcha_resolved = True
                        break
                    elif await captcha_failed(captcha_frame):
                        logger.warning(f"❌ Intento {attempt}/{max_captcha_attempts}: CAPTCHA FALLÓ - 2Captcha se equivocó")
                        if attempt < max_captcha_attempts:
                            logger.info("🔄 Preparando reintento con nueva imagen...")
                            await page.wait_for_timeout(2000)
                            continue
                        else:
                            logger.error("❌ Se agotaron los intentos de resolución de CAPTCHA")
                            break
                    else:
                        # Estado incierto, asumir éxito con advertencia
                        logger.warning(f"⚠️ No se pudo determinar el estado del CAPTCHA en intento {attempt}")
                        logger.info("🤞 Asumiendo éxito y continuando...")
                        captcha_resolved = True
                        break

                except Exception as captcha_error:
                    logger.error(f"❌ Error en intento {attempt} de resolución de CAPTCHA: {captcha_error}")
                    if attempt < max_captcha_attempts:
                        logger.info("🔄 Reintentando...")
                        await page.wait_for_timeout(2000)
                        continue
                    else:
                        logger.error("❌ Se agotaron los intentos debido a errores")
                        break

            if not captcha_resolved:
                logger.error("❌ No se pudo resolver el CAPTCHA después de todos los intentos")
                logger.info("🔄 Intentando continuar de todos modos...")

            # 5. CAPTCHA resuelto, hacer clic en Consultar automáticamente
            logger.info("🔍 Haciendo clic en 'Consultar' automáticamente...")
            await page.click('input[id*="buscarPorNumeroButton"]')

            # Esperar a que la página cargue los resultados
            await page.wait_for_load_state('networkidle', timeout=30000)
            logger.info("✅ Formulario enviado correctamente")

            # Verificar si hay error de CAPTCHA
            await page.wait_for_timeout(3000)
            page_content = await page.content()
            
            if "Se debe completar el campo verificador" in page_content:
                logger.error("❌ Error: CAPTCHA no completado correctamente")
                await browser.close()
                return {
                    "expediente": f"{number}/{year}",
                    "jurisdiccion": JURISDICCIONES.get(jurisdiction, "Desconocida"),
                    "jurisdiccion_codigo": jurisdiction,
                    "encontrado": False,
                    "info": {
                        "error": "Error de CAPTCHA - Se debe completar el campo verificador"
                    },
                    "url_consulta": initial_url
                }

            # Pausa para ver resultado
            logger.info("⏸️ Esperando 2 segundos...")
            await page.wait_for_timeout(2000)

            # 7. Obtener HTML
            search_response_html = await page.content()

            # 8. Verificar si se encontró el expediente
            if "No se han encontrado expedientes" in search_response_html:
                logger.info("❌ No se encontraron expedientes")
                await browser.close()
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
        
            # 9. Parsear el HTML
            logger.info("🔍 Parseando HTML de resultados...")
            result_soup = BeautifulSoup(search_response_html, 'html.parser')

            # 10. Extraer información del expediente
            expediente_info = extract_expediente_info_enhanced(result_soup)

            logger.info(f"✅ Búsqueda completada. Encontrado: {expediente_info.get('encontrado', False)}")

            # 11. Cerrar navegador
            await browser.close()

            # 12. Retornar resultado
            return {
                "expediente": f"{number}/{year}",
                "jurisdiccion": JURISDICCIONES.get(jurisdiction, "Desconocida"),
                "jurisdiccion_codigo": jurisdiction,
                "encontrado": expediente_info.get("encontrado", False),
                "info": expediente_info,
                "url_consulta": initial_url,
                "timestamp": datetime.now().isoformat()
            }

    except Exception as e:
        logger.error(f"❌ Error en la búsqueda: {e}")
        raise Exception(f"Error en la búsqueda: {str(e)}") 

async def create_legal_case_from_public_search(
    request: PublicSearchRequest, 
    public_result: Dict, 
    credential: Dict, 
    user_id: str, 
    workspace: Dict,
    legal_cases_collection,
    workspaces_collection
) -> str:
    """
    Crear un nuevo caso legal a partir de una búsqueda pública
    """
    try:
        logger.info("📝 Creando caso legal desde búsqueda pública.sss..")
        
        # ================================
        # 🔍 DEBUG: Información completa de public_result
        # ================================
        logger.info("🔍 === DEBUG: public_result completo ===")
        logger.info(f"🔍 public_result keys: {list(public_result.keys())}")
        logger.info(f"🔍 public_result full content: {public_result}")
        
        # ================================
        # 🔍 DEBUG: Información completa de public_info
        # ================================
        public_info = public_result.get("info", {})
        logger.info("🔍 === DEBUG: public_info completo ===")
        logger.info(f"🔍 public_info keys: {list(public_info.keys())}")
        logger.info(f"🔍 public_info full content: {public_info}")
        
        # ================================
        # 🔍 DEBUG: Detalles específicos
        # ================================
        detalles = public_info.get("detalles", {})
        logger.info("🔍 === DEBUG: detalles completo ===")
        logger.info(f"🔍 detalles keys: {list(detalles.keys())}")
        logger.info(f"🔍 detalles full content: {detalles}")
        
        # ================================
        # 🔍 DEBUG: Contenido relevante
        # ================================
        content_lines = public_info.get("detalles", {}).get("contenido_relevante", [])
        logger.info("🔍 === DEBUG: contenido_relevante ===")
        logger.info(f"🔍 contenido_relevante count: {len(content_lines)}")
        logger.info(f"🔍 contenido_relevante full: {content_lines}")
        
        # ================================
        # 🔍 DEBUG: Información estructurada
        # ================================
        structured_info = public_info.get("structured_info", {})
        logger.info("🔍 === DEBUG: structured_info ===")
        logger.info(f"🔍 structured_info keys: {list(structured_info.keys())}")
        logger.info(f"🔍 structured_info full content: {structured_info}")
        
        # ================================
        # 🔍 DEBUG: Actuaciones y partes
        # ================================
        actuaciones = public_info.get("actuaciones", [])
        partes = public_info.get("partes", [])
        logger.info("🔍 === DEBUG: actuaciones y partes ===")
        logger.info(f"🔍 actuaciones count: {len(actuaciones)}")
        logger.info(f"🔍 actuaciones content: {actuaciones}")
        logger.info(f"🔍 partes count: {len(partes)}")
        logger.info(f"🔍 partes content: {partes}")
        
        # Extraer información básica
        expediente_number = f"{request.number}/{request.year}"
        jurisdiction_name = JURISDICCIONES.get(request.jurisdiction, "Desconocida")
        
        # Intentar extraer carátula de la búsqueda pública
        caratula = "Consulta Pública"
        dependencia = jurisdiction_name  # Por defecto usar la jurisdicción
        
        # ================================
        # 🔍 DEBUG: Proceso de extracción de carátula
        # ================================
        logger.info("🔍 === DEBUG: Extracción de carátula ===")
        logger.info(f"🔍 Carátula inicial: {caratula}")
        
        # Buscar carátula en la información estructurada
        logger.info("🔍 Buscando carátula en structured_info...")
        for key, value in structured_info.items():
            logger.info(f"🔍 structured_info[{key}]: {value}")
            if "caratula" in key.lower() or "expediente" in key.lower():
                caratula = value
                logger.info(f"🔍 Carátula encontrada en structured_info: {caratula}")
                break
        
        # ================================
        # 🔍 DEBUG: Extraer carátula de datos_generales
        # ================================
        datos_generales = public_info.get("datos_generales", {})
        logger.info("🔍 === DEBUG: datos_generales ===")
        logger.info(f"🔍 datos_generales keys: {list(datos_generales.keys())}")
        logger.info(f"🔍 datos_generales content: {datos_generales}")
        
        # Usar la carátula extraída de datos_generales si está disponible
        if datos_generales.get("caratula"):
            caratula = datos_generales["caratula"]
            logger.info(f"🔍 ✅ Carátula encontrada en datos_generales: {caratula}")
            logger.info(f"🔍 ✅ Tipo de carátula: {type(caratula)}")
            logger.info(f"🔍 ✅ Longitud de carátula: {len(caratula) if caratula else 0}")
        else:
            logger.warning(f"🔍 ⚠️ No hay carátula en datos_generales. Keys disponibles: {list(datos_generales.keys())}")
        
        # Usar la dependencia extraída de datos_generales si está disponible
        if datos_generales.get("dependencia"):
            dependencia = datos_generales["dependencia"]
            logger.info(f"🔍 ✅ Dependencia encontrada en datos_generales: {dependencia}")
        
        # Usar jurisdicción de datos_generales si está disponible (más precisa)
        if datos_generales.get("jurisdiccion"):
            jurisdiction_name = datos_generales["jurisdiccion"]
            logger.info(f"🔍 ✅ Jurisdicción actualizada desde datos_generales: {jurisdiction_name}")
        
        # Si no encontramos carátula, usar una por defecto
        if caratula == "Consulta Pública" or not caratula or caratula.strip() == "":
            caratula = f"Expediente {request.jurisdiction} {expediente_number}"
            logger.info(f"🔍 Usando carátula por defecto: {caratula}")
        
        logger.info(f"📋 Carátula final determinada: {caratula}")
        
        # ================================
        # 🔍 DEBUG: Información del credential
        # ================================
        logger.info("🔍 === DEBUG: Información del credential ===")
        if credential is not None:
            logger.info(f"🔍 credential keys: {list(credential.keys())}")
            logger.info(f"🔍 credential full content: {credential}")
        else:
            logger.warning("🔍 ⚠️ credential is None")
        
        # ================================
        # 🔍 DEBUG: Información del workspace
        # ================================
        logger.info("🔍 === DEBUG: Información del workspace ===")
        if workspace:
            logger.info(f"🔍 workspace keys: {list(workspace.keys())}")
            logger.info(f"🔍 workspace _id: {workspace.get('_id')}")
        else:
            logger.info("🔍 workspace is None")
        
        # Crear estructura del caso legal SIN credenciales (aislamiento por workspace)
        case_data = {
            "caseType": {
                "type": "pjnFile",
                "typeFields": {
                    "jurisdiction": request.jurisdiction,
                    "number": expediente_number,
                    "cover": caratula,
                    "dependence": dependencia,  # Usar la dependencia extraída
                    "status": "ACTIVO",
                    "notesImported": False,
                    "actionsImported": False,
                    "isPublicSearch": True,
                    "publicSearchDate": datetime.utcnow()
                }
            },
            "credentials": [],  # Sin credenciales para aislar por workspace
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
            "importState": "loading",
            "isImported": False,
            "isArchived": False
        }
        
        # ================================
        # 🔍 DEBUG: Estructura del caso legal
        # ================================
        logger.info("🔍 === DEBUG: Estructura del caso legal ===")
        logger.info(f"🔍 case_data keys: {list(case_data.keys())}")
        logger.info(f"🔍 case_data caseType: {case_data['caseType']}")
        logger.info(f"🔍 case_data credentials: {case_data['credentials']}")
        
        # Agregar createdBy solo si hay usuario
        if user_id:
            from bson import ObjectId
            case_data["createdBy"] = ObjectId(user_id)
            logger.info(f"🔍 Agregado createdBy: {user_id}")
        
        # Agregar workspace solo si existe
        if workspace:
            case_data["workspace"] = workspace["_id"]
            logger.info(f"🔍 Agregado workspace: {workspace['_id']}")
        
        # Insertar en la base de datos
        result = legal_cases_collection.insert_one(case_data)
        case_id = str(result.inserted_id)
        
        logger.info(f"✅ Caso legal creado con ID: {case_id}")
        
        # Actualizar workspace para agregar el caso a pendingCases y publicCases (solo si hay workspace)
        if workspace and workspaces_collection is not None:
            workspaces_collection.update_one(
                {"_id": workspace["_id"]},
                {"$addToSet": {"pendingCases": result.inserted_id, "publicCases": result.inserted_id}}
            )
            logger.info(f"✅ Caso {case_id} agregado a pendingCases y publicCases del workspace")
        
        return case_id
        
    except Exception as e:
        logger.error(f"❌ Error creando caso legal: {e}")
        raise Exception(f"Error creando caso legal: {str(e)}")

async def process_public_search_background(
    request: PublicSearchRequest,
    user_id: str,
    workspace_id: str,
    search_value: str,
    credential: Dict,
    db_collections: Dict,
    save_scraped_data_func,
    create_assignment_func,
    incremental: bool = False,
    case_id: str = None
):
    """Procesar búsqueda pública en background con scraping completo o incremental"""
    try:
        logger.info(f"🔄 Procesando búsqueda pública en background: {search_value}")
        logger.info(f"🔍 DEBUG: credential recibido: {credential}")
        
        # Extraer colecciones de base de datos
        legal_cases = db_collections.get("legal_cases")
        workspaces = db_collections.get("workspaces")
        
        # 1. Obtener workspace completo si existe
        workspace = None
        if workspace_id and workspaces is not None:
            from bson import ObjectId
            workspace = workspaces.find_one({"_id": ObjectId(workspace_id)})
        
        # 2. Para búsquedas públicas, no necesitamos credenciales
        logger.info("🔍 Procesando búsqueda pública sin credenciales (aislamiento por workspace)")

        # 3. Realizar scraping (completo o incremental)
        if incremental and case_id:
            logger.info("🔄 Iniciando scraping incremental de consulta pública...")
            scraped_data = await scrape_expediente_public_incremental(case_id, request.jurisdiction, request.number, request.year)
        else:
            logger.info("🤖 Iniciando scraping completo de consulta pública...")
            from public_search_scraping import scrape_expediente_public
            scraped_data = await scrape_expediente_public(request.jurisdiction, request.number, request.year, case_id)

        # Verificar si se encontró el expediente
        actions = scraped_data.get("actions", [])
        if not actions or len(actions) == 0:
            logger.info("🔍 ❌ Expediente no encontrado en búsqueda pública")
            # 🔔 NOTIFICACIÓN: No encontrado
            if user_id and workspace_id:
                notify_nodejs_public_search(
                    user_id,
                    workspace_id,
                    search_value,
                    "NOT_FOUND"
                )
                logger.info("📤 Notificación NOT_FOUND enviada")
            return

        logger.info(f"✅ Expediente encontrado con {len(actions)} actuaciones")

        # 4. Construir número completo del expediente
        expediente_completo = f"{request.jurisdiction} {request.number}/{request.year}"
        logger.info(f"📋 Expediente completo: {expediente_completo}")

        # 5. Verificar si ya existe en la BD o usar el case_id recibido de Node.js
        existing_case = None
        case_id = getattr(request, 'case_id', None)  # Usar el ID del caso creado por Node.js si existe (opcional)

        if case_id:
            # Node.js ya creó el caso - solo verificar que existe y actualizar su estado
            logger.info(f"📋 Usando caso existente enviado por Node.js: {case_id}")
            from bson import ObjectId
            try:
                existing_case = legal_cases.find_one({"_id": ObjectId(case_id)})
                if not existing_case:
                    logger.error(f"❌ El caso {case_id} no existe en la BD")
                    # Si el caso no existe, retornar error
                    if user_id and workspace_id:
                        notify_nodejs_public_add(
                            user_id,
                            workspace_id,
                            case_id,
                            "ERROR",
                            error="Case ID provided by Node.js does not exist in database"
                        )
                    return
                else:
                    logger.info(f"✅ Caso encontrado en BD: {case_id}")
                    logger.info(f"🔍 Estado actual del caso: {existing_case.get('importState', 'N/A')}")
            except Exception as e:
                logger.error(f"❌ Error verificando caso {case_id}: {e}")
                if user_id and workspace_id:
                    notify_nodejs_public_add(
                        user_id,
                        workspace_id,
                        case_id,
                        "ERROR",
                        error=f"Error verifying case: {str(e)}"
                    )
                return
        elif legal_cases is not None:
            # No hay case_id - buscar caso existente por expediente y workspace
            logger.warning("⚠️ No se recibió case_id desde Node.js - buscando caso existente")
            query = {
                "$and": [
                    {
                        "$or": [
                            {"caseType.typeFields.number": f"{request.number}/{request.year}"},
                            {"caseType.typeFields.number": expediente_completo}
                        ]
                    },
                    {"caseType.typeFields.isPublicSearch": True}
                ]
            }

            # Solo buscar en el mismo workspace si existe
            if workspace:
                query["workspace"] = workspace["_id"]

            existing_case = legal_cases.find_one(query)

            if existing_case:
                case_id = str(existing_case["_id"])
                logger.info(f"📋 Expediente público encontrado en este workspace: {case_id}")
            else:
                # CASO LEGACY: Crear nuevo caso si no se recibió case_id y no existe
                # (Este flujo no debería usarse con la nueva implementación)
                logger.warning("⚠️ FLUJO LEGACY: Creando caso desde Python (no recomendado)")

                # 6. Crear nuevo caso legal con los datos scrapeados
                caratula = f"Expediente {request.jurisdiction} {request.number}/{request.year}"
                dependencia = JURISDICCIONES.get(request.jurisdiction, "Desconocida")

                if actions and len(actions) > 0:
                    first_action = actions[0]
                    logger.info(f"📋 Primera acción disponible: {first_action.get('type', 'N/A')}")

                expediente_number = f"{request.number}/{request.year}"

                case_data = {
                    "caseType": {
                        "type": "pjnFile",
                        "typeFields": {
                            "jurisdiction": request.jurisdiction,
                            "number": expediente_number,
                            "cover": caratula,
                            "dependence": dependencia,
                            "status": "ACTIVO",
                            "notesImported": False,
                            "actionsImported": False,
                            "isPublicSearch": True,
                            "publicSearchDate": datetime.utcnow()
                        }
                    },
                    "credentials": [],
                    "createdAt": datetime.utcnow(),
                    "updatedAt": datetime.utcnow(),
                    "importState": "loading",
                    "isImported": False,
                    "isArchived": False
                }

                if user_id:
                    from bson import ObjectId
                    case_data["createdBy"] = ObjectId(user_id)

                if workspace:
                    case_data["workspace"] = workspace["_id"]

                result = legal_cases.insert_one(case_data)
                case_id = str(result.inserted_id)
                logger.info(f"✅ Caso legal creado (LEGACY) con ID: {case_id}")

        # Verificar que tenemos un case_id válido
        if not case_id:
            logger.error("❌ No se pudo obtener o crear un case_id")
            if user_id and workspace_id:
                notify_nodejs_public_add(
                    user_id,
                    workspace_id,
                    "unknown",
                    "ERROR",
                    error="Could not obtain or create case_id"
                )
            return

        # 🔔 NOTIFICACIÓN: El caso ya existe (no enviamos LOADING porque Node.js ya lo creó)
        logger.info(f"✅ Continuando con scraping para caso: {case_id}")

        # NO enviamos notificación LOADING aquí porque Node.js ya lo hizo cuando creó el caso
        # Solo continuamos con el scraping
        
        # 7. Guardar datos scrapeados
        logger.info("🔍 === SCRAPING COMPLETADO - INICIANDO GUARDADO ===")
        logger.info(f"🔍 case_id: {case_id}")
        logger.info(f"🔍 scraped_data keys: {list(scraped_data.keys())}")

        # ================================
        # 🔍 DEBUG: Datos scrapeados
        # ================================
        logger.info("🔍 === DEBUG: Datos scrapeados ===")
        logger.info(f"🔍 scraped_data keys: {list(scraped_data.keys())}")
        logger.info(f"🔍 scraped_data type: {type(scraped_data)}")

        # Información específica de cada sección (actions ya extraído antes)
        participants = scraped_data.get("participants", [])
        notes = scraped_data.get("notes", [])
        notifications = scraped_data.get("notifications", [])
        
        logger.info(f"🔍 actions count: {len(actions)}")
        logger.info(f"🔍 participants count: {len(participants)}")
        logger.info(f"🔍 notes count: {len(notes)}")
        logger.info(f"🔍 notifications count: {len(notifications)}")
        
        # Mostrar algunos ejemplos de datos scrapeados
        if actions:
            logger.info(f"🔍 Primera acción: {actions[0] if actions else 'No hay'}")
        if participants:
            logger.info(f"🔍 Primer participante: {participants[0] if participants else 'No hay'}")
        if notes:
            logger.info(f"🔍 Primera nota: {notes[0] if notes else 'No hay'}")
        if notifications:
            logger.info(f"🔍 Primera notificación: {notifications[0] if notifications else 'No hay'}")
        
        # Información adicional
        last_action = scraped_data.get("lastAction")
        last_action_pdf = scraped_data.get("lastActionPdfUrl")
        pdf_downloads = scraped_data.get("pdf_downloads", [])
        
        logger.info(f"🔍 lastAction: {last_action}")
        logger.info(f"🔍 lastActionPdfUrl: {last_action_pdf}")
        logger.info(f"🔍 pdf_downloads count: {len(pdf_downloads)}")
        
        # 7. Guardar datos scrapeados
        logger.info("💾 Guardando datos scrapeados...")
        logger.info(f"🔍 === ANTES DE save_scraped_data_func ===")
        logger.info(f"🔍 save_scraped_data_func exists: {save_scraped_data_func is not None}")
        
        # Asegurar que el estado se mantenga como "loading" durante el guardado
        if legal_cases is not None and case_id:
            from bson import ObjectId
            legal_cases.update_one(
                {"_id": ObjectId(case_id)},
                {"$set": {
                    "importState": "loading",
                    "updatedAt": datetime.utcnow()
                }}
            )
            logger.info("🔄 Estado actualizado a 'loading' antes del guardado")
        
        try:
            await save_scraped_data_func(case_id, scraped_data, user_id, workspace_id)
            logger.info("✅ save_scraped_data_func completado exitosamente")
        except Exception as save_error:
            logger.error(f"❌ Error en save_scraped_data_func: {save_error}")
            logger.error(f"❌ Tipo de error: {type(save_error)}")
            
            # En caso de error, actualizar estado a "error"
            if legal_cases is not None and case_id:
                legal_cases.update_one(
                    {"_id": ObjectId(case_id)},
                    {"$set": {
                        "importState": "error",
                        "importError": str(save_error),
                        "updatedAt": datetime.utcnow()
                    }}
                )
                logger.info("❌ Estado actualizado a 'error' debido al fallo")
            
            raise save_error
        
        # 8. Crear assignment (solo si hay usuario y workspace)
        logger.info(f"🔍 === ANTES DE create_assignment ===")
        logger.info(f"🔍 user_id: {user_id}")
        logger.info(f"🔍 workspace_id: {workspace_id}")
        logger.info(f"🔍 create_assignment_func exists: {create_assignment_func is not None}")
        
        if user_id and workspace_id and create_assignment_func:
            try:
                logger.info("🔍 Creando assignment...")
                await create_assignment_func(case_id, user_id, workspace_id)
                logger.info("✅ Assignment creado exitosamente")
            except Exception as assignment_error:
                logger.error(f"❌ Error creando assignment: {assignment_error}")
                logger.error(f"❌ Continuando sin assignment...")
        else:
            logger.info("🔍 Saltando creación de assignment")
        
        logger.info("✅ Scraping completo finalizado exitosamente")

        # 🔔 NOTIFICACIÓN: Éxito
        # Enviar notificación de adición completada (para /public/add)
        logger.info(f"🔍 === DEBUG NOTIFICACIÓN PUBLIC ADD ===")
        logger.info(f"🔍 user_id: {user_id}")
        logger.info(f"🔍 workspace_id: {workspace_id}")
        logger.info(f"🔍 case_id: {case_id}")

        if user_id and workspace_id and case_id:
            logger.info("🔔 ENVIANDO notificación public-add SUCCESS")

            try:
                # Obtener los peritos (experts) del scraped_data para enviar como assignees
                experts = scraped_data.get("experts", [])
                logger.info(f"🔍 Enviando {len(experts)} peritos como assignees")

                # Enviar notificación de adición exitosa con datos adicionales (como expedientes no públicos)
                notify_nodejs_public_add(
                    user_id,
                    workspace_id,
                    case_id,
                    "SUCCESS",
                    last_action_pdf_url=last_action_pdf,
                    assignees=experts
                )
                logger.info("✅ Notificación public-add SUCCESS enviada")
                logger.info("   → Esto triggeará evento 'public-file-added' en frontend")
                logger.info("   → Actualiza SOLO la fila del expediente (como expedientes no públicos)")
            except Exception as notification_error:
                logger.error(f"❌ Error enviando notificación public-add: {notification_error}")
                # No fallar el proceso completo por un error de notificación
                logger.info("⚠️ Continuando sin notificación - el expediente se guardó correctamente")
        else:
            logger.warning("❌ NO enviando notificación - falta user_id, workspace_id o case_id")
            logger.warning(f"❌ user_id: {user_id}")
            logger.warning(f"❌ workspace_id: {workspace_id}")
            logger.warning(f"❌ case_id: {case_id}")

        logger.info(f"✅ Procesamiento público completado exitosamente: {case_id}")

    except Exception as e:
        logger.error(f"❌ Error en procesamiento público background: {e}")

        # Actualizar estado del expediente a error si existe
        if 'case_id' in locals() and case_id and legal_cases is not None:
            try:
                from bson import ObjectId
                legal_cases.update_one(
                    {"_id": ObjectId(case_id)},
                    {"$set": {
                        "importState": "error",
                        "importError": str(e),
                        "updatedAt": datetime.utcnow()
                    }}
                )
                logger.info("❌ Estado del expediente actualizado a 'error'")
            except Exception as update_error:
                logger.error(f"❌ Error actualizando estado de error: {update_error}")

        # 🔔 NOTIFICACIÓN: Error
        if user_id and workspace_id:
            # Intentar obtener case_id si existe
            error_case_id = case_id if 'case_id' in locals() and case_id else "unknown"

            try:
                # Enviar notificación de error para adición
                notify_nodejs_public_add(
                    user_id,
                    workspace_id,
                    error_case_id,
                    "ERROR",
                    error=str(e)
                )
                logger.info("📤 Notificación public-add ERROR enviada")
            except Exception as notification_error:
                logger.error(f"❌ Error enviando notificación de error: {notification_error}")

            try:
                # También enviar para búsqueda por compatibilidad
                notify_nodejs_public_search(
                    user_id,
                    workspace_id,
                    search_value,
                    "ERROR",
                    error=str(e)
                )
                logger.info("📤 Notificación public-search ERROR enviada")
            except Exception as notification_error:
                logger.error(f"❌ Error enviando notificación de búsqueda: {notification_error}")

        raise e

async def search_public_case_logic(
    request: PublicSearchRequest, 
    background_tasks: BackgroundTasks,
    db_collections: Dict,
    save_scraped_data_func,
    create_assignment_func
) -> PublicSearchResponse:
    """
    Lógica principal de búsqueda pública - Respuesta inmediata con procesamiento en background
    """
    search_value = f"{request.jurisdiction} {request.number}/{request.year}"
    
    try:
        username_info = request.username if request.username else "anónimo"
        logger.info(f"Búsqueda pública: {request.jurisdiction}/{request.number}/{request.year} para usuario {username_info}")
        
        # Validaciones rápidas
        if request.jurisdiction not in JURISDICCIONES:
            raise HTTPException(
                status_code=400, 
                detail=f"Jurisdicción inválida. Use una de: {list(JURISDICCIONES.keys())}"
            )
        
        if not request.number.isdigit() or not request.year.isdigit():
            raise HTTPException(
                status_code=400,
                detail="El número y año deben ser valores numéricos"
            )
        
        if len(request.year) != 4:
            raise HTTPException(
                status_code=400,
                detail="El año debe tener 4 dígitos"
            )

        workspaces_collection = db_collections.get("workspaces")

        # ⚡ USAR USER_ID Y WORKSPACE_ID DEL REQUEST (enviados por Node.js)
        user_id = request.user_id
        workspace_id = request.workspace_id
        
        logger.info(f"🔍 === DEBUG USER_ID Y WORKSPACE_ID ===")
        logger.info(f"🔍 user_id: {user_id}")
        logger.info(f"🔍 workspace_id: {workspace_id}")
                
        # Validar que el workspace_id es válido
        if workspace_id and workspaces_collection is not None:
            from bson import ObjectId
            workspace = workspaces_collection.find_one({"_id": ObjectId(workspace_id)})
            if not workspace:
                logger.warning(f"⚠️ Workspace {workspace_id} no encontrado")
                workspace_id = None
        
        # 📤 NOTIFICACIÓN INMEDIATA: Búsqueda iniciada
        # REMOVIDO: No enviar notificación "SEARCHING" ya que no es un status válido en el backend
        # La notificación se enviará solo cuando termine el proceso con SUCCESS, NOT_FOUND o ERROR
        logger.info("🔍 Búsqueda pública iniciada - notificaciones solo al finalizar")
        
        # 🚀 PROCESAR TODO EN BACKGROUND (con soporte incremental)
        background_tasks.add_task(
            process_public_search_background,
            request, user_id, workspace_id, search_value, None,  # credential = None
            db_collections, save_scraped_data_func, create_assignment_func,
            request.incremental or False,  # incremental mode
            request.case_id  # case_id for updates
        )
        
        logger.info(f"✅ Búsqueda pública iniciada en background - Respuesta inmediata")
        
        # 🚀 RESPUESTA INMEDIATA
        message = "Public incremental update started in background" if request.incremental else "Public search started in background"
        status = "updating" if request.incremental else "searching"
        
        return PublicSearchResponse(
            success=True,
            data={
                "message": message,
                "expediente": f"{request.number}/{request.year}",
                "jurisdiccion": JURISDICCIONES.get(request.jurisdiction, "Desconocida"),
                "status": status,
                "user_id": user_id,
                "workspace_id": workspace_id,
                "incremental": request.incremental or False
            },
            timestamp=datetime.now().isoformat()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error iniciando búsqueda pública: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def test_public_scraping_logic(jurisdiction: str, number: str, year: str) -> Dict:
    """Lógica de prueba para scraping público sin guardar en BD"""
    try:
        logger.info(f"🧪 Prueba de scraping público: {jurisdiction} {number}/{year}")
        
        # Validar parámetros básicos
        if not jurisdiction.isdigit() or not number.isdigit() or not year.isdigit():
            raise HTTPException(status_code=400, detail="Parámetros inválidos")
        
        if len(year) != 4:
            raise HTTPException(status_code=400, detail="El año debe tener 4 dígitos")
        
        # Ejecutar scraping público
        from public_search_scraping import scrape_expediente_public
        scraped_data = await scrape_expediente_public(jurisdiction, number, year, None)  # No hay case_id en esta función
        
        return {
            "success": True,
            "expediente": f"{jurisdiction} {number}/{year}",
            "data": {
                "actions_count": len(scraped_data.get("actions", [])),
                "participants_count": len(scraped_data.get("participants", [])),
                "notes_count": len(scraped_data.get("notes", [])),
                "notifications_count": len(scraped_data.get("notifications", [])),
                "last_action": scraped_data.get("lastAction"),
                "last_action_pdf_url": scraped_data.get("lastActionPdfUrl"),
                "pdf_downloads_count": len(scraped_data.get("pdf_downloads", [])) if "pdf_downloads" in scraped_data else 0
            },
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"❌ Error en prueba de scraping público: {e}")
        return {
            "success": False,
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        } 

# Helper functions para scraping incremental público
async def get_last_scraped_action_public(case_id: str) -> Dict:
    """Obtiene la última actuación scrapeada de un expediente público"""
    try:
        from api_server import get_database
        db = get_database()
        actions = db.pjnactions.find({"pjnFile": ObjectId(case_id)}).sort("loadDate", -1).limit(1)
        action = list(actions)
        return action[0] if action else {}
    except Exception as e:
        logger.error(f"Error obteniendo última actuación: {e}")
        return {}

async def get_last_scraped_note_public(case_id: str) -> Dict:
    """Obtiene la última nota scrapeada de un expediente público"""
    try:
        from api_server import get_database
        db = get_database()
        notes = db.pjnnotes.find({"pjnFile": ObjectId(case_id)}).sort("date", -1).limit(1)
        note = list(notes)
        return note[0] if note else {}
    except Exception as e:
        logger.error(f"Error obteniendo última nota: {e}")
        return {}

async def get_last_scraped_expert_public(case_id: str) -> Dict:
    """Obtiene el último perito scrapeado de un expediente público"""
    try:
        from api_server import get_database
        db = get_database()
        experts = db.pjnexperts.find({"pjnFile": ObjectId(case_id)}).sort("createdAt", -1).limit(1)
        expert = list(experts)
        return expert[0] if expert else {}
    except Exception as e:
        logger.error(f"Error obteniendo último perito: {e}")
        return {}

async def get_last_scraped_prosecutor_public(case_id: str) -> Dict:
    """Obtiene el último fiscal scrapeado de un expediente público"""
    try:
        from api_server import get_database
        db = get_database()
        prosecutors = db.pjnprosecutors.find({"pjnFile": ObjectId(case_id)}).sort("createdAt", -1).limit(1)
        prosecutor = list(prosecutors)
        return prosecutor[0] if prosecutor else {}
    except Exception as e:
        logger.error(f"Error obteniendo último fiscal: {e}")
        return {}

async def scrape_expediente_public_incremental(case_id: str, jurisdiction: str, number: str, year: str):
    """
    Scraping incremental público: solo carga elementos nuevos comparando con los últimos procesados
    """
    try:
        logger.info(f"🔄 Iniciando scraping incremental público para expediente {jurisdiction} {number}/{year}")
        
        # Obtener últimos elementos scrapeados
        last_action = await get_last_scraped_action_public(case_id)
        last_note = await get_last_scraped_note_public(case_id)
        last_expert = await get_last_scraped_expert_public(case_id)
        last_prosecutor = await get_last_scraped_prosecutor_public(case_id)
        
        logger.info(f"📊 Últimos elementos encontrados:")
        logger.info(f"  - Última actuación: {last_action.get('loadDate') if last_action else 'N/A'}")
        logger.info(f"  - Última nota: {last_note.get('date') if last_note else 'N/A'}")
        logger.info(f"  - Último perito: {last_expert.get('createdAt') if last_expert else 'N/A'}")
        logger.info(f"  - Último fiscal: {last_prosecutor.get('createdAt') if last_prosecutor else 'N/A'}")

        # Realizar scraping completo (necesario para expedientes públicos por CAPTCHA)
        from public_search_scraping import scrape_expediente_public
        scraped_data = await scrape_expediente_public(jurisdiction, number, year, case_id)

        if not scraped_data:
            raise Exception("Error en scraping público: sin datos")
        
        # Filtrar solo elementos nuevos
        new_actions = []
        new_notes = []
        new_experts = []
        new_prosecutors = []
        
        # Filtrar actuaciones nuevas
        if scraped_data.get("actions"):
            last_action_date = last_action.get("loadDate") if last_action else None
            for action in scraped_data["actions"]:
                action_date = action.get("loadDate")
                # Asegurar que ambas fechas sean datetime para comparación correcta
                if isinstance(action_date, str):
                    try:
                        action_date = datetime.fromisoformat(action_date.replace('Z', '+00:00'))
                    except:
                        # Si no se puede parsear, incluir la acción por seguridad
                        new_actions.append(action)
                        continue
                if not last_action_date or (action_date and action_date > last_action_date):
                    new_actions.append(action)
        
        # Filtrar notas nuevas
        if scraped_data.get("notes"):
            last_note_date = last_note.get("date") if last_note else None
            for note in scraped_data["notes"]:
                note_date = note.get("date")
                # Asegurar que ambas fechas sean datetime para comparación correcta
                if isinstance(note_date, str):
                    try:
                        note_date = datetime.fromisoformat(note_date.replace('Z', '+00:00'))
                    except:
                        # Si no se puede parsear, incluir la nota por seguridad
                        new_notes.append(note)
                        continue
                if not last_note_date or (note_date and note_date > last_note_date):
                    new_notes.append(note)
        
        # Filtrar peritos nuevos (por nombre y tipo)
        if scraped_data.get("experts"):
            existing_experts = set()
            if last_expert:
                from api_server import get_database
                db = get_database()
                experts_cursor = db.pjnexperts.find({"pjnFile": ObjectId(case_id)})
                existing_experts = {f"{exp.get('name', '')}_{exp.get('type', '')}" for exp in experts_cursor}
            
            for expert in scraped_data["experts"]:
                expert_key = f"{expert.get('name', '')}_{expert.get('type', '')}"
                if expert_key not in existing_experts:
                    new_experts.append(expert)
        
        # Filtrar fiscales nuevos (por nombre)
        if scraped_data.get("prosecutors"):
            existing_prosecutors = set()
            if last_prosecutor:
                from api_server import get_database
                db = get_database()
                prosecutors_cursor = db.pjnprosecutors.find({"pjnFile": ObjectId(case_id)})
                existing_prosecutors = {proc.get('name', '') for proc in prosecutors_cursor}
            
            for prosecutor in scraped_data["prosecutors"]:
                if prosecutor.get('name', '') not in existing_prosecutors:
                    new_prosecutors.append(prosecutor)
        
        logger.info(f"📈 Elementos nuevos encontrados:")
        logger.info(f"  - Actuaciones: {len(new_actions)}")
        logger.info(f"  - Notas: {len(new_notes)}")
        logger.info(f"  - Peritos: {len(new_experts)}")
        logger.info(f"  - Fiscales: {len(new_prosecutors)}")
        
        # Preparar datos incrementales
        incremental_data = {
            "success": True,
            "actions": new_actions,
            "notes": new_notes,
            "experts": new_experts,
            "prosecutors": new_prosecutors,
            "participants": scraped_data.get("participants", []),  # Siempre actualizar participantes
            "notifications": scraped_data.get("notifications", []),  # Siempre actualizar notificaciones
            "lastAction": scraped_data.get("lastAction"),
            "lastActionPdfUrl": scraped_data.get("lastActionPdfUrl"),
            "pdf_downloads": scraped_data.get("pdf_downloads", [])
        }
        
        logger.info(f"✅ Scraping incremental público completado para {jurisdiction} {number}/{year}")
        return incremental_data
        
    except Exception as e:
        logger.error(f"❌ Error en scraping incremental público: {e}")
        return {"success": False, "error": str(e)}
