from playwright.sync_api import sync_playwright
from db.sync import (
    sync_notes,
    get_legalcases_by_username,
    build_db_expediente_key,
    get_last_note
)
from config import USERNAME, PASSWORD, LOGIN_URL
from custom_parser.parse_notes import parse_notes
import time
import threading
import queue
import logging
from datetime import datetime
from playwright.async_api import async_playwright

# Cola para el procesamiento asíncrono
processing_queue = queue.Queue()
processed_count = 0
processing_lock = threading.Lock()

def check_session_expired(page):
    """Verifica si la sesión ha expirado"""
    try:
        login_form = page.query_selector('input[name="username"]')
        if login_form:
            print("⚠️ La sesión ha expirado (página de login detectada)")
            return True
            
        error_messages = page.query_selector_all('div.ui-messages-error, div.alert-danger, .error-message')
        for msg in error_messages:
            text = msg.inner_text().lower()
            if any(keyword in text for keyword in ['sesión', 'session', 'expired', 'expirado', 'timeout']):
                print(f"⚠️ La sesión ha expirado (mensaje de error: {text})")
                return True
                
        overlay = page.query_selector('div.ui-widget-overlay')
        if overlay:
            modal_content = page.query_selector_all('div[id*="dialog"], div.ui-dialog')
            for modal in modal_content:
                if modal.is_visible():
                    text = modal.inner_text().lower()
                    if any(keyword in text for keyword in ['sesión', 'session', 'expired', 'expirado', 'error', 'timeout']):
                        print(f"⚠️ La sesión ha expirado (modal de error detectado)")
                        return True
        
        current_url = page.url
        if 'sso.pjn.gov.ar' in current_url or 'login' in current_url.lower():
            print("⚠️ La sesión ha expirado (URL de login detectada)")
            return True
            
    except Exception as e:
        print(f"Error verificando sesión: {e}")
    return False

def relogin(page):
    """Realiza el proceso de login nuevamente"""
    try:
        page.goto(LOGIN_URL)
        page.fill('input[name="username"]', USERNAME)
        page.fill('input[name="password"]', PASSWORD)
        page.click('input[type="submit"]')
        page.wait_for_url("**/portalpjn.pjn.gov.ar/**", timeout=15000)
        print("✅ Sesión reiniciada correctamente")
        return True
    except Exception as e:
        print(f"❌ Error al reiniciar sesión: {e}")
        return False

