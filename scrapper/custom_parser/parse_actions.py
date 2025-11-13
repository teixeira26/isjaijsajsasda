from bs4 import BeautifulSoup
from datetime import datetime
from utils.s3_upload import upload_pdf_to_s3
import requests

BASE_URL = "https://scw.pjn.gov.ar"

def parse_actions(html_pages):
    actions = []

    # Procesa cada página HTML recibida
    for html in html_pages:
        # Convierte el HTML en un objeto BeautifulSoup para facilitar el parsing
        soup = BeautifulSoup(html, "html.parser")
        
        # Busca la tabla que contiene las actuaciones (su ID termina en 'action-table')
        tabla = soup.find("table", {"id": lambda x: x and x.endswith("action-table")})
        if not tabla:
            #print("[WARN] No se encontró la tabla de acciones.")
            continue

        # Obtiene todas las filas de la tabla
        filas = tabla.select("tbody > tr")
        print(f"[INFO] Filas encontradas: {len(filas)}")
        
        # Procesa cada fila de actuación
        for fila in filas:
            columnas = fila.find_all("td")
            if len(columnas) >= 6:
                try:
                    # Extrae la información de cada columna
                    oficina = columnas[1].get_text(strip=True).replace("Oficina:", "").strip()
                    fecha_str = columnas[2].get_text(strip=True).replace("Fecha:", "").strip()
                    tipo = columnas[3].get_text(strip=True).replace("Tipo actuacion:", "").strip()
                    descripcion = columnas[4].get_text(strip=True).replace("Detalle:", "").strip()
                    pdf_url = None
                    s3_url = None

                    # Busca enlaces a PDFs en la primera columna
                    enlaces = columnas[0].find_all("a", href=True)
                    for a in enlaces:
                        href = a.get("href")
                        if href and ("viewer.seam" in href or "documentTasaJusticia.seam" in href):
                            pdf_url = href
                            break

                    # Convierte la fecha de string a objeto datetime
                    fecha = None
                    if fecha_str:
                        try:
                            fecha = datetime.strptime(fecha_str, "%d/%m/%Y")
                        except ValueError:
                            print(f"[WARN] Fecha inválida en acción: {fecha_str}")

                    # Si existe un PDF, lo descarga y sube a S3
                    if pdf_url:
                        full_url = BASE_URL + pdf_url
                        try:
                            response = requests.get(full_url, timeout=15)
                            if response.ok:
                                # Pasar descripción para generar ID único
                                s3_url = upload_pdf_to_s3(response.content, tipo, fecha_str, descripcion=descripcion)
                            else:
                                print(f"[ERROR] Fallo al descargar {full_url}: {response.status_code}")
                        except Exception as e:
                            print(f"[ERROR] Excepción al descargar PDF: {e}")

                    # Agrega la actuación procesada a la lista
                    actions.append({
                        "type": tipo,
                        "loadDate": fecha,
                        "description": descripcion,
                        "pdfUrl": s3_url,
                        "office": oficina
                    })
                except Exception as e:
                    print(f"[ERROR] Parsing action row: {e}")

    return actions

