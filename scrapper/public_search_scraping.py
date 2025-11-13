#!/usr/bin/env python3
"""
Funciones de scraping complejo para búsqueda pública de expedientes
Contiene las funciones más largas y específicas de scraping
"""

import asyncio
import logging
from datetime import datetime
from typing import Dict, Any
from playwright.async_api import async_playwright
import aiohttp
import requests
from bs4 import BeautifulSoup

# Configurar logging
logger = logging.getLogger(__name__)

async def scrape_actuaciones_historicas(page, collected_data, pdf_downloads, max_pages=50):
    """
    Scrapea actuaciones históricas después de hacer click en "Ver históricas".
    Esta función se ejecuta DESPUÉS de scrapear las actuaciones normales.

    Args:
        page: Playwright page object
        collected_data: Dict con datos recolectados (se agregan páginas a actions_pages)
        pdf_downloads: Lista de PDFs descargados (se agregan nuevos PDFs)
        max_pages: Límite de páginas a scrapear (default 50)

    Returns:
        int: Número de páginas históricas scrapeadas
    """
    logger.info("📜 === INICIANDO SCRAPING DE ACTUACIONES HISTÓRICAS ===")

    page_count = 0

    try:
        while page_count < max_pages:
            try:
                # Esperar a que cargue la tabla de históricas
                await page.wait_for_selector("table[id='expediente:action-historic-table']", timeout=5000)
                logger.info(f"✅ Tabla de históricas encontrada - página {page_count + 1}")

                # Descargar PDFs de esta página histórica
                logger.info(f"  📎 Descargando PDFs de página histórica {page_count + 1}...")
                pdf_count_before = len(pdf_downloads)

                await download_pdfs_from_current_page_public(page, pdf_downloads)

                pdf_count_after = len(pdf_downloads)
                
                # CRÍTICO: Recolectar el HTML de esta página histórica para el parser
                logger.info(f"  📄 Recolectando HTML de página histórica {page_count + 1}...")
                html_content = await page.content()
                collected_data["actions_pages"].append(html_content)
                logger.info(f"  ✅ HTML de página histórica {page_count + 1} agregado para parsing")
                new_pdfs = pdf_count_after - pdf_count_before
                logger.info(f"  📎 PDFs históricos: {new_pdfs} nuevos (total acumulado: {pdf_count_after})")

                # Obtener HTML de la página histórica actual
                html_content = await page.content()
                collected_data["actions_pages"].append(html_content)
                page_count += 1

                logger.info(f"  📄 Página histórica {page_count} recolectada")

                # Buscar botón "Siguiente" en actuaciones históricas
                # La estructura es diferente: <a><span>Siguiente <i>...</i></span></a>
                try:
                    next_found = False
                    next_selectors = [
                        'a:has-text("Siguiente")',  # Selector principal para históricas
                        'ul.pagination a:has(span:has-text("Siguiente"))',  # Alternativo
                        'a[onclick*="j_idt210"]',  # Por ID específico del botón
                    ]

                    for selector in next_selectors:
                        try:
                            next_button = await page.query_selector(selector)
                            if next_button:
                                # Verificar que el botón existe y está visible
                                is_visible = await next_button.is_visible()
                                if is_visible:
                                    logger.info(f"✅ Botón 'Siguiente' histórico encontrado con selector: {selector}")
                                    await next_button.click()
                                    await page.wait_for_timeout(2000)
                                    next_found = True
                                    break
                        except Exception as e:
                            logger.debug(f"⚠️ Selector {selector} falló: {e}")
                            continue

                    if not next_found:
                        logger.info("  ➡️ No hay más páginas históricas - finalizando")
                        break

                except Exception as e:
                    logger.info(f"  ✅ Fin del paginado de históricas: {e}")
                    break

            except Exception as e:
                logger.warning(f"  ⚠️ Error en página histórica {page_count + 1}: {e}")
                break

        logger.info(f"📜 === SCRAPING DE HISTÓRICAS COMPLETADO: {page_count} páginas ===")
        return page_count

    except Exception as e:
        logger.error(f"❌ Error en scraping de actuaciones históricas: {e}")
        return page_count

async def click_ver_actuales_button(page) -> bool:
    """
    Busca y hace clic en el botón "Ver actuales" para volver de la vista de históricas.
    Esta función permite regresar a las actuaciones normales desde las históricas.
    
    Args:
        page: Página de Playwright
        
    Returns:
        bool: True si se encontró y clickeó el botón, False en caso contrario
    """
    logger.info("🔍 Buscando botón 'Ver actuales'...")
    try:
        actuales_button_selectors = [
            'a:has(span:has-text("Ver actuales"))',  # Selector específico
            'a:has-text("Ver actuales")',  # Selector alternativo
            '#expediente\\:btnActuacionesHistoricas a',  # Por ID del contenedor
            'a.btn:has(i.fa-history)',  # Por clase e icono
            'a.btn.pull-right'  # Por clases CSS
        ]
        
        actuales_button_found = False
        for selector in actuales_button_selectors:
            try:
                actuales_button = await page.query_selector(selector)
                if actuales_button:
                    logger.info(f"✅ Botón 'Ver actuales' encontrado con selector: {selector}")

                    # Verificar si el botón es visible antes de hacer click
                    is_visible = await actuales_button.is_visible()
                    if is_visible:
                        await actuales_button.click()
                        await page.wait_for_timeout(2000)  # Esperar que cargue la página de actuales
                        actuales_button_found = True
                        logger.info("✅ Click realizado en 'Ver actuales' - regresando a actuaciones normales")
                        return True
            except Exception as selector_error:
                logger.debug(f"Selector {selector} falló: {selector_error}")
                continue

        if not actuales_button_found:
            logger.info("ℹ️ No se encontró botón 'Ver actuales' - ya estamos en actuaciones normales")
            return False

    except Exception as e:
        logger.warning(f"⚠️ Error buscando botón 'Ver actuales': {e} - continuando")
        return False