def process_row(page, row, expediente_map):
    """Procesa una fila del expediente para verificar y actualizar notas"""
    try:
        # Obtener el número de expediente
        expediente_cell = row.query_selector('td')
        if not expediente_cell:
            print("❌ No se pudo obtener el número de expediente")
            return 0
            
        expediente_text = expediente_cell.inner_text().strip()
        print(f"\n➡️ Procesando expediente: {expediente_text}")
        
        # Verificar si el expediente existe en la base de datos
        db_case = expediente_map.get(expediente_text)
        if not db_case:
            print(f"❌ Expediente {expediente_text} no encontrado en la base de datos")
            return 0
            
        # Hacer click en el botón de detalle
        eye_link = row.query_selector('a.btn.btn-default.btn-sm.no-margin')
        if not eye_link:
            print(f"❌ No se encontró el botón de detalle para {expediente_text}")
            return 0
            
        print("🔄 Haciendo click en botón detalle...")
        eye_link.click()
        
        # Esperar a que la página de detalle cargue
        try:
            # Esperar a que la tabla de notas esté presente
            page.wait_for_selector('table[id$="notas-table"]', timeout=8000)
            print("✅ Página de detalle cargada correctamente")
        except Exception as e:
            print(f"❌ Error esperando página de detalle: {e}")
            return 0
            
        # Verificar que la tabla de notas esté visible
        try:
            notes_table = page.query_selector('table[id$="notas-table"]')
            if not notes_table:
                print("❌ No se pudo encontrar la tabla de notas")
                return 0
            print("✅ Tabla de notas encontrada")
        except Exception as e:
            print(f"❌ Error esperando tabla de notas: {e}")
            return 0
            
        # Obtener la primera nota de la tabla
        try:
            first_row = page.query_selector('table[id$="notas-table"] tbody tr')
            if not first_row:
                print("❌ No se encontraron notas en la tabla")
                return 0
                
            cells = first_row.query_selector_all('td')
            if len(cells) < 3:
                print("❌ Formato de nota inválido")
                return 0
                
            first_note = {
                'date': cells[0].inner_text().strip(),
                'intervener': cells[1].inner_text().strip(),
                'detail': cells[2].inner_text().strip()
            }
            print("\n📋 Primera nota encontrada:")
            print(f"  📅 Fecha: {first_note['date']}")
            print(f"  👤 Interviniente: {first_note['intervener']}")
            print(f"  📄 Detalle: {first_note['detail']}")
        except Exception as e:
            print(f"❌ Error obteniendo primera nota: {e}")
            return 0
            
        # Obtener la última nota de la base de datos
        last_db_note = get_last_note(db_case["_id"])
        if last_db_note:
            print("\n📋 Última nota en base de datos:")
            print(f"  📅 Fecha: {last_db_note.get('date')}")
            print(f"  👤 Interviniente: {last_db_note.get('intervener')}")
            print(f"  📄 Detalle: {last_db_note.get('detail')}")
            
            # Convertir fechas a string para comparación
            db_date_str = last_db_note.get('date').strftime("%Y-%m-%d") if isinstance(last_db_note.get('date'), datetime) else str(last_db_note.get('date'))
            first_note_date_str = first_note['date'].strftime("%Y-%m-%d") if isinstance(first_note['date'], datetime) else str(first_note['date'])
            
            # Comparar la primera nota con la última de la base de datos
            if (first_note_date_str == db_date_str and 
                first_note['intervener'] == last_db_note.get('intervener') and 
                first_note['detail'] == last_db_note.get('detail')):
                print("\n✅ Las notas están actualizadas - Pasando al siguiente expediente")
                # Volver a la lista de expedientes
                volver_button = page.query_selector('a.btn.btn-default.bg-info')
                if volver_button and "Volver a Mi Lista" in volver_button.inner_text():
                    volver_button.click()
                    page.wait_for_selector('table[id$="dataTable"]', timeout=10000)
                    page.wait_for_timeout(2000)
                else:
                    page.go_back()
                    page.wait_for_selector('table[id$="dataTable"]', timeout=10000)
                    page.wait_for_timeout(2000)
                return 0
            else:
                print("\n🔄 Se encontraron diferencias - Procesando todas las notas...")
        else:
            print("\n📝 No hay notas en la base de datos - Guardando notas y pasando al siguiente expediente")
            # Guardar la primera página de notas
            notes_pages = [page.content()]
            collected_data = {
                "expediente_text": expediente_text,
                "db_case_id": db_case["_id"],
                "notes_pages": notes_pages
            }
            queue_for_processing(collected_data)
            
            # Volver a la lista de expedientes
            volver_button = page.query_selector('a.btn.btn-default.bg-info')
            if volver_button and "Volver a Mi Lista" in volver_button.inner_text():
                volver_button.click()
                page.wait_for_selector('table[id$="dataTable"]', timeout=10000)
                page.wait_for_timeout(2000)
            else:
                page.go_back()
                page.wait_for_selector('table[id$="dataTable"]', timeout=10000)
                page.wait_for_timeout(2000)
            return 1
        
    except Exception as e:
        print(f"❌ Error general en process_row: {e}")
        return 0
    finally:
        # Intentar volver a la lista de expedientes
        try:
            volver_button = page.query_selector('a.btn.btn-default.bg-info')
            if volver_button and "Volver a Mi Lista" in volver_button.inner_text():
                volver_button.click()
                page.wait_for_selector('table[id$="dataTable"]', timeout=10000)
                page.wait_for_timeout(2000)
            else:
                page.go_back()
                page.wait_for_selector('table[id$="dataTable"]', timeout=10000)
                page.wait_for_timeout(2000)
        except Exception as e:
            print(f"⚠️ Error volviendo a la lista: {e}")
            try:
                page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
                page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
                page.wait_for_timeout(2000)
            except Exception as ex:
                print(f"❌ Error forzando navegación: {ex}")

