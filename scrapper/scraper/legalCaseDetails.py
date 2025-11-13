from playwright.sync_api import sync_playwright
from playwright.async_api import async_playwright
from db.sync import (
    sync_actions, 
    get_legalcases_by_username, 
    build_db_expediente_key, 
    sync_notes, 
    sync_participants, 
    sync_notifications,
    get_last_action,
    get_last_note
)
from config import USERNAME, PASSWORD, LOGIN_URL
from custom_parser.parse_actions import parse_actions
from custom_parser.parse_notes import parse_notes
from custom_parser.parse_participants import parse_participants
from custom_parser.parse_notifications import parse_notifications
import time
import threading
import queue
from concurrent.futures import ThreadPoolExecutor
import logging

# Cola para el procesamiento asíncrono
processing_queue = queue.Queue()
processed_count = 0
processing_lock = threading.Lock()

def check_session_expired(page):
    """
    Verifica si la sesión ha expirado chequeando si estamos en la página de login
    o si hay indicadores de sesión expirada
    """
    try:
        # Verifica si estamos en la página de login
        login_form = page.query_selector('input[name="username"]')
        if login_form:
            print("⚠️ La sesión ha expirado (página de login detectada)")
            return True
            
        # Verifica si hay mensajes de error de sesión
        error_messages = page.query_selector_all('div.ui-messages-error, div.alert-danger, .error-message')
        for msg in error_messages:
            text = msg.inner_text().lower()
            if any(keyword in text for keyword in ['sesión', 'session', 'expired', 'expirado', 'timeout']):
                print(f"⚠️ La sesión ha expirado (mensaje de error: {text})")
                return True
                
        # Verifica si hay un modal persistente que podría indicar problema de sesión
        overlay = page.query_selector('div.ui-widget-overlay')
        if overlay:
            # Intenta detectar si es un modal de error de sesión
            modal_content = page.query_selector_all('div[id*="dialog"], div.ui-dialog')
            for modal in modal_content:
                if modal.is_visible():
                    text = modal.inner_text().lower()
                    if any(keyword in text for keyword in ['sesión', 'session', 'expired', 'expirado', 'error', 'timeout']):
                        print(f"⚠️ La sesión ha expirado (modal de error detectado)")
                        return True
        
        # Verifica si la URL actual indica sesión expirada
        current_url = page.url
        if 'sso.pjn.gov.ar' in current_url or 'login' in current_url.lower():
            print("⚠️ La sesión ha expirado (URL de login detectada)")
            return True
            
    except Exception as e:
        print(f"Error verificando sesión: {e}")
    return False

def relogin(page):
    """
    Realiza el proceso de login nuevamente
    """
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

def wait_for_overlay_to_disappear(page, timeout=30000):
    try:
        # Espera hasta que el overlay desaparezca (no esté visible)
        page.wait_for_selector('div.ui-widget-overlay', state='detached', timeout=timeout)
        return True
    except Exception:
        print('⚠️ Overlay no desapareció a tiempo')
        
        # Verifica si es problema de sesión expirada
        if check_session_expired(page):
            print('⚠️ Overlay persistente debido a sesión expirada')
            return False
            
        # Intenta forzar el cierre del modal
        print('🔧 Intentando forzar cierre de overlay persistente...')
        return force_close_modals_and_recover(page)

def close_any_modal(page):
    # Intenta cerrar modales conocidos con Escape
    try:
        page.keyboard.press('Escape')
        time.sleep(1)
    except Exception:
        pass

