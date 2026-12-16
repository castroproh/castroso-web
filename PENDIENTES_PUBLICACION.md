# Pendientes para la publicación comercial

Este documento describe el estado real de CASTROSO.JPG después de la actualización del portafolio individual. No habilites captación de datos ni presentes el aviso legal como aprobado sin información real y revisión adecuada.

## Estado del sitio

- Proyecto creativo independiente de Mateo.
- Siete proyectos publicados en el catálogo.
- Once servicios activos en tres líneas: desarrollo web, diseño gráfico y edición de contenido.
- Contacto directo mediante Instagram: `https://www.instagram.com/castroso.jpg/`.
- Sin formulario de contacto, newsletter, endpoints de captación ni analítica propia.
- Los precios se revisan por alcance; no se publican tarifas fijas.
- La edición audiovisual se realiza a partir de material proporcionado por el cliente; la grabación en locación no está incluida.

## Información pendiente del aviso de privacidad

- Identidad legal y domicilio del responsable para notificaciones.
- Medio de contacto válido para solicitudes de privacidad y derechos aplicables.
- Identificación de servicios de alojamiento y tratamiento de registros técnicos.
- Revisión del texto, finalidades, conservación y procedimientos aplicables con asesoría adecuada.
- Confirmar las condiciones de los servicios externos a los que enlaza el sitio, en particular Instagram.

No completar estos datos con información inventada ni publicar domicilio particular, escuela u horarios personales.

## Condiciones comerciales por definir antes de aceptar proyectos

- Precios, alcances, entregables y límites de revisiones.
- Fechas de entrega y disponibilidad real.
- Forma de aprobación y entrega de archivos.
- Condiciones de pago y formalización adecuadas para una persona menor de 18 años, con participación de una persona adulta responsable.

No publicar testimonios, métricas de ROI, resultados comerciales ni paquetes mensuales sin evidencia y aprobación.

## Instagram

- Exportar el carrusel de servicios con `npm run social:export`.
- Revisar visualmente los seis JPEG en `social/exports/instagram/`.
- Confirmar la bio, foto de perfil, enlace y destacadas.
- Publicar y fijar el carrusel inicial desde la cuenta autorizada.
- Preparar los casos de portafolio con archivos originales aprobados.

El plan y los textos iniciales están en [social/INSTAGRAM_LANZAMIENTO.md](social/INSTAGRAM_LANZAMIENTO.md).

## Publicación técnica

- El pull request #6 sigue en borrador.
- El workflow valida pull requests, pero no despliega desde ellos.
- El deploy de GitHub Pages se ejecuta al actualizar `main` o iniciar manualmente el workflow.
- Mantener el PR sin fusionar hasta que la revisión de privacidad y el estado de publicación se hayan resuelto.
- La URL predeterminada prevista es `https://castroproh.github.io/castroso-web/`; comprobarla en GitHub Pages después del despliegue, no anunciarla antes.

## Dominio propio

El dominio `castroso.jpg` es opcional. Solo configurarlo después de registrarlo, preparar los DNS y completar los ajustes de GitHub Pages descritos en [GUIA_DOMINIO_CASTROSO_JPG.md](GUIA_DOMINIO_CASTROSO_JPG.md).