def async_processor_worker():
    """Worker que procesa los datos recolectados de forma asíncrona"""
    global processed_count
    
    while True:
        try:
            # Obtiene el siguiente item de la cola (bloquea hasta que haya uno)
            collected_data = processing_queue.get(timeout=30)  # 30 segundos de timeout
            
            if collected_data is None:  # Señal de terminación
                processing_queue.task_done()  # Marca la señal de terminación como completada
                break
                
            expediente_text = collected_data["expediente_text"]
            print(f"🔄 [ASYNC] Iniciando procesamiento de {expediente_text}")
            
            try:
                # Procesar notas
                if collected_data["notes_pages"]:
                    print(f"⚙️ [ASYNC] Procesando {len(collected_data['notes_pages'])} páginas de notas para {expediente_text}")
                    notes = parse_notes(collected_data["notes_pages"])
                    
                    if notes:  # Verificar que hay notas para procesar
                        # Asegurarse de que las fechas estén en el formato correcto
                        for note in notes:
                            if isinstance(note['date'], datetime):
                                note['date'] = note['date'].strftime("%Y-%m-%d")
                            elif isinstance(note['date'], str):
                                try:
                                    # Si es string en formato dd/mm/yyyy, convertirlo a yyyy-mm-dd
                                    date_obj = datetime.strptime(note['date'], "%d/%m/%Y")
                                    note['date'] = date_obj.strftime("%Y-%m-%d")
                                except ValueError:
                                    print(f"⚠️ [WARN] Formato de fecha inválido: {note['date']}")
                                    continue
                        
                        # Sincronizar las notas con la base de datos
                        sync_notes(collected_data["db_case_id"], notes)
                        print(f"✅ [ASYNC] Notas sincronizadas para {expediente_text}")
                    else:
                        print(f"⚠️ [WARN] No se encontraron notas para procesar en {expediente_text}")
                else:
                    print(f"⚠️ [WARN] No hay páginas de notas para procesar en {expediente_text}")
                    
            except Exception as e:
                print(f"❌ [ERROR] Error procesando notas para {expediente_text}: {e}")
                
            finally:
                with processing_lock:
                    processed_count += 1
                processing_queue.task_done()
                
        except queue.Empty:
            print("⏰ [ASYNC] Timeout esperando tareas, continuando...")
            continue
        except Exception as e:
            print(f"❌ [ERROR] Error en worker: {e}")
            continue

def start_async_processor():
    """Inicia el worker de procesamiento asíncrono"""
    processor_thread = threading.Thread(target=async_processor_worker, daemon=True)
    processor_thread.start()
    return processor_thread

def queue_for_processing(collected_data):
    """Añade datos recolectados a la cola de procesamiento"""
    processing_queue.put(collected_data)
    print(f"📤 [QUEUE] Expediente {collected_data['expediente_text']} añadido a cola de procesamiento (Cola: {processing_queue.qsize()})")

def wait_for_processing_completion(timeout_minutes=10):
    """Espera a que se complete todo el procesamiento pendiente con timeout"""
    print("⏳ Esperando a que se complete el procesamiento pendiente...")
    
    start_time = time.time()
    timeout_seconds = timeout_minutes * 60
    
    while True:
        # Verifica si la cola está vacía y no hay tareas pendientes
        queue_size = processing_queue.qsize()
        if queue_size == 0:
            print("✅ Cola de procesamiento vacía")
            break
            
        # Verifica timeout
        elapsed = time.time() - start_time
        if elapsed > timeout_seconds:
            print(f"⚠️ Timeout de {timeout_minutes} minutos alcanzado. Tareas pendientes: {queue_size}")
            break
            
        # Muestra progreso cada 30 segundos
        if int(elapsed) % 30 == 0:
            stats = get_processing_stats()
            print(f"⏳ Esperando... Cola: {stats['queue_size']}, Procesados: {stats['processed']}")
            
        time.sleep(5)  # Espera 5 segundos antes de verificar de nuevo
    
    print("✅ Espera de procesamiento completada")