async def click_ver_historicas_button(page) -> bool:
    """
    Busca y hace clic en el botón "Ver históricas" si existe.
    Esta función permite acceder a las actuaciones históricas completas del expediente.

    Args:
        page: Playwright page object

    Returns:
        bool: True si se encontró y clickeó el botón, False en caso contrario
    """
    logger.info("🔍 Buscando botón 'Ver históricas'...")
    try:
        historical_button_selectors = [
            'a:has(span:has-text("Ver históricas"))',  # Selector específico
            'a:has-text("Ver históricas")',  # Selector alternativo
            '#expediente\\:btnActuacionesHistoricas a',  # Por ID del contenedor
            'a.btn:has(i.fa-history)',  # Por clase e icono
        ]

        historical_button_found = False
        for selector in historical_button_selectors:
            try:
                historical_button = await page.query_selector(selector)
                if historical_button:
                    logger.info(f"✅ Botón 'Ver históricas' encontrado con selector: {selector}")

                    # Verificar si el botón es visible antes de hacer click
                    is_visible = await historical_button.is_visible()
                    if not is_visible:
                        logger.info(f"⚠️ Botón encontrado pero no visible con selector: {selector}, intentando siguiente...")
                        continue

                    await historical_button.click()
                    await page.wait_for_timeout(2000)  # Esperar que cargue la página de históricas
                    historical_button_found = True
                    logger.info("✅ Click realizado en 'Ver históricas' - esperando carga de actuaciones históricas")
                    return True
            except Exception as selector_error:
                logger.debug(f"⚠️ Selector {selector} falló: {selector_error}")
                continue

        if not historical_button_found:
            logger.info("ℹ️ No se encontró botón 'Ver históricas' - continuando con actuaciones normales")
            return False

    except Exception as e:
        logger.warning(f"⚠️ Error buscando botón 'Ver históricas': {e} - continuando con actuaciones normales")
        return False

async def download_pdfs_from_current_page_public(page, pdf_downloads):
    """
    Descarga PDFs de la página actual en consulta pública
    Optimizado para la tabla de actuaciones específica (expediente:action-table)
    """
    try:
        from utils.s3_upload import upload_pdf_to_s3
        
        logger.info("📎 Iniciando descarga de PDFs desde consulta pública...")
        
        # ================================
        # 🔍 DEBUG: Buscar tabla específica de actuaciones
        # ================================
        action_table = None
        
        # Buscar tabla de actuaciones (normal o histórica)
        table_selectors = [
            "table[id='expediente:action-table']",  # Tabla normal
            "table[id='expediente:action-historic-table']",  # Tabla histórica
        ]

        for selector in table_selectors:
            try:
                action_table = await page.query_selector(selector)
                if action_table:
                    logger.info(f"🔍 ✅ Tabla encontrada: {selector}")
                    break
            except:
                continue

        if not action_table:
            logger.info("🔍 ⚠️ Tablas específicas no encontradas, buscando tabla genérica...")
        
        # Si no encontramos la tabla específica, buscar tabla genérica
        if not action_table:
            try:
                action_table = await page.query_selector("table")
                if action_table:
                    logger.info("🔍 ✅ Tabla genérica encontrada")
                else:
                    logger.warning("🔍 ❌ No se encontró ninguna tabla")
                    return
            except:
                logger.warning("🔍 ❌ Error buscando tabla genérica")
                return
        
        # ================================
        # 🔍 DEBUG: Buscar enlaces de descarga
        # ================================
        # Buscar todas las filas en el tbody
        rows = await action_table.query_selector_all("tbody tr")
        logger.info(f"🔍 Encontradas {len(rows)} filas en la tabla")
        
        downloaded_count = 0
        
        for i, row in enumerate(rows):
            try:
                logger.info(f"🔍 Procesando fila {i + 1}...")
                
                # Buscar enlaces de descarga en la primera columna (botones)
                download_links = await row.query_selector_all("a[href*='download=true']")
                view_links = await row.query_selector_all("a[href*='viewer.seam']:not([href*='download=true'])")
                
                # También buscar enlaces genéricos con viewer.seam
                all_viewer_links = await row.query_selector_all("a[href*='viewer.seam']")
                
                logger.info(f"🔍 Fila {i + 1}: {len(download_links)} enlaces de descarga, {len(view_links)} enlaces de ver, {len(all_viewer_links)} enlaces viewer total")
                
                # Extraer información de la fila para contexto usando selectores más específicos
                # Buscar fecha en la columna 3 (índice 2)
                fecha = "Sin fecha"
                try:
                    fecha_cell = await row.query_selector("td:nth-child(3)")
                    if fecha_cell:
                        fecha_text = await fecha_cell.text_content()
                        if fecha_text:
                            # Limpiar texto y extraer fecha
                            fecha_clean = fecha_text.replace("Fecha:", "").strip()
                            if "/" in fecha_clean:
                                fecha = fecha_clean
                except:
                    pass
                
                # Buscar tipo en la columna 4 (índice 3)
                tipo = "Documento"
                try:
                    tipo_cell = await row.query_selector("td:nth-child(4)")
                    if tipo_cell:
                        tipo_text = await tipo_cell.text_content()
                        if tipo_text:
                            # Limpiar texto y extraer tipo
                            tipo_clean = tipo_text.replace("Tipo actuacion:", "").strip()
                            if tipo_clean:
                                tipo = tipo_clean
                except:
                    pass
                
                # Buscar detalle en la columna 5 (índice 4)
                detalle = f"Actuación_{i + 1}"
                try:
                    detalle_cell = await row.query_selector("td:nth-child(5)")
                    if detalle_cell:
                        detalle_text = await detalle_cell.text_content()
                        if detalle_text:
                            # Limpiar texto y extraer detalle
                            detalle_clean = detalle_text.replace("Detalle:", "").strip()
                            if detalle_clean:
                                detalle = detalle_clean[:100]  # Limitar longitud
                except:
                    pass
                
                logger.info(f"🔍 Fila {i + 1} - Fecha: '{fecha}', Tipo: '{tipo}', Detalle: '{detalle[:30]}...'")
                
                # Procesar enlaces de descarga específicos
                for j, link in enumerate(download_links):
                    try:
                        href = await link.get_attribute("href")
                        if href:
                            logger.info(f"🔍 Descargando PDF {j + 1} de fila {i + 1}: {href}")
                            logger.info(f"    Asociando con: {tipo} - {fecha} - {detalle[:30]}...")
                            
                            # Descargar el PDF
                            success = await download_single_pdf_public(page, href, pdf_downloads, fecha, tipo, f"{detalle}_desc_{j + 1}")
                            if success:
                                downloaded_count += 1
                                logger.info(f"  ✅ PDF {j + 1} descargado exitosamente")
                            else:
                                logger.warning(f"  ⚠️ Error descargando PDF {j + 1}")
                        
                    except Exception as e:
                        logger.warning(f"  ⚠️ Error procesando enlace de descarga {j + 1}: {e}")
                
                # Si no hay enlaces de descarga específicos, intentar con enlaces de ver
                if len(download_links) == 0 and len(view_links) > 0:
                    logger.info(f"🔍 No hay enlaces de descarga directa, intentando con enlaces de ver...")
                    
                    for j, link in enumerate(view_links):
                        try:
                            href = await link.get_attribute("href")
                            if href:
                                # Modificar URL para forzar descarga
                                download_href = href
                                if "download=true" not in href:
                                    download_href = f"{href}&download=true" if "?" in href else f"{href}?download=true"
                                
                                logger.info(f"🔍 Intentando descarga forzada {j + 1} de fila {i + 1}: {download_href}")
                                
                                success = await download_single_pdf_public(page, download_href, pdf_downloads, fecha, tipo, f"{detalle}_view_{j + 1}")
                                if success:
                                    downloaded_count += 1
                                    logger.info(f"  ✅ PDF {j + 1} descargado exitosamente (forzado)")
                                else:
                                    logger.warning(f"  ⚠️ Error descargando PDF {j + 1} (forzado)")
                            
                        except Exception as e:
                            logger.warning(f"  ⚠️ Error procesando enlace de ver {j + 1}: {e}")
                
            except Exception as e:
                logger.warning(f"  ⚠️ Error procesando fila {i + 1}: {e}")
                continue
        
        logger.info(f"✅ Descarga de PDFs completada: {downloaded_count} PDFs descargados exitosamente")
        
    except Exception as e:
        logger.error(f"❌ Error en download_pdfs_from_current_page_public: {e}")

