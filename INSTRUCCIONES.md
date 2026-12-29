# ZUVYKA SHOP: publicación (usa una computadora)

## 1. Publicar
No uses "arrastrar y soltar" de Netlify: no activa el servidor.
1. Descomprime el ZIP.
2. En github.com crea una cuenta y un repositorio nuevo. Elige "uploading an existing file", arrastra TODO el contenido de la carpeta y pulsa "Commit changes".
3. En app.netlify.com (plan Free): Add new project > Import an existing project > GitHub > tu repositorio > Deploy.
4. Project configuration > Environment variables: agrega ADMIN_PASSWORD (12 caracteres o más).
   Opcional, avisos al celular: instala la app ntfy, suscríbete a un tema secreto y largo, y agrega NTFY_TOPIC con ese nombre.
5. Elige el nombre del sitio (ej. zuvykashop) en Domain management.
6. Deploys > Trigger deploy (para aplicar las variables y el nombre).

## 2. Probar antes de compartir
- /admin/ : entra, pon precios, fotos y compra mínima, y guarda.
- / : sube una imagen y haz un pedido de prueba. Revisa que aparezca en /admin/.
- /vip/ : mira el video completo, reclama el cupón y canjéalo dos veces en /admin/ (la segunda debe rechazarse).

## 3. Tarjetas NFC
Enlace: https://TU-SITIO.netlify.app/vip/
Grábalo con la app NFC Tools: Escribir > Añadir registro > URL.
Define el nombre o dominio definitivo ANTES de grabar, y no bloquees las tarjetas hasta probarlas.

## 4. Google
1. search.google.com/search-console > Agregar propiedad > "Prefijo de la URL" > tu dirección.
2. Método "Etiqueta HTML": copia la etiqueta, pégala en public/index.html justo después de <head> (editar en GitHub y Commit). Espera el deploy y pulsa Verificar.
3. Sitemaps: envía sitemap.xml
4. Inspección de URLs: pega tu dirección > Solicitar indexación.
Aparecer en Google no es inmediato ni garantizado. NO agregues /vip/ a Search Console ni la enlaces.

## Costos
- Netlify Free: US$0, 300 créditos al mes con límite fijo. Cada publicación gasta 15 y cada GB de tráfico 20.
  Si se agotan, el sitio se pausa hasta el siguiente ciclo. Plan Personal: US$9/mes.
- GitHub y ntfy: gratis. Dominio propio (opcional): pago anual, revisa el precio antes de comprar.

## Cupones
Uno por número de WhatsApp, un solo canje. El número no se verifica por SMS: antes de aplicar el descuento, confirma que sea un cliente que compró.