def parse_actions_with_pdfs_mixed(html_pages, pdf_downloads):
    """
    Parsea acciones usando PDFs ya descargados durante el scraping
    Maneja tanto tablas normales (action-table) como históricas (action-historic-table)
    """
    actions = []

    # Crear un mapa de PDFs por tipo, fecha y descripción para búsqueda rápida
    pdf_map = {}
    for pdf in pdf_downloads:
        # Usar tipo, fecha y descripción para crear clave única
        key = f"{pdf['tipo']}_{pdf['fecha']}_{pdf.get('descripcion', '')}"
        pdf_map[key] = pdf['s3_url']
        
        # También crear claves más flexibles para consulta pública
        key_flexible = f"{pdf['tipo']}_{pdf['fecha']}"
        if key_flexible not in pdf_map:
            pdf_map[key_flexible] = pdf['s3_url']

    # Procesa cada página HTML recibida
    for page_idx, html in enumerate(html_pages):
        print(f"🔥 [PARSER DEBUG] Procesando página {page_idx + 1} de {len(html_pages)}")
        
        # Convierte el HTML en un objeto BeautifulSoup para facilitar el parsing
        soup = BeautifulSoup(html, "html.parser")
        
        # Debug: verificar qué tablas existen
        all_tables = soup.find_all("table")
        print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: {len(all_tables)} tablas encontradas")
        for i, table in enumerate(all_tables):
            table_id = table.get('id', 'sin-id')
            print(f"🔥 [PARSER DEBUG]   Tabla {i + 1}: ID = {table_id}")
        
        # Busca la tabla que contiene las actuaciones (normales o históricas)
        tabla = soup.find("table", {"id": lambda x: x and (x.endswith("action-table") or x.endswith("action-historic-table"))})
        if not tabla:
            print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: No se encontró tabla de actuaciones")
            continue
        
        print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: Tabla encontrada con ID = {tabla.get('id', 'sin-id')}")

        # Obtiene todas las filas de la tabla
        filas = tabla.select("tbody > tr")
        print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: Filas encontradas: {len(filas)}")
        
        # Procesa cada fila de actuación
        for fila in filas:
            columnas = fila.find_all("td")
            if len(columnas) >= 6:
                try:
                    # Detectar si es tabla histórica o normal por la estructura
                    is_historic = tabla.get('id', '').endswith('action-historic-table')
                    
                    if is_historic:
                        # Estructura de tabla histórica
                        # Columna 1: oficina (span con class="font-color-black")
                        oficina_span = columnas[1].find("span", class_="font-color-black")
                        oficina = oficina_span.get_text(strip=True) if oficina_span else ""
                        
                        # Columna 2: fecha (span después de sr-only)
                        fecha_span = columnas[2].find("span", class_="font-color-black")
                        fecha_str = fecha_span.get_text(strip=True) if fecha_span else ""
                        
                        # Columna 3: tipo (span después de sr-only)
                        tipo_span = columnas[3].find("span", class_="font-color-black")
                        tipo = tipo_span.get_text(strip=True) if tipo_span else ""
                        
                        # Columna 4: descripción (span después de sr-only)
                        desc_span = columnas[4].find("span", class_="font-color-black")
                        descripcion = desc_span.get_text(strip=True) if desc_span else ""
                    else:
                        # Estructura de tabla normal
                        oficina = columnas[1].get_text(strip=True).replace("Oficina:", "").strip()
                        fecha_str = columnas[2].get_text(strip=True).replace("Fecha:", "").strip()
                        tipo = columnas[3].get_text(strip=True).replace("Tipo actuacion:", "").strip()
                        descripcion = columnas[4].get_text(strip=True).replace("Descripcion:", "").strip()

                    # Parsea la fecha
                    fecha = datetime.strptime(fecha_str, "%d/%m/%Y")

                    # Buscar PDF asociado
                    pdf_url = None
                    
                    # Buscar por clave completa primero
                    key_completa = f"{tipo}_{fecha_str}_{descripcion}"
                    if key_completa in pdf_map:
                        pdf_url = pdf_map[key_completa]
                        print(f"[INFO] PDF encontrado por clave completa: {tipo} - {fecha_str}")
                    else:
                        # Buscar por clave flexible (tipo + fecha)
                        key_flexible = f"{tipo}_{fecha_str}"
                        if key_flexible in pdf_map:
                            pdf_url = pdf_map[key_flexible]
                            print(f"[INFO] PDF encontrado por clave flexible: {tipo} - {fecha_str}")

                    # Crea el objeto de actuación
                    action = {
                        "type": tipo,
                        "loadDate": fecha,
                        "description": descripcion,
                        "pdfUrl": pdf_url,
                        "office": oficina
                    }
                    actions.append(action)

                except Exception as e:
                    print(f"[ERROR] Error procesando fila: {e}")
                    continue

    return actions