async def download_single_pdf_public(page, href, pdf_downloads, fecha, tipo, descripcion):
    """
    Descarga un PDF individual desde consulta pública
    """
    try:
        from utils.s3_upload import upload_pdf_to_s3
        
        # Obtener URL completa
        if href.startswith('/'):
            full_url = f"https://scw.pjn.gov.ar{href}"
        else:
            full_url = href
        
        logger.info(f"  📎 Descargando desde: {full_url}")
        
        # Obtener cookies de la sesión actual
        cookies = await page.context.cookies()
        cookie_header = "; ".join([f"{cookie['name']}={cookie['value']}" for cookie in cookies])
        
        # Hacer la descarga con las cookies de la sesión
        import aiohttp
        timeout = aiohttp.ClientTimeout(total=30)
        async with aiohttp.ClientSession(timeout=timeout) as session:
            headers = {
                "Cookie": cookie_header,
                "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
                "Referer": "https://scw.pjn.gov.ar/scw/expediente.seam",
                "Accept": "application/pdf,application/octet-stream,*/*",
            }
            
            async with session.get(full_url, headers=headers) as response:
                logger.info(f"  📎 Respuesta HTTP: {response.status}")
                
                if response.status == 200:
                    # Verificar que el contenido es realmente un PDF
                    content_type = response.headers.get('Content-Type', '')
                    content_length = response.headers.get('Content-Length', '0')
                    
                    logger.info(f"  📎 Content-Type: {content_type}, Length: {content_length}")
                    
                    pdf_content = await response.read()
                    
                    # Verificar que tenemos contenido
                    if len(pdf_content) < 100:
                        logger.warning(f"  ⚠️ Contenido muy pequeño ({len(pdf_content)} bytes), posiblemente no es un PDF")
                        return False
                    
                    # Verificar headers PDF
                    if not pdf_content.startswith(b'%PDF'):
                        logger.warning(f"  ⚠️ El contenido no parece ser un PDF válido")
                        # Intentar de todas formas si el content-type indica PDF
                        if 'pdf' not in content_type.lower():
                            return False
                    
                    logger.info(f"  📎 PDF válido descargado: {len(pdf_content)} bytes")
                    
                    # Subir a S3
                    s3_url = upload_pdf_to_s3(pdf_content, tipo, fecha, descripcion=descripcion)
                    
                    # Almacenar información del PDF
                    pdf_downloads.append({
                        "tipo": tipo,
                        "fecha": fecha,
                        "descripcion": descripcion,
                        "s3_url": s3_url,
                        "original_url": href,
                        "file_size": len(pdf_content)
                    })
                    
                    logger.info(f"  ✅ PDF guardado en S3: {s3_url}")
                    return True
                    
                else:
                    logger.warning(f"  ⚠️ Error HTTP descargando PDF: {response.status}")
                    
                    # Log del contenido de respuesta para debug
                    if response.status in [404, 403, 500]:
                        error_content = await response.text()
                        logger.info(f"  📎 Contenido de error: {error_content[:200]}")
                    
                    return False
                    
    except Exception as e:
        logger.warning(f"  ⚠️ Error descargando PDF individual: {e}")
        return False