def process_row(page, row, expediente_map, max_retries=3):
    retry_count = 0
    # Obtiene el número de expediente de la primera celda
    expediente_text = row.query_selector("td").inner_text().strip()
    db_case = expediente_map.get(expediente_text)
    if not db_case:
        print(f"🔍 Expediente no encontrado en DB: {expediente_text}")
        return 0

    while retry_count < max_retries:
        try:
            # Verifica si la sesión ha expirado antes de empezar
            if check_session_expired(page):
                print(f"🔄 Sesión expirada detectada antes de procesar {expediente_text}")
                if not recover_from_session_expiration(page, expediente_text):
                    print("❌ No se pudo recuperar la sesión")
                    return 0
                # Busca nuevamente las filas después de la recuperación
                rows = page.query_selector_all('table[id$="dataTable"] tbody tr')
                # Encuentra la fila del expediente actual
                target_row = None
                for r in rows:
                    cell = r.query_selector("td")
                    if cell and cell.inner_text().strip() == expediente_text:
                        target_row = r
                        break
                if not target_row:
                    print(f"⚠️ No se pudo encontrar el expediente {expediente_text} después de la recuperación")
                    return 0
                row = target_row

            print(f"➡️ Procesando expediente: {expediente_text}")
            
            # Estructura para almacenar todos los datos recolectados
            collected_data = {
                "actions_pages": [],
                "notes_pages": [],
                "participants_pages": [],
                "notifications_pages": [],
                "expediente_text": expediente_text,
                "db_case_id": db_case["_id"],
                "pjn_file_info": {
                    "jurisdiction": expediente_text.split()[0] if expediente_text.split() else "",
                    "number": " ".join(expediente_text.split()[1:]) if len(expediente_text.split()) > 1 else expediente_text,
                    "cover": db_case.get("caseType", {}).get("typeFields", {}).get("cover", "")
                }
            }
            
            # Busca y hace clic en el botón de detalle
            eye_link = row.query_selector('a.btn.btn-default.btn-sm.no-margin')
            if eye_link:
                print("➡️ Haciendo click en botón detalle del expediente...")
                eye_link.click()
                
                # Espera con timeout más corto y verifica sesión
                try:
                    page.wait_for_selector("td[id$='actuaciones:header:active']", timeout=8000)
                    print("✅ Sección de actuaciones abierta correctamente.")
                except Exception as e:
                    print(f"❌ Timeout esperando sección de actuaciones: {e}")
                    
                    # Verifica si es problema de sesión expirada
                    if check_session_expired(page):
                        print("🔄 Sesión expirada detectada durante la apertura del expediente")
                        if not recover_from_session_expiration(page, expediente_text):
                            print("❌ No se pudo recuperar la sesión")
                            return 0
                        retry_count += 1
                        continue
                    
                    # Verifica si hay un modal colgado
                    overlay = page.query_selector('div.ui-widget-overlay')
                    if overlay and overlay.is_visible():
                        print("⚠️ Modal detectado, intentando cerrar...")
                        if not force_close_modals_and_recover(page):
                            print("🔄 No se pudo cerrar el modal, reintentando...")
                            retry_count += 1
                            continue

                    print("🔄 Intentando recuperar la navegación...")
                    retry_count += 1
                    print(f"🔁 Reintentando ({retry_count}/{max_retries})...")
                    continue

                # ========================================
                # FASE 1: RECOLECCIÓN RÁPIDA DE TODAS LAS PÁGINAS
                # ========================================
                
                print("📥 FASE 1: Recolectando todas las páginas HTML...")
                
                # 1. Recolectar páginas de actuaciones
                print("📄 Recolectando páginas de actuaciones...")
                
                # Primero obtenemos la primera página para comparar
                try:
                    page.wait_for_selector("table[id*='action-table']", timeout=8000)
                    first_page_content = page.content()
                    first_page_actions = parse_actions([first_page_content])
                    
                    if first_page_actions:
                        # Obtiene la última actuación de la base de datos
                        last_db_action = get_last_action(db_case["_id"])
                        
                        if last_db_action:
                            first_action = first_page_actions[0]
                            print(f"\n{'='*50}")
                            print(f"🔍 COMPARANDO ACTUACIONES PARA {expediente_text}")
                            print(f"{'='*50}")
                            print(f"📋 Última actuación en DB:")
                            print(f"  📅 Fecha: {last_db_action.get('loadDate')}")
                            print(f"  📝 Tipo: {last_db_action.get('type')}")
                            print(f"  📄 Descripción: {last_db_action.get('description')}")
                            print(f"\n📋 Primera actuación del scraping:")
                            print(f"  📅 Fecha: {first_action.get('loadDate')}")
                            print(f"  📝 Tipo: {first_action.get('type')}")
                            print(f"  📄 Descripción: {first_action.get('description')}")
                            print(f"{'='*50}")
                            
                            # Compara la primera actuación del scraping con la última de la DB
                            if (first_action.get("type") == last_db_action.get("type") and 
                                first_action.get("description") == last_db_action.get("description") and 
                                first_action.get("loadDate") == last_db_action.get("loadDate")):
                                print(f"\n{'='*50}")
                                print(f"✅ ACTUACIONES ACTUALIZADAS - SALTEANDO PROCESAMIENTO")
                                print(f"Expediente: {expediente_text}")
                                print(f"Última actuación en DB coincide con primera del scraping:")
                                print(f"  📅 Fecha: {last_db_action.get('loadDate')}")
                                print(f"  📝 Tipo: {last_db_action.get('type')}")
                                print(f"  📄 Descripción: {last_db_action.get('description')}")
                                print(f"{'='*50}\n")
                                # No procesamos más actuaciones
                                collected_data["actions_pages"] = [first_page_content]
                            else:
                                print(f"🔄 Se encontraron nuevas actuaciones para {expediente_text}")
                                print(f"  Se procesarán todas las páginas de actuaciones")
                                print("\nDiferencias encontradas:")
                                if first_action.get("type") != last_db_action.get("type"):
                                    print(f"  ❌ Tipo DB: {last_db_action.get('type')}")
                                    print(f"  ✅ Tipo Scraping: {first_action.get('type')}")
                                if first_action.get("loadDate") != last_db_action.get("loadDate"):
                                    print(f"  ❌ Fecha DB: {last_db_action.get('loadDate')}")
                                    print(f"  ✅ Fecha Scraping: {first_action.get('loadDate')}")
                                if first_action.get("description") != last_db_action.get("description"):
                                    print(f"  ❌ Descripción DB: {last_db_action.get('description')}")
                                    print(f"  ✅ Descripción Scraping: {first_action.get('description')}")
                                print(f"{'='*50}")
                                
                                # Procesa todas las páginas de actuaciones
                                collected_data["actions_pages"] = [first_page_content]
                                page_count = 1
                                max_pages = 1000
                                
                                while page_count < max_pages:
                                    print(f"  📄 Página de actuaciones {page_count + 1}")
                                    
                                    # Verifica sesión en cada página
                                    if check_session_expired(page):
                                        print("🔄 Sesión expirada durante recolección de actuaciones")
                                        if not recover_from_session_expiration(page, expediente_text):
                                            print("❌ No se pudo recuperar la sesión durante recolección")
                                            break
                                        # Después de recuperar, necesitamos volver a abrir el expediente
                                        retry_count += 1
                                        break

                                    try:
                                        page.wait_for_selector("table[id*='action-table']", timeout=8000)
                                        collected_data["actions_pages"].append(page.content())
                                    except Exception as e:
                                        print(f"❌ Error recolectando página de actuaciones: {e}")
                                        # Verifica si es problema de sesión
                                        if check_session_expired(page):
                                            print("🔄 Sesión expirada detectada en error de actuaciones")
                                            break
                                        break

                                    # Buscar siguiente página
                                    try:
                                        next_act_span = page.wait_for_selector('ul.pagination a > span[title="Siguiente"]', timeout=3000)
                                        if not next_act_span:
                                            print("✅ No hay más páginas de actuaciones")
                                            break

                                        next_act_link = next_act_span.evaluate_handle('el => el.parentElement')
                                        if not next_act_link:
                                            break

                                        next_act_link.click()
                                        page.wait_for_timeout(1500)
                                        page_count += 1
                                    except Exception:
                                        print("✅ Fin del paginado de actuaciones")
                                        break
                        else:
                            print(f"📝 No hay actuaciones en la DB para {expediente_text}, procesando todas...")
                            # No hay actuaciones en la DB, procesamos todas
                            collected_data["actions_pages"] = [first_page_content]
                            page_count = 1
                            max_pages = 1000
                            
                            while page_count < max_pages:
                                print(f"  📄 Página de actuaciones {page_count + 1}")
                                
                                # Verifica sesión en cada página
                                if check_session_expired(page):
                                    print("🔄 Sesión expirada durante recolección de actuaciones")
                                    break

                                try:
                                    page.wait_for_selector("table[id*='action-table']", timeout=8000)
                                    collected_data["actions_pages"].append(page.content())
                                except Exception as e:
                                    print(f"❌ Error recolectando página de actuaciones: {e}")
                                    break

                                # Buscar siguiente página
                                try:
                                    next_act_span = page.wait_for_selector('ul.pagination a > span[title="Siguiente"]', timeout=3000)
                                    if not next_act_span:
                                        print("✅ No hay más páginas de actuaciones")
                                        break

                                    next_act_link = next_act_span.evaluate_handle('el => el.parentElement')
                                    if not next_act_link:
                                        break

                                    next_act_link.click()
                                    page.wait_for_timeout(1500)
                                    page_count += 1
                                except Exception:
                                    print("✅ Fin del paginado de actuaciones")
                                    break
                    else:
                        print(f"⚠️ No se encontraron actuaciones para {expediente_text}")
                        collected_data["actions_pages"] = [first_page_content]
                        
                except Exception as e:
                    print(f"❌ Error procesando actuaciones: {e}")
                    # Si hay error, al menos guardamos la primera página
                    collected_data["actions_pages"] = [page.content()]

                # 2. Recolectar páginas de notificaciones (mientras estamos en la pestaña Actuaciones)
                print("📄 Recolectando páginas de notificaciones...")
                try:
                    # Verifica sesión antes de cambiar filtros
                    if check_session_expired(page):
                        print("🔄 Sesión expirada antes de acceder a notificaciones")
                        retry_count += 1
                        continue
                    
                    # Activa el filtro de notificaciones
                    if activate_notifications_filter(page):
                        # Recolecta páginas de notificaciones con paginación
                        page_count = 0
                        max_pages = 1000
                        
                        while page_count < max_pages:
                            print(f"  📄 Página de notificaciones {page_count + 1}")
                            
                            # Verifica sesión en cada página
                            if check_session_expired(page):
                                print("🔄 Sesión expirada durante recolección de notificaciones")
                                break

                            try:
                                page.wait_for_selector("table[id*='action-table']", timeout=8000)
                                collected_data["notifications_pages"].append(page.content())
                            except Exception as e:
                                print(f"❌ Error recolectando página de notificaciones: {e}")
                                break

                            # Buscar siguiente página
                            try:
                                next_notif_span = page.wait_for_selector('ul.pagination a > span[title="Siguiente"]', timeout=3000)
                                if not next_notif_span:
                                    print("✅ No hay más páginas de notificaciones")
                                    break

                                next_notif_link = next_notif_span.evaluate_handle('el => el.parentElement')
                                if not next_notif_link:
                                    break

                                next_notif_link.click()
                                page.wait_for_timeout(1500)
                                page_count += 1
                            except Exception:
                                print("✅ Fin del paginado de notificaciones")
                                break
                        
                        print(f"✅ Recolectadas {len(collected_data['notifications_pages'])} páginas de notificaciones")
                        
                        # Restaura los filtros para mostrar todo
                        restore_all_filters(page)
                    else:
                        print("⚠️ No se pudo activar el filtro de notificaciones")
                    
                except Exception as e:
                    print(f"⚠️ Error recolectando notificaciones: {e}")
                    # Verifica si es problema de sesión
                    if check_session_expired(page):
                        print("🔄 Sesión expirada durante recolección de notificaciones")
                        retry_count += 1
                        continue

                # 3. Recolectar páginas de notas
                print("📄 Recolectando páginas de notas...")
                try:
                    page.wait_for_selector("table[id$='notas-table']", timeout=8000)
                    first_page_content = page.content()
                    first_page_notes = parse_notes([first_page_content])
                    
                    if first_page_notes:
                        # Obtiene la última nota de la base de datos
                        last_db_note = get_last_note(db_case["_id"])
                        
                        if last_db_note:
                            first_note = first_page_notes[0]
                            print(f"\n{'='*50}")
                            print(f"🔍 COMPARANDO NOTAS PARA {expediente_text}")
                            print(f"{'='*50}")
                            print(f"📋 Última nota en DB:")
                            print(f"  📅 Fecha: {last_db_note.get('date')}")
                            print(f"  👤 Interviniente: {last_db_note.get('intervener')}")
                            print(f"  📄 Detalle: {last_db_note.get('detail')}")
                            print(f"\n📋 Primera nota del scraping:")
                            print(f"  📅 Fecha: {first_note.get('date')}")
                            print(f"  👤 Interviniente: {first_note.get('intervener')}")
                            print(f"  📄 Detalle: {first_note.get('detail')}")
                            print(f"{'='*50}")
                            
                            # Compara la primera nota del scraping con la última de la DB
                            if (first_note.get("date") == last_db_note.get("date") and 
                                first_note.get("intervener") == last_db_note.get("intervener") and 
                                first_note.get("detail") == last_db_note.get("detail")):
                                print(f"\n{'='*50}")
                                print(f"✅ NOTAS ACTUALIZADAS - SALTEANDO PROCESAMIENTO")
                                print(f"Expediente: {expediente_text}")
                                print(f"Última nota en DB coincide con primera del scraping:")
                                print(f"  📅 Fecha: {last_db_note.get('date')}")
                                print(f"  👤 Interviniente: {last_db_note.get('intervener')}")
                                print(f"  📄 Detalle: {last_db_note.get('detail')}")
                                print(f"{'='*50}\n")
                                # No procesamos más notas
                                collected_data["notes_pages"] = [first_page_content]
                            else:
                                print(f"🔄 Se encontraron nuevas notas para {expediente_text}")
                                print(f"  Se procesarán todas las páginas de notas")
                                print("\nDiferencias encontradas:")
                                if first_note.get("date") != last_db_note.get("date"):
                                    print(f"  ❌ Fecha DB: {last_db_note.get('date')}")
                                    print(f"  ✅ Fecha Scraping: {first_note.get('date')}")
                                if first_note.get("intervener") != last_db_note.get("intervener"):
                                    print(f"  ❌ Interviniente DB: {last_db_note.get('intervener')}")
                                    print(f"  ✅ Interviniente Scraping: {first_note.get('intervener')}")
                                if first_note.get("detail") != last_db_note.get("detail"):
                                    print(f"  ❌ Detalle DB: {last_db_note.get('detail')}")
                                    print(f"  ✅ Detalle Scraping: {first_note.get('detail')}")
                                print(f"{'='*50}")
                                
                                # Procesa todas las páginas de notas
                                collected_data["notes_pages"] = [first_page_content]
                                
                                # Recolectar páginas adicionales de notas (si las hay)
                                while True:
                                    # Verifica sesión antes de cada operación
                                    if check_session_expired(page):
                                        print("🔄 Sesión expirada durante recolección de notas")
                                        break
                                        
                                    try:
                                        active_page = page.query_selector('div[id$="j_idt256:j_idt258"] ul.pagination li.active')
                                        if not active_page:
                                            break
                                            
                                        active_number = int(active_page.query_selector('span').inner_text())
                                        next_page = page.query_selector(f'div[id$="j_idt256:j_idt258"] ul.pagination li:nth-child({active_number + 1}) a')
                                        if not next_page:
                                            break

                                        close_any_modal(page)
                                        if not wait_for_overlay_to_disappear(page, timeout=5000):
                                            print("⚠️ Overlay persistente, saltando paginado de notas")
                                            break
                                            
                                        next_page.click()
                                        page.wait_for_timeout(1500)
                                        page.wait_for_selector("table[id$='notas-table']", timeout=5000)
                                        collected_data["notes_pages"].append(page.content())
                                    except Exception:
                                        break
                        else:
                            print(f"📝 No hay notas en la DB para {expediente_text}, procesando todas...")
                            # No hay notas en la DB, procesamos todas
                            collected_data["notes_pages"] = [first_page_content]
                            
                            # Recolectar páginas adicionales de notas (si las hay)
                            while True:
                                # Verifica sesión antes de cada operación
                                if check_session_expired(page):
                                    print("🔄 Sesión expirada durante recolección de notas")
                                    break
                                    
                                try:
                                    active_page = page.query_selector('div[id$="j_idt256:j_idt258"] ul.pagination li.active')
                                    if not active_page:
                                        break
                                        
                                    active_number = int(active_page.query_selector('span').inner_text())
                                    next_page = page.query_selector(f'div[id$="j_idt256:j_idt258"] ul.pagination li:nth-child({active_number + 1}) a')
                                    if not next_page:
                                        break

                                    close_any_modal(page)
                                    if not wait_for_overlay_to_disappear(page, timeout=5000):
                                        print("⚠️ Overlay persistente, saltando paginado de notas")
                                        break
                                        
                                    next_page.click()
                                    page.wait_for_timeout(1500)
                                    page.wait_for_selector("table[id$='notas-table']", timeout=5000)
                                    collected_data["notes_pages"].append(page.content())
                                except Exception:
                                    break
                    else:
                        print(f"⚠️ No se encontraron notas para {expediente_text}")
                        collected_data["notes_pages"] = [first_page_content]
                        
                except Exception as e:
                    print(f"⚠️ Error recolectando notas: {e}")
                    # Si hay error, al menos guardamos la primera página
                    collected_data["notes_pages"] = [page.content()]

                # 4. Recolectar páginas de participantes
                print("📄 Recolectando páginas de participantes...")
                try:
                    close_any_modal(page)
                    if wait_for_overlay_to_disappear(page, timeout=8000):
                        # Verifica sesión antes de cambiar de tab
                        if check_session_expired(page):
                            print("🔄 Sesión expirada antes de acceder a participantes")
                            retry_count += 1
                            continue
                            
                        intervinientes_tab = page.query_selector('td[id$="j_idt270:header:inactive"] span.rf-tab-lbl')
                        if intervinientes_tab:
                            intervinientes_tab.click()
                            page.wait_for_timeout(1500)
                        
                        page.wait_for_selector("table[id$='participantsTable']", timeout=8000)
                        collected_data["participants_pages"].append(page.content())
                        print(f"✅ Recolectadas {len(collected_data['participants_pages'])} páginas de participantes")
                    else:
                        print("⚠️ No se pudo acceder a participantes debido a overlay persistente")
                except Exception as e:
                    print(f"⚠️ Error recolectando participantes: {e}")
                    # Verifica si es problema de sesión
                    if check_session_expired(page):
                        print("🔄 Sesión expirada durante recolección de participantes")
                        retry_count += 1
                        continue

                # ========================================
                # SALIR RÁPIDAMENTE DEL EXPEDIENTE
                # ========================================
                
                print("🔙 Saliendo del expediente...")
                try:
                    close_any_modal(page)
                    
                    volver_button = page.query_selector('a.btn.btn-default.bg-info')
                    if volver_button and "Volver a Mi Lista" in volver_button.inner_text():
                        print("🔙 Haciendo click en 'Volver a Mi Lista'")
                        volver_button.click()
                        page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
                        time.sleep(1)
                    else:
                        print("⚠️ Usando go_back()")
                        page.go_back()
                        page.wait_for_selector('table[id$="dataTable"]', timeout=10000)
                        time.sleep(1)
                except Exception as e:
                    print(f"⚠️ Error saliendo del expediente: {e}")
                    # Si hay problema saliendo, fuerza la navegación
                    try:
                        page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
                        page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
                        time.sleep(2)
                    except Exception as ex:
                        print(f"❌ Error forzando navegación: {ex}")

                # ========================================
                # FASE 2: ENVÍO A PROCESAMIENTO ASÍNCRONO
                # ========================================
                
                print("📤 FASE 2: Enviando datos a procesamiento asíncrono...")
                
                # Envía los datos recolectados a la cola de procesamiento asíncrono
                queue_for_processing(collected_data)
                
                print(f"✅ Expediente {expediente_text} recolectado y enviado a procesamiento!")
                return 1  # Retorna 1 para indicar que se recolectó exitosamente
                
            else:
                print(f"⚠️ No se encontró el botón de detalle para {expediente_text}")
                return 0

        except Exception as e:
            print(f"[ERROR] Procesando fila: {e}")
            
            # Verifica si es problema de sesión expirada
            if check_session_expired(page):
                print("🔄 Sesión expirada detectada en excepción")
                if not recover_from_session_expiration(page, expediente_text):
                    print("❌ No se pudo recuperar la sesión en excepción")
                    return 0
                retry_count += 1
                continue
            
            print("🔄 Intentando recuperar la navegación tras error...")

            # Manejo de errores
            try:
                force_close_modals_and_recover(page)
            except Exception as ex:
                print(f"⚠️ Error en force_close_modals_and_recover: {ex}")

            try:
                page.go_back()
                page.wait_for_selector('table[id$="dataTable"]', timeout=10000)
                print("🆗 Navegación a la lista principal recuperada con go_back().")
                time.sleep(2)
            except Exception as ex:
                print(f"⚠️ No se pudo hacer go_back(): {ex}")

            # NUEVO: Si todo falla, navega manualmente a la lista principal
            try:
                print("🌐 Intentando volver manualmente a la lista de expedientes...")
                page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
                page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
                print("✅ Página de lista de expedientes recargada correctamente.")
                time.sleep(2)
            except Exception as ex:
                print(f"❌ No se pudo recargar la página principal: {ex}")

            retry_count += 1
            print(f"🔁 Reintentando ({retry_count}/{max_retries})...")
            continue

    print(f"❌ Falló procesamiento del expediente tras {max_retries} intentos: {expediente_text}")
    return 0

