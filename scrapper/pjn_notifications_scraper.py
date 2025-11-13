#!/usr/bin/env python3
"""
PJN Notifications Scraper
Itera por todas las credenciales y scrapes notificaciones desde notif.pjn.gov.ar
"""

import os
import sys
import requests
import re
import base64
import time
import json
from datetime import datetime, timedelta, timezone
from pymongo import MongoClient
from bson import ObjectId
from dotenv import load_dotenv
from utils.s3_upload import upload_pdf_to_s3
from bs4 import BeautifulSoup
import urllib.parse
from playwright.sync_api import sync_playwright
from requests.cookies import create_cookie
import tempfile
from pathlib import Path

# Cargar variables de entorno
load_dotenv()

class PJNNotificationScraper:
    def __init__(self, mongo_connection_string, debug_mode=None):
        """Inicializar el scraper de notificaciones PJN"""
        self.client = MongoClient(mongo_connection_string)
        self.pw_state_path = os.getenv("PW_STATE_PATH", "/tmp/pjn_notif_state.json")
        # Determinar debug mode: parámetro > .env > False
        if debug_mode is None:
            self.debug_mode = os.getenv('PJN_DEBUG_MODE', '').lower() in ['true', '1', 'yes']
        else:
            self.debug_mode = bool(debug_mode)

        self.debug_dir = os.getenv('DEBUG_DIR', '/app/logs')
        try:
            os.makedirs(self.debug_dir, exist_ok=True)
        except Exception:
            pass

        # Detectar si estamos en contenedor
        self.is_container = self._detect_container_environment()

        if self.is_container:
            print("🐳 Entorno de contenedor detectado - optimizando para ECS")
            # Si no pasaste flag y no hay .env, forzá False
            if debug_mode is None and not os.getenv('PJN_DEBUG_MODE'):
                self.debug_mode = False

        print("🔍 DEBUG MODE habilitado - se guardarán archivos HTML de debug" if self.debug_mode
              else "🔒 DEBUG MODE deshabilitado - no se crearán archivos temporales")

        # Selección de base de datos
        if mongo_connection_string.endswith('/'):
            self.db = self.client['ubuntu-staging']
        else:
            try:
                self.db = self.client.get_default_database()
            except:
                self.db = self.client['ubuntu-staging']

        print(f"🔗 Conectado a base de datos: {self.db.name}")

        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
        })

    def _detect_container_environment(self):
        try:
            if os.path.exists('/.dockerenv'):
                return True
            if os.path.exists('/proc/1/cgroup'):
                with open('/proc/1/cgroup') as f:
                    c = f.read()
                    if 'docker' in c or 'kubepods' in c:
                        return True
            return bool(os.getenv('ECS_CONTAINER_METADATA_URI') or os.getenv('AWS_EXECUTION_ENV'))
        except Exception:
            return False

    def _merge_cookies_from_playwright(self, pw_cookies):
        """
        Copia cookies del browser/contexto de Playwright a self.session (requests).
        """
        for c in pw_cookies:
            ck = create_cookie(
                name=c.get("name"),
                value=c.get("value"),
                domain=c.get("domain") or "notif.pjn.gov.ar",
                path=c.get("path") or "/"
            )
            self.session.cookies.set_cookie(ck)        
        
    def authenticate_pjn(self, username, password):
        """
        Autenticar en el sistema PJN usando la lógica del backend
        """
        try:
            print(f"🔐 Autenticando usuario: {username}")
            
            # 1. Obtener página inicial de autenticación
            auth_url = 'https://sso.pjn.gov.ar/auth/realms/pjn/protocol/openid-connect/auth'
            params = {
                'client_id': 'pjn-portal',
                'redirect_uri': 'https://portalpjn.pjn.gov.ar/',
                'state': 'e7161b4a-d35d-4d21-9526-dd92200ba1f1',
                'response_mode': 'fragment',
                'response_type': 'code',
                'scope': 'openid',
                'nonce': 'd9cfdf96-f8d4-4b0f-8615-12bc32cc7a59'
            }
            
            response = self.session.get(auth_url, params=params, timeout=30)
            if response.status_code != 200:
                raise Exception(f"Error obteniendo página de login: {response.status_code}")
            
            # Debug: guardar contenido para inspección
            print(f"  🔍 Página de login obtenida ({len(response.text)} caracteres)")
            
            # 2. Extraer tokens necesarios usando regex (versión mejorada)
            # Buscar session_code
            session_code_patterns = [
                r'session_code=([^&"]+)',
                r'name="session_code" value="([^"]+)"',
                r'session_code["\']?\s*[:=]\s*["\']?([^"\'&\s]+)'
            ]
            
            session_code = None
            for pattern in session_code_patterns:
                match = re.search(pattern, response.text)
                if match:
                    session_code = match.group(1)
                    break
            
            # Buscar otros tokens con patrones mejorados
            token_patterns = {
                'client_id': [
                    r'name="client_id" value="([^"]+)"',
                    r'client_id["\']?\s*[:=]\s*["\']([^"\']+)["\']',
                    r'"client_id"\s*:\s*"([^"]+)"'
                ],
                'tab_id': [
                    r'name="tab_id" value="([^"]+)"',
                    r'tab_id["\']?\s*[:=]\s*["\']([^"\']+)["\']',
                    r'"tab_id"\s*:\s*"([^"]+)"'
                ],
                'execution': [
                    r'name="execution" value="([^"]+)"',
                    r'execution["\']?\s*[:=]\s*["\']([^"\']+)["\']',
                    r'"execution"\s*:\s*"([^"]+)"'
                ]
            }
            
            extracted_tokens = {}
            for token_name, patterns in token_patterns.items():
                for pattern in patterns:
                    match = re.search(pattern, response.text)
                    if match:
                        extracted_tokens[token_name] = match.group(1)
                        break
            
            # Extraer tokens de la URL del formulario
            print("  🔍 Intentando extraer tokens de la URL del formulario...")
            form_action_match = re.search(r'<form[^>]*action="([^"]*authenticate[^"]*)"', response.text, re.IGNORECASE)
            if form_action_match:
                action_url = form_action_match.group(1)
                # Decodificar entidades HTML
                action_url = action_url.replace('&amp;', '&')
                print(f"    Action URL: {action_url}")
                
                # Extraer parámetros de la URL
                parsed_url = urllib.parse.urlparse(action_url)
                query_params = urllib.parse.parse_qs(parsed_url.query)
                
                # Actualizar tokens con los valores de la URL
                for token_name in ['client_id', 'tab_id', 'execution']:
                    if token_name in query_params:
                        extracted_tokens[token_name] = query_params[token_name][0]
                        print(f"    {token_name} (from URL): {extracted_tokens[token_name]}")
                
                # También actualizar session_code si está en la URL
                if 'session_code' in query_params and not session_code:
                    session_code = query_params['session_code'][0]
                    print(f"    session_code (from URL): {session_code}")
            
            print(f"  ✅ Tokens finales:")
            print(f"    session_code: {session_code}")
            print(f"    client_id: {extracted_tokens.get('client_id')}")
            print(f"    tab_id: {extracted_tokens.get('tab_id')}")
            print(f"    execution: {extracted_tokens.get('execution')}")
            
            # SOLO generar debug si está habilitado explícitamente
            if self.debug_mode:
                print("  🔍 DEBUG MODE: Guardando archivo de debug...")
                with open(os.path.join(self.debug_dir, 'debug_login.html'), 'w', encoding='utf-8') as f:
                    f.write(response.text)
            else:
                print("  ℹ️ Debug mode deshabilitado - no se guardan archivos HTML")
            
            # Buscar todos los inputs hidden en el HTML
            print("  🔍 Buscando TODOS los inputs hidden...")
            all_hidden_inputs = re.findall(r'<input[^>]*type="hidden"[^>]*>', response.text, re.IGNORECASE)
            for inp in all_hidden_inputs:
                print(f"    Hidden input: {inp}")
            
            # Buscar formularios con action authenticate
            print("  🔍 Buscando formularios de autenticación...")
            auth_forms = re.findall(r'<form[^>]*action="[^"]*authenticate[^"]*"[^>]*>.*?</form>', response.text, re.DOTALL | re.IGNORECASE)
            for i, form in enumerate(auth_forms):
                print(f"    Auth form {i+1}: {form[:300]}...")
            
            if not session_code or not all(extracted_tokens.values()):
                print("  ⚠️ No se pudieron extraer todos los tokens necesarios")
                raise Exception("No se pudieron extraer los tokens de autenticación")
            
            client_id = extracted_tokens.get('client_id')
            tab_id = extracted_tokens.get('tab_id')
            execution = extracted_tokens.get('execution')
            
            # 3. Hacer login POST
            login_url = f"https://sso.pjn.gov.ar/auth/realms/pjn/login-actions/authenticate"
            login_params = {
                'session_code': session_code,
                'execution': execution,
                'client_id': client_id,
                'tab_id': tab_id
            }
            
            # Decodificar password desde base64 (como en el backend)
            try:
                decoded_password = base64.b64decode(password).decode('utf-8')
                print(f"  🔓 Password decodificado desde base64")
            except:
                decoded_password = password  # Si no está en base64, usar tal como está
                print(f"  🔓 Password usado tal como está (no base64)")
            
            login_data = {
                'username': username,
                'password': decoded_password
            }
            
            print(f"  🔗 POST a: {login_url}")
            print(f"  📝 Parámetros: {login_params}")
            
            login_response = self.session.post(
                login_url, 
                params=login_params, 
                data=login_data, 
                allow_redirects=False,
                timeout=30
            )
            
            print(f"  📊 Respuesta login: {login_response.status_code}")
            
            # 4. Verificar si hay error de login
            if login_response.status_code == 200 and '<span class="kc-feedback-text">' in login_response.text:
                error_match = re.search(r'<span class="kc-feedback-text">([^<]+)</span>', login_response.text)
                error_msg = error_match.group(1) if error_match else "Credenciales inválidas"
                raise Exception(f"Error de login: {error_msg}")
            
            # 5. Seguir redirects hasta llegar al portal
            if login_response.status_code in [302, 303]:
                # Seguir el flujo de redirects
                redirect_url = login_response.headers.get('Location')
                print(f"  🔄 Redirect a: {redirect_url}")
                if redirect_url:
                    final_response = self.session.get(redirect_url, timeout=30)
                    print(f"  ✅ Autenticación exitosa ({final_response.status_code})")
                    return True
            
            # Si llegamos aquí, revisar el contenido de la respuesta
            print(f"  ⚠️ Respuesta inesperada: {login_response.status_code}")
            if login_response.text:
                print(f"  📄 Contenido (primeros 500 chars): {login_response.text[:500]}")
            
            raise Exception(f"Error en autenticación: {login_response.status_code}")
            
        except Exception as e:
            print(f"❌ Error en autenticación: {e}")
            return False


    def _ddmmyyyy(self, dt):
        return dt.strftime("%d%m%Y")

    def _capture_api_auth_with_playwright(self, headless=True, wait_ms=10000):
        """
        Abre /recibidas y captura el header Authorization (Bearer ...)
        Captura tanto requests como responses y espera un selector si existe la tabla.
        """
        from playwright.sync_api import sync_playwright
        auth_header = None

        def dump_headers(prefix, headers):
            try:
                print(prefix, flush=True)
                for k, v in (headers or {}).items():
                    print(f"  {k}: {v}", flush=True)
            except Exception as e:
                print("ERR dump_headers:", e, flush=True)

        def on_request(req):
            nonlocal auth_header
            url = req.url or ""
            print(f"PW REQUEST -> {req.method} {url}", flush=True)
            dump_headers("REQUEST HEADERS:", req.headers)
            # catch any request that contains api/notificaciones
            if "/api/notificaciones" in url and not auth_header:
                h = {k.lower(): v for k, v in (req.headers or {}).items()}
                if "authorization" in h:
                    auth_header = h["authorization"]
                    print("FOUND AUTH HEADER (on_request):", auth_header, flush=True)

        def on_response(resp):
            nonlocal auth_header
            try:
                req = resp.request
                url = req.url or ""
                # opcional: solo loguear responses relevantes
                if "/api/notificaciones" in url or "/api/usuario" in url:
                    # los headers reales están en req.headers
                    h = {k.lower(): v for k, v in (req.headers or {}).items()}
                    if "authorization" in h and not auth_header:
                        auth_header = h["authorization"]
                        print("FOUND AUTH HEADER (on_response):", auth_header, flush=True)
            except Exception as e:
                print("ERR on_response:", e, flush=True)

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=headless)
            context = browser.new_context()

            # sync cookies from requests.Session -> playwright
            cookies = [{
                'name': c.name,
                'value': c.value,
                'domain': c.domain,
                'path': c.path or '/'
            } for c in self.session.cookies]
            if cookies:
                context.add_cookies(cookies)

            page = context.new_page()
            page.on("request", on_request)
            page.on("response", on_response)

            page.goto("https://notif.pjn.gov.ar/recibidas", wait_until="load", timeout=90000)

            # esperar explícitamente: si hay una tabla conocida, usar selector; si no, esperar un tiempo mayor
            try:
                # probá con el selector real si lo sabés (ej: '#notifications-table' o '.notifications-list')
                page.wait_for_selector("table", timeout=wait_ms)
                print("Selector table presente, esperando llamadas XHR...", flush=True)
            except Exception:
                print(f"No apareció selector en {wait_ms}ms — igual espero otros {wait_ms}ms", flush=True)
                page.wait_for_timeout(wait_ms)

            # dar tiempo extra para que SPA dispare XHRs
            page.wait_for_timeout(2000)

            # merge cookies de vuelta
            self._merge_cookies_from_playwright(context.cookies())

            # no cerrés inmediatamente si no encontraste el header: esperar un poco más
            if not auth_header:
                print("No auth aún — esperando 5s extra antes de cerrar", flush=True)
                page.wait_for_timeout(5000)

            context.close()
            browser.close()

        return auth_header

    def _fetch_all_notifications_via_api(self, auth, bandeja="RECIBIDAS",
                                         fecha_desde=None, fecha_hasta=None,
                                         page_size=100, hard_max_pages=300):

        assert auth and auth.lower().startswith("bearer "), "Falta Authorization Bearer"

        base = "https://notif.pjn.gov.ar/api/notificaciones"
        if not fecha_hasta:
            fecha_hasta = datetime.now()
        if not fecha_desde:
            fecha_desde = fecha_hasta - timedelta(days=90)

        headers = {
            "Accept": "application/json, text/plain, */*",
            "Authorization": auth
        }

        out, page, total_reported = [], 0, None
        while page < hard_max_pages:
            params = {
                "bandeja": bandeja,
                "fechaDesde": self._ddmmyyyy(fecha_desde),
                "fechaHasta": self._ddmmyyyy(fecha_hasta),
                "page": page,
                "pageSize": page_size
            }

            r = self.session.get(base, params=params, headers=headers, timeout=60)
            if r.status_code in (401, 403):
                # token expirado; que el caller recapture
                break
            r.raise_for_status()
            data = r.json() or {}

            items = data.get("items") or []
            out.extend(items)

            if total_reported is None and isinstance(data.get("numberOfItems"), int):
                total_reported = data["numberOfItems"]

            if not data.get("hasNext"):
                break
            if total_reported and len(out) >= total_reported:
                break

            page += 1

        return out

    def _map_api_item_to_parsed(self, it):
        """
        Adapta un item JSON de la API al “parsed dict” que usa map_pjn_notification().
        """
        fecha_raw = it.get("fecha") or ""
        fecha_dt = None
        for fmt in ("%Y-%m-%dT%H:%M:%S.%f%z", "%Y-%m-%dT%H:%M:%S%z"):
            try:
                fecha_dt = datetime.strptime(fecha_raw, fmt)
                break
            except Exception:
                pass
        if fecha_dt and fecha_dt.tzinfo is not None:
            fecha_dt = fecha_dt.astimezone(timezone.utc).replace(tzinfo=None)

        exp = it.get("expediente") or {}
        camara = exp.get("camara") or ""
        caratula = exp.get("caratula") or ""
        num, anio = exp.get("numero"), exp.get("anio")
        file_number = f"{num}/{anio}" if num and anio else (str(num) if num else "")

        tribunal = it.get("nombreAutor") or (it.get("oficina") or {}).get("descripcion") or ""
        destinatario = ""
        dests = it.get("destinatarios") or []
        if dests:
            destinatario = (dests[0].get("nombre") or "").strip()

        return {
            "pjnId": str(it.get("id") or ""),
            "notifId": str(it.get("id") or ""),
            "numero": str(it.get("numeroCedula") or ""),
            "expediente": {
                "id": str(exp.get("id") or ""),
                "numero": file_number or str(num or ""),
                "caratula": caratula,
                "jurisdiction": camara,
                "file_number": file_number or str(num or "")
            },
            "tribunal": tribunal,
            "destinatario": destinatario,
            "fecha": fecha_dt,      # datetime aware si vino con zona
            "fecha_str": fecha_raw,
            "pdf_available": True   # este endpoint existe para RECIBIDAS/{id}/pdf
        }

    def download_notification_pdf_via_api(self, bandeja, notif_id, auth):
        """
        GET https://notif.pjn.gov.ar/api/notificaciones/{BANDEJA}/{id}/pdf
        Sube a S3 y devuelve la URL, o None si falla.
        """
        try:
            url = f"https://notif.pjn.gov.ar/api/notificaciones/{bandeja}/{notif_id}/pdf"
            headers = {
                "Accept": "application/pdf,application/octet-stream,*/*",
                "Authorization": auth
            }
            r = self.session.get(url, headers=headers, timeout=60, stream=True)
            if r.status_code in (401, 403):
                print(f"  ⚠️ Token expirado para PDF {notif_id}")
                return None
            r.raise_for_status()
            data = r.content
            if not data.startswith(b"%PDF-"):
                print(f"  ⚠️ Respuesta no es PDF válido para {notif_id}")
                return None
            s3_name = f"notification-{notif_id}-{int(time.time()*1000)}.pdf"
            return upload_pdf_to_s3(data, s3_name, custom_filename=True)
        except Exception as e:
            print(f"  ❌ Error descargando PDF {notif_id} por API: {e}")
            return None

    def get_notifications_via_api(self, bandeja="RECIBIDAS",
                                  fecha_desde=None, fecha_hasta=None,
                                  headless=True):
        """
        Login ya hecho -> captura Authorization con Playwright ->
        pagina la API -> devuelve {"notifications": [...], "auth": "...", "bandeja": ...}
        """
        try:
            auth = self._capture_api_auth_with_playwright(headless=headless)
            if not auth:
                print("⚠️ No pude capturar Authorization; caigo a parseo HTML.")
                return self.get_notifications_with_playwright(headless=headless)

            raw = self._fetch_all_notifications_via_api(auth, bandeja, fecha_desde, fecha_hasta, page_size=100)
            print(f"📊 API devolvió {len(raw)} items")
            parsed = [self._map_api_item_to_parsed(it) for it in raw if it.get("id")]
            return {"notifications": parsed, "auth": auth, "bandeja": bandeja}
        except Exception as e:
            print(f"❌ Error get_notifications_via_api: {e}")
            return None        
    
    def get_notifications(self, filters=None):
        """
        Obtener notificaciones del sistema PJN parseando HTML
        """
        try:
            print("📡 Obteniendo notificaciones desde HTML...")
            
            # 1. Acceder a la página principal de notificaciones
            notif_response = self.session.get('https://notif.pjn.gov.ar/')
            if notif_response.status_code != 200:
                raise Exception(f"Error accediendo a notificaciones: {notif_response.status_code}")
            
            print(f"  🔍 Página cargada ({len(notif_response.text)} caracteres)")
            
            # Debug: solo si está habilitado
            if self.debug_mode:
                print("  🔍 DEBUG MODE: Guardando página de notificaciones para debug...")
                with open(os.path.join(self.debug_dir, 'debug_notifications.html'), 'w', encoding='utf-8') as f:
                    f.write(notif_response.text)
            else:
                print("  ℹ️ Debug mode deshabilitado - no se guarda HTML")
            
            # 2. Parsear HTML
            soup = BeautifulSoup(notif_response.text, 'html.parser')
            
            # 3. Buscar la tabla de notificaciones
            table = soup.find('table', {'aria-label': 'Listado de notificaciones'})
            if not table:
                print("  ⚠️ No se encontró la tabla de notificaciones")
                
                # Buscar cualquier tabla en la página
                all_tables = soup.find_all('table')
                print(f"  🔍 Encontradas {len(all_tables)} tablas en total")
                for i, t in enumerate(all_tables):
                    attrs = t.attrs
                    print(f"    Tabla {i+1}: {attrs}")
                
                # Buscar scripts que puedan contener URLs de API
                scripts = soup.find_all('script')
                print(f"  🔍 Encontrados {len(scripts)} scripts")
                for script in scripts:
                    if script.string and ('api' in script.string.lower() or 'notif' in script.string.lower()):
                        print(f"    Script relevante: {script.string[:200]}...")
                
                return {'notifications': []}
            
            # 4. Extraer filas de la tabla (excluyendo header)
            tbody = table.find('tbody')
            if not tbody:
                print("  ⚠️ No se encontró tbody en la tabla")
                return {'notifications': []}
            
            rows = tbody.find_all('tr', {'role': 'row'})
            print(f"  📋 Encontradas {len(rows)} filas de notificaciones")
            
            # Si no encuentra filas con role="row", buscar todas las tr
            if len(rows) == 0:
                rows = tbody.find_all('tr')
                print(f"  🔄 Busqueda alternativa: {len(rows)} filas tr encontradas")
            
            # Filtrar solo las filas que tienen data-key (que son las notificaciones)
            notification_rows = [row for row in rows if row.get('data-key')]
            print(f"  ✅ Filas de notificaciones válidas: {len(notification_rows)}")
            
            notifications = []
            for i, row in enumerate(notification_rows, 1):
                try:
                    notification_data = self.parse_notification_row(row)
                    if notification_data:
                        notifications.append(notification_data)
                        print(f"    {i:3d}/{len(notification_rows)} - ✅ {notification_data.get('pjnId', 'N/A')}")
                    else:
                        print(f"    {i:3d}/{len(notification_rows)} - ❌ Error parseando fila")
                except Exception as e:
                    print(f"    {i:3d}/{len(notification_rows)} - ❌ Error: {e}")
                    continue
            
            print(f"📊 Extraídas {len(notifications)} notificaciones válidas")
            return {'notifications': notifications}
            
        except Exception as e:
            print(f"❌ Error obteniendo notificaciones: {e}")
            return None
    
    def parse_notification_row(self, row):
        """
        Parsear una fila de la tabla de notificaciones (Material-UI)
        """
        try:
            # Extraer data-key del tr para obtener el ID
            pjn_id = row.get('data-key', '')
            if not pjn_id:
                return None
            
            print(f"    🔍 Parseando notificación ID: {pjn_id}")
            
            # Buscar todas las celdas de la fila
            cells = row.find_all('td', role='gridcell')
            if len(cells) < 6:
                print(f"    ⚠️ Fila con {len(cells)} celdas, esperaba al menos 6")
                return None
            
            # NÚMERO (segunda celda)
            numero = ''
            numero_cell = cells[1] if len(cells) > 1 else None
            if numero_cell:
                numero_p = numero_cell.find('p', class_='MuiTypography-root')
                if numero_p:
                    numero = numero_p.get_text(strip=True)
            
            # EXPEDIENTE (tercera celda)
            expediente_numero = ''
            expediente_caratula = ''
            
            # Buscar específicamente la celda del expediente por data-key
            expediente_cell = None
            for cell in cells:
                if cell.get('data-key') and 'expediente' in cell.get('data-key', ''):
                    expediente_cell = cell
                    break
            
            # Si no se encuentra por data-key, usar la tercera celda como fallback
            if not expediente_cell and len(cells) > 2:
                expediente_cell = cells[2]
            
            if expediente_cell:
                # Buscar el span principal que contiene todo el texto
                expediente_span = expediente_cell.find('span', class_='MuiTypography-root')
                if expediente_span:
                    # Obtener el texto completo del primer span (incluye jurisdicción y número)
                    expediente_text = expediente_span.get_text(strip=True)
                    print(f"    🔍 Texto completo del expediente: {expediente_text}")
                    
                    # Buscar el segundo span que contiene solo la carátula
                    caratula_span = expediente_span.find('span', class_='MuiTypography-root')
                    if caratula_span:
                        expediente_caratula = caratula_span.get_text(strip=True)
                        print(f"    📋 Carátula extraída del segundo span: {expediente_caratula}")
                        
                        # Remover la carátula del texto principal para obtener solo jurisdicción y número
                        expediente_text = expediente_text.replace(expediente_caratula, '').strip()
                        # Remover el guión y espacios extra
                        expediente_text = expediente_text.rstrip(' -').strip()
                    
                    expediente_numero = expediente_text
                    print(f"    📋 Número extraído: {expediente_numero}")
            
            # Extraer jurisdicción y número del expediente
            jurisdiction = ''
            file_number = expediente_numero
            if expediente_numero and ' ' in expediente_numero.strip():
                # El formato es: "CNT 55136/2011/CA002"
                expediente_parts = expediente_numero.strip().split(' ', 1)
                jurisdiction = expediente_parts[0]
                
                # Para el número, tomar solo la parte hasta la segunda barra
                if len(expediente_parts) > 1:
                    number_part = expediente_parts[1]
                    # Si hay múltiples "/", tomar solo hasta el segundo "/"
                    if number_part.count('/') >= 2:
                        # Formato: "55136/2011/CA002" -> tomar "55136/2011"
                        slash_parts = number_part.split('/')
                        file_number = f"{slash_parts[0]}/{slash_parts[1]}"
                    else:
                        file_number = number_part
                else:
                    file_number = expediente_numero
            
            print(f"    🏛️ Jurisdicción extraída: {jurisdiction}")
            print(f"    📄 Número de expediente: {file_number}")
            
            # AUTOR/TRIBUNAL (cuarta celda)
            tribunal_text = ''
            autor_cell = cells[3] if len(cells) > 3 else None
            if autor_cell:
                # Buscar span con aria-label
                tribunal_span = autor_cell.find('span', {'aria-label': True})
                if tribunal_span:
                    tribunal_text = tribunal_span.get('aria-label', '').strip()
                else:
                    # Fallback: buscar el texto después del SVG
                    all_spans = autor_cell.find_all('span')
                    for span in all_spans:
                        if span.get_text(strip=True) and 'JUZGADO' in span.get_text(strip=True).upper():
                            tribunal_text = span.get_text(strip=True)
                            break
            
            # DESTINATARIO (quinta celda)
            destinatario_text = ''
            destinatario_cell = cells[4] if len(cells) > 4 else None
            if destinatario_cell:
                # Buscar p con aria-label
                destinatario_p = destinatario_cell.find('p', {'aria-label': True})
                if destinatario_p:
                    destinatario_text = destinatario_p.get('aria-label', '').strip()
                else:
                    # Fallback: primer párrafo
                    first_p = destinatario_cell.find('p')
                    if first_p:
                        destinatario_text = first_p.get_text(strip=True)
            
            # FECHA ENVÍO (columna "fechaEnvio")
            fecha_text = ''
            fecha_obj = None

            def _try_parse_ddmmyyyy_hhmm(s):
                for fmt in ('%d/%m/%Y %H:%M', '%d/%m/%Y'):
                    try:
                        return datetime.strptime(s, fmt)
                    except ValueError:
                        continue
                return None

            # 0) Localizar la celda por data-key en vez de índice fijo
            fecha_cell = None
            for c in cells:
                dk = (c.get('data-key') or '').lower()
                if 'fechaenvio' in dk:
                    fecha_cell = c
                    break

            # Fallbacks por si no vino data-key (depende del markup)
            if not fecha_cell and len(cells) > 5:  # header dice aria-colindex=6 => idx 5
                fecha_cell = cells[5]
            if not fecha_cell and len(cells) > 4:
                fecha_cell = cells[4]

            if fecha_cell:
                # 1) Preferir aria-label completo del <p> (ej: "23/09/2025 13:05")
                fecha_p = fecha_cell.find('p', attrs={'aria-label': True})
                if fecha_p and fecha_p.has_attr('aria-label'):
                    fecha_text = (fecha_p.get('aria-label') or '').strip()
                    fecha_obj = _try_parse_ddmmyyyy_hhmm(fecha_text)

                # 2) Si sólo hay hora visible ("13:05"), combinar con fecha del <tr> si está
                if not fecha_obj:
                    visible = (fecha_cell.get_text(" ", strip=True) or '').strip()
                    if re.match(r'^[0-2]\d:[0-5]\d$', visible):
                        tr_label = (row.get('aria-label') or '')
                        m = re.search(r'Fecha:\s*([0-9]{2}/[0-9]{2}/[0-9]{4})', tr_label)
                        if m:
                            fecha_text = f"{m.group(1)} {visible}"
                            fecha_obj = _try_parse_ddmmyyyy_hhmm(fecha_text)

                # 3) Respaldo: visible "22 sept" (sin aria-label)
                if not fecha_obj:
                    vis = (fecha_cell.get_text(" ", strip=True) or '').lower()
                    mm = re.search(r'(\d{1,2})\s+([a-z\.]+)', vis)
                    if mm:
                        dia = int(mm.group(1))
                        mon = mm.group(2).replace('.', '')
                        meses = {
                            'ene':1,'feb':2,'mar':3,'abr':4,'may':5,'jun':6,
                            'jul':7,'ago':8,'sep':9,'sept':9,'set':9,'oct':10,'nov':11,'dic':12
                        }
                        if mon in meses:
                            anio = None
                            tr_label = (row.get('aria-label') or '')
                            m = re.search(r'Fecha:\s*([0-9]{2})/([0-9]{2})/([0-9]{4})', tr_label)
                            if m:
                                anio = int(m.group(3))
                            if not anio:
                                anio = datetime.now().year
                            fecha_text = f"{dia:02d}/{meses[mon]:02d}/{anio}"
                            fecha_obj = _try_parse_ddmmyyyy_hhmm(fecha_text)

            # 4) Último respaldo: usar "Fecha: dd/mm/yyyy" del <tr>
            if not fecha_obj:
                tr_label = (row.get('aria-label') or '')
                m = re.search(r'Fecha:\s*([0-9]{2}/[0-9]{2}/[0-9]{4})', tr_label)
                if m:
                    fecha_obj = datetime.strptime(m.group(1), '%d/%m/%Y')

            # 5) Si no pudimos, no forces now()
            if not fecha_obj:
                print(f"    ⚠️ No se pudo parsear fecha para pjn_id={pjn_id}. Se omite para evitar usar timestamp de scraping.")
                return None
            
            # Verificar si hay botón de PDF (columna de acciones)
            pdf_available = False
            # Buscar la celda de acciones que contiene el botón PDF
            pdf_cell = None
            for cell in cells:
                cell_data_key = cell.get('data-key', '')
                if cell_data_key and 'acciones' in cell_data_key:
                    pdf_cell = cell
                    break

            # Fallbacks por si no vino data-key (depende del markup)
            if not fecha_cell and len(cells) > 5:  # header dice aria-colindex=6 => idx 5
                fecha_cell = cells[5]
            if not fecha_cell and len(cells) > 4:
                fecha_cell = cells[4]

            if fecha_cell:
                # 1) Preferir aria-label completo del <p> (ej: "23/09/2025 13:05")
                fecha_p = fecha_cell.find('p', attrs={'aria-label': True})
                if fecha_p and fecha_p.has_attr('aria-label'):
                    fecha_text = (fecha_p.get('aria-label') or '').strip()
                    fecha_obj = _try_parse_ddmmyyyy_hhmm(fecha_text)

                # 2) Si sólo hay hora visible ("13:05"), combinar con fecha del <tr> si está
                if not fecha_obj:
                    visible = (fecha_cell.get_text(" ", strip=True) or '').strip()
                    if re.match(r'^[0-2]\d:[0-5]\d$', visible):
                        tr_label = (row.get('aria-label') or '')
                        m = re.search(r'Fecha:\s*([0-9]{2}/[0-9]{2}/[0-9]{4})', tr_label)
                        if m:
                            fecha_text = f"{m.group(1)} {visible}"
                            fecha_obj = _try_parse_ddmmyyyy_hhmm(fecha_text)

                # 3) Respaldo: visible "22 sept" (sin aria-label)
                if not fecha_obj:
                    vis = (fecha_cell.get_text(" ", strip=True) or '').lower()
                    mm = re.search(r'(\d{1,2})\s+([a-z\.]+)', vis)
                    if mm:
                        dia = int(mm.group(1))
                        mon = mm.group(2).replace('.', '')
                        meses = {
                            'ene':1,'feb':2,'mar':3,'abr':4,'may':5,'jun':6,
                            'jul':7,'ago':8,'sep':9,'sept':9,'set':9,'oct':10,'nov':11,'dic':12
                        }
                        if mon in meses:
                            anio = None
                            tr_label = (row.get('aria-label') or '')
                            m = re.search(r'Fecha:\s*([0-9]{2})/([0-9]{2})/([0-9]{4})', tr_label)
                            if m:
                                anio = int(m.group(3))
                            if not anio:
                                anio = datetime.now().year
                            fecha_text = f"{dia:02d}/{meses[mon]:02d}/{anio}"
                            fecha_obj = _try_parse_ddmmyyyy_hhmm(fecha_text)

            # 4) Último respaldo: usar "Fecha: dd/mm/yyyy" del <tr>
            if not fecha_obj:
                tr_label = (row.get('aria-label') or '')
                m = re.search(r'Fecha:\s*([0-9]{2}/[0-9]{2}/[0-9]{4})', tr_label)
                if m:
                    fecha_obj = datetime.strptime(m.group(1), '%d/%m/%Y')

            # 5) Si no pudimos, no forces now()
            if not fecha_obj:
                print(f"    ⚠️ No se pudo parsear fecha para pjn_id={pjn_id}. Se omite para evitar usar timestamp de scraping.")
                return None
            
            # Verificar si hay botón de PDF (séptima celda)
            pdf_available = False
            if len(cells) > 6:
                pdf_cell = cells[6]
                pdf_button = pdf_cell.find('button', {'aria-label': lambda x: x and 'PDF' in x})
                if pdf_button:
                    pdf_available = True
            
            # Debug info
            print(f"    ✅ ID={pjn_id}, Num={numero}, Exp={expediente_numero}, Tribunal={tribunal_text[:30]}..., Fecha={fecha_text}")
            
            return {
                'pjnId': pjn_id,
                'numero': numero,
                'expediente': {
                    'numero': expediente_numero,
                    'caratula': expediente_caratula,
                    'jurisdiction': jurisdiction,
                    'file_number': file_number
                },
                'tribunal': tribunal_text,
                'destinatario': destinatario_text,
                'fecha': fecha_obj,
                'fecha_str': fecha_text,
                'pdf_available': pdf_available
            }
            
        except Exception as e:
            print(f"    ❌ Error parseando fila: {e}")
            return None
    
    def map_pjn_notification(self, notification_data):
        try:
            expediente_info = notification_data.get('expediente', {})
            fecha = notification_data.get('fecha', datetime.now())
            if isinstance(fecha, str):
                try:
                    fecha = datetime.strptime(fecha, '%d/%m/%Y %H:%M')
                except:
                    fecha = datetime.now()
            notif_id = str(notification_data.get('notifId') or notification_data.get('pjnId') or '')
            return {
                'pjnId': notif_id,
                'notifId': notif_id,
                'idOrigin': 'api',
                'date': fecha,
                'type': 'Notificación',
                'description': f"Notificación #{notification_data.get('numero', '')}",
                'office': notification_data.get('tribunal', ''),
                'pjnFile': {
                    'number': expediente_info.get('file_number', ''),
                    'jurisdiction': expediente_info.get('jurisdiction', ''),
                    'cover': expediente_info.get('caratula', '')
                },
                # ⚠️ No seteamos wasNotified/pdfWasOpened/pdfUrl acá para no pisar valores existentes
                'createdAt': datetime.utcnow(),
                'updatedAt': datetime.utcnow()
            }
        except Exception as e:
            print(f"⚠️ Error mapeando notificación: {e}")
            return None
    
    def download_notification_pdf_via_playwright(self, pjn_id, headless=True):
        from playwright.sync_api import sync_playwright, TimeoutError as PWTimeoutError
        browser = context = page = None
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=headless)
                state = self.pw_state_path if os.path.exists(self.pw_state_path) else None
                context = browser.new_context(accept_downloads=True, storage_state=state)

                page = context.new_page()
                page.on("response", lambda r: print(f"🛰️ RESP {r.status} {r.request.method} {r.url}") if "pjn.gov.ar" in r.url else None)

                print("  🌐 Navegando a recibidas...")
                page.goto("https://notif.pjn.gov.ar/recibidas", wait_until="networkidle", timeout=90000)

                fila = page.locator(f'tr[data-key="{pjn_id}"]')
                fila.wait_for(state="visible", timeout=60000)
                fila.scroll_into_view_if_needed()

                pdf_btn = fila.locator('button[aria-label*="PDF"], button[title*="PDF"]').first
                pdf_btn.wait_for(state="attached", timeout=20000)

                with page.expect_download(timeout=120000) as dl_info:
                    # a veces hay overlays; force=True lo evita
                    pdf_btn.click(force=True)
                download = dl_info.value

                suggested = download.suggested_filename or f"notification-{pjn_id}.pdf"
                tmpdir = tempfile.mkdtemp(prefix="pjn_pdf_")
                local_path = str(Path(tmpdir) / suggested)
                download.save_as(local_path)

                with open(local_path, "rb") as f:
                    data = f.read()

                # sanity check: no subas pseudo-HTML
                if not data.startswith(b"%PDF-"):
                    print("  ⚠️ Descarga no es PDF válido (falta %PDF-)")
                    return None

                s3_name = f"notification-{pjn_id}-{int(time.time()*1000)}.pdf"
                s3_url = upload_pdf_to_s3(data, s3_name, custom_filename=True)
                print(f"  📎 PDF capturado con Playwright y subido a S3: {s3_url}")
                return s3_url

        except PWTimeoutError as e:
            print(f"  ❌ Timeout Playwright al descargar PDF {pjn_id}: {e}")
            return 0
        except Exception as e:
            print(f"  ❌ Error Playwright al descargar PDF {pjn_id}: {e}")
            return 0
        finally:
            # 🔒 CIERRE SIEMPRE, incluso tras excepción
            try:
                if page:
                    page.close()
            except Exception:
                pass
            try:
                if context:
                    context.close()
            except Exception:
                pass
            try:
                if browser:
                    browser.close()
            except Exception:
                pass
    
    def upsert_notification(self, notification, credential_id):
        """
        Insertar o actualizar notificación en MongoDB sin pisar flags históricos.
        """
        try:
            # Usar SIEMPRE notifId para deduplicar. Evita colisiones con docs viejos.
            notif_id = str(notification.get('notifId') or notification.get('pjnId') or '')
            filter_query = {
                '$or': [
                    {'notifId': notif_id},
                    {'pjnId': notif_id}
                ]
            }

            preserve_fields = {'wasNotified', 'pdfWasOpened', 'pdfUrl', 'createdAt'}

            set_data = {
                k: v for k, v in notification.items()
                if k not in preserve_fields and k != 'credentials'
            }
            set_data['updatedAt'] = datetime.utcnow()
            set_data['notifId'] = notif_id  # forzar canónico
            # idOrigin: respetar si viene desde el mapeo, si no, 'api' como default
            set_data['idOrigin'] = notification.get('idOrigin') or 'api'

            set_on_insert = {
                'createdAt': datetime.utcnow(),
                'wasNotified': False,
                'pdfWasOpened': False,
            }
            if notification.get('pdfUrl'):
                set_on_insert['pdfUrl'] = notification['pdfUrl']

            update_data = {
                '$set': set_data,
                '$addToSet': {'credentials': credential_id},
                '$setOnInsert': set_on_insert
            }

            result = self.db.pjnnotifications.update_one(
                filter_query,
                update_data,
                upsert=True
            )
            print(f"   ↪ upsert notifId={notif_id} matched={result.matched_count} "
                f"modified={result.modified_count} upserted_id={result.upserted_id}")
            return result

        except Exception as e:
            print(f"❌ Error guardando notificación: {e}")
            return None
    
    def process_credential(self, credential, force_reimport=False, is_specific_credential=False, show_browser=True):
        """
        Procesar una credencial específica
        """
        try:
            print(f"\n🔄 Procesando credencial: {credential.get('fullName', 'N/A')}")

            # Extraer username y password de la estructura correcta
            credential_type = credential.get('credentialType', {})
            type_fields = credential_type.get('typeFields', {})
            username = type_fields.get('username')
            password = type_fields.get('password')

            print(f"   Usuario: {username}")
            print(f"   Activo: {type_fields.get('active', False)}")

            # 1) Saltear si ya importó (salvo force o credencial puntual)
            if not force_reimport and not is_specific_credential and credential.get('importedNotifications', False):
                print("  ⏭️ Credencial ya tiene notificaciones importadas, omitiendo...")
                return 0

            # 2) Validación mínima
            if not username or not password:
                print("  ❌ Credencial sin username o password")
                print(f"  🔍 Username encontrado: {bool(username)}")
                print(f"  🔍 Password encontrado: {bool(password)}")
                return 0

            # 3) Info de estado
            if not type_fields.get('active', False):
                print("  ⚠️ Credencial marcada como inactiva - procesando de todas formas")
            else:
                print("  ✅ Credencial activa")

            # 4) Nueva sesión para la credencial
            print("  🔄 Inicializando nueva sesión...")
            self.session = requests.Session()
            self.session.headers.update({
                'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3',
                'Accept-Encoding': 'gzip, deflate',
                'Connection': 'keep-alive',
                'Upgrade-Insecure-Requests': '1'
            })

            # 5) Login
            if not self.authenticate_pjn(username, password):
                print("  ❌ Falló la autenticación")
                return 0

            # 6) Listado vía API (captura token con PW)
            notifications_data = self.get_notifications_via_api(
                bandeja="RECIBIDAS",
                fecha_desde=datetime.now() - timedelta(days=60),
                fecha_hasta=datetime.now(),
                headless=not show_browser
            )
            if not notifications_data:
                print("  ❌ No se pudieron obtener notificaciones")
                return 0

            saved_count = 0
            notifications_list = notifications_data.get('notifications', [])
            auth_header = notifications_data.get('auth')
            bandeja = notifications_data.get('bandeja') or "RECIBIDAS"

            print(f"  📋 Procesando {len(notifications_list)} notificaciones...")

            for i, notif_data in enumerate(notifications_list, 1):
                try:
                    # Map -> upsert
                    notification = self.map_pjn_notification(notif_data)
                    if not notification:
                        continue

                    result = self.upsert_notification(notification, credential['_id'])
                    if not result:
                        continue

                    doc = self.db.pjnnotifications.find_one(
                        {'pjnId': notification['pjnId']},
                        {'pdfUrl': 1}
                    )
                    needs_pdf = (result.upserted_id is not None) or (not doc or not doc.get('pdfUrl'))

                    if needs_pdf and notification['pjnId']:
                        pdf_url = None
                        if auth_header:
                            # Intentar por API
                            pdf_url = self.download_notification_pdf_via_api(bandeja, notification['pjnId'], auth_header)
                            # Si falla (p.ej. token vencido), recapturar una vez
                            if not pdf_url:
                                new_auth = self._capture_api_auth_with_playwright(headless=True)
                                if new_auth:
                                    auth_header = new_auth
                                    pdf_url = self.download_notification_pdf_via_api(bandeja, notification['pjnId'], auth_header)
                        else:
                            # Fallback DOM
                            pdf_url = self.download_notification_pdf_via_playwright(notification['pjnId'], headless=True)

                        if pdf_url:
                            self.db.pjnnotifications.update_one(
                                {'pjnId': notification['pjnId']},
                                {'$set': {'pdfUrl': pdf_url}}
                            )
                        else:
                            print(f"    ⚠️ No se pudo obtener PDF de {notification['pjnId']} (continuo)")

                    if result.upserted_id or result.modified_count:
                        saved_count += 1

                    print(f"    {i:3d}/{len(notifications_list)} - {'✅' if result.upserted_id else '🔄'} {notification['pjnId']}")

                except Exception as e:
                    print(f"    ❌ Error procesando notificación {i}: {e}")
                    continue

            # 8) Marcar credencial como importada y devolver conteo
            self.db.credentials.update_one(
                {'_id': credential['_id']},
                {'$set': {'importedNotifications': True, 'lastNotificationImport': datetime.utcnow()}}
            )
            print(f"  ✅ Completado: {saved_count} notificaciones guardadas")
            return saved_count

        except Exception as e:
            print(f"  ❌ Error procesando credencial: {e}")
            return 0
    
    def run(self, credential_id=None, force_reimport=False, show_browser=False):
        """
        Ejecutar el scraper para todas las credenciales o una específica
        """
        try:
            print("🚀 Iniciando PJN Notifications Scraper")
            print("=" * 50)
            
            # Construir query para credenciales
            query = {}
            if credential_id:
                if len(credential_id) == 24:
                    query['_id'] = ObjectId(credential_id)
                else:
                    print(f"❌ ID de credencial inválido: {credential_id}")
                    return
            else:
                # Para el caso general, buscar credenciales con username y password
                query = {
                    'credentialType.typeFields.username': {'$exists': True, '$ne': None, '$ne': ''},
                    'credentialType.typeFields.password': {'$exists': True, '$ne': None, '$ne': ''}
                }
                
                # Solo aplicar filtro de importedNotifications si no se especifica force_reimport
                if not force_reimport:
                    query['$or'] = [
                        {'importedNotifications': {'$ne': True}},
                        {'importedNotifications': {'$exists': False}}
                    ]
            
            # Debug: mostrar el query
            print(f"🔍 Query para credenciales: {query}")
            
            # Obtener credenciales
            credentials = list(self.db.credentials.find(query))
            print(f"📋 Encontradas {len(credentials)} credenciales para procesar")
            
            # Debug: mostrar todas las credenciales disponibles si no se encuentran suficientes
            if len(credentials) < 5:
                total_credentials = self.db.credentials.count_documents({})
                print(f"🔍 Total de credenciales en BD: {total_credentials}")
                
                # Mostrar algunas credenciales como ejemplo
                sample_creds = list(self.db.credentials.find({}, {
                    'fullName': 1, 
                    'credentialType.typeFields.username': 1,
                    'credentialType.typeFields.active': 1,
                    'importedNotifications': 1
                }).limit(10))
                
                print("📋 Ejemplo de credenciales en BD:")
                for cred in sample_creds:
                    username = cred.get('credentialType', {}).get('typeFields', {}).get('username', 'N/A')
                    active = cred.get('credentialType', {}).get('typeFields', {}).get('active', False)
                    imported = cred.get('importedNotifications', False)
                    print(f"  - {cred.get('fullName', 'N/A')} | {username} | Activo: {active} | Importado: {imported}")
            
            if not credentials:
                print("ℹ️ No hay credenciales para procesar")
                return
            
            # Procesar cada credencial
            total_saved = 0
            for i, credential in enumerate(credentials, 1):
                print(f"\n{'='*10} CREDENCIAL {i}/{len(credentials)} {'='*10}")
                saved = self.process_credential(credential, force_reimport, bool(credential_id), show_browser)
                total_saved += saved
                
                # Pausa entre credenciales para no sobrecargar el sistema
                if i < len(credentials):
                    print("⏸️ Pausa de 3 segundos...")
                    time.sleep(3)
            
            print(f"\n🎉 Scraping completado: {total_saved} notificaciones guardadas en total")
            
        except Exception as e:
            print(f"❌ Error general en scraper: {e}")
        finally:
            self.client.close()

    def get_notifications_with_playwright(self, filters=None, headless=True):
        """
        Obtener notificaciones usando Playwright para manejar JavaScript
        """
        try:
            print("📡 Obteniendo notificaciones con Playwright...")
            
            with sync_playwright() as p:
                # Lanzar navegador 
                browser_options = {'headless': headless}
                if not headless:
                    browser_options['slow_mo'] = 1000  # Ralentizar para ver mejor
                
                browser = p.chromium.launch(**browser_options)
                context = browser.new_context()
                
                # Transferir cookies de la sesión de requests a Playwright
                cookies = []
                for cookie in self.session.cookies:
                    cookies.append({
                        'name': cookie.name,
                        'value': cookie.value,
                        'domain': cookie.domain,
                        'path': cookie.path or '/'
                    })
                
                if cookies:
                    context.add_cookies(cookies)
                    print(f"  🍪 Transferidas {len(cookies)} cookies")
                
                page = context.new_page()
                page.on("console", lambda msg: print(f"🟡 CONSOLE [{msg.type}]: {msg.text}"))
                page.on("response", lambda resp: (
                    print(f"🛰️ RESP {resp.status} {resp.request.method} {resp.url}")
                    if "pjn.gov.ar" in resp.url else None
                ))
                
                # Ir a la página de notificaciones
                print("  🌐 Navegando a https://notif.pjn.gov.ar/")
                try:
                    page.goto('https://notif.pjn.gov.ar/', wait_until='networkidle', timeout=60000)
                    print(f"  🌍 URL actual tras goto: {page.url}")
                    print("  ✅ Navegación exitosa a notif.pjn.gov.ar")
                except Exception as nav_error:
                    print(f"  ⚠️ Error navegando con networkidle, intentando con domcontentloaded: {nav_error}")
                    try:
                        page.goto('https://notif.pjn.gov.ar/', wait_until='domcontentloaded', timeout=45000)
                        print(f"  🌍 URL actual tras goto: {page.url}")
                        print("  ✅ Navegación exitosa con domcontentloaded")
                        # Esperar un poco más para que cargue el JavaScript
                        page.wait_for_timeout(5000)
                    except Exception as nav_error2:
                        print(f"  ❌ Error navegando con domcontentloaded: {nav_error2}")
                        # Último intento sin wait_until
                        try:
                            page.goto('https://notif.pjn.gov.ar/', timeout=30000)
                            print(f"  🌍 URL actual tras goto: {page.url}")
                            print("  ✅ Navegación exitosa sin wait_until")
                            page.wait_for_timeout(8000)
                        except Exception as nav_error3:
                            print(f"  ❌ Error navegando sin wait_until: {nav_error3}")
                            raise Exception(f"No se pudo navegar a la página de notificaciones: {nav_error3}")
                
                # Esperar a que se cargue la tabla de notificaciones
                print("  ⏳ Esperando a que se cargue la tabla...")
                try:
                    # Esperar por la tabla de notificaciones o el contenido específico
                    page.wait_for_selector('table[aria-label="Listado de notificaciones"], main[id="recibidas"]', timeout=30000)
                    print("  ✅ Tabla de notificaciones encontrada")
                except:
                    print("  ⚠️ No se encontró la tabla de notificaciones específica, continuando...")
                    return {'notifications': []}
                
                # Obtener el HTML después de que JavaScript haya cargado
                html_content = page.content()
                print(f"  📄 HTML dinámico obtenido ({len(html_content)} caracteres)")
                
                # Guardar HTML dinámico para debug solo si está habilitado
                if self.debug_mode:
                    print("  🔍 DEBUG MODE: Guardando HTML dinámico para debug...")
                    with open(os.path.join(self.debug_dir, 'debug_notifications_dynamic.html'), 'w', encoding='utf-8') as f:
                        f.write(html_content)
                else:
                    print("  ℹ️ Debug mode deshabilitado - no se guarda HTML dinámico")

                context.storage_state(path=self.pw_state_path)
                ctx_cookies = context.cookies()
                print(f"  🍪 Capturadas {len(ctx_cookies)} cookies nuevas desde Playwright")
                self._merge_cookies_from_playwright(ctx_cookies)

                context.close()
                browser.close()
                
                # Parsear el HTML dinámico
                soup = BeautifulSoup(html_content, 'html.parser')
                
                # Buscar la tabla de notificaciones
                table = soup.find('table', {'aria-label': 'Listado de notificaciones'})
                if not table:
                    # Buscar por el main con id="recibidas"
                    main_section = soup.find('main', {'id': 'recibidas'})
                    if main_section:
                        table = main_section.find('table')
                    
                    # Buscar tabla con role="grid"
                    if not table:
                        table = soup.find('table', {'role': 'grid'})
                
                if not table:
                    print("  ⚠️ No se encontró la tabla de notificaciones en el HTML dinámico")
                    
                    # Buscar cualquier tabla
                    all_tables = soup.find_all('table')
                    print(f"  🔍 Encontradas {len(all_tables)} tablas en total")
                    for i, t in enumerate(all_tables):
                        attrs = t.attrs
                        print(f"    Tabla {i+1}: {attrs}")
                    
                    return {'notifications': []}
                
                # Extraer filas de la tabla
                tbody = table.find('tbody', {'role': 'rowgroup'})
                if not tbody:
                    tbody = table.find('tbody')
                
                if not tbody:
                    print("  ⚠️ No se encontró tbody en la tabla")
                    return {'notifications': []}
                
                rows = tbody.find_all('tr', {'role': 'row'})
                print(f"  📋 Encontradas {len(rows)} filas de notificaciones")
                
                # Si no encuentra filas con role="row", buscar todas las tr
                if len(rows) == 0:
                    rows = tbody.find_all('tr')
                    print(f"  🔄 Busqueda alternativa: {len(rows)} filas tr encontradas")
                
                # Filtrar solo las filas que tienen data-key (que son las notificaciones)
                notification_rows = [row for row in rows if row.get('data-key')]
                print(f"  ✅ Filas de notificaciones válidas: {len(notification_rows)}")
                
                notifications = []
                for i, row in enumerate(notification_rows, 1):
                    try:
                        notification_data = self.parse_notification_row(row)
                        if notification_data:
                            notifications.append(notification_data)
                            print(f"    {i:3d}/{len(notification_rows)} - ✅ {notification_data.get('pjnId', 'N/A')}")
                        else:
                            print(f"    {i:3d}/{len(notification_rows)} - ❌ Error parseando fila")
                    except Exception as e:
                        print(f"    {i:3d}/{len(notification_rows)} - ❌ Error: {e}")
                        continue
                
                print(f"📊 Extraídas {len(notifications)} notificaciones válidas con Playwright")
                return {'notifications': notifications}
                
        except Exception as e:
            print(f"❌ Error obteniendo notificaciones con Playwright: {e}")
            return None

