# VIVOTEK

Cámaras IP VIVOTEK: imágenes fijas y detección de movimiento en su red local.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **VIVOTEK** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca la **dirección** de la cámara (IP o nombre de host), el **usuario** y la **contraseña**, y el método de **autenticación** (digest, o basic en firmware antiguo). Guarde y pulse **Probar la conexión**. La cámara debe ser accesible desde la máquina de Gladys; todo queda en su red local, nada pasa por una nube. Si las imágenes fallan, reduzca la **resolución de imagen** (Gladys rechaza imágenes de más de 150 KB).

## Uso

Tras guardar, la cámara se descubre por su número de serie y aparece en la pestaña Descubrimiento. Ofrece una **imagen** (una instantánea cada minuto y una nueva al abrir la vista en vivo) y un interruptor de **detección de movimiento** que activa o desactiva la detección de la propia cámara. Se admite una cámara por integración. Gladys no transporta el vídeo continuo: abra `rtsp://<dirección>:554/live.sdp` en un reproductor de vídeo.

## Escenas y paneles

**Disparadores:** _Cámara sin conexión_ y _Cámara de nuevo en línea_ (variables: cámara, modelo). **Acciones:** _Tomar una instantánea_ (salidas: capturada, tamaño en KB) y _Ajustar detección de movimiento_. **Widget:** _Cámara_ muestra la última instantánea, el estado de la conexión y de la detección, con botones para alternar la detección y actualizar la imagen.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-vivotek/issues).