def parse_actions_with_pdfs(html_pages, pdf_downloads):
    """
    Parsea acciones usando PDFs ya descargados durante el scraping
    """
    print("🔥🔥🔥 [PARSER DEBUG] parse_actions_with_pdfs INICIADO 🔥🔥🔥")
    print(f"🔥🔥🔥 [PARSER DEBUG] Recibidas {len(html_pages)} páginas HTML 🔥🔥🔥")
    actions = []

    # Crear un mapa de PDFs por tipo, fecha y descripción para búsqueda rápida
    pdf_map = {}
    for pdf in pdf_downloads:
        # Usar tipo, fecha y descripción para crear clave única
        key = f"{pdf['tipo']}_{pdf['fecha']}_{pdf.get('descripcion', '')}"
        pdf_map[key] = pdf['s3_url']
        
        # También crear claves más flexibles para consulta pública
        key_flexible = f"{pdf['tipo']}_{pdf['fecha']}"
        if key_flexible not in pdf_map:
            pdf_map[key_flexible] = pdf['s3_url']

    print(f"🔥 [PARSER DEBUG] PDF map creado con {len(pdf_map)} entradas")
    print(f"🔥 [PARSER DEBUG] Iniciando loop de páginas...")

    # Procesa cada página HTML recibida
    for page_idx, html in enumerate(html_pages):
        print(f"🔥 [PARSER DEBUG] === PROCESANDO PÁGINA {page_idx + 1} DE {len(html_pages)} ===")
        
        try:
            # Convierte el HTML en un objeto BeautifulSoup para facilitar el parsing
            soup = BeautifulSoup(html, "html.parser")
            print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: BeautifulSoup creado exitosamente")
            
            # Debug: verificar qué tablas existen
            all_tables = soup.find_all("table")
            print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: {len(all_tables)} tablas encontradas")
            for i, table in enumerate(all_tables):
                table_id = table.get('id', 'sin-id')
                print(f"🔥 [PARSER DEBUG]   Tabla {i + 1}: ID = {table_id}")
            
            # Busca la tabla que contiene las actuaciones (normales o históricas)
            tabla = soup.find("table", {"id": lambda x: x and (x.endswith("action-table") or x.endswith("action-historic-table"))})
            if not tabla:
                print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: No se encontró tabla de actuaciones - CONTINUANDO")
                continue
            
            print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: Tabla encontrada con ID = {tabla.get('id', 'sin-id')}")

            # Obtiene todas las filas de la tabla
            filas = tabla.select("tbody > tr")
            print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: Filas encontradas: {len(filas)}")
            
            if len(filas) == 0:
                print(f"🔥 [PARSER DEBUG] Página {page_idx + 1}: No hay filas - CONTINUANDO")
                continue
                
        except Exception as e:
            print(f"🔥 [PARSER DEBUG] ERROR CRÍTICO en página {page_idx + 1}: {e}")
            import traceback
            print(f"🔥 [PARSER DEBUG] Traceback: {traceback.format_exc()}")
            continue
        
        # Procesa cada fila de actuación
        for fila in filas:
            columnas = fila.find_all("td")
            if len(columnas) >= 6:
                try:
                    # Extrae la información de cada columna
                    oficina = columnas[1].get_text(strip=True).replace("Oficina:", "").strip()
                    fecha_str = columnas[2].get_text(strip=True).replace("Fecha:", "").strip()
                    tipo = columnas[3].get_text(strip=True).replace("Tipo actuacion:", "").strip()
                    descripcion = columnas[4].get_text(strip=True).replace("Detalle:", "").strip()

                    # Extraer el href del PDF de esta fila (si existe)
                    pdf_href = None
                    enlaces = columnas[0].find_all("a", href=True)
                    for a in enlaces:
                        href = a.get("href")
                        if href and ("viewer.seam" in href or "documentTasaJusticia.seam" in href):
                            pdf_href = href
                            break

                    # Buscar PDF usando múltiples estrategias
                    s3_url = None

                    # Estrategia 1: Buscar por URL exacta (más confiable)
                    if pdf_href:
                        for pdf in pdf_downloads:
                            if pdf.get('original_url', '') == pdf_href:
                                s3_url = pdf['s3_url']
                                print(f"[INFO] PDF encontrado por URL exacta: {tipo} - {fecha_str}")
                                break

                    # Estrategia 2: Buscar por tipo, fecha y descripción (para casos sin href)
                    if not s3_url:
                        for pdf in pdf_downloads:
                            if (pdf.get('tipo', '') == tipo and
                                pdf.get('fecha', '') == fecha_str and
                                pdf.get('descripcion', '') == descripcion):
                                s3_url = pdf['s3_url']
                                print(f"[INFO] PDF encontrado por tipo+fecha+descripción: {tipo} - {fecha_str}")
                                break

                    # Debug info
                    if not s3_url and pdf_href:
                        print(f"[WARN] No PDF encontrado para: {tipo} - {fecha_str} - {descripcion[:50]}")

                    # Convierte la fecha de string a objeto datetime
                    fecha = None
                    if fecha_str:
                        try:
                            fecha = datetime.strptime(fecha_str, "%d/%m/%Y")
                        except ValueError:
                            print(f"[WARN] Fecha inválida en acción: {fecha_str}")

                    # Agrega la actuación procesada a la lista
                    actions.append({
                        "type": tipo,
                        "loadDate": fecha,
                        "description": descripcion,
                        "pdfUrl": s3_url,  # Usar el PDF ya descargado
                        "office": oficina
                    })
                except Exception as e:
                    print(f"[ERROR] Parsing action row: {e}")

    print(f"🔥🔥🔥 [PARSER DEBUG] FINALIZANDO - Total acciones procesadas: {len(actions)} 🔥🔥🔥")
    return actions

