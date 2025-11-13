from bs4 import BeautifulSoup

def parse_expedientes(html):
    soup = BeautifulSoup(html, "html.parser")
    
    # Busca la tabla principal que contiene los expedientes (su ID termina en 'dataTable')
    tabla = soup.find("table", {"id": lambda x: x and x.endswith("dataTable")})
    expedientes = []

    if tabla:
        # Obtiene todas las filas de la tabla
        filas = tabla.select("tbody > tr")
        
        # Procesa cada fila de expediente
        for fila in filas:
            columnas = fila.find_all("td")
            if len(columnas) >= 5:
                # Extrae la información de cada columna y la agrega al diccionario
                expedientes.append({
                    "expediente": columnas[0].get_text(strip=True),
                    "dependencia": columnas[1].get_text(strip=True),
                    "caratula": columnas[2].get_text(strip=True),
                    "situacion": columnas[3].get_text(strip=True),
                    "ultima_actuacion": columnas[4].get_text(strip=True),
                })

    return expedientes


def build_expediente_key(scraped_case):
    return scraped_case.get("expediente", "").strip()
