from bs4 import BeautifulSoup
from datetime import datetime

def parse_notes(html_pages):
    notes = []
    seen_notes = set()  # Para detectar duplicados dentro del parsing

    for html in html_pages:
        soup = BeautifulSoup(html, "html.parser")
        tabla = soup.find("table", {"id": lambda x: x and x.endswith("notas-table")})
        if not tabla:
            continue

        filas = tabla.select("tbody > tr")
        for fila in filas:
            columnas = fila.find_all("td")
            if len(columnas) >= 3:
                try:
                    fecha_str = columnas[0].get_text(strip=True)
                    intervener = columnas[1].get_text(strip=True)
                    detail = columnas[2].get_text(strip=True)

                    # Crear una clave única para detectar duplicados
                    note_key = f"{fecha_str}|{intervener}|{detail}"

                    # Si ya vimos esta nota, saltarla
                    if note_key in seen_notes:
                        print(f"[WARN] Nota duplicada detectada en parsing: {fecha_str} - {intervener}")
                        continue

                    seen_notes.add(note_key)

                    # Convertir la fecha al formato requerido
                    fecha = None
                    if fecha_str:
                        try:
                            fecha = datetime.strptime(fecha_str, "%d/%m/%Y")
                        except ValueError:
                            print(f"[WARN] Fecha inválida en nota: {fecha_str}")

                    notes.append({
                        "date": fecha,
                        "intervener": intervener,
                        "detail": detail
                    })
                except Exception as e:
                    print(f"[ERROR] Parsing note row: {e}")

    return notes 