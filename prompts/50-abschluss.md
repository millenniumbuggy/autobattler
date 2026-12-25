# Auftrag 50: Abschluss

Voraussetzung: Auftrag 49. Keine neuen Funktionen.

1. Vergleiche docs/GAME_DESIGN.md Abschnitt für Abschnitt mit dem Code. Weicht etwas ab, gilt der Code. Korrigiere das Dokument und nenne jede Korrektur im Bericht.
2. Suche nach Resten: ungenutzte Exporte, ungenutzte CSS-Regeln, Dateien ohne Verweis. Entferne sie. Die Dateien in prompts/ bleiben alle.
3. Entferne am Ende von src/app.js die Zeile mit globalThis.probe. Sie diente nur meiner Prüfung.
4. README.md stimmt mit dem Stand überein.
5. Prüfe mit npm start und curl, dass jede verwiesene Datei mit Status 200 antwortet.
6. Öffne einen Pull Request gegen den Hauptzweig, wenn deine Umgebung das kann. Beschreibe darin in höchstens zehn Zeilen, was neu ist. Führe ihn nicht zusammen.

Der Abschlussbericht nennt:
- Zahl der Tests und die Ausgabe von npm run check,
- jede Stelle, an der du von einer Vorlage abgewichen bist, mit Grund,
- was du nicht prüfen konntest. Wenn du keinen Browser hast, sag das.
