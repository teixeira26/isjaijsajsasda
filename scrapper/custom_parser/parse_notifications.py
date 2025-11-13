from bs4 import BeautifulSoup
from datetime import datetime
from utils.s3_upload import upload_pdf_to_s3
import requests
import random

BASE_URL = "https://scw.pjn.gov.ar"

def parse_notifications(html_pages):
    notifications = []

    for html in html_pages:
        soup = BeautifulSoup(html, "html.parser")
        
        # Busca la tabla que contiene las notificaciones (similar a actuaciones)
        tabla = soup.find("table", {"id": lambda x: x and ("action-table" in x or "actuaciones" in x)})
        if not tabla:
            continue

        filas = tabla.select("tbody > tr")
        print(f"[INFO] Filas de notificaciones encontradas: {len(filas)}")
        
        for fila in filas:
            columnas = fila.find_all("td")
            if len(columnas) >= 6:
                try:
                    # Extrae la información de cada columna (similar a actuaciones)
                    oficina = columnas[1].get_text(strip=True).replace("Oficina:", "").strip()
                    fecha_str = columnas[2].get_text(strip=True).replace("Fecha:", "").strip()
                    tipo = columnas[3].get_text(strip=True).replace("Tipo actuacion:", "").strip()
                    descripcion = columnas[4].get_text(strip=True).replace("Detalle:", "").strip()
                    
                    # Solo procesa si es una notificación
                    if "notif" not in tipo.lower() and "cedula" not in tipo.lower():
                        continue
                    
                    # Genera un pjnId único para esta notificación
                    pjn_id = str(random.randint(10000000, 99999999))  # 8 dígitos como en el ejemplo
                    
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
                            print(f"[WARN] Fecha inválida en notificación: {fecha_str}")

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

                    # Agrega la notificación procesada a la lista
                    notifications.append({
                        "pjnId": pjn_id,
                        "type": tipo,
                        "date": fecha,
                        "description": descripcion,
                        "pdfUrl": s3_url,
                        "office": oficina,
                        "wasNotified": True,  # Por defecto, asumimos que fue notificada
                        "pdfWasOpened": False  # Por defecto, no fue abierta
                        
                    })
                except Exception as e:
                    print(f"[ERROR] Parsing notification row: {e}")

    return notifications 