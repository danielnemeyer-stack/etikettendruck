# Etikettendruck

Kleine Webseite, die Etiketten per Bluetooth auf einem NIIMBOT B1 Pro druckt. Sie gehört zu einer privaten Inventar-App.

- Keine Eingabefelder, kein Server, kein Speicher, keine Cookies, keine Netzwerkzugriffe
- Die Etiketten kommen als Bildpunkte im Teil hinter dem `#` der Adresse. Diesen Teil schickt der Browser an keinen Server.
- Angenommen werden nur Etiketten, die mit dem privaten Schlüssel der App unterschrieben sind (ECDSA P-256). Hier liegt nur der öffentliche Schlüssel, mit dem sich nichts unterschreiben lässt.
- Links gelten 24 Stunden. Chrome behält eine aufgerufene Adresse samt Etikett in seinem Verlauf; über Firefox und die Druck-App entsteht dieser Eintrag nicht.
- Browserrechte (Bluetooth, Zwischenablage) gelten für die ganze Adresse danielnemeyer-stack.github.io. Dort keine anderen Seiten mit fremdem Code veröffentlichen.
- Am Handy schließt sich die Seite nach dem Druck. Am Computer bleibt sie offen und mit dem Drucker verbunden: Jedes weitere Etikett öffnet kurz einen Tab, der den unterschriebenen Text an die offene Seite übergibt (`BroadcastChannel`, nur Seiten dieser Adresse im selben Browser) und sich schließt. Die offene Seite prüft es noch einmal vollständig und druckt im Hintergrund. Bei einem Fehler druckt nichts mehr von selbst.
- Der Rückweg steht im unterschriebenen Teil und darf nur zu einem Artefakt bei claude.ai führen.
- Der erste Druck braucht einen Tipp und die Druckerauswahl des Browsers. Ausnahme: Ist in Chrome `chrome://flags/#enable-web-bluetooth-new-permissions-backend` eingeschaltet, merkt sich Chrome den erlaubten Drucker, und auch das erste geprüfte Etikett druckt sofort.

Gedruckt wird in Chrome (Android oder Computer), weil Firefox kein Bluetooth anbietet. Andere Browser geben ein schon geprüftes Etikett weiter:

- **Computer:** `druck/` ist eine installierbare Druck-App (einmal in Chrome öffnen, „Druck-App installieren“). In Firefox legt „In der Druck-App öffnen“ den unterschriebenen Link in die Zwischenablage und startet `web+etikett:`. Die Druck-App holt den Link dort ab und prüft ihn von vorn. Anderer Inhalt der Zwischenablage wird verworfen und nie angezeigt. Nach dem Abholen leert sie die Zwischenablage.
- **Android:** „In Chrome öffnen“ startet Chrome mit demselben Link.

`druck/index.html` ist `index.html` plus Manifest; der Test prüft die Gleichheit.

Tests: `python3 tests/test_druck.py`, mit echtem Firefox zusätzlich `FIREFOX=… GECKO=…` (geckodriver, selenium)

Bluetooth-Treiber: [niimbot-web-bluetooth](https://github.com/iscarelli/niimbot-web-bluetooth) 2.7.0, MIT-Lizenz, zwei Stellen geändert (kein Laden aus dem Netz; kurze Pausen laufen in verdeckten Tabs ohne gebremsten Zeitgeber). Kein Produkt von NIIMBOT.

`app/` ist eine installierbare Startseite (Symbol und Name). Sie leitet zu genau einer Adresse weiter. Deren Kennung steht hier nur als Prüfsumme und wird nur auf dem Gerät des Besitzers gespeichert.
