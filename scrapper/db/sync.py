# db/sync.py

import logging
from pymongo import MongoClient
from datetime import datetime
import base64
import os
from dotenv import load_dotenv

# Cargar variables del archivo .env
load_dotenv()

# Configuración de MongoDB desde variables de entorno
MONGO_CONNECTION_STRING = os.getenv("MONGO_CONNECTION_STRING")
MONGO_DATABASE_NAME = os.getenv("MONGO_DATABASE_NAME")  # Valor por defecto
print(f"🔍 [DEBUG] MONGO_CONNECTION_STRING: {MONGO_CONNECTION_STRING}")
print(f"🔍 [DEBUG] MONGO_DATABASE_NAME: {MONGO_DATABASE_NAME}")

if not MONGO_CONNECTION_STRING:
    raise ValueError("MONGO_CONNECTION_STRING no está configurada en las variables de entorno")

client = MongoClient(MONGO_CONNECTION_STRING)
db = client[MONGO_DATABASE_NAME]
# Configurar logs
logging.basicConfig(
    filename="sync.log",
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

collection = db["legalcases"]
actions_collection = db["pjnactions"]
notes_collection = db["pjnnotes"]
participants_collection = db["pjnparticipants"]
notifications_collection = db["pjnnotifications"]
credentials_collection = db["credentials"]

def get_active_pjn_credentials():
    """
    Obtiene las credenciales del PJN según la configuración
    """
    try:
        # Importar configuración
        try:
            from config import INCLUDE_INACTIVE_CREDENTIALS
        except ImportError:
            INCLUDE_INACTIVE_CREDENTIALS = False
            logging.warning("⚠️ config.py no encontrado, usando solo credenciales activas por defecto")
        
        # Construir filtro según configuración
        if INCLUDE_INACTIVE_CREDENTIALS:
            # Incluir todas las credenciales (activas e inactivas)
            filter_query = {
                "credentialType.type": "pjn"
            }
            logging.info("🔧 Configuración: Incluyendo credenciales activas e inactivas")
        else:
            # Solo credenciales activas
            filter_query = {
                "credentialType.type": "pjn",
                "credentialType.typeFields.active": True
            }
            logging.info("🔧 Configuración: Solo credenciales activas")
        
        credentials = list(credentials_collection.find(filter_query))
        
        # Decodifica las contraseñas que están en base64
        for cred in credentials:
            try:
                encoded_password = cred["credentialType"]["typeFields"]["password"]
                decoded_password = base64.b64decode(encoded_password).decode('utf-8')
                cred["credentialType"]["typeFields"]["password"] = decoded_password
            except Exception as e:
                logging.error(f"Error decodificando contraseña para {cred.get('fullName', 'usuario desconocido')}: {e}")
        
        active_count = sum(1 for cred in credentials if cred["credentialType"]["typeFields"].get("active", False))
        inactive_count = len(credentials) - active_count
        
        logging.info(f"Encontradas {len(credentials)} credenciales del PJN ({active_count} activas, {inactive_count} inactivas)")
        return credentials
        
    except Exception as e:
        logging.error(f"Error obteniendo credenciales: {e}")
        return []

def get_legalcases_by_username(username):
    return list(collection.find({"credentials.username": username}))

def build_scraped_expediente_key(scraped):
    try:
        return scraped.get("expediente", "").strip()
    except Exception as e:
        logging.error(f"[build_scraped_expediente_key] Error: {e}")
        return ""

def build_db_expediente_key(case):
    fields = case.get("caseType", {}).get("typeFields", {})
    return f"{fields.get('jurisdiction', '')} {fields.get('number', '')}".strip()

def update_if_changed(scraped_case, db_case):
    fields = db_case["caseType"]["typeFields"]
    updates = {}

    if fields.get("dependence") != scraped_case["dependencia"]:
        updates["caseType.typeFields.dependence"] = scraped_case["dependencia"]

    if fields.get("cover") != scraped_case["caratula"]:
        updates["caseType.typeFields.cover"] = scraped_case["caratula"]

    if fields.get("status") != scraped_case["situacion"]:
        updates["caseType.typeFields.status"] = scraped_case["situacion"]

    scraped_date_str = scraped_case.get("ultima_actuacion", "").strip()
    if scraped_date_str:
        try:
            scraped_date = datetime.strptime(scraped_date_str, "%d/%m/%Y")
            db_date = fields.get("lastAction")
            if not db_date or scraped_date.date() != db_date.date():
                updates["caseType.typeFields.lastAction"] = scraped_date
        except ValueError:
            logging.warning(f"[update_if_changed] Fecha inválida: '{scraped_date_str}'")

    if updates:
        collection.update_one({"_id": db_case["_id"]}, {"$set": updates})
        logging.info(f"[ACTUALIZADO] {build_db_expediente_key(db_case)} - {updates}")
        return True
    else:
        return False

def create_case(scraped_case, username, credential_info=None):
    parts = scraped_case["expediente"].split(" ", 1)
    jurisdiction, number = parts if len(parts) == 2 else ("", scraped_case["expediente"])
    
    # Debug: Mostrar cómo se divide el expediente
    print(f"🔍 [DEBUG] Creando caso: {scraped_case['expediente']}")
    print(f"🔍 [DEBUG] División -> jurisdiction: '{jurisdiction}', number: '{number}'")
    
    # ⭐ NUEVO: Debugging y auto-corrección para el problema del campo 'id' faltante
    print(f"🔍 [DEBUG] create_case called:")
    print(f"    Username: {username}")
    print(f"    Credential info type: {type(credential_info)}")
    print(f"    Credential info: {credential_info}")
    
    # ⭐ AUTO-CORRECCIÓN: Si credential_info es None, buscar en la BD
    if credential_info is None:
        print(f"⚠️ [WARNING] credential_info es None para {username} - buscando en BD...")
        try:
            import os
            from pymongo import MongoClient
            from dotenv import load_dotenv
            
            load_dotenv()
            mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
            db_name = os.getenv('MONGO_DATABASE_NAME')
            
            if mongo_uri and db_name:
                auto_client = MongoClient(mongo_uri)
                auto_db = auto_client[db_name]
                
                credential_doc = auto_db.credentials.find_one({
                    "credentialType.typeFields.username": username
                })
                
                if credential_doc:
                    credential_info = credential_doc
                    print(f"✅ [AUTO-FIX] Credencial encontrada para {username}: {credential_doc['_id']}")
                else:
                    print(f"❌ [ERROR] No se encontró credencial para {username} en la BD")
                
                auto_client.close()
            else:
                print(f"❌ [ERROR] Variables de entorno MongoDB no configuradas")
        except Exception as e:
            print(f"❌ [ERROR] Fallo en auto-corrección: {e}")
    else:
        print("✅ [INFO] credential_info disponible - se agregará campo 'id'")
    
    try:
        last_action = None
        scraped_date_str = scraped_case.get("ultima_actuacion", "").strip()
        if scraped_date_str:
            try:
                last_action = datetime.strptime(scraped_date_str, "%d/%m/%Y")
            except ValueError:
                logging.warning(f"[create_case] Fecha inválida para nuevo expediente: '{scraped_date_str}'")

        type_fields = {
            "jurisdiction": jurisdiction,
            "number": number,
            "cover": scraped_case["caratula"],
            "dependence": scraped_case["dependencia"],
            "status": scraped_case["situacion"],
            "notesImported": False,
            "actionsImported": False
        }
        if last_action:
            type_fields["lastAction"] = last_action

        # Construir la estructura de credenciales con la información completa
        credential_data = {
            "username": username,
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
            "isPublic": False,
            "isMarkedAsFavorite": False
        }
        
        # Agregar id y fullName si están disponibles
        if credential_info:
            if "_id" in credential_info:
                credential_data["id"] = credential_info["_id"]
                print(f"✅ [SUCCESS] Campo 'id' agregado: {credential_info['_id']}")
            if "fullName" in credential_info:
                credential_data["fullName"] = credential_info["fullName"]
                print(f"✅ [SUCCESS] Campo 'fullName' agregado: {credential_info['fullName']}")
        else:
            print(f"❌ [CRITICAL] credential_info sigue siendo None - caso se creará SIN campo 'id'")
            print(f"⚠️ [WARNING] Este caso puede no visualizarse correctamente en el frontend")

        case = {
            "caseType": {
                "type": "pjnFile",
                "typeFields": type_fields
            },
            "credentials": [credential_data],
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
            "importState": "imported",
            "isImported": True,
            "isArchived": False
        }
        result = collection.insert_one(case)
        
        # ⭐ LOGGING MEJORADO
        if "id" in credential_data:
            logging.info(f"[NUEVO ✅] Insertado {scraped_case['expediente']} con ID {result.inserted_id} - CON campo 'id' en credenciales")
        else:
            logging.warning(f"[NUEVO ⚠️] Insertado {scraped_case['expediente']} con ID {result.inserted_id} - SIN campo 'id' en credenciales")
            
    except Exception as e:
        logging.error(f"[ERROR] Insertando nuevo expediente {scraped_case['expediente']}: {str(e)}")

def sync_cases(username, scraped_expedientes, credential_info=None):
    db_cases = list(collection.find({"credentials.username": username}))
    db_keys = {build_db_expediente_key(case): case for case in db_cases}

    updated = 0
    inserted = 0
    ignored = 0

    for scraped in scraped_expedientes:
        key = build_scraped_expediente_key(scraped)
        if key in db_keys:
            changed = update_if_changed(scraped, db_keys[key])
            if changed:
                updated += 1
            else:
                ignored += 1
        else:
            create_case(scraped, username, credential_info)
            inserted += 1

    logging.info("\n--- RESUMEN DE SINCRONIZACIÓN ---")
    logging.info(f"✔️ Actualizados: {updated}")
    logging.info(f"➕ Insertados nuevos: {inserted}")
    logging.info(f"⏭️ Ignorados (sin cambios): {ignored}")
    print("\n--- RESUMEN DE SINCRONIZACIÓN ---")
    print(f"✔️ Actualizados: {updated}")
    print(f"➕ Insertados nuevos: {inserted}")
    print(f"⏭️ Ignorados (sin cambios): {ignored}")

def sync_actions(pjn_file_id, parsed_actions):
    existing_actions = list(actions_collection.find({"pjnFile": pjn_file_id}))
    existing_signatures = {
        (a.get("type"), a.get("description"), a.get("loadDate")) for a in existing_actions
    }

    inserted = 0
    for i, act in enumerate(parsed_actions):
        try:
            signature = (
                act.get("type"),
                act.get("description"),
                act.get("loadDate")
            )
            if signature not in existing_signatures:
                doc = {
                    **act,
                    "pjnFile": pjn_file_id,
                    "orderId": len(existing_actions) + inserted + 1,
                    "wasNotified": True,
                    "comments": [],
                    "createdAt": datetime.utcnow(),
                    "updatedAt": datetime.utcnow()
                }
                actions_collection.insert_one(doc)
                logging.info(f"[NUEVA ACCIÓN] {signature}")
                inserted += 1
        except Exception as e:
            logging.error(f"[ERROR] Insertando acción: {str(e)}")

    logging.info(f"✔️ Acciones insertadas: {inserted}")

def sync_notes(pjn_file_id, notes):
    """
    Si una nota ya existe (misma fecha, interviniente y detalle), la mantiene.
    Si una nota ha cambiado, la actualiza.
    Si es una nota nueva, la agrega.
    """
    try:
        # Obtener las notas existentes para este expediente
        existing_notes = list(notes_collection.find({"pjnFile": pjn_file_id}))
        
        updated = 0
        inserted = 0
        ignored = 0
        
        for note in notes:
            # Convertir la fecha a string para comparación
            note_date_str = note["date"].strftime("%Y-%m-%d") if isinstance(note["date"], datetime) else str(note["date"])
            
            # Buscar si existe una nota con la misma fecha, interviniente y detalle
            existing_note = next(
                (n for n in existing_notes if 
                 (n.get("date").strftime("%Y-%m-%d") if isinstance(n.get("date"), datetime) else str(n.get("date"))) == note_date_str and 
                 n.get("intervener") == note["intervener"] and 
                 n.get("detail") == note["detail"]),
                None
            )
            
            if existing_note:
                # La nota ya existe y es igual, no hacemos nada
                ignored += 1
                continue
            
            # Buscar si existe una nota con la misma fecha e interviniente pero diferente detalle
            existing_note = next(
                (n for n in existing_notes if 
                 (n.get("date").strftime("%Y-%m-%d") if isinstance(n.get("date"), datetime) else str(n.get("date"))) == note_date_str and 
                 n.get("intervener") == note["intervener"]),
                None
            )
            
            if existing_note:
                # La nota existe pero ha cambiado, la actualizamos
                notes_collection.update_one(
                    {"_id": existing_note["_id"]},
                    {
                        "$set": {
                            "detail": note["detail"],
                            "updatedAt": datetime.utcnow()
                        }
                    }
                )
                updated += 1
                logging.info(f"[ACTUALIZADA] Nota del {note_date_str} para {note['intervener']}")
            else:
                # Es una nota nueva, la insertamos
                note["pjnFile"] = pjn_file_id
                note["createdAt"] = datetime.utcnow()
                note["updatedAt"] = datetime.utcnow()
                notes_collection.insert_one(note)
                inserted += 1
                logging.info(f"[NUEVA] Nota del {note_date_str} para {note['intervener']}")
        
        logging.info("\n--- RESUMEN DE SINCRONIZACIÓN DE NOTAS ---")
        logging.info(f"✔️ Actualizadas: {updated}")
        logging.info(f"➕ Insertadas nuevas: {inserted}")
        logging.info(f"⏭️ Ignoradas (sin cambios): {ignored}")
        print("\n--- RESUMEN DE SINCRONIZACIÓN DE NOTAS ---")
        print(f"✔️ Actualizadas: {updated}")
        print(f"➕ Insertadas nuevas: {inserted}")
        print(f"⏭️ Ignoradas (sin cambios): {ignored}")
                
    except Exception as e:
        logging.error(f"[ERROR] Sincronizando notas: {e}")
        print(f"[ERROR] Sincronizando notas: {e}")

def sync_participants(pjn_file_id, participants):
    """
    Synchronizes participants for a given PJN file.
    Similar to notes sync, it will:
    - Keep existing participants that match
    - Update changed participants
    - Add new participants
    """
    try:
        # Get existing participants for this file
        existing_participants = list(participants_collection.find({"pjnFile": pjn_file_id}))
        
        updated = 0
        inserted = 0
        ignored = 0
        
        # First, process main participants (those without parentRow)
        main_participants_map = {}  # To store mapping between parsed and DB participants
        
        for participant in participants:
            if "parentRow" not in participant:
                # This is a main participant
                # Look for existing participant with same type and name
                existing = next(
                    (p for p in existing_participants 
                     if p.get("type") == participant["type"] and 
                     p.get("name") == participant["name"] and
                     "parentRow" not in p),
                    None
                )
                
                if existing:
                    # Store the mapping
                    main_participants_map[id(participant)] = existing["_id"]
                    # Check if anything needs updating
                    updates = {}
                    
                    if existing.get("emails", []) != participant.get("emails", []):
                        updates["emails"] = participant.get("emails", [])
                    if existing.get("contacts", []) != participant.get("contacts", []):
                        updates["contacts"] = participant.get("contacts", [])
                        
                    if updates:
                        updates["updatedAt"] = datetime.utcnow()
                        participants_collection.update_one(
                            {"_id": existing["_id"]},
                            {"$set": updates}
                        )
                        updated += 1
                        logging.info(f"[ACTUALIZADO] Participante principal {participant['name']}")
                    else:
                        ignored += 1
                else:
                    # Insert new main participant
                    doc = {
                        **participant,
                        "pjnFile": pjn_file_id,
                        "createdAt": datetime.utcnow(),
                        "updatedAt": datetime.utcnow()
                    }
                    result = participants_collection.insert_one(doc)
                    main_participants_map[id(participant)] = result.inserted_id
                    inserted += 1
                    logging.info(f"[NUEVO] Participante principal {participant['name']}")
        
        # Now process associated participants (those with parentRow)
        for participant in participants:
            if "parentRow" in participant:
                # Get the DB ID of the parent participant
                parent_id = main_participants_map.get(id(participant["parentRow"]))
                if not parent_id:
                    logging.error(f"[ERROR] No se encontró el participante principal para {participant['name']}")
                    continue
                
                # Look for existing associated participant
                existing = next(
                    (p for p in existing_participants 
                     if p.get("type") == participant["type"] and 
                     p.get("name") == participant["name"] and
                     p.get("parentRow") == parent_id),
                    None
                )
                
                if existing:
                    # Check if anything needs updating
                    updates = {}
                    
                    if existing.get("emails", []) != participant.get("emails", []):
                        updates["emails"] = participant.get("emails", [])
                    if existing.get("contacts", []) != participant.get("contacts", []):
                        updates["contacts"] = participant.get("contacts", [])
                        
                    if updates:
                        updates["updatedAt"] = datetime.utcnow()
                        participants_collection.update_one(
                            {"_id": existing["_id"]},
                            {"$set": updates}
                        )
                        updated += 1
                        logging.info(f"[ACTUALIZADO] Participante asociado {participant['name']}")
                    else:
                        ignored += 1
                else:
                    # Insert new associated participant
                    doc = {
                        **participant,
                        "parentRow": parent_id,  # Replace the dict with the ObjectId
                        "pjnFile": pjn_file_id,
                        "createdAt": datetime.utcnow(),
                        "updatedAt": datetime.utcnow()
                    }
                    participants_collection.insert_one(doc)
                    inserted += 1
                    logging.info(f"[NUEVO] Participante asociado {participant['name']}")
        
        logging.info("\n--- RESUMEN DE SINCRONIZACIÓN DE PARTICIPANTES ---")
        logging.info(f"✔️ Actualizados: {updated}")
        logging.info(f"➕ Insertados nuevos: {inserted}")
        logging.info(f"⏭️ Ignorados (sin cambios): {ignored}")
        print("\n--- RESUMEN DE SINCRONIZACIÓN DE PARTICIPANTES ---")
        print(f"✔️ Actualizados: {updated}")
        print(f"➕ Insertados nuevos: {inserted}")
        print(f"⏭️ Ignorados (sin cambios): {ignored}")
                
    except Exception as e:
        logging.error(f"[ERROR] Sincronizando participantes: {e}")
        print(f"[ERROR] Sincronizando participantes: {e}")

def sync_notifications(pjn_file_id, notifications, pjn_file_info):
    """
    Synchronizes notifications for a given PJN file.
    Creates notifications in the pjnnotifications collection.
    """
    try:
        # Get existing notifications for this file
        existing_notifications = list(notifications_collection.find({"pjnFile.jurisdiction": pjn_file_info["jurisdiction"], "pjnFile.number": pjn_file_info["number"]}))
        
        updated = 0
        inserted = 0
        ignored = 0
        
        for notification in notifications:
            # Look for existing notification with same date and type
            existing = next(
                (n for n in existing_notifications if 
                 n.get("date") == notification["date"] and 
                 n.get("type") == notification["type"]),
                None
            )
            
            if existing:
                # Check if anything needs updating
                updates = {}
                
                if existing.get("description") != notification.get("description"):
                    updates["description"] = notification.get("description")
                if existing.get("office") != notification.get("office"):
                    updates["office"] = notification.get("office")
                if existing.get("pdfUrl") != notification.get("pdfUrl"):
                    updates["pdfUrl"] = notification.get("pdfUrl")
                    
                if updates:
                    updates["updatedAt"] = datetime.utcnow()
                    notifications_collection.update_one(
                        {"_id": existing["_id"]},
                        {"$set": updates}
                    )
                    updated += 1
                    logging.info(f"[ACTUALIZADA] Notificación del {notification['date']} tipo {notification['type']}")
                else:
                    ignored += 1
            else:
                # Insert new notification (pjnId comes from the parser)
                doc = {
                    "pjnId": notification["pjnId"],
                    "date": notification["date"],
                    "type": notification["type"],
                    "description": notification["description"],
                    "office": notification["office"],
                    "pdfUrl": notification["pdfUrl"],
                    "wasNotified": notification["wasNotified"],
                    "pdfWasOpened": notification["pdfWasOpened"],
                    "pjnFile": {
                        "jurisdiction": pjn_file_info["jurisdiction"],
                        "number": pjn_file_info["number"],
                        "cover": pjn_file_info["cover"]
                    },
                    "credentials": [pjn_file_id],  # Reference to the legal case
                    "createdAt": datetime.utcnow(),
                    "updatedAt": datetime.utcnow(),
                    "__v": 0  # Version field for MongoDB compatibility
                }
                notifications_collection.insert_one(doc)
                inserted += 1
                logging.info(f"[NUEVA] Notificación del {notification['date']} tipo {notification['type']} con pjnId {notification['pjnId']}")
        
        logging.info("\n--- RESUMEN DE SINCRONIZACIÓN DE NOTIFICACIONES ---")
        logging.info(f"✔️ Actualizadas: {updated}")
        logging.info(f"➕ Insertadas nuevas: {inserted}")
        logging.info(f"⏭️ Ignoradas (sin cambios): {ignored}")
        print("\n--- RESUMEN DE SINCRONIZACIÓN DE NOTIFICACIONES ---")
        print(f"✔️ Actualizadas: {updated}")
        print(f"➕ Insertadas nuevas: {inserted}")
        print(f"⏭️ Ignoradas (sin cambios): {ignored}")
                
    except Exception as e:
        logging.error(f"[ERROR] Sincronizando notificaciones: {e}")
        print(f"[ERROR] Sincronizando notificaciones: {e}")

def get_last_note(pjn_file_id):
    """
    Obtiene la última nota de un expediente
    """
    try:
        last_note = notes_collection.find_one(
            {"pjnFile": pjn_file_id},
            sort=[("date", -1)]  # Ordena por fecha descendente
        )
        return last_note
    except Exception as e:
        logging.error(f"Error obteniendo última nota: {e}")
        return None

def get_last_action(pjn_file_id):
    """
    Obtiene la última actuación de un expediente
    """
    try:
        last_action = actions_collection.find_one(
            {"pjnFile": pjn_file_id},
            sort=[("loadDate", -1)]  # Ordena por fecha descendente
        )
        return last_action
    except Exception as e:
        logging.error(f"Error obteniendo última actuación: {e}")
        return None
