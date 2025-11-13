#!/usr/bin/env python3
"""
Script para detectar expedientes duplicados y guardarlos en archivo de texto
"""

import os
from pymongo import MongoClient
from dotenv import load_dotenv
from datetime import datetime

load_dotenv()

def determine_most_current_case(cases):
    """Determina cuál es el caso más actual usando múltiples criterios"""
    
    # Obtener conteos de datos para cada caso
    for case in cases:
        case["data_count"] = get_data_count(case["id"])
    
    # Criterio 1: CANTIDAD DE DATOS (más importante)
    data_counts = [c["data_count"] for c in cases]
    if len(set(data_counts)) > 1:  # Diferentes cantidades de datos
        most_complete = max(cases, key=lambda x: x["data_count"])
        most_complete["reason"] = f"Mayor cantidad de datos ({most_complete['data_count']} registros)"
        return most_complete
    
    # Criterio 2: Fecha de última actualización de acciones
    cases_with_actions_update = [c for c in cases if c.get("lastActionsUpdateDate")]
    if cases_with_actions_update:
        most_recent_actions = max(cases_with_actions_update, key=lambda x: x["lastActionsUpdateDate"])
        action_dates = [c["lastActionsUpdateDate"] for c in cases_with_actions_update]
        if len(set(action_dates)) > 1:
            most_recent_actions["reason"] = "Última actualización de acciones más reciente"
            return most_recent_actions
    
    # Criterio 3: Datos importados (acciones y notas)
    imported_priority = lambda x: (x.get("actionsImported", False), x.get("notesImported", False))
    most_imported = max(cases, key=imported_priority)
    import_states = [imported_priority(c) for c in cases]
    if len(set(import_states)) > 1:
        most_imported["reason"] = "Más datos importados (acciones/notas)"
        return most_imported
    
    # Criterio 4: Fecha de actualización más reciente
    cases_with_updated = [c for c in cases if c.get("updatedAt")]
    if cases_with_updated:
        most_updated = max(cases_with_updated, key=lambda x: x["updatedAt"])
        updated_dates = [c["updatedAt"] for c in cases_with_updated]
        if len(set(updated_dates)) > 1:
            most_updated["reason"] = "Fecha de actualización más reciente"
            return most_updated
    
    # Criterio 5: Fecha de creación más reciente
    cases_with_created = [c for c in cases if c.get("createdAt")]
    if cases_with_created:
        most_recent_created = max(cases_with_created, key=lambda x: x["createdAt"])
        created_dates = [c["createdAt"] for c in cases_with_created]
        if len(set(created_dates)) > 1:
            most_recent_created["reason"] = "Fecha de creación más reciente"
            return most_recent_created
    
    # Criterio 6: ID más reciente (ObjectId contiene timestamp)
    most_recent_id = max(cases, key=lambda x: str(x["id"]))
    most_recent_id["reason"] = "ID más reciente (timestamp en ObjectId)"
    return most_recent_id

def get_data_count(case_id):
    """Cuenta la cantidad total de datos asociados a un caso"""
    try:
        # Conectar a las colecciones de datos
        actions_count = db.pjnactions.count_documents({"pjnFile": case_id})
        notes_count = db.pjnnotes.count_documents({"pjnFile": case_id})
        participants_count = db.pjnparticipants.count_documents({"pjnFile": case_id})
        
        total = actions_count + notes_count + participants_count
        return total
    except Exception as e:
        print(f"⚠️ Error contando datos para {case_id}: {e}")
        return 0

def analyze_differences(cases):
    """Analiza las diferencias entre los casos duplicados"""
    created_dates = [c.get("createdAt") for c in cases if c.get("createdAt")]
    updated_dates = [c.get("updatedAt") for c in cases if c.get("updatedAt")]
    states = [c.get("importState") for c in cases]
    covers = [c.get("cover") for c in cases]
    dependences = [c.get("dependence") for c in cases]
    
    return {
        "different_created": len(set(created_dates)) > 1,
        "different_updated": len(set(updated_dates)) > 1,
        "different_states": len(set(states)) > 1,
        "different_covers": len(set(covers)) > 1,
        "different_dependences": len(set(dependences)) > 1
    }