def go_to_next_page(page):
    # Selector específico para el botón "Siguiente" del paginador de expedientes
    next_button = page.query_selector('a[id$="j_idt292"]:not(.ui-state-disabled)')
    if next_button:
        next_button.scroll_into_view_if_needed()
        next_button.click()
        # Espera a que la tabla de expedientes se recargue
        page.wait_for_selector('table[id$="dataTable"] tbody tr', timeout=10000)
        time.sleep(2)
        return True
    return False

def force_close_modals_and_recover(page):
    """
    Fuerza el cierre de modales y intenta recuperar la navegación
    """
    try:
        print("🔧 Intentando cerrar modales y recuperar navegación...")
        
        # Múltiples intentos de cerrar modales
        for attempt in range(5):
            try:
                # Envía Escape múltiples veces
                page.keyboard.press('Escape')
                page.wait_for_timeout(500)
                
                # Intenta cerrar con clicks en botones de cerrar
                close_buttons = page.query_selector_all('button[title="Close"], .ui-dialog-titlebar-close, button.close, .modal-close')
                for btn in close_buttons:
                    if btn.is_visible():
                        btn.click()
                        page.wait_for_timeout(300)
                        
                # Verifica si el overlay desapareció
                overlay = page.query_selector('div.ui-widget-overlay')
                if not overlay or not overlay.is_visible():
                    print("✅ Modales cerrados exitosamente")
                    return True
                    
            except Exception as e:
                print(f"Intento {attempt + 1} falló: {e}")
                
        print("⚠️ No se pudieron cerrar los modales, forzando navegación")
        return False
        
    except Exception as e:
        print(f"Error en force_close_modals_and_recover: {e}")
        return False

