# Chaos Crew Fotobox – Version 0.7

## Neu in 0.7

- Je Album ein eigenes Startbild für Hoch- und Querformat
- Startbild wahlweise bildschirmfüllend oder vollständig sichtbar
- Eigener Startknopf-Text und Hinweis je Album
- Bewegter Anlockmodus mit wechselnden Texten
- Zufällige Kamera-Animation vor dem Countdown
- Zufällige Sprüche wie „Bitte lächeln!“ oder „Cheese!“
- Optionale deutsche Sprachausgabe über die Stimme des Geräts
- Countdown, Ergebnisdauer, Rahmen und Ausgabearten je Album
- Eigener PNG-Rahmen je Album
- Alben umbenennen und löschen
- Optionaler Screen-Wake-Lock nach der ersten Bedienung

## Aktualisierung bei GitHub Pages

Im Hauptordner des Repositorys diese vier Dateien ersetzen:

- `index.html`
- `app.js`
- `styles.css`
- `sw.js`

Danach einmal mit `?v=0.7` öffnen. Beispiel:

`https://juliantannberg.github.io/Photobooth/?v=0.7`

## Hintergründe und Rahmen

Die hochgeladenen Startbilder und PNG-Rahmen werden lokal auf diesem Gerät im Browser gespeichert. Sie landen nicht automatisch in GitHub oder Supabase. Wird der Browser-Speicher gelöscht, müssen diese Design-Dateien erneut ausgewählt werden.

Die beigefügten Canva-Vorlagen zeigen die reservierte Zone für Startknopf, Hinweis und Status. Da Handys unterschiedliche Seitenverhältnisse haben, wichtige Motive mit etwas Abstand zu den Rändern platzieren.

## Ton

Die Sprachausgabe nutzt die auf Android installierte deutsche Stimme. Sie kann je nach Gerät unterschiedlich klingen. Die Ausgabe startet erst nach dem Tippen auf START, weil Browser Ton ohne vorherige Bedienung meist blockieren.

## Vollbild

Die Fotobox-PIN schützt die Einstellungen innerhalb der App. Um zusätzlich Home und Zurück zu sperren, muss Androids Funktion „App anheften“ verwendet werden.
