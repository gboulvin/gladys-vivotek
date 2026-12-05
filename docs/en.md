# VIVOTEK

VIVOTEK IP cameras: still images and motion detection, on your local network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **VIVOTEK** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in the camera **address** (IP or host name), the **user** and **password** of the camera, and the **authentication** method (digest, or basic for older firmware). Save, then press **Test the connection**. The camera must be reachable from the Gladys machine; everything stays on your local network, nothing goes through a cloud. If snapshots fail, lower the **snapshot resolution** (Gladys refuses images over 150 KB).

## Usage

After saving, the camera is discovered through its serial number and shows up in the Discovery tab. It provides an **image** (a snapshot published every minute, and a fresh one when you open the live view) and a **motion detection** switch that turns the camera's own detection on or off. One camera is supported per integration. The continuous video stream is not carried by Gladys: open `rtsp://<address>:554/live.sdp` in a video player.

## Scenes and dashboards

**Triggers:** _Camera offline_ and _Camera back online_ (variables: camera, model). **Actions:** _Take a snapshot_ (outputs: captured, size in KB) and _Set motion detection_. **Widget:** _Camera_ shows the latest snapshot, the connection and detection state, with buttons to toggle detection and refresh the image.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-vivotek/issues).
