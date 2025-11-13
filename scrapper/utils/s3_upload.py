import boto3
import uuid
import os
import time
import hashlib
import base64
from dotenv import load_dotenv

# Cargar variables del archivo .env (solo necesario en local/dev)
load_dotenv()

def generate_action_id(tipo, fecha_str, descripcion=""):
    """
    Genera un ID único y determinista para la acción basado en sus datos
    """
    # Combinar datos únicos de la acción - SIN USAR FECHA CON BARRAS
    # Convertir fecha de DD/MM/YYYY a DDMMYYYY para evitar barras
    fecha_clean = fecha_str.replace('/', '') if fecha_str else ""
    unique_data = f"{tipo}_{fecha_clean}_{descripcion}"
    # Generar hash MD5 del string (8 primeros caracteres para mantenerlo corto)
    return hashlib.md5(unique_data.encode('utf-8')).hexdigest()[:8]

def upload_pdf_to_s3(content, tipo_or_filename, fecha_str=None, bucket=None, custom_filename=False, descripcion="", make_public=True):
    """
    Sube un PDF a S3 con metadatos correctos para que el navegador lo renderice.
    Devuelve la URL pública (o de CloudFront si configuraste S3_BUCKET_URL).
    """
    # 1) Validaciones básicas
    if not isinstance(content, (bytes, bytearray)):
        print("❌ upload_pdf_to_s3: content no es bytes/bytearray")
        return None
    if not content.startswith(b"%PDF-"):
        preview = content[:120]
        print(f"❌ upload_pdf_to_s3: el contenido no comienza con %PDF- (preview={preview!r})")
        return None

    print("🔧 DEBUG upload_pdf_to_s3 - Formato NUEVO ejecutándose")
    print(f"   tipo_or_filename: {tipo_or_filename}")
    print(f"   fecha_str: {fecha_str}")
    print(f"   custom_filename: {custom_filename}")
    print(f"   descripcion: {descripcion}")
    s3 = boto3.client(
        "s3",
        aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
        aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
        region_name=os.getenv("AWS_REGION")
    )

    bucket = bucket or os.getenv("AWS_BUCKET_NAME")

    # 2) Nombre de archivo
    if custom_filename:
        filename = tipo_or_filename
    else:
        action_id = generate_action_id(tipo_or_filename, fecha_str, descripcion)
        timestamp = int(time.time() * 1000)
        filename = f"{action_id}-{timestamp}.pdf"

    # Asegurar extensión .pdf
    if not filename.lower().endswith(".pdf"):
        filename = f"{filename}.pdf"

    key = f"{filename}"

    # 3) ExtraArgs/headers: ContentType + ContentDisposition (+ opcionales)
    extra_args = {
        "ContentType": "application/pdf",
        # inline -> el navegador intenta renderizar; attachment -> fuerza descarga
        "ContentDisposition": f'inline; filename="{os.path.basename(filename)}"',
        # Evitar cache agresivo del browser si no querés versiones viejas
        "CacheControl": "private, max-age=0, no-transform",
    }

    # (Opcional) acceso público si tu bucket no tiene policy pública
    if (os.getenv("AWS_PUBLIC_READ", "false").lower() in ("1", "true", "yes")):
        extra_args["ACL"] = "public-read"

    # (Opcional) cifrado si tu bucket lo exige
    sse = os.getenv("AWS_SSE", "").lower()           # "aes256" o "aws:kms"
    kms_key = os.getenv("AWS_KMS_KEY_ID", "")
    if sse:
        extra_args["ServerSideEncryption"] = "AES256" if sse == "aes256" else "aws:kms"
    if kms_key:
        extra_args["SSEKMSKeyId"] = kms_key

    # (Opcional) checksum de integridad
    content_md5 = base64.b64encode(hashlib.md5(content).digest()).decode("utf-8")

    # 4) Subida
    try:
        s3.put_object(
            Bucket=bucket,
            Key=key,
            Body=content,
            ContentMD5=content_md5,
            **extra_args
        )
    except Exception as e:
        print(f"❌ upload_pdf_to_s3: error al subir a S3 -> {e}")
        return None

    # 5) URL pública (puede ser CloudFront u origin S3)
    base_url = os.getenv("S3_BUCKET_URL", f"https://{bucket}.s3.amazonaws.com").rstrip("/")
    url = f"{base_url}/{key}"

    print(f"🔧 DEBUG: URL final: {url}")
    return url