def main():
    # Conectar a MongoDB
    mongo_uri = os.getenv('MONGO_CONNECTION_STRING')
    db_name = os.getenv('MONGO_DATABASE_NAME')
    
    client = MongoClient(mongo_uri)
    db = client[db_name]
    legal_cases = db.legalcases
    
    print("🔍 Detectando expedientes duplicados...")
    
    # Agrupar por número de expediente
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
                        "cover": "$caseType.typeFields.cover",
                        "dependence": "$caseType.typeFields.dependence",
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
        },
        {
            "$sort": {"count": -1}
        }
    ]
    
    duplicates = list(legal_cases.aggregate(pipeline))
    
    if not duplicates:
        print("✅ No se encontraron duplicados")
        return
    
    # Crear archivo de reporte
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"duplicados_expedientes_{timestamp}.txt"
    
    with open(filename, 'w', encoding='utf-8') as f:
        f.write("REPORTE DE EXPEDIENTES DUPLICADOS\n")
        f.write("=" * 50 + "\n")
        f.write(f"Fecha: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        f.write(f"Total grupos duplicados: {len(duplicates)}\n")
        f.write(f"Total casos duplicados: {sum(dup['count'] for dup in duplicates)}\n\n")
        
        for i, dup in enumerate(duplicates, 1):
            expediente_number = dup["_id"]
            cases = dup["cases"]
            count = dup["count"]
            
            f.write(f"{i}. EXPEDIENTE: {expediente_number} ({count} duplicados)\n")
            f.write("-" * 60 + "\n")
            
            # Determinar el más actual con múltiples criterios
            most_current = determine_most_current_case(cases)
            
            # Ordenar poniendo el más actual primero
            cases.sort(key=lambda x: x["id"] == most_current["id"], reverse=True)
            
            # Analizar diferencias
            differences = analyze_differences(cases)
            
            f.write(f"ANÁLISIS DE DIFERENCIAS:\n")
            f.write(f"- Fechas de creación diferentes: {differences['different_created']}\n")
            f.write(f"- Fechas de actualización diferentes: {differences['different_updated']}\n")
            f.write(f"- Estados diferentes: {differences['different_states']}\n")
            f.write(f"- Carátulas diferentes: {differences['different_covers']}\n")
            f.write(f"- Dependencias diferentes: {differences['different_dependences']}\n")
            f.write(f"\nCRITERIO USADO PARA DETERMINAR MÁS ACTUAL: {most_current['reason']}\n\n")
            
            for j, case in enumerate(cases):
                created = case["createdAt"].strftime("%Y-%m-%d %H:%M:%S") if case["createdAt"] else "N/A"
                updated = case["updatedAt"].strftime("%Y-%m-%d %H:%M:%S") if case.get("updatedAt") else "N/A"
                last_actions_update = case["lastActionsUpdateDate"].strftime("%Y-%m-%d %H:%M:%S") if case.get("lastActionsUpdateDate") else "N/A"
                
                f.write(f"  {j+1}. ID: {case['id']}\n")
                f.write(f"     Creado: {created}\n")
                f.write(f"     Actualizado: {updated}\n")
                f.write(f"     Última actualización acciones: {last_actions_update}\n")
                f.write(f"     Estado: {case.get('importState', 'N/A')}\n")
                f.write(f"     Acciones importadas: {case.get('actionsImported', False)}\n")
                f.write(f"     Notas importadas: {case.get('notesImported', False)}\n")
                f.write(f"     Total datos: {case.get('data_count', 0)} registros\n")
                f.write(f"     Carátula: {case.get('cover', 'N/A')}\n")
                f.write(f"     Dependencia: {case.get('dependence', 'N/A')}\n")
                
                if case["id"] == most_current["id"]:
                    f.write(f"     >>> MÁS ACTUAL ({most_current['reason']}) <<<\n")
                
                f.write("\n")
            
            f.write("\n")
    
    print(f"📊 RESUMEN:")
    print(f"   Grupos duplicados: {len(duplicates)}")
    print(f"   Total casos duplicados: {sum(dup['count'] for dup in duplicates)}")
    print(f"   Reporte guardado en: {filename}")
    
    # Mostrar los primeros 5 duplicados en consola
    print(f"\n🔍 PRIMEROS 5 DUPLICADOS:")
    for i, dup in enumerate(duplicates[:5], 1):
        expediente_number = dup["_id"]
        count = dup["count"]
        print(f"  {i}. {expediente_number} ({count} duplicados)")
    
    if len(duplicates) > 5:
        print(f"  ... y {len(duplicates) - 5} más (ver archivo completo)")
    
    client.close()

if __name__ == "__main__":
    main()