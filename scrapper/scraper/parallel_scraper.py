import threading
import time
import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from playwright.sync_api import sync_playwright
from playwright.async_api import async_playwright
from db.sync import get_active_pjn_credentials, get_legalcases_by_username, build_db_expediente_key
from scraper.legalCaseDetails import (
    check_session_expired, relogin, wait_for_overlay_to_disappear, 
    close_any_modal, process_row, go_to_next_page, force_close_modals_and_recover,
    recover_from_session_expiration, start_async_processor, queue_for_processing,
    wait_for_processing_completion, get_processing_stats, show_processing_stats
)
import asyncio
import types

# Lock para logging thread-safe
logging_lock = threading.Lock()

def thread_safe_log(message, level="INFO"):
    """Log thread-safe con identificación del hilo"""
    thread_name = threading.current_thread().name
    with logging_lock:
        timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
        print(f"[{timestamp}] [{level}] [{thread_name}] {message}")
        if level == "ERROR":
            logging.error(f"[{thread_name}] {message}")
        else:
            logging.info(f"[{thread_name}] {message}")

async def scrape_user(credential, max_pages_per_user=10):
    """
    Scraper para un usuario específico
    """
    username = credential["credentialType"]["typeFields"]["username"]
    password = credential["credentialType"]["typeFields"]["password"]
    full_name = credential.get("fullName", "Usuario desconocido")
    
    thread_safe_log(f"🚀 Iniciando scraping para {full_name} ({username})")
    
    try:
        async with async_playwright() as p:
            # Configuración del navegador para este hilo
            browser = await p.chromium.launch(
                headless=True,
                args=['--no-sandbox', '--disable-dev-shm-usage']
            )
            
            context = await browser.new_context(
                viewport={'width': 1280, 'height': 720},
                user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            )
            
            page = await context.new_page()
            
            # Login
            thread_safe_log(f"🔐 Iniciando login para {full_name}")
            login_url = "https://sso.pjn.gov.ar/auth/realms/pjn/protocol/openid-connect/auth?client_id=pjn-portal&redirect_uri=https://portalpjn.pjn.gov.ar/&response_mode=fragment&response_type=code&scope=openid"
            
            await page.goto(login_url)
            await page.fill('input[name="username"]', username)
            await page.fill('input[name="password"]', password)
            await page.click('input[type="submit"]')
            
            try:
                await page.wait_for_url("**/portalpjn.pjn.gov.ar/**", timeout=15000)
                thread_safe_log(f"✅ Login exitoso para {full_name}")
            except Exception as e:
                thread_safe_log(f"❌ Error en login para {full_name}: {e}", "ERROR")
                return {"username": username, "success": False, "error": "Login failed", "expedientes": 0}

            # Ir al listado de expedientes
            await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
            await page.wait_for_selector("table", timeout=15000)

            # Obtener casos de la base de datos para este usuario (ejecutar en thread pool)
            loop = asyncio.get_event_loop()
            with ThreadPoolExecutor() as executor:
                legalcases = await loop.run_in_executor(executor, get_legalcases_by_username, username)
            
            expediente_map = {build_db_expediente_key(c): c for c in legalcases}
            thread_safe_log(f"📋 {len(legalcases)} expedientes encontrados en DB para {full_name}")

            total_expedientes_procesados = 0
            page_number = 1
            consecutive_failures = 0
            max_consecutive_failures = 3

            # Procesar páginas de expedientes
            while page_number <= max_pages_per_user:
                thread_safe_log(f"📄 Procesando página {page_number} para {full_name}")
                
                # Verificar sesión
                if await check_session_expired_async(page):
                    thread_safe_log(f"🔄 Sesión expirada para {full_name}, recuperando...")
                    if not await recover_from_session_expiration_async(page):
                        thread_safe_log(f"❌ No se pudo recuperar sesión para {full_name}", "ERROR")
                        break

                try:
                    rows = await page.query_selector_all('table[id$="dataTable"] tbody tr')
                    num_rows = len(rows)
                    
                    if num_rows == 0:
                        thread_safe_log(f"⚠️ No hay más expedientes para {full_name}")
                        break

                    # Procesar filas de la página actual
                    page_failures = 0
                    for index in range(num_rows):
                        try:
                            # Refrescar filas
                            rows = await page.query_selector_all('table[id$="dataTable"] tbody tr')
                            if index >= len(rows):
                                break
                                
                            # Verificar sesión periódicamente
                            if index % 3 == 0 and index > 0:
                                if await check_session_expired_async(page):
                                    thread_safe_log(f"🔄 Sesión expirada durante procesamiento para {full_name}")
                                    if not await recover_from_session_expiration_async(page):
                                        page_failures += 1
                                        break
                                    rows = await page.query_selector_all('table[id$="dataTable"] tbody tr')
                                    if index >= len(rows):
                                        break
                            
                            expedientes_collected = await process_row_async(page, rows[index], expediente_map)
                            total_expedientes_procesados += expedientes_collected
                            
                            if expedientes_collected > 0:
                                consecutive_failures = 0
                            else:
                                page_failures += 1
                                
                        except Exception as e:
                            thread_safe_log(f"❌ Error procesando fila {index} para {full_name}: {e}", "ERROR")
                            page_failures += 1
                    
                    # Verificar si hubo demasiados fallos
                    if page_failures >= num_rows // 2:
                        consecutive_failures += 1
                        thread_safe_log(f"⚠️ Muchos fallos en página {page_number} para {full_name} ({page_failures}/{num_rows})")
                        
                        if consecutive_failures >= max_consecutive_failures:
                            thread_safe_log(f"❌ Demasiados fallos consecutivos para {full_name}, terminando", "ERROR")
                            break
                    else:
                        consecutive_failures = 0

                    # Ir a siguiente página
                    if not await go_to_next_page_async(page):
                        thread_safe_log(f"✅ No hay más páginas para {full_name}")
                        break
                        
                    page_number += 1
                    
                except Exception as e:
                    thread_safe_log(f"❌ Error procesando página {page_number} para {full_name}: {e}", "ERROR")
                    consecutive_failures += 1
                    
                    if consecutive_failures >= max_consecutive_failures:
                        break
                    
                    # Intentar recuperar
                    if await check_session_expired_async(page):
                        if not await recover_from_session_expiration_async(page):
                            break
                    else:
                        try:
                            await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
                            await page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
                            await asyncio.sleep(2)
                        except Exception:
                            break

            await browser.close()
            
            thread_safe_log(f"🎉 Scraping completado para {full_name}: {total_expedientes_procesados} expedientes procesados")
            
            return {
                "username": username,
                "full_name": full_name,
                "success": True,
                "expedientes": total_expedientes_procesados,
                "pages": page_number - 1
            }
            
    except Exception as e:
        thread_safe_log(f"❌ Error crítico para {full_name}: {e}", "ERROR")
        return {"username": username, "full_name": full_name, "success": False, "error": str(e), "expedientes": 0}

