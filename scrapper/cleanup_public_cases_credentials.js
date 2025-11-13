// Script para MongoDB Compass - Limpieza de credenciales en casos públicos
// Este script identifica y limpia las credenciales asociadas a expedientes públicos

// ========================================
// PASO 1: Encontrar todos los legal cases públicos
// ========================================

print("=== PASO 1: Identificando legal cases públicos ===");

// Buscar casos que tienen el flag isPublicSearch = true
const publicCases = db.legalCases.find({
    "caseType.typeFields.isPublicSearch": true
});

print(`Casos públicos encontrados por flag isPublicSearch: ${publicCases.count()}`);

// También buscar casos que están en el array publicCases de algún workspace
const casesInPublicArray = db.legalCases.find({
    "_id": {
        "$in": db.workspaces.distinct("publicCases")
    }
});

print(`Casos en arrays publicCases de workspaces: ${casesInPublicArray.count()}`);

// Mostrar algunos ejemplos de casos públicos
print("\n=== Ejemplos de casos públicos (primeros 3) ===");
db.legalCases.find({
    "caseType.typeFields.isPublicSearch": true
}).limit(3).forEach(function(case_doc) {
    print(`\nCaso ID: ${case_doc._id}`);
    print(`  Expediente: ${case_doc.caseType.typeFields.number || 'N/A'}`);
    print(`  Jurisdicción: ${case_doc.caseType.typeFields.jurisdiction || 'N/A'}`);
    print(`  Carátula: ${case_doc.caseType.typeFields.cover || 'N/A'}`);
    print(`  isPublicSearch: ${case_doc.caseType.typeFields.isPublicSearch}`);
    print(`  Credenciales asociadas: ${case_doc.credentials ? case_doc.credentials.length : 0}`);
    
    if (case_doc.credentials && case_doc.credentials.length > 0) {
        case_doc.credentials.forEach(function(cred, index) {
            print(`    Credencial ${index + 1}: ${cred.fullName || 'N/A'} (${cred.username || 'N/A'})`);
        });
    }
});

// ========================================
// PASO 2: Análisis detallado de credenciales
// ========================================

print("\n=== PASO 2: Análisis de credenciales en casos públicos ===");

// Contar casos públicos con credenciales
const publicCasesWithCredentials = db.legalCases.find({
    "caseType.typeFields.isPublicSearch": true,
    "credentials": { "$exists": true, "$not": { "$size": 0 } }
});

print(`Casos públicos CON credenciales: ${publicCasesWithCredentials.count()}`);

const publicCasesWithoutCredentials = db.legalCases.find({
    "caseType.typeFields.isPublicSearch": true,
    "$or": [
        { "credentials": { "$exists": false } },
        { "credentials": { "$size": 0 } }
    ]
});

print(`Casos públicos SIN credenciales: ${publicCasesWithoutCredentials.count()}`);

// Mostrar estadísticas de credenciales
print("\n=== Estadísticas de credenciales por caso público ===");
const credentialStats = db.legalCases.aggregate([
    {
        "$match": {
            "caseType.typeFields.isPublicSearch": true
        }
    },
    {
        "$project": {
            "expediente": "$caseType.typeFields.number",
            "credentialCount": { "$size": { "$ifNull": ["$credentials", []] } }
        }
    },
    {
        "$group": {
            "_id": "$credentialCount",
            "count": { "$sum": 1 }
        }
    },
    {
        "$sort": { "_id": 1 }
    }
]);

credentialStats.forEach(function(stat) {
    print(`  Casos con ${stat._id} credenciales: ${stat.count}`);
});

// ========================================
// PASO 3: Script de limpieza (SOLO MOSTRAR, NO EJECUTAR)
// ========================================

print("\n=== PASO 3: Script de limpieza (SOLO VISTA PREVIA) ===");
print("// Para limpiar las credenciales de casos públicos, ejecuta este comando:");
print("// (COPIA Y EJECUTA MANUALMENTE SOLO SI ESTÁS SEGURO)");
print("");
print("db.legalCases.updateMany(");
print("    {");
print("        'caseType.typeFields.isPublicSearch': true,");
print("        'credentials': { '$exists': true, '$not': { '$size': 0 } }");
print("    },");
print("    {");
print("        '$set': { 'credentials': [] }");
print("    }");
print(");");
print("");
print("// Para verificar después de la limpieza:");
print("db.legalCases.find({");
print("    'caseType.typeFields.isPublicSearch': true,");
print("    'credentials': { '$exists': true, '$not': { '$size': 0 } }");
print("}).count();");
print("// Este comando debería devolver 0 después de la limpieza");

// ========================================
// PASO 4: Verificación de workspaces
// ========================================

print("\n=== PASO 4: Verificación de workspaces con casos públicos ===");

// Encontrar workspaces que tienen casos públicos
const workspacesWithPublicCases = db.workspaces.find({
    "publicCases": { "$exists": true, "$not": { "$size": 0 } }
});

print(`Workspaces con casos públicos: ${workspacesWithPublicCases.count()}`);

// Mostrar algunos ejemplos
print("\n=== Ejemplos de workspaces con casos públicos (primeros 2) ===");
db.workspaces.find({
    "publicCases": { "$exists": true, "$not": { "$size": 0 } }
}).limit(2).forEach(function(workspace) {
    print(`\nWorkspace: ${workspace.name || workspace._id}`);
    print(`  Casos públicos: ${workspace.publicCases ? workspace.publicCases.length : 0}`);
    
    if (workspace.publicCases && workspace.publicCases.length > 0) {
        workspace.publicCases.slice(0, 3).forEach(function(caseId, index) {
            const case_doc = db.legalCases.findOne({ "_id": caseId });
            if (case_doc) {
                print(`    Caso ${index + 1}: ${case_doc.caseType.typeFields.number || 'N/A'} - ${case_doc.caseType.typeFields.cover || 'N/A'}`);
                print(`      Credenciales: ${case_doc.credentials ? case_doc.credentials.length : 0}`);
            }
        });
    }
});

// ========================================
// RESUMEN FINAL
// ========================================

print("\n=== RESUMEN FINAL ===");
print(`✅ Total de casos públicos encontrados: ${db.legalCases.find({"caseType.typeFields.isPublicSearch": true}).count()}`);
print(`❌ Casos públicos CON credenciales (necesitan limpieza): ${db.legalCases.find({"caseType.typeFields.isPublicSearch": true, "credentials": { "$exists": true, "$not": { "$size": 0 } }}).count()}`);
print(`✅ Casos públicos SIN credenciales (correctos): ${db.legalCases.find({"caseType.typeFields.isPublicSearch": true, "$or": [{ "credentials": { "$exists": false } }, { "credentials": { "$size": 0 } }]}).count()}`);
print(`📁 Workspaces con casos públicos: ${db.workspaces.find({"publicCases": { "$exists": true, "$not": { "$size": 0 } }}).count()}`);

print("\n=== PRÓXIMOS PASOS ===");
print("1. Revisa los casos mostrados arriba");
print("2. Si todo se ve correcto, ejecuta manualmente el comando de limpieza del PASO 3");
print("3. Verifica que el contador de casos con credenciales llegue a 0");
print("4. Los casos seguirán estando vinculados a los workspaces via publicCases");

print("\n✅ Script completado. Revisa los resultados antes de proceder con la limpieza.");