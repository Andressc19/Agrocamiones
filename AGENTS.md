<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Agrocamiones: contexto de desarrollo

- Antes de iniciar una tarea, lee `../documentacion/ESTADO-PROYECTO.md` y las historias/decisiones relacionadas.
- Sigue `../documentacion/METODOLOGIA-ITERATIVA-IA.md`: hay un solo desarrollador (el usuario) y una tarea activa a la vez; no agregues ceremonias de equipo ni abras preguntas que no bloqueen la tarea actual.
- La fuente funcional autorizada es `../documentacion/hu_source/`; `../documentacion/out/` se genera con los scripts y no se edita manualmente.
- El catálogo público nunca debe revelar precios internos. Los permisos y precios por cotización aprobados están resumidos en el estado y en las decisiones D1-D16.
- El acceso `/login` y la protección de `/admin` usan Better Auth. El listado, alta y edición rápida de productos consultan y guardan en PostgreSQL; cada Server Action debe verificar su propia sesión y rol `admin`. El alta y el panel lateral permiten cargar o reemplazar la imagen principal. En desarrollo, las imágenes se guardan en `.local-storage/product-images` mediante `lib/storage/product-images.ts` y se sirven por una ruta autenticada. Mantén esta interfaz de almacenamiento para sustituir el adaptador local por Vercel Blob antes del despliegue. No inventes existencias: el módulo de inventario se implementará aparte.
- La base local será PostgreSQL, con Drizzle para esquema y migraciones para conservar compatibilidad con PostgreSQL administrado en Vercel. No introduzcas secretos reales ni supongas que hay una conexión en la nube.
- El código usa Next.js App Router, TypeScript y Tailwind CSS. Consulta primero la documentación instalada en `node_modules/next/dist/docs/` cuando modifiques convenciones de Next.js.
- En formularios, presenta la ayuda contextual de un campo con un icono `?` y tooltip al pasar el cursor o enfocar el icono; evita dejar instrucciones auxiliares fijas debajo del campo. Mantén visibles errores, validaciones y avisos operativos que el usuario necesita atender.
- Dirección visual del panel: estilo de dashboard limpio inspirado en las referencias aportadas; verde bosque en la navegación, acentos verde hoja/oliva, fondo crema y tarjetas blancas. Prioriza tipografía legible, controles grandes, etiquetas visibles y español cotidiano. Los indicadores deben salir de datos reales; no inventes métricas de ventas o inventario.
- En el alta de productos, el selector de categorías permite buscar varias categorías y proponer una nueva. Las categorías nuevas se guardan al mismo tiempo que el producto, dentro de la transacción, para evitar categorías huérfanas si se cancela el formulario.
- Las marcas están normalizadas en `brands`; los productos guardan `brand_id`. Usa el selector de marcas en alta y edición; al crear una marca, normaliza espacios, Unicode y mayúsculas para reutilizar el registro existente. No vuelvas a guardar una marca como texto libre en `products`.
- La descripción del producto se edita con Tiptap y se guarda como HTML dentro de la columna `description` existente. El servidor debe sanearla con la lista de etiquetas y estilos permitidos antes de persistirla; admite texto plano legado.
