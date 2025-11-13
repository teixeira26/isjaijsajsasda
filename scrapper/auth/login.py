from playwright.async_api import async_playwright
from config import USERNAME, PASSWORD, LOGIN_URL
import time

async def login_and_get_all_htmls():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()

        # Login
        await page.goto(LOGIN_URL)
        await page.fill('input[name="username"]', USERNAME)
        await page.fill('input[name="password"]', PASSWORD)
        await page.click('input[type="submit"]')
        await page.wait_for_url("**/portalpjn.pjn.gov.ar/**", timeout=15000)

        # Ir a la lista de expedientes
        await page.goto("https://scw.pjn.gov.ar/scw/consultaListaRelacionados.seam")
        await page.wait_for_selector("table")

        html_pages = []

        while True:
            await page.wait_for_selector("table")
            html_pages.append(await page.content())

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
                    print("Error al hacer click en 'Siguiente':", e)
                    break
            else:
                break

        await browser.close()
        return html_pages
