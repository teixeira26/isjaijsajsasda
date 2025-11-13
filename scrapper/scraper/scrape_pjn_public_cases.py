import os
import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
import requests
import argparse
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from utils.captcha_solver import solve_recaptcha_v2

# Cargar variables de entorno
load_dotenv()

# Constantes
SEARCH_URL = "https://scw.pjn.gov.ar/scw/home.seam"
GOOGLE_SITE_KEY = os.getenv("GOOGLE_RECAPTCHA_SITE_KEY")  # Site key real del PJN

def main(number, year, jurisdiction):
    try:
        session = requests.Session()

        # Paso 1: Obtener página y ViewState
        print("🌐 Obteniendo página inicial...")
        res = session.get(SEARCH_URL)
        soup = BeautifulSoup(res.text, "html.parser")
        view_state = soup.select_one("input[name='javax.faces.ViewState']")["value"]
        print(f"✅ ViewState obtenido: {view_state[:50]}...")

        # Paso 2: Resolver CAPTCHA usando 2Captcha
        print("🔐 Resolviendo CAPTCHA con 2Captcha...")
        captcha_response = solve_recaptcha_v2(GOOGLE_SITE_KEY, SEARCH_URL)
        print(f"✅ CAPTCHA resuelto: {captcha_response[:50]}...")

        # Paso 3: Preparar y enviar el formulario
        print(f"🔍 Buscando expediente: {jurisdiction} {number}/{year}")
        data = {
            "formPublica": "formPublica",
            "formPublica:expedienteTab-value": "porExpediente",
            "formPublica:camaraNumAni": jurisdiction,
            "formPublica:numero": number,
            "formPublica:anio": year,
            "g-recaptcha-response": captcha_response,
            "javax.faces.ViewState": view_state,
            "formPublica:buscarPorNumeroButton": "formPublica:buscarPorNumeroButton",
            "conversationPropagation": "join"
        }

        post_res = session.post(SEARCH_URL, data=data)
        
        # Verificar si se encontró el expediente
        if "No se han encontrado expedientes" in post_res.text:
            print("❌ No se encontraron expedientes")
            print(f"   Número: {number}")
            print(f"   Año: {year}")
            print(f"   Jurisdicción: {jurisdiction}")
            return

        # Paso 4: Parsear el contenido
        print("✅ Expediente encontrado, parseando contenido...")
        soup = BeautifulSoup(post_res.text, "html.parser")
        
        # Extraer información básica del expediente
        expediente_data = soup.get_text()

        # Intentar extraer información más estructurada
        expediente_info = {}
        
        # Buscar tablas o elementos específicos con información del expediente
        tables = soup.find_all('table')
        for table in tables:
            rows = table.find_all('tr')
            for row in rows:
                cells = row.find_all(['td', 'th'])
                if len(cells) >= 2:
                    key = cells[0].get_text(strip=True)
                    value = cells[1].get_text(strip=True)
                    if key and value:
                        expediente_info[key] = value

        # Mostrar resultados
        print("🎉 Búsqueda completada exitosamente!")
        print("=" * 60)
        print(f"📄 EXPEDIENTE: {jurisdiction} {number}/{year}")
        print("=" * 60)
        
        if expediente_info:
            print(f"📊 Información estructurada encontrada ({len(expediente_info)} campos):")
            for key, value in expediente_info.items():
                print(f"   • {key}: {value}")
        else:
            print("📝 Información en texto plano:")
            # Mostrar solo las primeras líneas relevantes del texto
            lines = expediente_data.split('\n')
            relevant_lines = [line.strip() for line in lines if line.strip() and len(line.strip()) > 10][:20]
            for line in relevant_lines:
                print(f"   {line}")
        
        print("=" * 60)
        print("✅ Consulta pública completada")

    except Exception as e:
        print(f"❌ Error durante la búsqueda: {e}")
        raise

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Consulta pública de expediente del PJN")
    parser.add_argument("--number", required=True, help="Número del expediente")
    parser.add_argument("--year", required=True, help="Año del expediente")
    parser.add_argument("--jurisdiction", required=True, help="Jurisdicción (1, 2, etc.)")
    
    args = parser.parse_args()
    main(args.number, args.year, args.jurisdiction)
