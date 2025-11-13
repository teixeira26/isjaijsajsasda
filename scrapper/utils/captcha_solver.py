import os
import requests
import time

from dotenv import load_dotenv

load_dotenv()

TWO_CAPTCHA_API_KEY = os.getenv("TWO_CAPTCHA_API_KEY")

def solve_recaptcha_v2(googlekey, pageurl, max_retries=30, delay=3):
    """
    Resuelve un captcha de Google reCAPTCHA v2 usando 2Captcha.
    """
    if not TWO_CAPTCHA_API_KEY:
        raise ValueError("TWO_CAPTCHA_API_KEY no está definido en el .env")

    # Paso 1: Enviar solicitud a 2Captcha
    print("🔐 Enviando captcha a 2Captcha...")
    response = requests.post("http://2captcha.com/in.php", data={
        'key': TWO_CAPTCHA_API_KEY,
        'method': 'userrecaptcha',
        'googlekey': googlekey,
        'pageurl': pageurl,
        'json': 1
    }).json()

    if response.get("status") != 1:
        raise Exception(f"❌ Error al enviar captcha: {response.get('request')}")

    captcha_id = response.get("request")
    print(f"🕒 Esperando resolución del captcha (ID: {captcha_id})...")

    # Paso 2: Polling para obtener la respuesta
    for attempt in range(max_retries):
        time.sleep(delay)
        result = requests.get("http://2captcha.com/res.php", params={
            'key': TWO_CAPTCHA_API_KEY,
            'action': 'get',
            'id': captcha_id,
            'json': 1
        }).json()

        if result.get("status") == 1:
            print("✅ Captcha resuelto")
            return result.get("request")
        elif result.get("request") != "CAPCHA_NOT_READY":
            raise Exception(f"❌ Error al obtener captcha: {result.get('request')}")

        print(f"⏳ Intento {attempt + 1}: CAPTCHA no listo aún...")

    raise TimeoutError("⏰ Se agotó el tiempo de espera para resolver el captcha.")

def solve_image_captcha(image_base64, max_retries=20, delay=5, validate_numeric=True, expected_length=4):
    """
    Resuelve un captcha de imagen usando 2Captcha.
    image_base64: imagen en formato base64
    validate_numeric: si True, valida que la respuesta contenga solo dígitos
    expected_length: longitud esperada de la respuesta (default 4 para PJN)
    """
    if not TWO_CAPTCHA_API_KEY:
        raise ValueError("TWO_CAPTCHA_API_KEY no está definido en el .env")

    # Paso 1: Enviar imagen a 2Captcha con instrucciones específicas
    print("🔐 Enviando imagen captcha a 2Captcha...")
    request_data = {
        'key': TWO_CAPTCHA_API_KEY,
        'method': 'base64',
        'body': image_base64,
        'json': 1
    }

    # Agregar instrucciones para solo números si está habilitado
    if validate_numeric:
        request_data['numeric'] = 1  # Solo números
        request_data['min_len'] = expected_length
        request_data['max_len'] = expected_length
        print(f"🔢 Solicitando captcha numérico de exactamente {expected_length} dígitos")

    response = requests.post("http://2captcha.com/in.php", data=request_data).json()

    if response.get("status") != 1:
        raise Exception(f"❌ Error al enviar captcha: {response.get('request')}")

    captcha_id = response.get("request")
    print(f"🕒 Esperando resolución del captcha de imagen (ID: {captcha_id})...")

    # Paso 2: Polling para obtener la respuesta con validación
    for attempt in range(max_retries):
        time.sleep(delay)
        result = requests.get("http://2captcha.com/res.php", params={
            'key': TWO_CAPTCHA_API_KEY,
            'action': 'get',
            'id': captcha_id,
            'json': 1
        }).json()

        if result.get("status") == 1:
            solution = result.get("request")

            # Validar que la solución cumpla con los requisitos
            if validate_numeric:
                # Verificar que sea solo números
                if not solution.isdigit():
                    print(f"⚠️ Captcha resuelto contiene caracteres no numéricos: '{solution}' - Reportando como incorrecto")
                    # Reportar como malo a 2captcha
                    requests.get("http://2captcha.com/res.php", params={
                        'key': TWO_CAPTCHA_API_KEY,
                        'action': 'reportbad',
                        'id': captcha_id
                    })
                    raise ValueError(f"Captcha inválido: contiene caracteres no numéricos ('{solution}')")

                # Verificar longitud exacta
                if len(solution) != expected_length:
                    print(f"⚠️ Captcha resuelto tiene longitud incorrecta: {len(solution)} caracteres (esperados: {expected_length}) - '{solution}' - Reportando como incorrecto")
                    # Reportar como malo a 2captcha
                    requests.get("http://2captcha.com/res.php", params={
                        'key': TWO_CAPTCHA_API_KEY,
                        'action': 'reportbad',
                        'id': captcha_id
                    })
                    raise ValueError(f"Captcha inválido: longitud incorrecta ({len(solution)} dígitos, esperados {expected_length})")

            print(f"✅ Captcha de imagen resuelto y validado: {solution}")
            return solution
        elif result.get("request") != "CAPCHA_NOT_READY":
            raise Exception(f"❌ Error al obtener captcha: {result.get('request')}")

        print(f"⏳ Intento {attempt + 1}: CAPTCHA no listo aún...")

    raise TimeoutError("⏰ Se agotó el tiempo de espera para resolver el captcha de imagen.")
