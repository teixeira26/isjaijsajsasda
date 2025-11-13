#!/usr/bin/env python3
"""
Ejemplo de uso del scraper paralelo para múltiples usuarios del PJN

Uso:
    python run_parallel_example.py                    # 3 workers, 10 páginas por usuario
    python run_parallel_example.py --workers 4        # 4 workers, 10 páginas por usuario  
    python run_parallel_example.py --workers 2 --pages 5  # 2 workers, 5 páginas por usuario
"""

import argparse
from scraper.parallel_scraper import run_parallel_scraper

def main():
    parser = argparse.ArgumentParser(description='Scraper paralelo del PJN')
    parser.add_argument('--workers', type=int, default=3, 
                       help='Número de hilos concurrentes (default: 3, recomendado: 2-4)')
    parser.add_argument('--pages', type=int, default=10,
                       help='Máximo de páginas por usuario (default: 10)')
    parser.add_argument('--test', action='store_true',
                       help='Modo de prueba: solo 2 páginas por usuario')
    
    args = parser.parse_args()
    
    if args.test:
        print("🧪 Modo de prueba activado")
        max_pages = 2
    else:
        max_pages = args.pages
    
    print(f"🚀 Iniciando scraper paralelo:")
    print(f"   👥 Workers: {args.workers}")
    print(f"   📄 Páginas por usuario: {max_pages}")
    print(f"   🧪 Modo prueba: {'Sí' if args.test else 'No'}")
    print("-" * 50)
    
    # Ejecutar scraper
    results = run_parallel_scraper(
        max_workers=args.workers,
        max_pages_per_user=max_pages
    )
    
    if results:
        print("\n🎉 Scraping completado exitosamente!")
    else:
        print("\n❌ Error en el scraping")

if __name__ == "__main__":
    main() 