#!/usr/bin/env python3
"""
Script configurable para ejecutar el scraper con parámetros personalizados
Permite ajustar timeouts, workers y otros parámetros de rendimiento
"""

import argparse
import sys
import os
from datetime import datetime

def run_scraper_with_config(
    mode="single",
    workers=3,
    max_pages=10,
    processing_timeout=30,  # Timeout en minutos para procesamiento asíncrono
    max_expedientes_per_user=None,  # Límite de expedientes por usuario
    skip_pdfs=False,  # Saltar descarga de PDFs para ir más rápido
    verbose=False
):
    """
    Ejecuta el scraper con configuración personalizada
    
    Args:
        mode: "single" o "parallel"
        workers: Número de workers para modo paralelo
        max_pages: Máximo de páginas por usuario
        processing_timeout: Timeout en minutos para procesamiento asíncrono
        max_expedientes_per_user: Límite de expedientes por usuario
        skip_pdfs: Si True, no descarga PDFs (más rápido)
        verbose: Logging detallado
    """
    
    print("🚀 Ubuntu Law Python - Scraper Configurable")
    print("=" * 60)
    print(f"📅 Inicio: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"⚙️ Modo: {mode}")
    print(f"👥 Workers: {workers}")
    print(f"📄 Máx. páginas por usuario: {max_pages}")
    print(f"⏱️ Timeout procesamiento: {processing_timeout} minutos")
    print(f"📁 Máx. expedientes por usuario: {max_expedientes_per_user or 'Sin límite'}")
    print(f"📎 Descargar PDFs: {'No' if skip_pdfs else 'Sí'}")
    print(f"🔍 Verbose: {'Sí' if verbose else 'No'}")
    print("=" * 60)
    
    # Configurar variables de entorno para el scraper
    if skip_pdfs:
        os.environ['SKIP_PDF_DOWNLOAD'] = 'true'
    
    if verbose:
        os.environ['SCRAPER_VERBOSE'] = 'true'
        
    if max_expedientes_per_user:
        os.environ['MAX_EXPEDIENTES_PER_USER'] = str(max_expedientes_per_user)
    
    # Configurar timeout de procesamiento
    os.environ['PROCESSING_TIMEOUT_MINUTES'] = str(processing_timeout)
    
    try:
        if mode == "single":
            print("🔄 Ejecutando scraper en modo único...")
            from main import run_single_user
            run_single_user()
            
        elif mode == "parallel":
            print(f"🔄 Ejecutando scraper en modo paralelo ({workers} workers)...")
            from main import run_multi_user
            run_multi_user(max_workers=workers, max_pages_per_user=max_pages)
            
        else:
            print(f"❌ Modo inválido: {mode}")
            return 1
            
        print(f"\n✅ Scraper completado exitosamente")
        print(f"📅 Fin: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        return 0
        
    except KeyboardInterrupt:
        print("\n🛑 Scraper interrumpido por el usuario")
        return 130
        
    except Exception as e:
        print(f"\n❌ Error ejecutando scraper: {e}")
        return 1

def main():
    parser = argparse.ArgumentParser(
        description="Scraper configurable para Ubuntu Law Python",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Ejemplos de uso:

  # Scraper básico (modo único)
  python run_scraper_configurable.py

  # Modo paralelo con 4 workers
  python run_scraper_configurable.py --mode parallel --workers 4

  # Timeout extendido de 45 minutos
  python run_scraper_configurable.py --processing-timeout 45

  # Modo rápido sin PDFs
  python run_scraper_configurable.py --skip-pdfs --max-pages 5

  # Límite de expedientes por usuario
  python run_scraper_configurable.py --max-expedientes 50

  # Configuración completa para producción
  python run_scraper_configurable.py \\
    --mode parallel \\
    --workers 3 \\
    --max-pages 20 \\
    --processing-timeout 60 \\
    --max-expedientes 100 \\
    --verbose
        """
    )
    
    parser.add_argument(
        "--mode",
        choices=["single", "parallel"],
        default="single",
        help="Modo de ejecución (default: single)"
    )
    
    parser.add_argument(
        "--workers",
        type=int,
        default=3,
        help="Número de workers para modo paralelo (default: 3)"
    )
    
    parser.add_argument(
        "--max-pages",
        type=int,
        default=10,
        help="Máximo de páginas por usuario (default: 10)"
    )
    
    parser.add_argument(
        "--processing-timeout",
        type=int,
        default=30,
        help="Timeout en minutos para procesamiento asíncrono (default: 30)"
    )
    
    parser.add_argument(
        "--max-expedientes",
        type=int,
        help="Límite de expedientes por usuario (default: sin límite)"
    )
    
    parser.add_argument(
        "--skip-pdfs",
        action="store_true",
        help="Saltar descarga de PDFs para ir más rápido"
    )
    
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Logging detallado"
    )
    
    # Comandos especiales
    parser.add_argument(
        "--quick",
        action="store_true",
        help="Modo rápido: skip PDFs, 5 páginas máx, timeout 15 min"
    )
    
    parser.add_argument(
        "--production",
        action="store_true",
        help="Modo producción: paralelo, 4 workers, timeout 60 min"
    )
    
    args = parser.parse_args()
    
    # Configuraciones predefinidas
    if args.quick:
        print("🚀 Modo RÁPIDO activado")
        args.skip_pdfs = True
        args.max_pages = 5
        args.processing_timeout = 15
        args.max_expedientes = 25
        
    elif args.production:
        print("🏭 Modo PRODUCCIÓN activado")
        args.mode = "parallel"
        args.workers = 4
        args.max_pages = 20
        args.processing_timeout = 60
        args.verbose = True
    
    # Validaciones
    if args.workers < 1 or args.workers > 10:
        print("❌ Error: workers debe estar entre 1 y 10")
        return 1
        
    if args.max_pages < 1 or args.max_pages > 100:
        print("❌ Error: max-pages debe estar entre 1 y 100")
        return 1
        
    if args.processing_timeout < 5 or args.processing_timeout > 180:
        print("❌ Error: processing-timeout debe estar entre 5 y 180 minutos")
        return 1
    
    # Ejecutar scraper
    return run_scraper_with_config(
        mode=args.mode,
        workers=args.workers,
        max_pages=args.max_pages,
        processing_timeout=args.processing_timeout,
        max_expedientes_per_user=args.max_expedientes,
        skip_pdfs=args.skip_pdfs,
        verbose=args.verbose
    )

if __name__ == "__main__":
    sys.exit(main()) 