#!/usr/bin/env python3
"""
Monitor del Scraper Ubuntu Law Python

Este script permite monitorear el estado del scraper y forzar su terminación
si se detecta que está en un bucle infinito.

Uso:
    python monitor_scraper.py
"""

import time
import psutil
import signal
import os
import sys
from datetime import datetime

def find_scraper_processes():
    """Encuentra procesos del scraper en ejecución"""
    scraper_processes = []
    
    for proc in psutil.process_iter(['pid', 'name', 'cmdline', 'create_time']):
        try:
            cmdline = ' '.join(proc.info['cmdline']) if proc.info['cmdline'] else ''
            
            # Busca procesos que ejecuten el scraper
            if any(keyword in cmdline.lower() for keyword in [
                'legalcasedetails.py', 
                'main.py', 
                'run_actions_scraper',
                'ubuntu-law-python'
            ]):
                scraper_processes.append({
                    'pid': proc.info['pid'],
                    'name': proc.info['name'],
                    'cmdline': cmdline,
                    'start_time': datetime.fromtimestamp(proc.info['create_time']),
                    'process': proc
                })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    
    return scraper_processes

def get_process_stats(proc):
    """Obtiene estadísticas de un proceso"""
    try:
        with proc.oneshot():
            return {
                'cpu_percent': proc.cpu_percent(),
                'memory_mb': proc.memory_info().rss / 1024 / 1024,
                'status': proc.status(),
                'num_threads': proc.num_threads()
            }
    except (psutil.NoSuchProcess, psutil.AccessDenied):
        return None

def monitor_scrapers():
    """Monitorea los procesos del scraper"""
    print("🔍 Ubuntu Law Python - Monitor del Scraper")
    print("=" * 60)
    
    while True:
        processes = find_scraper_processes()
        
        if not processes:
            print(f"[{datetime.now().strftime('%H:%M:%S')}] ⚪ No hay procesos del scraper ejecutándose")
        else:
            print(f"\n[{datetime.now().strftime('%H:%M:%S')}] 🔄 Procesos del scraper encontrados:")
            
            for i, proc_info in enumerate(processes, 1):
                stats = get_process_stats(proc_info['process'])
                
                if stats:
                    runtime = datetime.now() - proc_info['start_time']
                    print(f"  {i}. PID: {proc_info['pid']}")
                    print(f"     Comando: {proc_info['cmdline'][:80]}...")
                    print(f"     Tiempo ejecutándose: {runtime}")
                    print(f"     CPU: {stats['cpu_percent']:.1f}% | RAM: {stats['memory_mb']:.1f}MB")
                    print(f"     Estado: {stats['status']} | Hilos: {stats['num_threads']}")
                    
                    # Detecta posibles problemas
                    if runtime.total_seconds() > 7200:  # Más de 2 horas
                        print(f"     ⚠️ ADVERTENCIA: Proceso ejecutándose por más de 2 horas")
                    
                    if stats['cpu_percent'] < 1 and runtime.total_seconds() > 1800:  # Menos de 1% CPU por más de 30 min
                        print(f"     ⚠️ ADVERTENCIA: Proceso con baja actividad CPU por mucho tiempo")
                else:
                    print(f"  {i}. PID: {proc_info['pid']} (proceso terminado)")
        
        print(f"\n💡 Comandos disponibles:")
        print(f"   Ctrl+C: Salir del monitor")
        print(f"   Para terminar un proceso: kill {processes[0]['pid'] if processes else 'PID'}")
        print(f"   Para terminar forzadamente: kill -9 {processes[0]['pid'] if processes else 'PID'}")
        
        try:
            time.sleep(30)  # Actualiza cada 30 segundos
        except KeyboardInterrupt:
            print("\n👋 Monitor terminado por el usuario")
            break

def kill_scraper_processes(force=False):
    """Termina todos los procesos del scraper"""
    processes = find_scraper_processes()
    
    if not processes:
        print("⚪ No hay procesos del scraper para terminar")
        return
    
    signal_type = signal.SIGKILL if force else signal.SIGTERM
    signal_name = "SIGKILL (forzado)" if force else "SIGTERM (normal)"
    
    print(f"🛑 Terminando {len(processes)} proceso(s) del scraper con {signal_name}...")
    
    for proc_info in processes:
        try:
            proc_info['process'].send_signal(signal_type)
            print(f"✅ Señal enviada a PID {proc_info['pid']}")
        except (psutil.NoSuchProcess, psutil.AccessDenied) as e:
            print(f"❌ Error terminando PID {proc_info['pid']}: {e}")
    
    # Espera un momento y verifica
    time.sleep(3)
    remaining = find_scraper_processes()
    
    if remaining:
        print(f"⚠️ {len(remaining)} proceso(s) aún ejecutándose")
        if not force:
            print("💡 Usa 'python monitor_scraper.py --force' para terminación forzada")
    else:
        print("✅ Todos los procesos del scraper terminados")

def main():
    if len(sys.argv) > 1:
        if sys.argv[1] == "--kill":
            kill_scraper_processes(force=False)
        elif sys.argv[1] == "--force":
            kill_scraper_processes(force=True)
        elif sys.argv[1] == "--help":
            print("Uso:")
            print("  python monitor_scraper.py          # Monitorear procesos")
            print("  python monitor_scraper.py --kill   # Terminar procesos normalmente")
            print("  python monitor_scraper.py --force  # Terminar procesos forzadamente")
        else:
            print("❌ Opción no reconocida. Usa --help para ver opciones disponibles")
    else:
        monitor_scrapers()

if __name__ == "__main__":
    main() 