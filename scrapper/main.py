from auth.login import login_and_get_all_htmls
from custom_parser.parse_expedientes import parse_expedientes
from custom_parser.parse_actions import parse_actions
from db.sync import sync_cases, get_active_pjn_credentials
from config import USERNAME
from scraper.parallel_scraper import run_parallel_scraper
from scraper.notes_scraper import run_notes_scraper
from api_server import scrape_pjn_file, legal_cases, users, workspaces
import os
import argparse
import asyncio
from playwright.async_api import async_playwright
from config import LOGIN_URL
import base64
from datetime import datetime

async def login_and_get_all_htmls_for_user(username, password, max_pages=None):
    """
    Versión modificada de login_and_get_all_htmls que acepta credenciales específicas
    y límite opcional de páginas
    """
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()

        # Login
        await page.goto(LOGIN_URL)
        await page.fill('input[name="username"]', username)
        await page.fill('input[name="password"]', password)
        await page.click('input[type="submit"]')
        await page.wait_for_url("**/portalpjn.pjn.gov.ar/**", timeout=15000)

        # Ir a la lista de expedientes
        await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
        await page.wait_for_selector("table")

        html_pages = []
        page_count = 0

        while True:
            # Verificar límite de páginas
            if max_pages and page_count >= max_pages:
                print(f"📄 Límite de {max_pages} páginas alcanzado para {username}")
                break
                
            await page.wait_for_selector("table")
            html_pages.append(await page.content())
            page_count += 1

            # Esperar que desaparezca cualquier overlay (bloqueo visual)
            try:
                await page.wait_for_selector('div.ui-widget-overlay', timeout=2000, state="hidden")
            except:
                pass  # si no existe, seguimos

            # Intentar encontrar el botón siguiente
            next_button = await page.query_selector('a[id$="j_idt292"]:not(.ui-state-disabled)')
            if next_button:
                try:
                    await next_button.scroll_into_view_if_needed()
                    await next_button.click()
                    await page.wait_for_load_state("networkidle")
                    await page.wait_for_timeout(1500)  # leve espera por animaciones JSF
                except Exception as e:
                    print(f"Error al hacer click en 'Siguiente' para {username}:", e)
                    break
            else:
                break

        await browser.close()
        return html_pages

