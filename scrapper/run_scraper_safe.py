#!/usr/bin/env python3
"""
Ejecutor Seguro del Scraper Ubuntu Law Python

Este script ejecuta el scraper con manejo de errores mejorado y monitoreo automático.

Uso:
    python run_scraper_safe.py [single|parallel] [workers] [max_pages]
"""

import sys
import time
import signal
import threading
import subprocess
from datetime import datetime

# Variable global para controlar la terminación
should_terminate = False

def signal_handler(signum, frame):
    """Maneja señales de terminación (Ctrl+C, etc.)"""
    global should_terminate
    print(f"\n🛑 Señal de terminación recibida ({signum})")
    print("🔄 Iniciando terminación segura del scraper...")
    should_terminate = True

def monitor_scraper_process(process):
    """Monitorea el proceso del scraper y detecta problemas"""
    start_time = time.time()
    last_output_time = time.time()
    
    while process.poll() is None and not should_terminate:
        current_time = time.time()
        runtime = current_time - start_time
        
        # Verifica si el proceso lleva mucho tiempo sin output
        if current_time - last_output_time > 1800:  # 30 minutos sin output
            print(f"⚠️ ADVERTENCIA: Scraper sin output por {(current_time - last_output_time)/60:.1f} minutos")
            print("💡 Considera usar Ctrl+C para terminación segura")
            last_output_time = current_time
        
        # Verifica si lleva demasiado tiempo ejecutándose
        if runtime > 14400:  # 4 horas
            print(f"⚠️ ADVERTENCIA: Scraper ejecutándose por {runtime/3600:.1f} horas")
            print("💡 Considera verificar si está en bucle infinito")
        
        time.sleep(60)  # Verifica cada minuto
    
    return process.poll()

def run_scraper_with_monitoring(mode="single", workers=3, max_pages=10):
    """Ejecuta el scraper con monitoreo automático"""
    print("🚀 Iniciando Ubuntu Law Python Scraper (Modo Seguro)")
    print("=" * 60)
    
    # Configura el comando
    if mode == "parallel":
        cmd = ["python", "main.py", "parallel", str(workers), str(max_pages)]
        print(f"📊 Modo: Paralelo ({workers} workers, máx {max_pages} páginas)")
    else:
        cmd = ["python", "main.py"]
        print(f"📊 Modo: Usuario único")
    
    print(f"🕐 Inicio: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"💻 Comando: {' '.join(cmd)}")
    print("=" * 60)
    
    try:
        # Inicia el proceso del scraper
        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            universal_newlines=True,
            bufsize=1
        )
        
        # Inicia el monitor en un hilo separado
        monitor_thread = threading.Thread(
            target=monitor_scraper_process, 
            args=(process,),
            daemon=True
        )
        monitor_thread.start()
        
        # Lee y muestra la salida en tiempo real
        while True:
            output = process.stdout.readline()
            
            if output == '' and process.poll() is not None:
                break
                
            if output:
                print(output.strip())
                
            if should_terminate:
                print("🛑 Terminando proceso del scraper...")
                process.terminate()
                
                # Espera un poco para terminación normal
                try:
                    process.wait(timeout=30)
                    print("✅ Scraper terminado normalmente")
                except subprocess.TimeoutExpired:
                    print("⚠️ Forzando terminación del scraper...")
                    process.kill()
                    process.wait()
                    print("✅ Scraper terminado forzadamente")
                break
        
        # Obtiene el código de salida
        return_code = process.poll()
        
        print("=" * 60)
        print(f"🏁 Fin: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        
        if return_code == 0:
            print("✅ Scraper completado exitosamente")
        elif should_terminate:
            print("🛑 Scraper terminado por el usuario")
        else:
            print(f"❌ Scraper terminado con código de error: {return_code}")
            
        return return_code
        
    except KeyboardInterrupt:
        print("\n🛑 Interrupción por teclado detectada")
        if 'process' in locals():
            print("🔄 Terminando proceso del scraper...")
            process.terminate()
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill()
        return 130  # Código estándar para interrupción por teclado
        
    except Exception as e:
        print(f"❌ Error ejecutando scraper: {e}")
        return 1

def main():
    """Función principal"""
    # Configura manejadores de señales
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # Nota: Para validar configuración, ejecuta: python check_config.py
    
    # Parsea argumentos
    mode = "single"
    workers = 3
    max_pages = 10
    
    if len(sys.argv) > 1:
        mode = sys.argv[1]
        if mode not in ["single", "parallel"]:
            print("❌ Modo debe ser 'single' o 'parallel'")
            return 1
    
    if len(sys.argv) > 2:
        try:
            workers = int(sys.argv[2])
        except ValueError:
            print("❌ Número de workers debe ser un entero")
            return 1
    
    if len(sys.argv) > 3:
        try:
            max_pages = int(sys.argv[3])
        except ValueError:
            print("❌ Máximo de páginas debe ser un entero")
            return 1
    
    # Ejecuta el scraper
    return run_scraper_with_monitoring(mode, workers, max_pages)

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code) 