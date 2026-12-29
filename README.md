# Etikettendruck

Kleine Webseite, die Etiketten per Bluetooth auf einem NIIMBOT B1 Pro druckt. Sie gehört zu einer privaten Inventar-App.

- Keine Eingabefelder, kein Server, kein Speicher, keine Cookies, keine Netzwerkzugriffe
- Die Etiketten kommen als Bildpunkte im Teil hinter dem `#` der Adresse. Diesen Teil schickt der Browser an keinen Server.
- Angenommen werden nur Etiketten, die mit dem privaten Schlüssel der App unterschrieben sind (ECDSA P-256). Hier liegt nur der öffentliche Schlüssel, mit dem sich nichts unterschreiben lässt.
- Links gelten 24 Stunden.
- Nach dem Druck schließt sich die Seite. Der Rückweg steht im unterschriebenen Teil und darf nur zu einem Artefakt bei claude.ai führen.
- Gedruckt wird erst nach einem Tipp und der Druckerauswahl des Browsers.

Braucht Chrome (Android oder Computer). Tests: `python3 tests/test_druck.py`

Bluetooth-Treiber: [niimbot-web-bluetooth](https://github.com/iscarelli/niimbot-web-bluetooth) 2.7.0, MIT-Lizenz, eine Zeile geändert (kein Laden aus dem Netz). Kein Produkt von NIIMBOT.

`app/` ist eine installierbare Startseite (Symbol und Name). Sie leitet zu genau einer Adresse weiter. Deren Kennung steht hier nur als Prüfsumme und wird nur auf dem Gerät des Besitzers gespeichert.