def recover_from_session_expiration(page, target_expediente=None):
    """
    Recupera de una sesión expirada y opcionalmente navega a un expediente específico
    """
    try:
        print("🔄 Iniciando recuperación de sesión expirada...")
        
        # Primero intenta cerrar cualquier modal
        force_close_modals_and_recover(page)
        
        # Realiza el relogin
        if not relogin(page):
            return False
            
        # Navega a la lista de expedientes
        print("🌐 Navegando a la lista de expedientes...")
        page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
        page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
        page.wait_for_timeout(2000)
        
        # Si se especifica un expediente, intenta encontrarlo
        if target_expediente:
            print(f"🔍 Buscando expediente específico: {target_expediente}")
            return find_and_navigate_to_expediente(page, target_expediente)
            
        print("✅ Recuperación de sesión completada")
        return True
        
    except Exception as e:
        print(f"❌ Error en recuperación de sesión: {e}")
        return False

def find_and_navigate_to_expediente(page, target_expediente):
    """
    Busca un expediente específico en todas las páginas y navega hasta él
    """
    try:
        page_number = 1
        max_pages = 50  # Límite de seguridad
        
        while page_number <= max_pages:
            print(f"🔍 Buscando en página {page_number}...")
            
            # Busca el expediente en la página actual
            rows = page.query_selector_all('table[id$="dataTable"] tbody tr')
            for i, row in enumerate(rows):
                expediente_cell = row.query_selector("td")
                if expediente_cell:
                    expediente_text = expediente_cell.inner_text().strip()
                    if expediente_text == target_expediente:
                        print(f"✅ Expediente encontrado en página {page_number}, fila {i + 1}")
                        return True
            
            # Intenta ir a la siguiente página
            if not go_to_next_page(page):
                break
                
            page_number += 1
            
        print(f"⚠️ Expediente {target_expediente} no encontrado después de {page_number - 1} páginas")
        # Vuelve a la primera página
        page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
        page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
        return False
        
    except Exception as e:
        print(f"❌ Error buscando expediente: {e}")
        return False