def parse_actions_with_pdfs_public(html_pages, pdf_downloads):
    """
    Parsea acciones usando PDFs ya descargados durante el scraping PÚBLICO
    Versión específica para expedientes públicos que corrige el desfase de fechas
    """
    actions = []

    # Crear un mapa de PDFs por tipo, fecha y descripción para búsqueda rápida
    pdf_map = {}
    for pdf in pdf_downloads:
        # Usar tipo, fecha y descripción para crear clave única
        key = f"{pdf['tipo']}_{pdf['fecha']}_{pdf.get('descripcion', '')}"
        pdf_map[key] = pdf['s3_url']
        
        # También crear claves más flexibles para consulta pública
        key_flexible = f"{pdf['tipo']}_{pdf['fecha']}"
        if key_flexible not in pdf_map:
            pdf_map[key_flexible] = pdf['s3_url']

    # Procesa cada página HTML recibida
    for html in html_pages:
        # Convierte el HTML en un objeto BeautifulSoup para facilitar el parsing
        soup = BeautifulSoup(html, "html.parser")
        
        # Busca la tabla que contiene las actuaciones (su ID termina en 'action-table')
        tabla = soup.find("table", {"id": lambda x: x and x.endswith("action-table")})
        if not tabla:
            continue

        # Obtiene todas las filas de la tabla
        filas = tabla.select("tbody > tr")
        print(f"[INFO] Filas encontradas: {len(filas)}")
        
        # Procesa cada fila de actuación
        for fila in filas:
            columnas = fila.find_all("td")
            if len(columnas) >= 6:
                try:
                    # Extrae la información de cada columna
                    oficina = columnas[1].get_text(strip=True).replace("Oficina:", "").strip()
                    fecha_str = columnas[2].get_text(strip=True).replace("Fecha:", "").strip()
                    tipo = columnas[3].get_text(strip=True).replace("Tipo actuacion:", "").strip()
                    descripcion = columnas[4].get_text(strip=True).replace("Detalle:", "").strip()

                    # Extraer el href del PDF de esta fila (si existe)
                    pdf_href = None
                    enlaces = columnas[0].find_all("a", href=True)
                    for a in enlaces:
                        href = a.get("href")
                        if href and ("viewer.seam" in href or "documentTasaJusticia.seam" in href):
                            pdf_href = href
                            break

                    # Buscar PDF usando múltiples estrategias
                    s3_url = None

                    # Estrategia 1: Buscar por URL exacta (más confiable)
                    if pdf_href:
                        for pdf in pdf_downloads:
                            if pdf.get('original_url', '') == pdf_href:
                                s3_url = pdf['s3_url']
                                print(f"[INFO] PDF encontrado por URL exacta: {tipo} - {fecha_str}")
                                break

                    # Estrategia 2: Buscar por tipo, fecha y descripción (para casos sin href)
                    if not s3_url:
                        for pdf in pdf_downloads:
                            if (pdf.get('tipo', '') == tipo and
                                pdf.get('fecha', '') == fecha_str and
                                pdf.get('descripcion', '') == descripcion):
                                s3_url = pdf['s3_url']
                                print(f"[INFO] PDF encontrado por tipo+fecha+descripción: {tipo} - {fecha_str}")
                                break

                    # Debug info
                    if not s3_url and pdf_href:
                        print(f"[WARN] No PDF encontrado para: {tipo} - {fecha_str} - {descripcion[:50]}")

                    # Convierte la fecha de string a objeto datetime - CORRECCIÓN PARA EXPEDIENTES PÚBLICOS
                    fecha = None
                    if fecha_str:
                        try:
                            # Parsear fecha sin agregar días extra
                            fecha = datetime.strptime(fecha_str, "%d/%m/%Y")
                            print(f"[INFO] Fecha parseada para expediente público: {fecha_str} -> {fecha}")
                        except ValueError:
                            print(f"[WARN] Fecha inválida en acción: {fecha_str}")

                    # Agrega la actuación procesada a la lista
                    actions.append({
                        "type": tipo,
                        "loadDate": fecha,
                        "description": descripcion,
                        "pdfUrl": s3_url,  # Usar el PDF ya descargado
                        "office": oficina
                    })
                except Exception as e:
                    print(f"[ERROR] Parsing action row: {e}")

    return actions