def get_processing_stats():
    """Obtiene estadísticas del procesamiento asíncrono"""
    with processing_lock:
        return {
            "processed": processed_count,
            "queue_size": processing_queue.qsize()
        }

async def run_notes_scraper():
    """Función principal que ejecuta el scraper de notas"""
    # Inicia el procesador asíncrono
    print("🚀 Iniciando procesador asíncrono...")
    processor_thread = start_async_processor()
    
    async with async_playwright() as p:
        # Inicializa el navegador
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()

        # Login inicial
        await page.goto(LOGIN_URL)
        await page.fill('input[name="username"]', USERNAME)
        await page.fill('input[name="password"]', PASSWORD)
        await page.click('input[type="submit"]')
        await page.wait_for_url("**/portalpjn.pjn.gov.ar/**", timeout=15000)

        # Ir al listado de expedientes
        await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
        await page.wait_for_selector("table")

        # Obtiene los casos de la base de datos
        legalcases = get_legalcases_by_username(USERNAME)
        expediente_map = {build_db_expediente_key(c): c for c in legalcases}

        total_processed = 0
        page_number = 1
        consecutive_failures = 0
        max_consecutive_failures = 3

        # Procesa cada página de expedientes
        while True:
            print(f"\n📄 Página {page_number}")
            
            # Verifica sesión al inicio de cada página
            if check_session_expired(page):
                print("🔄 Sesión expirada detectada al inicio de página")
                if not relogin(page):
                    print("❌ No se pudo recuperar la sesión, terminando scraper")
                    break

            try:
                rows = page.query_selector_all('table[id$="dataTable"] tbody tr')
                num_rows = len(rows)
                print(f"[INFO] Filas encontradas: {num_rows}")
                
                if num_rows == 0:
                    print("⚠️ No se encontraron filas, verificando sesión...")
                    if check_session_expired(page):
                        print("🔄 Sesión expirada, recuperando...")
                        if not relogin(page):
                            print("❌ No se pudo recuperar la sesión")
                            break
                        continue
                    else:
                        print("⚠️ No hay más expedientes para procesar")
                        break

                # Procesa cada fila de la página actual
                page_failures = 0
                for index in range(num_rows):
                    # Refresca filas cada iteración por si la página cambió
                    try:
                        rows = page.query_selector_all('table[id$="dataTable"] tbody tr')
                        if index >= len(rows):
                            print(f"[WARN] Índice {index} fuera de rango tras actualización de filas.")
                            break
                            
                        # Verifica sesión periódicamente (cada 5 expedientes)
                        if index % 5 == 0 and index > 0:
                            if check_session_expired(page):
                                print(f"🔄 Sesión expirada detectada en expediente {index}")
                                if not relogin(page):
                                    print("❌ No se pudo recuperar la sesión")
                                    page_failures += 1
                                    break
                                # Refresca las filas después de la recuperación
                                rows = page.query_selector_all('table[id$="dataTable"] tbody tr')
                                if index >= len(rows):
                                    break
                            
                            # Muestra estadísticas del procesamiento asíncrono
                            stats = get_processing_stats()
                            print(f"📊 [STATS] Recolectados: {total_processed} | Procesados: {stats['processed']} | En cola: {stats['queue_size']}")
                        
                        expedientes_collected = process_row(page, rows[index], expediente_map)
                        total_processed += expedientes_collected
                        
                        if expedientes_collected > 0:
                            consecutive_failures = 0  # Reset contador de fallos
                        else:
                            page_failures += 1
                            
                    except Exception as e:
                        print(f"[ERROR] Procesando fila {index}: {e}")
                        page_failures += 1
                        
                        # Si hay muchos fallos en una página, verifica la sesión
                        if page_failures >= 3:
                            if check_session_expired(page):
                                print("🔄 Múltiples fallos, verificando sesión...")
                                if not relogin(page):
                                    print("❌ No se pudo recuperar la sesión tras múltiples fallos")
                                    break
                                # Reinicia el procesamiento de la página
                                break
                
                # Si hubo demasiados fallos en esta página, cuenta como fallo consecutivo
                if page_failures >= num_rows // 2:  # Más del 50% de fallos
                    consecutive_failures += 1
                    print(f"⚠️ Página con muchos fallos ({page_failures}/{num_rows}). Fallos consecutivos: {consecutive_failures}")
                    
                    if consecutive_failures >= max_consecutive_failures:
                        print(f"❌ Demasiados fallos consecutivos ({consecutive_failures}), terminando scraper")
                        break
                else:
                    consecutive_failures = 0

                # Intenta ir a la siguiente página
                next_button = page.query_selector('a[id$="j_idt292"]:not(.ui-state-disabled)')
                if not next_button:
                    print("✅ No hay más páginas de expedientes")
                    break
                    
                next_button.click()
                page.wait_for_selector('table[id$="dataTable"] tbody tr', timeout=10000)
                page.wait_for_timeout(2000)
                page_number += 1
                
            except Exception as e:
                print(f"[ERROR] Procesando página {page_number}: {e}")
                consecutive_failures += 1
                
                if consecutive_failures >= max_consecutive_failures:
                    print(f"❌ Demasiados fallos consecutivos en páginas, terminando scraper")
                    break
                    
                # Intenta recuperar
                if check_session_expired(page):
                    if not relogin(page):
                        break
                else:
                    # Intenta recargar la página actual
                    try:
                        page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
                        page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
                        page.wait_for_timeout(2000)
                    except Exception as ex:
                        print(f"❌ No se pudo recargar la página: {ex}")
                        break

        print(f"\n✔️ Total de expedientes recolectados: {total_processed}")
        print(f"📊 Páginas procesadas: {page_number}")
        print(f"⚠️ Fallos consecutivos finales: {consecutive_failures}")
        browser.close()
        
        # Espera a que se complete todo el procesamiento asíncrono
        print("\n🔄 Finalizando recolección, esperando procesamiento asíncrono...")
        
        # Obtener timeout configurable desde variable de entorno
        import os
        timeout_minutes = int(os.getenv('PROCESSING_TIMEOUT_MINUTES', '15'))
        print(f"⏱️ Timeout configurado: {timeout_minutes} minutos")
        
        wait_for_processing_completion(timeout_minutes=timeout_minutes)
        
        # Envía señal de terminación al worker
        print("🛑 Enviando señal de terminación al procesador asíncrono...")
        processing_queue.put(None)
        
        # Espera a que el worker termine con timeout
        print("⏳ Esperando a que termine el procesador asíncrono...")
        processor_thread.join(timeout=30)  # 30 segundos de timeout
        
        if processor_thread.is_alive():
            print("⚠️ El procesador asíncrono no terminó en el tiempo esperado")
        else:
            print("✅ Procesador asíncrono terminado correctamente")
        
        with processing_lock:
            final_processed = processed_count
            
        print(f"\n🎉 RESUMEN FINAL:")
        print(f"📥 Expedientes recolectados: {total_processed}")
        print(f"⚙️ Expedientes procesados: {final_processed}")
        print(f"📊 Páginas navegadas: {page_number}")
        
        if final_processed < total_processed:
            print(f"⚠️ Hay {total_processed - final_processed} expedientes que no se procesaron completamente")

if __name__ == "__main__":
    run_actions_scraper() 