def detect_stuck_modal(page, max_wait_seconds=60):
    """
    Detecta si estamos atascados en un modal por demasiado tiempo
    """
    import time
    start_time = time.time()
    
    while time.time() - start_time < max_wait_seconds:
        overlay = page.query_selector('div.ui-widget-overlay')
        if not overlay or not overlay.is_visible():
            return False  # No hay modal, todo bien
            
        # Verifica si es problema de sesión
        if check_session_expired(page):
            print("🔄 Modal persistente debido a sesión expirada")
            return True
            
        time.sleep(2)  # Espera 2 segundos antes de verificar de nuevo
    
    print(f"⚠️ Modal persistente por más de {max_wait_seconds} segundos")
    return True

def async_processor_worker():
    """
    Worker que procesa los datos recolectados de forma asíncrona
    """
    global processed_count
    
    while True:
        collected_data = None
        try:
            # Obtiene el siguiente item de la cola (bloquea hasta que haya uno)
            collected_data = processing_queue.get(timeout=30)  # 30 segundos de timeout
            
            if collected_data is None:  # Señal de terminación
                processing_queue.task_done()  # Marca la señal de terminación como completada
                break
                
            expediente_text = collected_data["expediente_text"]
            print(f"🔄 [ASYNC] Iniciando procesamiento de {expediente_text}")
            
            total_actions = 0
            
            try:
                # Procesar acciones
                if collected_data["actions_pages"]:
                    print(f"⚙️ [ASYNC] Procesando {len(collected_data['actions_pages'])} páginas de acciones para {expediente_text}")
                    actions = parse_actions(collected_data["actions_pages"])
                    sync_actions(collected_data["db_case_id"], actions)
                    total_actions = len(actions)
                    print(f"✅ [ASYNC] {total_actions} acciones sincronizadas para {expediente_text}")

                # Procesar notas
                if collected_data["notes_pages"]:
                    print(f"⚙️ [ASYNC] Procesando {len(collected_data['notes_pages'])} páginas de notas para {expediente_text}")
                    notes = parse_notes(collected_data["notes_pages"])
                    sync_notes(collected_data["db_case_id"], notes)
                    print(f"✅ [ASYNC] {len(notes)} notas sincronizadas para {expediente_text}")

                # Procesar participantes
                if collected_data["participants_pages"]:
                    print(f"⚙️ [ASYNC] Procesando {len(collected_data['participants_pages'])} páginas de participantes para {expediente_text}")
                    participants = parse_participants(collected_data["participants_pages"])
                    sync_participants(collected_data["db_case_id"], participants)
                    print(f"✅ [ASYNC] {len(participants)} participantes sincronizados para {expediente_text}")

                # Procesar notificaciones
                if collected_data["notifications_pages"]:
                    print(f"⚙️ [ASYNC] Procesando {len(collected_data['notifications_pages'])} páginas de notificaciones para {expediente_text}")
                    notifications = parse_notifications(collected_data["notifications_pages"])
                    
                    # Prepara la información del expediente para las notificaciones
                    pjn_file_info = {
                        "jurisdiction": collected_data["pjn_file_info"]["jurisdiction"],
                        "number": collected_data["pjn_file_info"]["number"],
                        "cover": collected_data["pjn_file_info"]["cover"]
                    }
                    
                    sync_notifications(collected_data["db_case_id"], notifications, pjn_file_info)
                    print(f"✅ [ASYNC] {len(notifications)} notificaciones sincronizadas para {expediente_text}")

                with processing_lock:
                    processed_count += 1
                    
                print(f"🎉 [ASYNC] Expediente {expediente_text} procesado completamente! (Total procesados: {processed_count})")
                
            except Exception as processing_error:
                print(f"❌ [ASYNC] Error procesando datos de {expediente_text}: {processing_error}")
                logging.error(f"Error procesando datos de {expediente_text}: {processing_error}")
            
            # SIEMPRE marca la tarea como completada, incluso si hubo error
            processing_queue.task_done()
            
        except queue.Empty:
            # Timeout - continúa el loop
            print("⏰ [ASYNC] Timeout esperando tareas, continuando...")
            continue
        except Exception as e:
            print(f"❌ [ASYNC] Error crítico en worker: {e}")
            logging.error(f"Error crítico en async_processor_worker: {e}")
            # Si obtuvimos un item de la cola, debemos marcarlo como completado
            if collected_data is not None:
                processing_queue.task_done()
            # Continúa el loop para no terminar el worker por un error

