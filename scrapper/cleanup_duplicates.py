#!/usr/bin/env python3
"""
Script para limpiar duplicados manteniendo solo los más actuales
Guarda backup de todo lo eliminado para restauración
"""

import os
import json
from pymongo import MongoClient
from bson import ObjectId
from dotenv import load_dotenv
from datetime import datetime

load_dotenv()

def main():
    # Conectar a MongoDB
    mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
    db_name = os.getenv('MONGO_DATABASE_NAME')
    
    client = MongoClient(mongo_uri)
    db = client[db_name]
    
    # Colecciones
    legal_cases = db.legalcases
    pjn_actions = db.pjnactions
    pjn_notes = db.pjnnotes
    pjn_participants = db.pjnparticipants
    
    print("🧹 Iniciando limpieza de duplicados...")
    
    # Crear archivo de backup
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_file = f"backup_duplicados_{timestamp}.json"
    
    backup_data = {
        "timestamp": timestamp,
        "legal_cases": [],
        "pjn_actions": [],
        "pjn_notes": [],
        "pjn_participants": [],
        "summary": {}
    }
    
    # 1. Encontrar duplicados de legalCases
    print("🔍 Buscando duplicados de legalCases...")
    duplicates = find_duplicate_cases(legal_cases)
    
    if not duplicates:
        print("✅ No se encontraron duplicados")
        return
    
    print(f"⚠️ Encontrados {len(duplicates)} grupos de duplicados")
    
    # Confirmar operación
    response = input(f"\n¿Proceder con la limpieza? Se creará backup en {backup_file} (escribe 'CONFIRMAR'): ")
    if response != "CONFIRMAR":
        print("❌ Operación cancelada")
        return
    
    total_deleted = {
        "legal_cases": 0,
        "pjn_actions": 0,
        "pjn_notes": 0,
        "pjn_participants": 0
    }
    
    # 2. Procesar cada grupo de duplicados
    for i, dup in enumerate(duplicates, 1):
        expediente_number = dup["_id"]
        cases = dup["cases"]
        
        print(f"\n📁 {i}/{len(duplicates)}: Procesando {expediente_number} ({len(cases)} duplicados)")
        
        # Determinar el caso más actual
        most_current = determine_most_current_case(cases, db)
        cases_to_delete = [c for c in cases if c["id"] != most_current["id"]]
        
        print(f"  ✅ Manteniendo: {most_current['id']} ({most_current['reason']})")
        print(f"  🗑️ Eliminando: {len(cases_to_delete)} casos duplicados")
        
        # 3. Para cada caso a eliminar
        for case_to_delete in cases_to_delete:
            case_id = case_to_delete["id"]
            
            # Backup del legalCase
            case_doc = legal_cases.find_one({"_id": case_id})
            if case_doc:
                # Convertir ObjectId a string para JSON
                case_doc["_id"] = str(case_doc["_id"])
                backup_data["legal_cases"].append(case_doc)
            
            # Backup y eliminación de datos relacionados
            deleted_counts = cleanup_related_data(case_id, db, backup_data, most_current["id"])
            
            # Actualizar contadores
            for key, count in deleted_counts.items():
                total_deleted[key] += count
            
            # Eliminar el legalCase
            result = legal_cases.delete_one({"_id": case_id})
            if result.deleted_count > 0:
                total_deleted["legal_cases"] += 1
                print(f"    ✅ Eliminado legalCase: {case_id}")
    
    # 4. Guardar backup
    backup_data["summary"] = {
        "total_duplicates_processed": len(duplicates),
        "total_deleted": total_deleted,
        "cleanup_date": datetime.now().isoformat()
    }
    
    with open(backup_file, 'w', encoding='utf-8') as f:
        json.dump(backup_data, f, indent=2, ensure_ascii=False, default=str)
    
    # 5. Resumen final
    print(f"\n🎉 LIMPIEZA COMPLETADA:")
    print(f"   📁 LegalCases eliminados: {total_deleted['legal_cases']}")
    print(f"   ⚡ Acciones eliminadas: {total_deleted['pjn_actions']}")
    print(f"   📝 Notas eliminadas: {total_deleted['pjn_notes']}")
    print(f"   👥 Participantes eliminados: {total_deleted['pjn_participants']}")
    print(f"   💾 Backup guardado en: {backup_file}")
    
    # 6. Enviar email con reporte
    print("\n📧 Enviando reporte por email con Mailchimp...")
    try:
        send_cleanup_report(total_deleted, len(duplicates), backup_file)
        print("✅ Reporte enviado exitosamente a kurosaki.math@gmail.com")
    except Exception as e:
        print(f"❌ Error enviando email: {e}")
    
    client.close()