async def run_parallel_scraper(max_workers=3, max_pages_per_user=10):
    """
    Ejecuta el scraper en paralelo para múltiples usuarios usando asyncio
    
    Args:
        max_workers: Número máximo de tareas concurrentes (recomendado: 3-4)
        max_pages_per_user: Máximo de páginas a procesar por usuario
    """
    thread_safe_log("🚀 Iniciando scraper paralelo")
    
    # Iniciar procesador asíncrono global (ejecutar en thread pool)
    loop = asyncio.get_event_loop()
    with ThreadPoolExecutor() as executor:
        processor_thread = await loop.run_in_executor(executor, start_async_processor)
    
    # Obtener credenciales activas (ejecutar en thread pool)
    with ThreadPoolExecutor() as executor:
        credentials = await loop.run_in_executor(executor, get_active_pjn_credentials)
    
    if not credentials:
        thread_safe_log("❌ No se encontraron credenciales activas", "ERROR")
        return
    
    thread_safe_log(f"👥 Encontradas {len(credentials)} credenciales activas")
    thread_safe_log(f"🔧 Configuración: {max_workers} workers, máximo {max_pages_per_user} páginas por usuario")
    
    results = []
    start_time = time.time()
    
    # Crear semáforo para limitar el número de tareas concurrentes
    semaphore = asyncio.Semaphore(max_workers)
    
    async def scrape_with_semaphore(credential):
        async with semaphore:
            return await scrape_user(credential, max_pages_per_user)
    
    # Crear todas las tareas
    tasks = [scrape_with_semaphore(cred) for cred in credentials]
    
    # Ejecutar todas las tareas en paralelo
    completed_results = await asyncio.gather(*tasks, return_exceptions=True)
    
    # Procesar resultados
    for i, result in enumerate(completed_results):
        credential = credentials[i]
        thread_safe_log(f"🔍 Procesando resultado {i+1}/{len(completed_results)} para {credential.get('fullName', 'usuario')}")
        thread_safe_log(f"🔍 Tipo de resultado: {type(result)}")
        
        if isinstance(result, Exception):
            thread_safe_log(f"❌ Excepción para {credential.get('fullName', 'usuario')}: {result}", "ERROR")
            results.append({
                "username": credential["credentialType"]["typeFields"]["username"],
                "full_name": credential.get("fullName", "Usuario desconocido"),
                "success": False,
                "error": str(result),
                "expedientes": 0
            })
        elif isinstance(result, types.CoroutineType):
            thread_safe_log(f"❌ [BUG] El resultado para {credential.get('fullName', 'usuario')} es un coroutine en vez de un dict: {result}", "ERROR")
            results.append({
                "username": credential["credentialType"]["typeFields"]["username"],
                "full_name": credential.get("fullName", "Usuario desconocido"),
                "success": False,
                "error": f"BUG: coroutine retornado en vez de dict: {result}",
                "expedientes": 0
            })
        else:
            thread_safe_log(f"🔍 Resultado válido para {credential.get('fullName', 'usuario')}: {type(result)}")
            if isinstance(result, dict):
                thread_safe_log(f"🔍 Claves del resultado: {list(result.keys())}")
                # Asegurar que el resultado tenga todas las claves necesarias
                if 'full_name' not in result:
                    thread_safe_log(f"🔧 Agregando full_name faltante para {credential.get('fullName', 'usuario')}")
                    result['full_name'] = credential.get("fullName", "Usuario desconocido")
                if 'username' not in result:
                    result['username'] = credential["credentialType"]["typeFields"]["username"]
                if 'success' not in result:
                    result['success'] = True
                if 'expedientes' not in result:
                    result['expedientes'] = 0
                if 'error' not in result:
                    result['error'] = None
                    
                thread_safe_log(f"🔍 full_name final: {result['full_name']}")
            else:
                thread_safe_log(f"❌ [BUG] Resultado no es dict para {credential.get('fullName', 'usuario')}: {result}")
                # Crear resultado válido
                result = {
                    "username": credential["credentialType"]["typeFields"]["username"],
                    "full_name": credential.get("fullName", "Usuario desconocido"),
                    "success": False,
                    "error": f"Resultado inválido: {type(result)}",
                    "expedientes": 0
                }
            
            results.append(result)
            if result.get("success"):
                thread_safe_log(f"✅ Completado: {result.get('full_name', 'Usuario desconocido')} - {result.get('expedientes', 0)} expedientes")
            else:
                thread_safe_log(f"❌ Falló: {result.get('full_name', 'Usuario desconocido')} - {result.get('error', 'Error desconocido')}", "ERROR")
    
    # Esperar procesamiento asíncrono (ejecutar en thread pool)
    with ThreadPoolExecutor() as executor:
        await loop.run_in_executor(executor, wait_for_processing_completion)
    
    # Finalizar procesador asíncrono
    from scraper.legalCaseDetails import processing_queue
    processing_queue.put(None)
    processor_thread.join(timeout=10)
    
    # Mostrar resumen final
    end_time = time.time()
    total_time = end_time - start_time
    
    successful = [r for r in results if r["success"]]
    failed = [r for r in results if not r["success"]]
    total_expedientes = sum(r["expedientes"] for r in successful)
    
    thread_safe_log("\n" + "="*60)
    thread_safe_log("📊 RESUMEN FINAL DEL SCRAPING PARALELO")
    thread_safe_log("="*60)
    thread_safe_log(f"⏱️  Tiempo total: {total_time:.2f} segundos ({total_time/60:.1f} minutos)")
    thread_safe_log(f"👥 Usuarios procesados: {len(successful)}/{len(credentials)}")
    thread_safe_log(f"📁 Total expedientes recolectados: {total_expedientes}")
    thread_safe_log(f"⚡ Promedio: {total_expedientes/total_time:.1f} expedientes/segundo")
    
    if successful:
        thread_safe_log("\n✅ USUARIOS EXITOSOS:")
        for result in successful:
            thread_safe_log(f"  • {result.get('full_name', 'Usuario desconocido')}: {result.get('expedientes', 0)} expedientes")
    
    if failed:
        thread_safe_log("\n❌ USUARIOS FALLIDOS:")
        for result in failed:
            thread_safe_log(f"  • {result.get('full_name', 'Usuario desconocido')}: {result.get('error', 'Error desconocido')}")
    
    thread_safe_log("="*60)
    
    return results