def start_async_processor():
    """
    Inicia el worker de procesamiento asíncrono
    """
    processor_thread = threading.Thread(target=async_processor_worker, daemon=True)
    processor_thread.start()
    return processor_thread

def queue_for_processing(collected_data):
    """
    Añade datos recolectados a la cola de procesamiento
    """
    processing_queue.put(collected_data)
    print(f"📤 [QUEUE] Expediente {collected_data['expediente_text']} añadido a cola de procesamiento (Cola: {processing_queue.qsize()})")

def wait_for_processing_completion(timeout_minutes=10):
    """
    Espera a que se complete todo el procesamiento pendiente con timeout
    """
    print("⏳ Esperando a que se complete el procesamiento pendiente...")
    
    import time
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
    """
    Obtiene estadísticas del procesamiento asíncrono
    """
    with processing_lock:
        return {
            "processed": processed_count,
            "queue_size": processing_queue.qsize()
        }

def show_processing_stats(collected_count):
    """
    Muestra estadísticas del procesamiento asíncrono
    """
    stats = get_processing_stats()
    print(f"📊 [STATS] Recolectados: {collected_count} | Procesados: {stats['processed']} | En cola: {stats['queue_size']}")

async def run_actions_scraper():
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

        total_actions = 0
        page_number = 1
        consecutive_failures = 0
        max_consecutive_failures = 3

        # Procesa cada página de expedientes
        while True:
            print(f"\n📄 Página {page_number}")
            
            # Verifica sesión al inicio de cada página
            if check_session_expired(page):
                print("🔄 Sesión expirada detectada al inicio de página")
                if not recover_from_session_expiration(page):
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
                        if not recover_from_session_expiration(page):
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
                                if not recover_from_session_expiration(page):
                                    print("❌ No se pudo recuperar la sesión")
                                    page_failures += 1
                                    break
                                # Refresca las filas después de la recuperación
                                rows = page.query_selector_all('table[id$="dataTable"] tbody tr')
                                if index >= len(rows):
                                    break
                            
                            # Muestra estadísticas del procesamiento asíncrono
                            show_processing_stats(total_actions)
                        
                        expedientes_collected = process_row(page, rows[index], expediente_map)
                        total_actions += expedientes_collected
                        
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
                                if not recover_from_session_expiration(page):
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
                if not go_to_next_page(page):
                    print("✅ No hay más páginas de expedientes")
                    break
                    
                page_number += 1
                
            except Exception as e:
                print(f"[ERROR] Procesando página {page_number}: {e}")
                consecutive_failures += 1
                
                if consecutive_failures >= max_consecutive_failures:
                    print(f"❌ Demasiados fallos consecutivos en páginas, terminando scraper")
                    break
                    
                # Intenta recuperar
                if check_session_expired(page):
                    if not recover_from_session_expiration(page):
                        break
                else:
                    # Intenta recargar la página actual
                    try:
                        page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
                        page.wait_for_selector('table[id$="dataTable"]', timeout=15000)
                        time.sleep(2)
                    except Exception as ex:
                        print(f"❌ No se pudo recargar la página: {ex}")
                        break

        print(f"\n✔️ Total de expedientes recolectados: {total_actions}")
        print(f"📊 Páginas procesadas: {page_number}")
        print(f"⚠️ Fallos consecutivos finales: {consecutive_failures}")
        await browser.close()
        
        # Espera a que se complete todo el procesamiento asíncrono
        print("\n🔄 Finalizando recolección, esperando procesamiento asíncrono...")
        
        # Obtener timeout configurable desde variable de entorno
        import os
        timeout_minutes = int(os.getenv('PROCESSING_TIMEOUT_MINUTES', '15'))
        print(f"⏱️ Timeout configurado: {timeout_minutes} minutos")
        
        await wait_for_processing_completion(timeout_minutes=timeout_minutes)
        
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
        print(f"📥 Expedientes recolectados: {total_actions}")
        print(f"⚙️ Expedientes procesados: {final_processed}")
        print(f"📊 Páginas navegadas: {page_number}")
        
        if final_processed < total_actions:
            print(f"⚠️ Hay {total_actions - final_processed} expedientes que no se procesaron completamente")