async def run_multi_user_basic(max_pages_per_user=10):
    """
    Ejecuta el scraper de expedientes básicos (sin detalles) para múltiples usuarios
    Similar a run_single_user pero iterando sobre credenciales
    
    Args:
        max_pages_per_user: Máximo de páginas por usuario (0 o None = sin límite)
    """
    print("🚀 Ejecutando scraper básico para múltiples usuarios...")
    
    # Obtener credenciales activas
    credentials = get_active_pjn_credentials()
    if not credentials:
        print("❌ No se encontraron credenciales activas")
        return
    
    print(f"👥 Encontradas {len(credentials)} credenciales activas")
    
    # Mostrar configuración de límite de páginas
    if max_pages_per_user and max_pages_per_user > 0:
        print(f"🔧 Configuración: máximo {max_pages_per_user} páginas por usuario")
    else:
        print(f"🔧 Configuración: SIN LÍMITE de páginas por usuario")
        max_pages_per_user = None  # Para que no haya límite
    
    results = []
    total_expedientes = 0
    
    # Procesar cada credencial secuencialmente
    for i, credential in enumerate(credentials):
        try:
            username = credential["credentialType"]["typeFields"]["username"]
            password = credential["credentialType"]["typeFields"]["password"]
            full_name = credential.get("fullName", "Usuario desconocido")
            
            # Decodificar contraseña si está en base64
            try:
                decoded_password = base64.b64decode(password).decode('utf-8')
                password = decoded_password
            except:
                pass  # Si no es base64, usar la contraseña tal como está
            
            print(f"\n🔄 Procesando usuario {i+1}/{len(credentials)}: {full_name} ({username})")
            
            # Scraping de expedientes básicos para este usuario
            html_pages = await login_and_get_all_htmls_for_user(username, password, max_pages_per_user)
            
            if not html_pages:
                print(f"❌ No se obtuvieron páginas HTML para {full_name}")
                results.append({
                    "username": username,
                    "full_name": full_name,
                    "success": False,
                    "error": "No se obtuvieron páginas HTML",
                    "expedientes": 0
                })
                continue
            
            # Parsear expedientes
            all_expedientes = []
            for html in html_pages:
                expedientes = parse_expedientes(html)
                all_expedientes.extend(expedientes)
            
            print(f"📋 Encontrados {len(all_expedientes)} expedientes para {full_name}")
            
            # Sincronizar con la base de datos
            sync_cases(username, all_expedientes, credential)
            
            total_expedientes += len(all_expedientes)
            
            results.append({
                "username": username,
                "full_name": full_name,
                "success": True,
                "expedientes": len(all_expedientes),
                "pages": len(html_pages)
            })
            
            print(f"✅ Completado: {full_name} - {len(all_expedientes)} expedientes")
            
        except Exception as e:
            print(f"❌ Error procesando {full_name}: {e}")
            results.append({
                "username": username if 'username' in locals() else "unknown",
                "full_name": full_name if 'full_name' in locals() else "Usuario desconocido",
                "success": False,
                "error": str(e),
                "expedientes": 0
            })
    
    # Mostrar resumen final
    successful = [r for r in results if r["success"]]
    failed = [r for r in results if not r["success"]]
    
    print(f"\n" + "="*60)
    print("📊 RESUMEN FINAL DEL SCRAPING BÁSICO MULTI-USER")
    print("="*60)
    print(f"👥 Usuarios procesados: {len(successful)}/{len(credentials)}")
    print(f"📁 Total expedientes recolectados: {total_expedientes}")
    
    if successful:
        print(f"\n✅ USUARIOS EXITOSOS:")
        for result in successful:
            print(f"  • {result['full_name']}: {result['expedientes']} expedientes")
    
    if failed:
        print(f"\n❌ USUARIOS FALLIDOS:")
        for result in failed:
            print(f"  • {result['full_name']}: {result.get('error', 'Error desconocido')}")
    
    print("="*60)
    
    return results

async def run_single_user():
    """
    Ejecuta el scraper para un solo usuario (modo legacy)
    """
    print("🔄 Ejecutando scraper para usuario único...")
    
    # Obtener la credencial del usuario actual
    credentials = get_active_pjn_credentials()
    credential = None
    if credentials:
        # Buscar la credencial que coincida con el USERNAME actual
        for cred in credentials:
            if cred.get("credentialType", {}).get("typeFields", {}).get("username") == USERNAME:
                credential = cred
                break
    
    # Scraping de expedientes básicos
    html_pages = await login_and_get_all_htmls()
    all_expedientes = []
    for html in html_pages:
        all_expedientes.extend(parse_expedientes(html))

    sync_cases(USERNAME, all_expedientes, credential)

    # Scraping de detalles
   # html_pages = run_actions_scraper()
    #if html_pages:  # Verificamos que no sea None
    #    all_actions = parse_actions(html_pages)Add commentMore actions
    #    print(f"Total de acciones procesadas: {len(all_actions)}")
    #else:
    #    print("No se encontraron páginas HTML para procesar")

async def run_multi_user(max_workers=3, max_pages_per_user=10):
    """
    Ejecuta el scraper para múltiples usuarios en paralelo
    
    Args:
        max_workers: Número de hilos concurrentes (recomendado: 3-4)
        max_pages_per_user: Máximo de páginas por usuario (para limitar tiempo)
    """
    print("🚀 Ejecutando scraper paralelo para múltiples usuarios...")
    
    # Verificar que hay credenciales activas
    credentials = get_active_pjn_credentials()
    if not credentials:
        print("❌ No se encontraron credenciales activas")
        return
    
    print(f"👥 Encontradas {len(credentials)} credenciales activas")
    print(f"🔧 Configuración: {max_workers} workers, máximo {max_pages_per_user} páginas por usuario")
    
    # Ejecutar scraper paralelo
    results = await run_parallel_scraper(max_workers=max_workers, max_pages_per_user=max_pages_per_user)
    
    # Mostrar resumen
    successful = [r for r in results if r["success"]]
    failed = [r for r in results if not r["success"]]
    
    print(f"\n📊 RESUMEN:")
    print(f"✅ Usuarios exitosos: {len(successful)}")
    print(f"❌ Usuarios fallidos: {len(failed)}")
    print(f"📁 Total expedientes: {sum(r['expedientes'] for r in successful)}")

