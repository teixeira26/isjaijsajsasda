from bs4 import BeautifulSoup
from typing import List, Dict
import re

def parse_experts(pages_html: List[str]) -> List[Dict]:
    """
    Extrae información de peritos de las páginas HTML

    Args:
        pages_html: Lista de páginas HTML con información de peritos

    Returns:
        Lista de diccionarios con información de peritos
    """
    all_experts = []

    for page_html in pages_html:
        soup = BeautifulSoup(page_html, 'html.parser')

        # Buscar la tabla de peritos
        experts_table = soup.find('table', id=re.compile(r'.*peritosTable.*'))

        if experts_table:
            # Encontrar todas las filas del body de la tabla
            tbody = experts_table.find('tbody', class_='rf-dt-b')
            if tbody:
                rows = tbody.find_all('tr', class_='rf-dt-r')

                for row in rows:
                    expert = {}

                    try:
                        cells = row.find_all('td', class_='rf-dt-c')

                        if len(cells) >= 3:
                            # Nombre del perito
                            name_cell = cells[0]
                            name_span = name_cell.find('span', class_='font-strong')
                            if name_span:
                                expert['name'] = name_span.get_text(strip=True)

                            # Profesión
                            profession_cell = cells[1]
                            profession_span = profession_cell.find('span', class_='font-strong')
                            if profession_span:
                                expert['profession'] = profession_span.get_text(strip=True)

                            # I.E.J. (ID)
                            iej_cell = cells[2]
                            iej_span = iej_cell.find('span', class_='font-color-green-validation')
                            if iej_span:
                                expert['iej'] = iej_span.get_text(strip=True)

                            # Solo agregar si tiene información completa
                            if expert.get('name') and expert.get('profession'):
                                all_experts.append(expert)

                    except Exception as e:
                        print(f"Error procesando fila de perito: {e}")
                        continue

    return all_experts