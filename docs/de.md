# VIVOTEK

VIVOTEK-IP-Kameras: Standbilder und Bewegungserkennung im lokalen Netzwerk.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **VIVOTEK** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container startet: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie die **Adresse** der Kamera (IP oder Hostname), **Benutzer** und **Passwort** sowie die **Authentifizierung** ein (Digest, oder Basic bei älterer Firmware). Speichern Sie und klicken Sie auf **Verbindung testen**. Die Kamera muss vom Gladys-Rechner erreichbar sein; alles bleibt in Ihrem lokalen Netzwerk, nichts läuft über eine Cloud. Schlagen Bilder fehl, verkleinern Sie die **Bildauflösung** (Gladys lehnt Bilder über 150 KB ab).

## Verwendung

Nach dem Speichern wird die Kamera über ihre Seriennummer erkannt und erscheint im Tab Erkennung. Sie liefert ein **Bild** (jede Minute ein Schnappschuss und ein frisches Bild beim Öffnen der Live-Ansicht) und einen Schalter **Bewegungserkennung**, der die kameraeigene Erkennung ein- oder ausschaltet. Pro Integration wird eine Kamera unterstützt. Der Videostream wird nicht über Gladys übertragen: öffnen Sie `rtsp://<Adresse>:554/live.sdp` in einem Videoplayer.

## Szenen und Dashboards

**Auslöser:** _Kamera offline_ und _Kamera wieder online_ (Variablen: Kamera, Modell). **Aktionen:** _Schnappschuss aufnehmen_ (Ausgaben: aufgenommen, Größe in KB) und _Bewegungserkennung einstellen_. **Widget:** _Kamera_ zeigt den letzten Schnappschuss, Verbindungs- und Erkennungsstatus, mit Schaltflächen zum Umschalten der Erkennung und zum Aktualisieren des Bildes.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-vivotek/issues).