async def run_subscribed_imports():
    """
    Procesa todos los expedientes con isSubscribed: true
    """
    print("🔄 Buscando expedientes suscritos para actualizar...")
    
    # Buscar expedientes suscritos
    subscribed_cases = list(legal_cases.find({"isSubscribed": True}))
    
    if not subscribed_cases:
        print("✅ No hay expedientes suscritos para actualizar")
        return
    
    print(f"📋 Encontrados {len(subscribed_cases)} expedientes suscritos")
    
    # Procesar cada expediente
    for case in subscribed_cases:
        try:
            expediente_id = case.get('_id')
            print(f"\n🔄 Procesando expediente: {expediente_id}")
            
            # Obtener usuario
            user = users.find_one({"_id": case.get("importedBy")})
            if not user:
                print(f"❌ No se encontró el usuario para el expediente {expediente_id}")
                continue
                
            # Obtener workspace del usuario
            workspace = workspaces.find_one({"_id": user.get("workspace")})
            if not workspace:
                print(f"❌ No se encontró el workspace para el usuario {user.get('_id')}")
                continue
            
            # Hacer el scraping
            await scrape_pjn_file(case, user, workspace)
            print(f"✅ Expediente {expediente_id} actualizado exitosamente")
            
        except Exception as e:
            print(f"❌ Error actualizando expediente {expediente_id}: {e}")
            
    print("\n📊 Estadísticas finales:")
    print(f"📁 Total expedientes procesados: {len(subscribed_cases)}")