def find_duplicate_cases(legal_cases):
    """Encuentra casos duplicados por número de expediente"""
    pipeline = [
        {
            "$group": {
                "_id": "$caseType.typeFields.number",
                "cases": {
                    "$push": {
                        "id": "$_id",
                        "createdAt": "$createdAt",
                        "updatedAt": "$updatedAt",
                        "importState": "$importState",
                        "actionsImported": "$caseType.typeFields.actionsImported",
                        "notesImported": "$caseType.typeFields.notesImported",
                        "lastActionsUpdateDate": "$caseType.typeFields.lastActionsUpdateDate"
                    }
                },
                "count": {"$sum": 1}
            }
        },
        {
            "$match": {"count": {"$gt": 1}}
        }
    ]
    
    return list(legal_cases.aggregate(pipeline))

def determine_most_current_case(cases, db):
    """Determina el caso más actual basado en cantidad de datos"""
    
    # Obtener conteos de datos para cada caso
    for case in cases:
        case["data_count"] = get_data_count(case["id"], db)
    
    # Criterio 1: Mayor cantidad de datos
    data_counts = [c["data_count"] for c in cases]
    if len(set(data_counts)) > 1:
        most_complete = max(cases, key=lambda x: x["data_count"])
        most_complete["reason"] = f"Mayor cantidad de datos ({most_complete['data_count']} registros)"
        return most_complete
    
    # Criterio 2: Última actualización de acciones
    cases_with_actions_update = [c for c in cases if c.get("lastActionsUpdateDate")]
    if cases_with_actions_update:
        most_recent_actions = max(cases_with_actions_update, key=lambda x: x["lastActionsUpdateDate"])
        action_dates = [c["lastActionsUpdateDate"] for c in cases_with_actions_update]
        if len(set(action_dates)) > 1:
            most_recent_actions["reason"] = "Última actualización de acciones más reciente"
            return most_recent_actions
    
    # Criterio 3: Fecha de actualización más reciente
    cases_with_updated = [c for c in cases if c.get("updatedAt")]
    if cases_with_updated:
        most_updated = max(cases_with_updated, key=lambda x: x["updatedAt"])
        updated_dates = [c["updatedAt"] for c in cases_with_updated]
        if len(set(updated_dates)) > 1:
            most_updated["reason"] = "Fecha de actualización más reciente"
            return most_updated
    
    # Criterio 4: ID más reciente
    most_recent_id = max(cases, key=lambda x: str(x["id"]))
    most_recent_id["reason"] = "ID más reciente"
    return most_recent_id

def get_data_count(case_id, db):
    """Cuenta datos relacionados a un caso"""
    try:
        actions_count = db.pjnactions.count_documents({"pjnFile": case_id})
        notes_count = db.pjnnotes.count_documents({"pjnFile": case_id})
        participants_count = db.pjnparticipants.count_documents({"pjnFile": case_id})
        return actions_count + notes_count + participants_count
    except:
        return 0

def cleanup_related_data(case_id_to_delete, db, backup_data, keep_case_id):
    """Limpia datos relacionados y hace backup"""
    
    deleted_counts = {
        "pjn_actions": 0,
        "pjn_notes": 0,
        "pjn_participants": 0
    }
    
    # 1. Procesar acciones
    actions = list(db.pjnactions.find({"pjnFile": case_id_to_delete}))
    for action in actions:
        # Verificar si ya existe en el caso que mantenemos
        existing = db.pjnactions.find_one({
            "pjnFile": keep_case_id,
            "loadDate": action.get("loadDate"),
            "description": action.get("description")
        })
        
        if not existing:
            # Migrar al caso que mantenemos
            action["pjnFile"] = keep_case_id
            action["_id"] = str(action["_id"])  # Para JSON
            backup_data["pjn_actions"].append(action)
            
            # Insertar en el caso correcto
            action["_id"] = ObjectId()  # Nuevo ID
            action["pjnFile"] = keep_case_id
            db.pjnactions.insert_one(action)
        else:
            # Es duplicado, solo hacer backup
            action["_id"] = str(action["_id"])
            backup_data["pjn_actions"].append(action)
        
        # Eliminar del caso duplicado
        db.pjnactions.delete_one({"_id": ObjectId(action["_id"]) if isinstance(action["_id"], str) else action["_id"]})
        deleted_counts["pjn_actions"] += 1
    
    # 2. Procesar notas (similar lógica)
    notes = list(db.pjnnotes.find({"pjnFile": case_id_to_delete}))
    for note in notes:
        existing = db.pjnnotes.find_one({
            "pjnFile": keep_case_id,
            "date": note.get("date"),
            "content": note.get("content")
        })
        
        if not existing:
            note["pjnFile"] = keep_case_id
            note["_id"] = str(note["_id"])
            backup_data["pjn_notes"].append(note)
            
            note["_id"] = ObjectId()
            note["pjnFile"] = keep_case_id
            db.pjnnotes.insert_one(note)
        else:
            note["_id"] = str(note["_id"])
            backup_data["pjn_notes"].append(note)
        
        db.pjnnotes.delete_one({"_id": ObjectId(note["_id"]) if isinstance(note["_id"], str) else note["_id"]})
        deleted_counts["pjn_notes"] += 1
    
    # 3. Procesar participantes (similar lógica)
    participants = list(db.pjnparticipants.find({"pjnFile": case_id_to_delete}))
    for participant in participants:
        existing = db.pjnparticipants.find_one({
            "pjnFile": keep_case_id,
            "name": participant.get("name"),
            "type": participant.get("type")
        })
        
        if not existing:
            participant["pjnFile"] = keep_case_id
            participant["_id"] = str(participant["_id"])
            backup_data["pjn_participants"].append(participant)
            
            participant["_id"] = ObjectId()
            participant["pjnFile"] = keep_case_id
            db.pjnparticipants.insert_one(participant)
        else:
            participant["_id"] = str(participant["_id"])
            backup_data["pjn_participants"].append(participant)
        
        db.pjnparticipants.delete_one({"_id": ObjectId(participant["_id"]) if isinstance(participant["_id"], str) else participant["_id"]})
        deleted_counts["pjn_participants"] += 1
    
    return deleted_counts