def parse_actions_with_pdfs_public_debug(html_pages, pdf_downloads):
    """
    Versión con debug para expedientes públicos - sin agregar días extra
    """
    from bs4 import BeautifulSoup
    from datetime import datetime
    
    actions = []

    # Procesa cada página HTML recibida
    for html in html_pages:
        soup = BeautifulSoup(html, "html.parser")
        tabla = soup.find("table", {"id": lambda x: x and x.endswith("action-table")})
        if not tabla:
            print("[DEBUG] No se encontró tabla de acciones")
            continue

        filas = tabla.select("tbody > tr")
        print(f"[DEBUG] Filas encontradas: {len(filas)}")
        
        # Procesa cada fila de actuación
        for i, fila in enumerate(filas):
            columnas = fila.find_all("td")
            print(f"[DEBUG] Procesando fila {i+1}/{len(filas)}: {len(columnas)} columnas")
            
            if len(columnas) >= 6:
                try:
                    oficina = columnas[1].get_text(strip=True).replace("Oficina:", "").strip()
                    fecha_str = columnas[2].get_text(strip=True).replace("Fecha:", "").strip()
                    tipo = columnas[3].get_text(strip=True).replace("Tipo actuacion:", "").strip()
                    descripcion = columnas[4].get_text(strip=True).replace("Detalle:", "").strip()
                    
                    print(f"[DEBUG] Fila {i+1}: {fecha_str} | {tipo} | {descripcion[:50]}...")

                    # Parsear fecha SIN agregar días
                    fecha = None
                    if fecha_str:
                        try:
                            fecha = datetime.strptime(fecha_str, "%d/%m/%Y")
                            print(f"[DEBUG] Fecha parseada: {fecha_str} -> {fecha}")
                        except ValueError:
                            print(f"[WARN] Fecha inválida: {fecha_str}")

                    actions.append({
                        "type": tipo,
                        "loadDate": fecha,
                        "description": descripcion,
                        "pdfUrl": None,  # Simplificado para debug
                        "office": oficina
                    })
                    
                except Exception as e:
                    print(f"[ERROR] Parsing fila {i+1}: {e}")
            else:
                print(f"[WARN] Fila {i+1} tiene solo {len(columnas)} columnas, se esperaban 6+")

    print(f"[DEBUG] Total acciones parseadas: {len(actions)}")
    return actions