async def run_multi_user_basic_by_workspaces(max_pages_per_user=10):
    """
    Ejecuta el scraper básico siguiendo el flujo de workspaces:
    1. Recorre todos los workspaces
    2. Filtra credenciales de cada workspace  
    3. Por cada credencial, ejecuta scrapper
    4. Importa/actualiza expedientes en la base de datos
    5. Asocia expedientes al workspace
    
    Args:
        max_pages_per_user: Máximo de páginas por usuario (0 o None = sin límite)
    """
    print("🏢 Ejecutando scraper básico por workspaces...")
    
    # Importar conexiones de MongoDB desde api_server
    from api_server import db, workspaces, users
    
    if db is None:
        print("❌ Base de datos no disponible")
        return []
    
    # Obtener todos los workspaces activos (no eliminados)
    all_workspaces = list(workspaces.find({"isDeleted": False}))
    
    if not all_workspaces:
        print("❌ No se encontraron workspaces activos (no eliminados)")
        return []
    
    # Ordenar workspaces alfabéticamente por nombre
    all_workspaces.sort(key=lambda ws: ws.get("name", "").lower())
    
    print(f"🏢 Encontrados {len(all_workspaces)} workspaces activos (no eliminados) - ordenados alfabéticamente")
    
    # Mostrar los primeros workspaces para verificar el orden
    print(f"📋 Primeros workspaces en orden alfabético:")
    for i, ws in enumerate(all_workspaces[:5]):
        print(f"   {i+1}. {ws.get('name', 'Sin nombre')}")
    if len(all_workspaces) > 5:
        print(f"   ... y {len(all_workspaces) - 5} más")
    
    # Mostrar configuración de límite de páginas
    if max_pages_per_user and max_pages_per_user > 0:
        print(f"🔧 Configuración: máximo {max_pages_per_user} páginas por usuario")
    else:
        print(f"🔧 Configuración: SIN LÍMITE de páginas por usuario")
        max_pages_per_user = None
    
    all_results = []
    total_expedientes_global = 0
    
    # Recorrer cada workspace
    for workspace_idx, workspace in enumerate(all_workspaces):
        workspace_id = workspace["_id"]
        workspace_name = workspace.get("name", "Workspace sin nombre")
        
        print(f"\n{'='*80}")
        print(f"🏢 PROCESANDO WORKSPACE {workspace_idx + 1}/{len(all_workspaces)}: {workspace_name}")
        print(f"   ID: {workspace_id}")
        print('='*80)
        
        # Obtener usuarios de este workspace usando el campo 'members'
        member_ids = workspace.get("members", [])
        
        if not member_ids:
            print(f"⚠️ No se encontraron miembros en workspace '{workspace_name}'")
            continue
            
        # Buscar usuarios por sus IDs
        from bson import ObjectId
        member_object_ids = []
        for member_id in member_ids:
            if isinstance(member_id, ObjectId):
                member_object_ids.append(member_id)
            else:
                try:
                    member_object_ids.append(ObjectId(member_id))
                except:
                    continue
        
        if not member_object_ids:
            print(f"⚠️ No se pudieron procesar los IDs de miembros en workspace '{workspace_name}'")
            continue
            
        workspace_users = list(users.find({"_id": {"$in": member_object_ids}}))
        
        if not workspace_users:
            print(f"⚠️ No se encontraron usuarios válidos en workspace '{workspace_name}'")
            continue
            
        print(f"👥 Encontrados {len(workspace_users)} usuarios en este workspace")
        
        # Obtener todas las credenciales de los usuarios de este workspace
        workspace_credentials = []
        for user in workspace_users:
            user_credentials = user.get("credentials", [])
            if user_credentials:
                # Buscar las credenciales en la colección credentials
                credential_ids = []
                for cred_id in user_credentials:
                    if isinstance(cred_id, ObjectId):
                        credential_ids.append(cred_id)
                    else:
                        try:
                            credential_ids.append(ObjectId(cred_id))
                        except:
                            continue
                
                if credential_ids:
                    user_creds = list(db.credentials.find({
                        "_id": {"$in": credential_ids},
                        "credentialType.type": "pjn"
                    }))
                    
                    # Agregar información del usuario y workspace a cada credencial
                    for cred in user_creds:
                        cred["_user_info"] = {
                            "user_id": user["_id"],
                            "user_email": user.get("email", ""),
                            "workspace_id": workspace_id,
                            "workspace_name": workspace_name
                        }
                        workspace_credentials.append(cred)
        
        if not workspace_credentials:
            print(f"⚠️ No se encontraron credenciales PJN en workspace '{workspace_name}'")
            continue
        
        print(f"🔐 Encontradas {len(workspace_credentials)} credenciales PJN en este workspace")
        
        # Filtrar credenciales activas (aplicar misma lógica que get_active_pjn_credentials)
        try:
            from config import INCLUDE_INACTIVE_CREDENTIALS
        except ImportError:
            INCLUDE_INACTIVE_CREDENTIALS = False
        
        active_credentials = []
        for cred in workspace_credentials:
            is_active = cred.get("credentialType", {}).get("typeFields", {}).get("active", False)
            if INCLUDE_INACTIVE_CREDENTIALS or is_active:
                active_credentials.append(cred)
        
        if not active_credentials:
            print(f"⚠️ No se encontraron credenciales activas en workspace '{workspace_name}'")
            continue
            
        print(f"✅ {len(active_credentials)} credenciales activas para procesar")
        
        workspace_results = []
        workspace_total_expedientes = 0
        
        # Procesar cada credencial del workspace
        for cred_idx, credential in enumerate(active_credentials):
            try:
                username = credential["credentialType"]["typeFields"]["username"]
                password = credential["credentialType"]["typeFields"]["password"]
                full_name = credential.get("fullName", "Usuario desconocido")
                user_info = credential["_user_info"]
                
                # Decodificar contraseña si está en base64
                try:
                    decoded_password = base64.b64decode(password).decode('utf-8')
                    password = decoded_password
                except:
                    pass
                
                print(f"\n  🔄 Procesando credencial {cred_idx+1}/{len(active_credentials)}: {full_name} ({username})")
                print(f"     Usuario: {user_info['user_email']}")
                
                # Scraping de expedientes básicos para esta credencial
                html_pages = await login_and_get_all_htmls_for_user(username, password, max_pages_per_user)
                
                if not html_pages:
                    print(f"  ❌ No se obtuvieron páginas HTML para {full_name}")
                    workspace_results.append({
                        "username": username,
                        "full_name": full_name,
                        "user_email": user_info['user_email'],
                        "success": False,
                        "error": "No se obtuvieron páginas HTML",
                        "expedientes": 0
                    })
                    continue
                
                # Parsear expedientes
                all_expedientes = []
                for html in html_pages:
                    expedientes = parse_expedientes(html)
                    all_expedientes.extend(expedientes)
                
                print(f"  📋 Encontrados {len(all_expedientes)} expedientes para {full_name}")
                
                # Sincronizar con la base de datos (esto crea/actualiza los legal cases)
                sync_cases(username, all_expedientes, credential)
                
                # NUEVA LÓGICA: Asociar expedientes al workspace
                await associate_expedientes_to_workspace(username, all_expedientes, workspace_id, user_info['user_id'])
                
                workspace_total_expedientes += len(all_expedientes)
                
                workspace_results.append({
                    "username": username,
                    "full_name": full_name,
                    "user_email": user_info['user_email'],
                    "success": True,
                    "expedientes": len(all_expedientes),
                    "pages": len(html_pages)
                })
                
                print(f"  ✅ Completado: {full_name} - {len(all_expedientes)} expedientes")
                
            except Exception as e:
                print(f"  ❌ Error procesando {full_name}: {e}")
                workspace_results.append({
                    "username": username if 'username' in locals() else "unknown",
                    "full_name": full_name if 'full_name' in locals() else "Usuario desconocido",
                    "user_email": user_info.get('user_email', '') if 'user_info' in locals() else '',
                    "success": False,
                    "error": str(e),
                    "expedientes": 0
                })
        
        # Resumen del workspace
        successful_creds = [r for r in workspace_results if r["success"]]
        failed_creds = [r for r in workspace_results if not r["success"]]
        
        print(f"\n  📊 RESUMEN WORKSPACE '{workspace_name}':")
        print(f"     👥 Credenciales procesadas: {len(successful_creds)}/{len(workspace_results)}")
        print(f"     📁 Expedientes recolectados: {workspace_total_expedientes}")
        
        if failed_creds:
            print(f"     ❌ Credenciales fallidas: {len(failed_creds)}")
        
        # Agregar información del workspace a los resultados
        for result in workspace_results:
            result["workspace_id"] = str(workspace_id)
            result["workspace_name"] = workspace_name
        
        all_results.extend(workspace_results)
        total_expedientes_global += workspace_total_expedientes
    
    # Mostrar resumen final global
    successful_all = [r for r in all_results if r["success"]]
    failed_all = [r for r in all_results if not r["success"]]
    
    print(f"\n" + "="*80)
    print("📊 RESUMEN FINAL DEL SCRAPING BÁSICO POR WORKSPACES")
    print("="*80)
    print(f"🏢 Workspaces procesados: {len(all_workspaces)}")
    print(f"👥 Credenciales procesadas: {len(successful_all)}/{len(all_results)}")
    print(f"📁 Total expedientes recolectados: {total_expedientes_global}")
    
    if successful_all:
        print(f"\n✅ CREDENCIALES EXITOSAS POR WORKSPACE:")
        current_workspace = None
        for result in successful_all:
            if result["workspace_name"] != current_workspace:
                current_workspace = result["workspace_name"]
                print(f"\n  🏢 {current_workspace}:")
            print(f"    • {result['full_name']} ({result['user_email']}): {result['expedientes']} expedientes")
    
    if failed_all:
        print(f"\n❌ CREDENCIALES FALLIDAS:")
        for result in failed_all:
            print(f"  • {result['workspace_name']} - {result['full_name']}: {result.get('error', 'Error desconocido')}")
    
    print("="*80)
    
    return all_results