# Versiones asíncronas de las funciones necesarias
async def check_session_expired_async(page):
    """
    Verifica si la sesión ha expirado chequeando si estamos en la página de login
    """
    try:
        # Verifica si estamos en la página de login
        login_form = await page.query_selector('input[name="username"]')
        if login_form:
            thread_safe_log("⚠️ La sesión ha expirado (página de login detectada)")
            return True
            
        # Verifica si hay mensajes de error de sesión
        error_messages = await page.query_selector_all('div.ui-messages-error, div.alert-danger, .error-message')
        for msg in error_messages:
            text = await msg.inner_text()
            if any(keyword in text.lower() for keyword in ['sesión', 'session', 'expired', 'expirado', 'timeout']):
                thread_safe_log(f"⚠️ La sesión ha expirado (mensaje de error: {text})")
                return True
                
        # Verifica si la URL actual indica sesión expirada
        current_url = page.url
        if 'sso.pjn.gov.ar' in current_url or 'login' in current_url.lower():
            thread_safe_log("⚠️ La sesión ha expirado (URL de login detectada)")
            return True
            
    except Exception as e:
        thread_safe_log(f"Error verificando sesión: {e}")
    return False

async def recover_from_session_expiration_async(page):
    """
    Recupera de una sesión expirada
    """
    try:
        thread_safe_log("🔄 Intentando recuperar sesión expirada...")
        await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
        await page.wait_for_selector("table", timeout=15000)
        thread_safe_log("✅ Sesión recuperada correctamente")
        return True
    except Exception as e:
        thread_safe_log(f"❌ Error al recuperar sesión: {e}")
        return False

