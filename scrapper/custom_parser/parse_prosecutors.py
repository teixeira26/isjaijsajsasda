from bs4 import BeautifulSoup
from typing import List, Dict
import re

def parse_prosecutors(pages_html: List[str]) -> List[Dict]:
    """
    Extrae información de fiscales de las páginas HTML

    Args:
        pages_html: Lista de páginas HTML con información de fiscales

    Returns:
        Lista de diccionarios con información de fiscales
    """
    all_prosecutors = []

    for page_html in pages_html:
        soup = BeautifulSoup(page_html, 'html.parser')

        # Buscar la tabla de fiscales
        prosecutors_table = soup.find('table', id=re.compile(r'.*fiscalesTable.*'))

        if prosecutors_table:
            # Encontrar todas las filas del body de la tabla
            tbody = prosecutors_table.find('tbody', class_='rf-dt-b')
            if tbody:
                rows = tbody.find_all('tr', class_='rf-dt-r')

                for row in rows:
                    prosecutor = {}

                    try:
                        cells = row.find_all('td', class_='rf-dt-c')

                        if len(cells) >= 3:
                            # Fiscalía
                            fiscalia_cell = cells[0]
                            fiscalia_span = fiscalia_cell.find('span', class_='font-strong')
                            if fiscalia_span:
                                prosecutor['fiscalia'] = fiscalia_span.get_text(strip=True)

                            # Nombre del fiscal
                            name_cell = cells[1]
                            name_span = name_cell.find('span', class_='font-strong')
                            if name_span:
                                prosecutor['name'] = name_span.get_text(strip=True)

                            # I.E.J. (ID)
                            iej_cell = cells[2]
                            iej_span = iej_cell.find('span', class_='font-color-green-validation')
                            if iej_span:
                                prosecutor['iej'] = iej_span.get_text(strip=True)

                            # Solo agregar si tiene información completa
                            if prosecutor.get('fiscalia') and prosecutor.get('name'):
                                all_prosecutors.append(prosecutor)

                    except Exception as e:
                        print(f"Error procesando fila de fiscal: {e}")
                        continue

    return all_prosecutors