async def associate_expedientes_to_workspace(username, expedientes, workspace_id, user_id):
    """
    Asocia los expedientes scrapeados al workspace correspondiente
    Crea assignments y actualiza las referencias del workspace
    """
    try:
        from api_server import legal_cases, assignments, workspaces
        from bson import ObjectId
        
        print(f"    🔗 Asociando {len(expedientes)} expedientes al workspace...")
        
        # Buscar los legal cases que corresponden a estos expedientes
        expediente_keys = []
        for exp in expedientes:
            # Construir la clave del expediente igual que en sync.py
            key = exp.get("expediente", "").strip()
            expediente_keys.append(key)
        
        # Buscar los cases en la BD que coincidan con username y expedientes
        matching_cases = list(legal_cases.find({
            "credentials.username": username
        }))
        
        associated_count = 0
        workspace_oid = ObjectId(workspace_id)
        user_oid = ObjectId(user_id)
        
        for case in matching_cases:
            try:
                case_id = case["_id"]
                
                # Verificar si ya existe assignment para este case y workspace
                existing_assignment = assignments.find_one({
                    "legalCase": case_id,
                    "workspace": workspace_oid
                })
                
                if not existing_assignment:
                    # Crear nuevo assignment
                    assignment_data = {
                        "legalCase": case_id,
                        "workspace": workspace_oid,
                        "assignees": [user_oid],  # El usuario que hizo el scraping
                        "createdAt": datetime.utcnow(),
                        "updatedAt": datetime.utcnow()
                    }
                    assignments.insert_one(assignment_data)
                    associated_count += 1
                else:
                    # Actualizar assignment existente para incluir este usuario si no está
                    if user_oid not in existing_assignment.get("assignees", []):
                        assignments.update_one(
                            {"_id": existing_assignment["_id"]},
                            {
                                "$addToSet": {"assignees": user_oid},
                                "$set": {"updatedAt": datetime.utcnow()}
                            }
                        )
                
                # Actualizar workspace para incluir el case (si no está ya)
                workspaces.update_one(
                    {"_id": workspace_oid},
                    {
                        "$addToSet": {"importedCases": case_id},
                        "$pull": {"pendingCases": case_id}  # Remover de pending si existe
                    }
                )
                
            except Exception as e:
                print(f"    ⚠️ Error asociando case {case.get('_id', 'unknown')}: {e}")
        
        print(f"    ✅ {associated_count} expedientes asociados al workspace")
        
    except Exception as e:
        print(f"    ❌ Error en associate_expedientes_to_workspace: {e}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Scraper de expedientes judiciales')
    parser.add_argument('--mode', choices=['full', 'parallel', 'notes', 'actions', 'basic'], default='full',
                      help='Modo de ejecución: full (todo), parallel (múltiples usuarios), notes (solo notas), actions (solo actuaciones), basic (expedientes básicos multi-user)')
    parser.add_argument('--username', help='Usuario para el scraping')
    parser.add_argument('--password', help='Contraseña para el scraping')
    parser.add_argument('--workers', type=int, default=3, help='Número de workers para modo paralelo')
    parser.add_argument('--pages', type=int, default=10, help='Máximo de páginas por usuario en modo paralelo')
    
    args = parser.parse_args()
    
    if args.username and args.password:
        # Configurar credenciales
        os.environ['USERNAME'] = args.username
        os.environ['PASSWORD'] = args.password
    
    if args.mode == 'full':
        asyncio.run(run_single_user())
    elif args.mode == 'parallel':
        asyncio.run(run_multi_user(max_workers=args.workers, max_pages_per_user=args.pages))
    elif args.mode == 'basic':
        asyncio.run(run_multi_user_basic(max_pages_per_user=args.pages))
    elif args.mode == 'notes':
        run_notes_scraper()
    elif args.mode == 'actions':
        print("🔄 Iniciando scraper de expedientes suscritos...")
        asyncio.run(run_subscribed_imports())
    