async def scrape_expediente_public(jurisdiction: str, number: str, year: str, case_id: str = None) -> Dict:
    """
    Ejecuta el scraping completo de un expediente usando SOLO consulta pública (sin login)
    Adaptado de scrape_expediente_with_credentials para usar búsqueda pública con CAPTCHA
    """
    from public_search_service import TESTING_MODE, MAX_PAGES_TESTING
    from docker_config import get_full_browser_config
    
    logger.info(f"🌐 Scraping público completo para expediente {jurisdiction} {number}/{year}")
    
    # Mostrar modo de testing activo
    if TESTING_MODE:
        logger.info(f"🧪 MODO TESTING ACTIVO - Límites: Actuaciones={MAX_PAGES_TESTING['actions']}, Notificaciones={MAX_PAGES_TESTING['notifications']}, Notas={MAX_PAGES_TESTING['notes']}")
    else:
        logger.info("🏭 MODO PRODUCCIÓN - Sin límites de páginas")
    
    try:
        # Parsear el número de expediente para extraer componentes
        from public_search_service import parse_expediente_number
        expediente_number = f"{jurisdiction} {number}/{year}"
        expediente_parts = parse_expediente_number(expediente_number)
        if not expediente_parts:
            raise Exception(f"Formato de expediente inválido: {expediente_number}")
        
        # Estructura para recolectar datos
        collected_data = {
            "actions_pages": [],
            "notes_pages": [],
            "participants_pages": [],
            "notifications_pages": [],
            "involved_files": [],
            "pdf_downloads": []
        }
        
        async with async_playwright() as p:
            browser_config = get_full_browser_config()
            browser = await p.chromium.launch(**browser_config)
            context = await browser.new_context()
            page = await context.new_page()

            # Configurar manejador para diálogos JavaScript
            async def handle_dialog(dialog):
                logger.info(f"🔔 Diálogo detectado: {dialog.type} - {dialog.message}")
                await dialog.accept()
            
            page.on("dialog", handle_dialog)
            
            try:
                # =====================================================
                # PARTE 1: BÚSQUEDA PÚBLICA CON CAPTCHA (INTEGRADO)
                # =====================================================
                logger.info("🌐 Iniciando búsqueda pública con CAPTCHA integrado...")

                # 1. Navegar a la página de consulta pública con retry
                initial_url = "https://scw.pjn.gov.ar/scw/home.seam"
                logger.info(f"🌐 Navegando a {initial_url}")
                
                max_retries = 3
                for attempt in range(max_retries):
                    try:
                        await page.goto(initial_url, wait_until='networkidle', timeout=60000)
                        break
                    except Exception as e:
                        if attempt < max_retries - 1:
                            logger.warning(f"⚠️ Intento {attempt + 1} falló: {e}. Reintentando en 5 segundos...")
                            await asyncio.sleep(5)
                        else:
                            logger.error(f"❌ Todos los intentos fallaron: {e}")
                            raise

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

                # 4. RESOLVER CAPTCHA CON REINTENTOS (COPIADO DE perform_public_search)
                logger.info("=" * 80)
                logger.info("🤖 RESOLVIENDO CAPTCHA DEL PJN AUTOMÁTICAMENTE CON 2CAPTCHA")
                logger.info("=" * 80)

                # Función auxiliar para verificar si el captcha falló
                async def captcha_failed(captcha_frame) -> bool:
                    try:
                        retry_button = await captcha_frame.query_selector('button.accept-challenge-button')
                        if retry_button:
                            logger.info("🔍 Botón de reintento detectado - CAPTCHA FALLÓ")
                            return True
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
                    try:
                        frame_content = await captcha_frame.content()
                        if "desafío aprobado" in frame_content.lower() or "desafio aprobado" in frame_content.lower():
                            logger.info("✅ Indicador 1: Texto 'desafío aprobado' encontrado")
                            return True
                        retry_button = await captcha_frame.query_selector('button.accept-challenge-button')
                        if not retry_button:
                            logger.info("✅ Indicador 2: Botón de reintento NO presente")
                            success_path = await captcha_frame.query_selector('path.success-path')
                            if success_path:
                                visibility = await success_path.get_attribute('style')
                                if visibility and 'hidden' not in visibility:
                                    logger.info("✅ Indicador 3: Path de éxito visible")
                                    return True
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
                        await page.wait_for_timeout(3000)
                        logger.info("🔍 Buscando iframe del CAPTCHA...")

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

                        if attempt == 1:
                            logger.info("🖱️ Haciendo clic en 'Ver desafío'...")
                            try:
                                await captcha_frame.click('button:has-text("Ver desafío"), button:has-text("Ver Desafío"), a:has-text("Ver desafío"), button:has-text("ver desafío")', timeout=10000)
                            except Exception as click_error:
                                logger.warning(f"⚠️ No se pudo hacer clic en 'Ver desafío': {click_error}")
                                try:
                                    await captcha_frame.click('button, a[role="button"]', timeout=10000)
                                except Exception as fallback_error:
                                    logger.error(f"❌ Botón 'Ver desafío' no encontrado, refresheando la página...")
                                    await page.reload(wait_until='networkidle', timeout=60000)
                                    logger.info("✅ Página refresheada, continuando desde el inicio...")
                                    # Volver a llenar el formulario después del refresh
                                    await page.select_option('select[id*="camaraNumAni"]', jurisdiction)
                                    await page.fill('input[id*="numero"]', number)
                                    await page.fill('input[id*="anio"]', year)
                                    await page.wait_for_timeout(2000)
                                    # Reintentar encontrar el iframe
                                    captcha_frame = page.frame(name="captcha-frame")
                                    if not captcha_frame:
                                        frame_element = await page.query_selector('iframe[name="captcha-frame"]')
                                        if frame_element:
                                            captcha_frame = await frame_element.content_frame()
                                    if not captcha_frame:
                                        raise Exception("No se pudo encontrar el iframe del CAPTCHA después del refresh")
                                    # Intentar hacer clic en 'Ver desafío' nuevamente
                                    await captcha_frame.click('button:has-text("Ver desafío"), button:has-text("Ver Desafío"), a:has-text("Ver desafío"), button:has-text("ver desafío")', timeout=10000)
                        else:
                            logger.info("🔄 Reintento: La imagen del captcha debería estar visible")
                            # Verificar si el botón 'Ver desafío' está presente en reintentos
                            try:
                                ver_desafio_button = await captcha_frame.query_selector('button:has-text("Ver desafío"), button:has-text("Ver Desafío"), a:has-text("Ver desafío"), button:has-text("ver desafío")')
                                if ver_desafio_button:
                                    logger.warning("⚠️ Botón 'Ver desafío' reapareció, refresheando la página...")
                                    await page.reload(wait_until='networkidle', timeout=60000)
                                    logger.info("✅ Página refresheada, continuando desde el inicio...")
                                    # Volver a llenar el formulario
                                    await page.select_option('select[id*="camaraNumAni"]', jurisdiction)
                                    await page.fill('input[id*="numero"]', number)
                                    await page.fill('input[id*="anio"]', year)
                                    await page.wait_for_timeout(2000)
                                    # Reintentar encontrar el iframe
                                    captcha_frame = page.frame(name="captcha-frame")
                                    if not captcha_frame:
                                        frame_element = await page.query_selector('iframe[name="captcha-frame"]')
                                        if frame_element:
                                            captcha_frame = await frame_element.content_frame()
                                    if not captcha_frame:
                                        raise Exception("No se pudo encontrar el iframe del CAPTCHA después del refresh")
                                    # Intentar hacer clic en 'Ver desafío' nuevamente
                                    await captcha_frame.click('button:has-text("Ver desafío"), button:has-text("Ver Desafío"), a:has-text("Ver desafío"), button:has-text("ver desafío")', timeout=10000)
                                    await page.wait_for_timeout(3000)
                            except:
                                pass  # Si no está presente, continuamos normalmente

                        await page.wait_for_timeout(3000)
                        logger.info("⏳ Esperando a que aparezca la imagen del CAPTCHA...")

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

                        logger.info("⌨️ Ingresando solución del CAPTCHA...")
                        input_selector = 'input[type="text"], input[name*="captcha"], input[id*="captcha"]'
                        await captcha_frame.fill(input_selector, captcha_solution, timeout=5000)

                        logger.info("🖱️ Haciendo clic en 'Aceptar'...")
                        try:
                            await captcha_frame.click('button:has-text("Aceptar"), button:has-text("Verificar"), button:has-text("aceptar"), button[type="submit"]', timeout=5000)
                        except:
                            buttons = await captcha_frame.query_selector_all('button')
                            if len(buttons) > 1:
                                await buttons[1].click()

                        await page.wait_for_timeout(3000)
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

                # 5. CAPTCHA resuelto, hacer clic en Consultar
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
                    return {
                        "actions": [],
                        "notes": [],
                        "participants": [],
                        "notifications": [],
                        "experts": [],
                        "prosecutors": [],
                        "involvedFiles": [],
                        "pdfDownloads": []
                    }

                # Verificar si se encontró el expediente
                if "No se han encontrado expedientes" in page_content:
                    logger.info("❌ No se encontraron expedientes")
                    return {
                        "actions": [],
                        "notes": [],
                        "participants": [],
                        "notifications": [],
                        "experts": [],
                        "prosecutors": [],
                        "involvedFiles": [],
                        "pdfDownloads": []
                    }

                logger.info("✅ Expediente encontrado, continuando con scraping completo...")
                logger.info("⏸️ Esperando 2 segundos...")
                await page.wait_for_timeout(2000)

                # =====================================================
                # PARTE 2: SCRAPING ROBUSTO CON PAGINACIÓN COMPLETA
                # =====================================================

                # 5. Recolectar páginas de actuaciones NORMALES con paginación completa Y descargar PDFs
                logger.info("📄 Recolectando actuaciones NORMALES con paginación completa...")

                # Aplicar límites de testing si está habilitado
                if TESTING_MODE:
                    max_pages = MAX_PAGES_TESTING["actions"]
                    logger.info(f"🧪 MODO TESTING: Limitando a {max_pages} páginas de actuaciones")
                else:
                    max_pages = 50  # Límite de seguridad normal

                page_count = 0
                
                while page_count < max_pages:
                    try:
                        # Esperar a que cargue la tabla
                        table_found = False
                        possible_selectors = [
                            "table[id='expediente:action-table']",  # Selector específico
                            "table[id$='action-table']",  # Selector que termina con action-table
                            "table",  # Selector genérico como fallback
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
                            break
                        
                        # Descargar PDFs de esta página antes de guardar HTML
                        logger.info(f"  📎 Iniciando descarga de PDFs para página {page_count + 1}...")
                        pdf_count_before = len(collected_data["pdf_downloads"])
                        
                        await download_pdfs_from_current_page_public(page, collected_data["pdf_downloads"])
                        
                        pdf_count_after = len(collected_data["pdf_downloads"])
                        new_pdfs = pdf_count_after - pdf_count_before
                        logger.info(f"  📎 Descarga completada: {new_pdfs} PDFs nuevos (total: {pdf_count_after})")
                        
                        # Mostrar información de los PDFs descargados
                        if new_pdfs > 0:
                            logger.info(f"  📎 Últimos PDFs descargados:")
                            for i, pdf in enumerate(collected_data["pdf_downloads"][-new_pdfs:]):
                                logger.info(f"    - PDF {i+1}: {pdf.get('tipo', 'N/A')} - {pdf.get('fecha', 'N/A')} - {pdf.get('descripcion', 'N/A')[:50]}...")
                        else:
                            logger.info(f"  📎 No se descargaron PDFs nuevos en esta página")
                        
                        # Obtener HTML de la página actual
                        html_content = await page.content()
                        collected_data["actions_pages"].append(html_content)
                        page_count += 1
                        
                        logger.info(f"  📄 Página de actuaciones {page_count} recolectada")
                        
                        # Buscar botón "siguiente" con múltiples selectores
                        try:
                            next_found = False
                            next_selectors = [
                                'ul.pagination a > span[title="Siguiente"]',
                                'a[title="Siguiente"]',
                                'span[title="Siguiente"]',
                                '.pagination .next',
                                '.pagination a:contains("Siguiente")',
                                '.pagination a:contains(">")'
                            ]
                            
                            for selector in next_selectors:
                                try:
                                    if selector == 'ul.pagination a > span[title="Siguiente"]':
                                        next_span = await page.query_selector(selector)
                                        if next_span:
                                            next_link = await next_span.evaluate_handle('el => el.parentElement')
                                            if next_link:
                                                await next_link.click()
                                                await page.wait_for_timeout(1500)
                                                next_found = True
                                                logger.info("✅ Navegando a siguiente página con selector avanzado")
                                                break
                                    else:
                                        next_element = await page.query_selector(selector)
                                        if next_element:
                                            await next_element.click()
                                            await page.wait_for_timeout(1500)
                                            next_found = True
                                            logger.info(f"✅ Navegando a siguiente página con selector: {selector}")
                                            break
                                except:
                                    continue
                            
                            if not next_found:
                                logger.info("  ➡️ No hay más páginas de actuaciones")
                                break
                                
                        except Exception as e:
                            logger.info(f"  ✅ Fin del paginado de actuaciones: {e}")
                            break
                        
                    except Exception as e:
                        logger.warning(f"  ⚠️ Error en página {page_count + 1}: {e}")
                        break
                
                logger.info(f"✅ Recolectadas {len(collected_data['actions_pages'])} páginas de actuaciones NORMALES")
                logger.info(f"📎 Descargados {len(collected_data['pdf_downloads'])} PDFs de actuaciones normales")

                # 6.5. TEMPORALMENTE COMENTADO - Mover históricas al final
                # logger.info("📜 Intentando acceder a actuaciones históricas...")
                # historicas_clicked = await click_ver_historicas_button(page)
                
                # if historicas_clicked:
                #     logger.info("✅ Click en 'Ver históricas' exitoso - verificando contenido...")
                #     await page.wait_for_timeout(2000)  # Esperar que cargue la página
                # else:
                #     logger.info("ℹ️ No se pudo hacer click en 'Ver históricas' - continuando sin históricas")

                # 6.6. Scrapear actuaciones HISTÓRICAS si se clickeó "Ver históricas"
                logger.info("📜 Verificando si hay actuaciones históricas disponibles...")
                try:
                    # Verificar si existe el mensaje "no posee actuaciones historicas"
                    no_historicas_msg = await page.query_selector("div.alert:has-text('no posee actuaciones historicas')")
                    if no_historicas_msg:
                        logger.info("ℹ️ El expediente no posee actuaciones históricas - continuando sin históricas")
                        # Continuar sin scrapear históricas
                    else:
                        # Verificar si estamos en la vista de históricas con tabla
                        historical_table = await page.query_selector("table[id='expediente:action-historic-table']")
                        if historical_table:
                            logger.info("✅ Vista de históricas detectada - iniciando scraping de históricas")

                            # Aplicar límites de testing si está habilitado
                            if TESTING_MODE:
                                max_pages_historicas = MAX_PAGES_TESTING["actions"]
                                logger.info(f"🧪 MODO TESTING: Limitando a {max_pages_historicas} páginas de históricas")
#                             else:
#                                 max_pages_historicas = 50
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
#                             # IMPORTANTE: Asegurar que estamos en vista normal aunque no haya históricas
#                             logger.info("🔄 Asegurando que estamos en vista de actuaciones normales...")
#                             try:
#                                 await click_ver_actuales_button(page)
#                             except:
#                                 logger.info("ℹ️ Ya estamos en vista normal o no hay botón 'Ver actuales'")
                except Exception as e:
                    logger.warning(f"⚠️ Error al verificar/scrapear históricas: {e}")
                    logger.info("ℹ️ Continuando con el resto del scraping...")
                    
                    # Intentar volver a actuales en caso de error
                    try:
                        await click_ver_actuales_button(page)
                    except:
                        pass  # Si falla, continuamos
# 
                # 7. Recolectar PARTICIPANTES haciendo clic en la pestaña "Intervinientes"
                logger.info("📄 Recolectando participantes desde pestaña Intervinientes...")
                try:
                    # Buscar y hacer clic en la pestaña "Intervinientes"
                    logger.info("🖱️ Buscando pestaña 'Intervinientes'...")

                    # Múltiples selectores para encontrar la pestaña Intervinientes
                    intervinientes_selectors = [
                        # Selector específico para pestaña inactiva
                        'td[id$="j_idt270:header:inactive"] span.rf-tab-lbl',
                        # Selector más genérico por texto
                        'span.rf-tab-lbl:has-text("Intervinientes")',
                        # Selector alternativo por contenido
                        'td:has(span:has-text("Intervinientes"))',
                        # Selector por ID parcial
                        'td[id*="j_idt270:header"]',
                        # Selector muy genérico como fallback
                        'a:has-text("Intervinientes"), span:has-text("Intervinientes")'
                    ]

                    intervinientes_tab = None
                    for selector in intervinientes_selectors:
                        try:
                            intervinientes_tab = await page.query_selector(selector)
                            if intervinientes_tab:
                                logger.info(f"✅ Pestaña 'Intervinientes' encontrada con selector: {selector}")
                                break
                        except Exception as e:
                            logger.debug(f"Selector {selector} falló: {e}")
                            continue

                    if intervinientes_tab:
                        logger.info("🖱️ Haciendo clic en pestaña 'Intervinientes'...")
                        await intervinientes_tab.click()
                        await page.wait_for_timeout(3000)  # Esperar más tiempo para que cargue

                        # Esperar a que cargue la tabla de participantes con múltiples selectores
                        participants_table_selectors = [
                            "table[id$='participantsTable']",
                            "table[id*='participants']", 
                            "table:has(th:has-text('TIPO')):has(th:has-text('NOMBRE'))",
                            "div[id*='intervinientes'] table",
                            "table.rf-dt"  # Clase específica del HTML que proporcionaste
                        ]

                        table_found = False
                        for table_selector in participants_table_selectors:
                            try:
                                await page.wait_for_selector(table_selector, timeout=5000)
                                html_content = await page.content()
                                collected_data["participants_pages"].append(html_content)
                                logger.info(f"✅ Tabla de participantes encontrada con selector: {table_selector}")
                                table_found = True
                                break
                            except Exception as e:
                                logger.debug(f"Selector de tabla {table_selector} falló: {e}")
                                continue

                        if not table_found:
                            logger.warning("⚠️ No se encontró tabla de participantes, pero se recolectó el HTML general")
                            html_content = await page.content()
                            collected_data["participants_pages"].append(html_content)

                        # Volver a la pestaña "Actuaciones" con múltiples selectores
                        logger.info("🖱️ Volviendo a pestaña 'Actuaciones'...")
                        actuaciones_selectors = [
                            'td[id$="actuaciones:header:inactive"] span.rf-tab-lbl',
                            'span.rf-tab-lbl:has-text("Actuaciones")',
                            'td:has(span:has-text("Actuaciones"))',
                            'a:has-text("Actuaciones"), span:has-text("Actuaciones")'
                        ]

                        for selector in actuaciones_selectors:
                            try:
                                actuaciones_tab = await page.query_selector(selector)
                                if actuaciones_tab:
                                    await actuaciones_tab.click()
                                    await page.wait_for_timeout(2000)
                                    logger.info("✅ Vuelta a pestaña 'Actuaciones'")
                                    break
                            except Exception as e:
                                logger.debug(f"Selector actuaciones {selector} falló: {e}")
                                continue
                    else:
                        logger.warning("⚠️ No se encontró pestaña 'Intervinientes' con ningún selector")
                        logger.info("ℹ️ Intentando recolectar participantes del HTML actual...")
                        # Como fallback, recolectar el HTML actual por si ya están los participantes
                        html_content = await page.content()
                        collected_data["participants_pages"].append(html_content)

                except Exception as e:
                    logger.info(f"ℹ️ Error accediendo a participantes: {e}")

                # Volver a la pestaña de Actuaciones antes de continuar
                try:
                    logger.info("🖱️ Volviendo a pestaña 'Actuaciones'...")
                    actuaciones_tab = await page.query_selector('td[id$="actuaciones:header:inactive"] span.rf-tab-lbl')
                    if actuaciones_tab:
                        await actuaciones_tab.click()
                        await page.wait_for_timeout(1500)
                        logger.info("✅ Vuelta a pestaña 'Actuaciones'")
                except:
                    pass

                # 7. Recolectar NOTAS desde la sección de notas (si existe en la misma pestaña)
                logger.info("📄 Intentando recolectar notas desde consulta pública...")
                try:
                    # Las notas pueden estar en la misma pestaña de actuaciones
                    # O puede que no estén disponibles en consulta pública

                    # Aplicar límites de testing si está habilitado
                    if TESTING_MODE:
                        max_pages_notes = MAX_PAGES_TESTING["notes"]
                        logger.info(f"🧪 MODO TESTING: Limitando a {max_pages_notes} páginas de notas")
                    else:
                        max_pages_notes = 50

                    # Buscar sección de notas en la página actual
                    notes_selectors = [
                        'div[id*="tableNotas"]',
                        'table[id$="notas-table"]',
                        'table[id*="notas"]',
                        'table[id*="notes"]'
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
                
                # 8. Intentar recolectar notificaciones (puede no estar disponible en consulta pública)
                logger.info("📄 Intentando recolectar notificaciones desde consulta pública...")
                try:
                    # Las notificaciones pueden no estar disponibles en consulta pública
                    # pero intentamos de todas formas
                    notifications_selectors = [
                        'table[id*="notificaciones"]',
                        'table[id*="notifications"]',
                        '.notifications-table'
                    ]
                    
                    notifications_found = False
                    for selector in notifications_selectors:
                        try:
                            await page.wait_for_selector(selector, timeout=2000)
                            html_content = await page.content()
                            collected_data["notifications_pages"].append(html_content)
                            notifications_found = True
                            logger.info("✅ Sección de notificaciones encontrada en consulta pública")
                            break
                        except:
                            continue
                    
                    if not notifications_found:
                        logger.info("ℹ️ Notificaciones no disponibles en consulta pública")
                        
                except Exception as e:
                    logger.info(f"ℹ️ Notificaciones no disponibles en consulta pública: {e}")
                
                # AHORA SÍ - Scrapear históricas AL FINAL para no interferir con participantes/peritos/fiscales
                logger.info("📜 === SCRAPING DE HISTÓRICAS AL FINAL ===")
                try:
                    logger.info("📜 Intentando acceder a actuaciones históricas...")
                    historicas_clicked = await click_ver_historicas_button(page)
                    
                    if historicas_clicked:
                        logger.info("✅ Click en 'Ver históricas' exitoso - verificando contenido...")
                        await page.wait_for_timeout(2000)
                        
                        # Verificar si hay históricas
                        no_historicas_msg = await page.query_selector("div.alert:has-text('no posee actuaciones historicas')")
                        if no_historicas_msg:
                            logger.info("ℹ️ El expediente no posee actuaciones históricas")
                        else:
                            historical_table = await page.query_selector("table[id='expediente:action-historic-table']")
                            if historical_table:
                                logger.info("✅ Vista de históricas detectada - iniciando scraping")
                                
                                # Aplicar límites si está en testing
                                testing_mode = False  # Por defecto no está en testing
                                if testing_mode:
                                    max_pages_historicas = 2
                                    logger.info(f"🧪 MODO TESTING: Limitando históricas a {max_pages_historicas} páginas")
                                else:
                                    max_pages_historicas = 50

                                logger.info(f"🔍 Llamando a scrape_actuaciones_historicas con max_pages={max_pages_historicas}")
                                try:
                                    historical_pages = await scrape_actuaciones_historicas(
                                        page,
                                        collected_data,
                                        collected_data["pdf_downloads"],
                                        max_pages=max_pages_historicas
                                    )

                                    logger.info(f"✅ Scraping de históricas completado: {historical_pages} páginas adicionales")
                                    logger.info(f"📎 Total PDFs (normales + históricas): {len(collected_data['pdf_downloads'])}")
                                except Exception as hist_error:
                                    logger.error(f"❌ Error en scrape_actuaciones_historicas: {hist_error}")
                                    import traceback
                                    logger.error(f"❌ Traceback: {traceback.format_exc()}")
                            else:
                                logger.info("ℹ️ No se encontró tabla de históricas")
                    else:
                        logger.info("ℹ️ No se encontró botón 'Ver históricas' - solo actuaciones normales")
                        
                except Exception as e:
                    logger.warning(f"⚠️ Error al scrapear históricas: {e}")
                    logger.info("ℹ️ Continuando sin históricas...")
                
                logger.info(f"✅ Scraping público completado: {len(collected_data['actions_pages'])} páginas de actuaciones, {len(collected_data['notes_pages'])} páginas de notas, {len(collected_data['participants_pages'])} páginas de participantes, {len(collected_data['notifications_pages'])} páginas de notificaciones")
                
            finally:
                await browser.close()
        
        # =====================================================
        # PARTE 3: PROCESAMIENTO DE DATOS CON PARSERS ROBUSTOS
        # =====================================================
        
        # PARTE 3: Parsear los datos usando los parsers existentes
        from custom_parser.parse_actions import parse_actions_with_pdfs  # Usar versión original temporalmente
        from custom_parser.parse_notes import parse_notes
        from custom_parser.parse_participants import parse_participants
        from custom_parser.parse_notifications import parse_notifications
        from custom_parser.parse_experts import parse_experts
        from custom_parser.parse_prosecutors import parse_prosecutors

        actions = []
        notes = []
        participants = []
        notifications = []
        experts = []
        prosecutors = []

        # ================================
        # 🔍 DEBUG: Información de PDFs descargados antes del parseo
        # ================================
        logger.info("🔍 === DEBUG: PDFs descargados antes del parseo ===")
        pdf_downloads = collected_data.get('pdf_downloads', [])
        logger.info(f"🔍 Total de PDFs descargados: {len(pdf_downloads)}")

        if pdf_downloads:
            logger.info("🔍 Lista de PDFs descargados (primeros 5):")
            for i, pdf in enumerate(pdf_downloads[:5]):
                logger.info(f"  📎 PDF {i+1}: {pdf.get('tipo', 'N/A')} - {pdf.get('fecha', 'N/A')} - {pdf.get('descripcion', 'N/A')[:50]}...")
                logger.info(f"      S3 URL: {pdf.get('s3_url', 'N/A')}")
                logger.info(f"      Original URL: {pdf.get('original_url', 'N/A')}")
                logger.info(f"      File Size: {pdf.get('file_size', 'N/A')} bytes")
        else:
            logger.info("🔍 No se descargaron PDFs")

        if collected_data.get('actions_pages'):
            logger.info(f"🔍 Parseando acciones con PDFs: {len(collected_data['actions_pages'])} páginas de acciones")
            logger.info(f"🔍 DEBUG: Páginas a parsear - Normales: {len(collected_data['actions_pages']) - (historical_pages if 'historical_pages' in locals() else 0)}, Históricas: {historical_pages if 'historical_pages' in locals() else 0}")
            actions = parse_actions_with_pdfs(collected_data['actions_pages'], pdf_downloads)  # Función ya corregida para manejar históricas
            logger.info(f"✅ Parseadas {len(actions)} acciones desde consulta pública")
            
            # Usar sync_actions para matching correcto (tipo + descripción + fecha)
            from db.sync import sync_actions
            from bson import ObjectId
            
            # Obtener el case_id del expediente público
            case_id_to_use = case_id or collected_data.get('case_id')  # Usar el parámetro o el de collected_data
            if case_id_to_use:
                try:
                    case_oid = ObjectId(case_id_to_use)
                    logger.info(f"🔄 Sincronizando {len(actions)} acciones para expediente público {case_id_to_use}")
                    sync_actions(case_oid, actions)
                    logger.info(f"✅ Acciones sincronizadas correctamente con matching por tipo+descripción+fecha")
                except Exception as e:
                    logger.error(f"❌ Error sincronizando acciones: {e}")
            else:
                logger.warning("⚠️ No se encontró case_id para sincronizar acciones")
            
            # Debug: Mostrar algunas acciones con PDFs
            actions_with_pdfs = [action for action in actions if action.get('pdfUrl')]
            logger.info(f"🔍 Acciones con PDFs asociados: {len(actions_with_pdfs)}")
            
            for i, action in enumerate(actions_with_pdfs[:3]):  # Mostrar primeras 3
                logger.info(f"  📎 Acción {i+1} con PDF: {action.get('type', 'N/A')} - {action.get('loadDate', 'N/A')}")
                logger.info(f"      PDF URL: {action.get('pdfUrl', 'N/A')}")
        
        if collected_data.get('notes_pages'):
            notes = parse_notes(collected_data['notes_pages'])
            logger.info(f"✅ Parseadas {len(notes)} notas desde consulta pública")
        
        if collected_data.get('participants_pages'):
            participants = parse_participants(collected_data['participants_pages'])
            logger.info(f"✅ Parseados {len(participants)} participantes desde consulta pública")
        
        if collected_data.get('notifications_pages'):
            notifications = parse_notifications(collected_data['notifications_pages'])
            logger.info(f"✅ Parseadas {len(notifications)} notificaciones desde consulta pública")
        
        # Parsear peritos y fiscales desde las páginas de participantes
        if collected_data.get('participants_pages'):
            experts = parse_experts(collected_data['participants_pages'])
            prosecutors = parse_prosecutors(collected_data['participants_pages'])
            logger.info(f"✅ Parseados {len(experts)} peritos desde consulta pública")
            logger.info(f"✅ Parseados {len(prosecutors)} fiscales desde consulta pública")
            
        # Obtener la última acción y su PDF
        last_action = None
        last_action_pdf_url = None
        
        if actions:
            sorted_actions = sorted(actions, key=lambda x: x.get('loadDate', datetime.min), reverse=True)
            if sorted_actions:
                last_action = sorted_actions[0].get('loadDate')
                last_action_pdf_url = sorted_actions[0].get('pdfUrl')
                
                logger.info(f"🔍 Última acción: {last_action}")
                logger.info(f"🔍 PDF de última acción: {last_action_pdf_url}")
        
        # ================================
        # 🔍 DEBUG: Resumen final de datos
        # ================================
        logger.info("🔍 === DEBUG: Resumen final de scraping público ===")
        logger.info(f"🔍 Total acciones: {len(actions)}")
        logger.info(f"🔍 Total notas: {len(notes)}")
        logger.info(f"🔍 Total participantes: {len(participants)}")
        logger.info(f"🔍 Total notificaciones: {len(notifications)}")
        logger.info(f"🔍 Total peritos: {len(experts)}")
        logger.info(f"🔍 Total fiscales: {len(prosecutors)}")
        logger.info(f"🔍 Total PDFs descargados: {len(pdf_downloads)}")
        logger.info(f"🔍 Acciones con PDFs: {len([a for a in actions if a.get('pdfUrl')])}")
        
        # ================================
        # 🔍 DEBUG: Extraer carátula del HTML
        # ================================
        caratula_publica = None
        try:
            # Buscar la carátula en el HTML de la primera página de actuaciones
            if collected_data.get('actions_pages'):
                from bs4 import BeautifulSoup
                first_page_html = collected_data['actions_pages'][0]
                soup = BeautifulSoup(first_page_html, 'html.parser')
                
                # Buscar carátula con el selector específico
                caratula_span = soup.find('span', id='expediente:j_idt99:detailCover')
                if caratula_span:
                    caratula_publica = caratula_span.get_text(strip=True)
                    logger.info(f"🔍 ✅ Carátula extraída del HTML: {caratula_publica}")
                else:
                    # Buscar cualquier span que contenga patrón de carátula
                    for span in soup.find_all('span'):
                        text = span.get_text(strip=True)
                        if text and (' c/ ' in text or ' C/ ' in text) and len(text) > 20:
                            caratula_publica = text
                            logger.info(f"🔍 ✅ Carátula encontrada por patrón: {caratula_publica}")
                            break
        except Exception as e:
            logger.warning(f"🔍 ⚠️ Error extrayendo carátula: {e}")
        
        return {
            "actions": actions,
            "notes": notes,
            "participants": participants,
            "notifications": notifications,
            "experts": experts,
            "prosecutors": prosecutors,
            "involvedFiles": collected_data.get('involved_files', []),
            "lastAction": last_action,
            "lastActionPdfUrl": last_action_pdf_url,
            "assignees": [],
            "pdf_downloads": pdf_downloads,  # Agregar PDFs descargados al resultado
            "caratula_publica": caratula_publica  # Agregar carátula extraída
        }
        
    except Exception as e:
        logger.error(f"❌ Error en scraping público: {e}")
        raise Exception(f"Error en scraping público del expediente {jurisdiction} {number}/{year}: {str(e)}") 