def activate_notifications_filter(page):
    """
    Activa el filtro de notificaciones marcando el checkbox y haciendo click en Aplicar
    """
    try:
        print("🔔 Activando filtro de notificaciones...")
        
        # Primero desmarca todos los otros checkboxes
        despachos_checkbox = page.query_selector('input[id$="checkBoxDespachosYEscritosId"]')
        if despachos_checkbox and despachos_checkbox.is_checked():
            despachos_checkbox.uncheck()
            
        info_checkbox = page.query_selector('input[id$="checkBoxInformacionesId"]')
        if info_checkbox and info_checkbox.is_checked():
            info_checkbox.uncheck()
            
        otros_checkbox = page.query_selector('input[id$="checkBoxOtrasActuacionesId"]')
        if otros_checkbox and otros_checkbox.is_checked():
            otros_checkbox.uncheck()
        
        # Marca el checkbox de notificaciones
        notif_checkbox = page.query_selector('input[id$="checkBoxnotaelEctronicasYPapelId"]')
        if notif_checkbox:
            if not notif_checkbox.is_checked():
                notif_checkbox.check()
            print("✅ Checkbox de notificaciones marcado")
        else:
            print("⚠️ No se encontró el checkbox de notificaciones")
            return False
            
        # Hace click en el botón Aplicar
        aplicar_btn = page.query_selector('input[id$="filtrarActuacionesBtn"]')
        if aplicar_btn:
            print("🔄 Haciendo click en Aplicar...")
            aplicar_btn.click()
            
            # Espera a que se actualice la tabla
            page.wait_for_timeout(3000)
            print("✅ Filtro de notificaciones aplicado")
            return True
        else:
            print("⚠️ No se encontró el botón Aplicar")
            return False
            
    except Exception as e:
        print(f"❌ Error activando filtro de notificaciones: {e}")
        return False

def restore_all_filters(page):
    """
    Restaura todos los filtros para mostrar todas las actuaciones
    """
    try:
        print("🔄 Restaurando filtros a mostrar todo...")
        
        # Marca el checkbox "Ver Todos"
        todos_checkbox = page.query_selector('input[id$="checkBoxOtrasActuacionesId"]')
        if todos_checkbox:
            todos_checkbox.check()
            
            # Hace click en Aplicar
            aplicar_btn = page.query_selector('input[id$="filtrarActuacionesBtn"]')
            if aplicar_btn:
                aplicar_btn.click()
                page.wait_for_timeout(2000)
                print("✅ Filtros restaurados")
                return True
                
    except Exception as e:
        print(f"❌ Error restaurando filtros: {e}")
        return False