def send_cleanup_report(total_deleted, duplicates_processed, backup_file):
    """Envía reporte de limpieza por email usando Mailchimp"""
    import requests
    
    # Configuración Mailchimp
    api_key = os.getenv('MAILCHIMP_API_KEY')
    if not api_key:
        raise Exception("MAILCHIMP_API_KEY no configurado en variables de entorno")
    
    # Extraer datacenter de la API key
    datacenter = api_key.split('-')[-1]
    
    # Cuerpo del email HTML
    html_content = f"""
    <html>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c3e50;">🧹 Reporte de Limpieza de Duplicados</h2>
        <p><strong>Fecha:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
        
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #495057;">📊 Resumen de la Operación:</h3>
            <ul style="list-style-type: none; padding: 0;">
                <li style="padding: 5px 0;">📁 <strong>Grupos de duplicados procesados:</strong> {duplicates_processed}</li>
                <li style="padding: 5px 0;">🗑️ <strong>LegalCases eliminados:</strong> {total_deleted['legal_cases']}</li>
                <li style="padding: 5px 0;">⚡ <strong>Acciones migradas/eliminadas:</strong> {total_deleted['pjn_actions']}</li>
                <li style="padding: 5px 0;">📝 <strong>Notas migradas/eliminadas:</strong> {total_deleted['pjn_notes']}</li>
                <li style="padding: 5px 0;">👥 <strong>Participantes migrados/eliminados:</strong> {total_deleted['pjn_participants']}</li>
            </ul>
        </div>
        
        <div style="background-color: #e8f5e8; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #28a745;">💾 Backup:</h3>
            <p>Todos los datos eliminados han sido respaldados en: <code style="background-color: #f1f1f1; padding: 2px 4px; border-radius: 3px;">{backup_file}</code></p>
        </div>
        
        <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #155724;">✅ Estado:</h3>
            <p style="color: #155724; font-weight: bold;">Limpieza completada exitosamente</p>
            <p>La base de datos ahora tiene un único registro por número de expediente, con todos los datos consolidados en el registro más actualizado.</p>
        </div>
        
        <hr style="margin: 30px 0;">
        <p style="color: #6c757d; font-size: 12px;"><em>Este es un reporte automático del sistema de limpieza de duplicados de Ubuntu Law.</em></p>
    </body>
    </html>
    """
    
    # Datos para la API de Mailchimp
    url = f"https://{datacenter}.api.mailchimp.com/3.0/messages/send"
    
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    data = {
        "message": {
            "html": html_content,
            "subject": f"🧹 Reporte de Limpieza de Duplicados - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
            "from_email": "noreply@ubuntulaw.com",
            "from_name": "Ubuntu Law System",
            "to": [
                {
                    "email": "kurosaki.math@gmail.com",
                    "name": "Matheus Oliveira",
                    "type": "to"
                }
            ]
        }
    }
    
    # Enviar email
    response = requests.post(url, json=data, headers=headers)
    
    if response.status_code != 200:
        raise Exception(f"Error enviando email: {response.status_code} - {response.text}")

if __name__ == "__main__":
    main()