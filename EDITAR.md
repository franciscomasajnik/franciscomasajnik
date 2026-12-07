# DEKA — sitio web

Sitio estático de DEKA (estación de trabajo para postprocesado de impresión 3D). Todo vive en `site/`.

## Editar contenido

Casi todo se cambia en **`site/content.js`**: título, slogan, textos, medidas, equipo, colores, tipografía, WhatsApp/Instagram y opciones del pedido.

- **Tipografía**: elegí una fuente en fonts.google.com y pegá su nombre en `tema.fuente` (y `fuenteTitulos` si querés otra para títulos) y el link en `tema.fuenteUrl`.
- **Colores de la página**: `tema.acento` (azul), `tema.celeste`, `tema.fondo`, etc.
- **Contacto**: `contacto.whatsapp` (con código de país, sin `+` ni espacios) e `instagram` (sin `@`).
- **Colores del producto**: lista `colores` (cada uno con su render en `site/img/`).
- **Fotos**: lista `fotos`.

Modelos 3D en `site/models/` (`.glb`, exportados del OBJ de Rhino). Planos en `site/img/planos/`.

## Ver el sitio en la compu

```powershell
python -m http.server 8767 --directory site
```

y abrir http://localhost:8767 (hace falta un servidor; abriendo el `index.html` directo los modelos no cargan).

## Publicar en GitHub Pages

El workflow `.github/workflows/pages.yml` publica `site/` cada vez que se sube un cambio a `main`.

Configuración (una sola vez, la hace el dueño del repo):

1. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Para que otra cuenta pueda subir cambios: **Settings → Collaborators → Add people**.
3. La URL queda en `https://franciscomasajnik.github.io/franciscomasajnik/`. Si se quiere `https://franciscomasajnik.github.io/` a secas, renombrar el repo a `franciscomasajnik.github.io`.