def main():
    debug_mode = False
    credential_id = None
    force_reimport = False
    show_browser = False

    if len(sys.argv) > 1:
        for arg in sys.argv[1:]:
            if arg == '--force':
                force_reimport = True
            elif arg == '--show-browser':
                show_browser = True
            elif arg == '--debug':
                debug_mode = True
            elif arg == '--help':
                ...
            elif not arg.startswith('--'):
                credential_id = arg
    """Función principal"""
    print("📡 PJN NOTIFICATIONS SCRAPER")
    print("=" * 40)
    
    # Verificar variables de entorno
    mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
    if not mongo_uri:
        print("❌ Error: Variable MONGO_CONNECTION_STRING requerida")
        sys.exit(1)
    
    # Inicializar scraper
    scraper = PJNNotificationScraper(mongo_uri, debug_mode=debug_mode)
    
    # Argumentos de línea de comandos
    credential_id = None
    force_reimport = False
    show_browser = False
    
    if len(sys.argv) > 1:
        for arg in sys.argv[1:]:
            if arg == '--force':
                force_reimport = True
            elif arg == '--show-browser':
                show_browser = True
            elif arg == '--help':
                print("Uso:")
                print("  python pjn_notifications_scraper.py                    # Procesar todas las credenciales nuevas")
                print("  python pjn_notifications_scraper.py <credential_id>    # Procesar credencial específica")
                print("  python pjn_notifications_scraper.py --force            # Reprocesar todas las credenciales")
                print("  python pjn_notifications_scraper.py --show-browser     # Mostrar navegador durante el proceso")
                print("  python pjn_notifications_scraper.py <credential_id> --show-browser  # Combinar opciones")
                return
            elif not arg.startswith('--'):
                credential_id = arg
    
    # Ejecutar scraper
    scraper.run(credential_id=credential_id, force_reimport=force_reimport, show_browser=show_browser)

if __name__ == "__main__":
    main() 