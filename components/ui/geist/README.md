# Geist adaptado a Agrocamiones

Sistema visual utilizado en Inicio, Tienda y Cotización, con referencia visual independiente en `/design-system/tienda-geist`. Son componentes propios de React y CSS Modules basados en las guías públicas; no son una distribución oficial de los componentes internos de Vercel.

## Fundamentos

- Colores por rol: superficies y bordes neutros, texto azul `#0d3158`, acciones verdes `#114c35` y cotización amarilla `#f7bd22`.
- Dos superficies, bordes de intensidad progresiva y sombras solo cuando la elevación ayuda a distinguir una tarjeta o un diálogo.
- Geist Sans para toda la interfaz, incluidos códigos SKU y referencias, sin fuentes monoespaciadas. Los archivos se sirven localmente desde `public/fonts/geist`, con su licencia SIL OFL.
- Jerarquía: encabezado de página 34–46 px, sección 15 px, producto 17 px, controles 13–14 px y metadatos 10–12 px. Pesos 400–550, sin convertir todo el contenido en títulos.
- Espaciado en múltiplos de 4 px. Esquinas cuadradas por la preferencia acordada para Agrocamiones, adaptando los radios originales de Geist.
- Foco visible, controles semánticos, diálogo nativo con Escape y restauración de foco, y animaciones que respetan `prefers-reduced-motion`.

## Diseño atómico

| Nivel | Ubicación | Responsabilidad |
| --- | --- | --- |
| Fundamentos | `geist.module.css` | Tipos, colores, espacios, superficies y estados |
| Átomos | `button.tsx`, `badge.tsx` | Controles reutilizables sin datos del catálogo |
| Moléculas compartidas | `search-field.tsx`, `dialog.tsx`, `toast.tsx` | Interacciones accesibles que componen controles |
| Moléculas de tienda | `app/(tienda)/components/molecules/catalog-product-card.tsx` | Imagen, nombre, códigos y acción de un producto |
| Organismos | `app/(tienda)/components/organisms/` | Cabecera, footer, hero, proceso de cotización, filtros y detalle |
| Plantillas | `app/(tienda)/components/templates/` | Composición compartida, catálogo real, cotización y propuesta |
| Página | `app/(propuestas)/design-system/tienda-geist/page.tsx` | Ruta y metadatos |

Los productos y cantidades de `/design-system/tienda-geist` son de demostración. Esa ruta no inserta datos ni modifica el carrito real. `/tienda` utiliza PostgreSQL, búsqueda y filtros por URL, ordenación global, total de coincidencias y paginación. Su selección se conserva en el carrito compartido con `/cotizacion`.

Las imágenes y los nombres del catálogo enlazan a `/tienda/[id]`. La plantilla `product-detail.tsx` compone la galería, identificación, características y panel de cotización con los controles compartidos. La galería admite miniaturas y ampliación en diálogo. `getPublicProduct` consulta únicamente productos publicados, sanea la descripción y proyecta solo campos públicos. La cantidad elegida se suma al carrito existente, hasta 99 unidades por producto. El catálogo usa «productos» como término general para incluir repuestos e insumos; los servicios no se presentan como artículos de tienda sin datos que los respalden.

El hero de Inicio mantiene su imagen, degradado, dimensiones y distribución; solo adapta tipografía y controles. En móvil se reserva espacio para que el recuadro de asesoría no tape las acciones.

No se muestran precios internos, existencias ni métricas de ventas ficticias. El cambio de diseño no implementa el registro interno de solicitudes ni la carga de adjuntos: el formulario actual continúa por WhatsApp.

## Fuentes

- [Introducción oficial](https://vercel.com/geist/introduction)
- [Colores](https://vercel.com/geist/colors)
- [Tipografía](https://vercel.com/geist/typography)
- [Superficies y elevación](https://vercel.com/geist/materials)
- [Botones](https://vercel.com/geist/button)
- [Fuente y licencia](https://github.com/vercel/geist-font)
- [Kit comunitario de Jonathan Pinto](https://www.figma.com/community/file/1330020847221146106/geist-design-system-vercel): referencia complementaria; la documentación vigente de Vercel determina los fundamentos.
