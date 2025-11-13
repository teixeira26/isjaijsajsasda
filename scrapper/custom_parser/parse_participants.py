from bs4 import BeautifulSoup

def parse_participants(html_pages):
    participants = []
    
    for html in html_pages:
        soup = BeautifulSoup(html, "html.parser")
        tabla = soup.find("table", {"id": "expediente:participantsTable"})
        if not tabla:
            continue

        # Process each main participant row
        main_rows = tabla.select("tbody[id$=':tb'] > tr")
        for main_row in main_rows:
            try:
                # Get type and name from the main row
                tipo = main_row.select_one("td span.font-strong").get_text(strip=True)
                nombre = main_row.select("td span.font-strong")[1].get_text(strip=True)
                
                # Create the main participant
                main_participant = {
                    "type": tipo,
                    "name": nombre,
                    "emails": [],
                    "contacts": []
                }
                participants.append(main_participant)
                
                # Get the associated rows (lawyers, etc)
                row_id = main_row.get("id")
                if row_id:
                    index = row_id.split(":")[-1]
                    associated_tbody = tabla.find("tbody", {"id": f"expediente:participantsTable:{index}:j_idt289:c"})
                    if associated_tbody:
                        associated_rows = associated_tbody.select("tr[id$=':b']")
                        for assoc_row in associated_rows:
                            try:
                                cols = assoc_row.find_all("td", class_="rf-cst-c")
                                if len(cols) >= 4:
                                    # Extract data from columns
                                    assoc_type = cols[0].get_text(strip=True)
                                    assoc_name = cols[1].get_text(strip=True)
                                    book_folio = cols[2].get_text(strip=True)
                                    iej = cols[3].get_text(strip=True)
                                    
                                    # Create the associated participant
                                    associated = {
                                        "type": assoc_type,
                                        "name": assoc_name,
                                        "parentRow": main_participant,  # This will be replaced with ObjectId in sync
                                        "emails": [],
                                        "contacts": []
                                    }
                                    participants.append(associated)
                            except Exception as e:
                                print(f"[ERROR] Parsing associated participant row: {e}")
            except Exception as e:
                print(f"[ERROR] Parsing main participant row: {e}")
                
    return participants 