async def process_row_async(page, row, expediente_map):
    """
    Procesa una fila de expediente de forma asíncrona
    """
    try:
        # Obtiene el número de expediente de la primera celda
        expediente_cell = await row.query_selector("td")
        if not expediente_cell:
            return 0
            
        expediente_text = await expediente_cell.inner_text()
        expediente_text = expediente_text.strip()
        
        db_case = expediente_map.get(expediente_text)
        if not db_case:
            thread_safe_log(f"🔍 Expediente no encontrado en DB: {expediente_text}")
            return 0

        thread_safe_log(f"➡️ Procesando expediente: {expediente_text}")
        
        # Busca y hace clic en el botón de detalle
        eye_link = await row.query_selector('a.btn.btn-default.btn-sm.no-margin')
        if eye_link:
            thread_safe_log("➡️ Haciendo click en botón detalle del expediente...")
            await eye_link.click()
            
            # Espera con timeout más corto
            try:
                await page.wait_for_selector("td[id$='actuaciones:header:active']", timeout=8000)
                thread_safe_log("✅ Sección de actuaciones abierta correctamente.")
                return 1  # Expediente procesado exitosamente
            except Exception as e:
                thread_safe_log(f"❌ Timeout esperando sección de actuaciones: {e}")
                return 0
        else:
            thread_safe_log(f"❌ No se encontró botón de detalle para {expediente_text}")
            return 0
            
    except Exception as e:
        thread_safe_log(f"❌ Error procesando fila: {e}")
        return 0

async def go_to_next_page_async(page):
    """
    Va a la siguiente página de expedientes de forma asíncrona
    """
    try:
        # Buscar botón "siguiente"
        next_span = await page.query_selector('ul.pagination a > span[title="Siguiente"]')
        if not next_span:
            return False

        next_link = await next_span.evaluate_handle('el => el.parentElement')
        if not next_link:
            return False

        await next_link.click()
        await page.wait_for_timeout(1500)
        return True
        
    except Exception as e:
        thread_safe_log(f"❌ Error yendo a siguiente página: {e}")
        return False

if __name__ == "__main__":
    # Ejecutar con 3 workers y máximo 5 páginas por usuario para pruebas
    asyncio.run(run_parallel_scraper(max_workers=3, max_pages_per_user=5)) 