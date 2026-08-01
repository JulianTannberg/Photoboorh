# Chaos Crew Fotobox – erste lauffähige Version

Diese Version ist als installierbare Web-App (PWA) für ein Android-Handy gebaut.

## Bereits enthalten

- Startansicht für Hoch- und Querformat
- ein großer Startknopf; danach startet Kamera und Countdown automatisch
- Frontkamera mit gespiegelter Vorschau
- gespeichertes Foto nicht gespiegelt
- festes Fotoformat 3:4 hoch bzw. 4:3 quer
- Countdown 3, 5 oder 10 Sekunden
- Ergebnisanzeige 5, 10, 20 Sekunden oder bis „Weiter“
- eingebauter Chaos-Crew-Rahmen, kein Rahmen oder eigene PNGs
- lokale Speicherung und Upload-Warteschlange in IndexedDB
- optionaler Supabase-Upload
- QR-Code zu einem hochgeladenen Foto
- optional E-Mail, Teilen und Android-Druckdialog
- optionaler Webhook für Google-Fotos-Backup
- Offline-PWA; ausstehende Uploads werden später erneut versucht

## Wichtige Grenzen dieser ersten Version

- Die Kamera funktioniert nur über **HTTPS** oder auf `localhost`. Die Dateien müssen daher z. B. auf GitHub Pages, Netlify, Cloudflare Pages oder dem eigenen Server liegen.
- Der QR-Code wird derzeit über QuickChart erzeugt. Dafür muss Internet vorhanden sein. Die öffentliche Foto-URL wird dabei an den QR-Dienst übermittelt.
- Direkter E-Mail-Versand braucht eine eigene Edge Function/Webhook. Ohne Webhook öffnet die App die E-Mail-App mit dem Fotolink.
- Google Fotos braucht OAuth und eine serverseitige Funktion. Die Fotobox enthält dafür bereits das optionale Backup-Webhook-Feld, aber noch keine fertige Google-Anmeldung.
- „Drucken“ öffnet den Android-Systemdruckdialog. Vollautomatisches Drucken ohne Dialog ist in dieser PWA nicht enthalten.
- Die erreichbare Fotoauflösung hängt davon ab, welche Auflösung Chrome von der Frontkamera erhält. Die Ausgabe wird als 2400 × 3200 bzw. 3200 × 2400 gespeichert.

## Schnellstart ohne Upload

1. Den gesamten Ordner auf einen HTTPS-Webspace laden.
2. Die Seite mit Chrome auf dem Android-Handy öffnen.
3. Kamera erlauben.
4. Über das Chrome-Menü **„App installieren“** oder **„Zum Startbildschirm hinzufügen“** wählen.
5. In den Einstellungen Countdown, Anzeigedauer, Rahmen und Ausgabearten festlegen.

Kamera, Rahmen, lokale Warteschlange, Teilen und Druckdialog funktionieren ohne Supabase. QR-Code und Fotolink benötigen den Upload.

## Supabase Storage einrichten

1. Einen öffentlichen Storage-Bucket namens `photobooth` anlegen.
2. Im SQL-Editor den Inhalt aus `supabase-storage.sql` ausführen.
3. In der Fotobox unter Einstellungen eintragen:
   - Projekt-URL
   - Publishable Key oder älteren Anon Key
   - Bucket `photobooth`
4. „Fotos zu Supabase hochladen“ und bei Bedarf „QR-Code anzeigen“ aktivieren.

Der Publishable Key ist für Browser-Apps gedacht. Trotzdem darf die Upload-Policy nur genau den benötigten Zugriff erlauben. Die mitgelieferte Policy erlaubt anonyme JPG/PNG-Uploads in diesen Bucket; sie erlaubt kein Auflisten und kein Löschen.

## Eigene PNG-Rahmen

- Hochformat: transparentes PNG im Verhältnis **3:4**, empfohlen 2400 × 3200 px
- Querformat: transparentes PNG im Verhältnis **4:3**, empfohlen 3200 × 2400 px
- Transparente Flächen zeigen das Foto; Text und Logos werden dauerhaft in das gespeicherte JPG eingebrannt.

## SELPHY und Internet gleichzeitig

Am zuverlässigsten hängen Handy und SELPHY im gleichen WLAN, zum Beispiel an einem kleinen Reise-/LTE-Router. Wenn das Handy vorübergehend nur mit dem Drucker-WLAN verbunden ist, bleibt das Foto lokal in der Warteschlange und wird später hochgeladen.

## Datenschutz

Für Veranstaltungen sollte gut sichtbar darauf hingewiesen werden, wie lange die Fotos gespeichert werden, ob sie öffentlich per Link erreichbar sind und wie eine Löschung angefordert werden kann. Ein öffentlicher Supabase-Bucket bedeutet: Wer den individuellen Link kennt, kann das Bild öffnen.
