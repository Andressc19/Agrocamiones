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

### Consejos del entorno de desarrollo

- Es una aplicación de un solo paquete con Next.js App Router, TypeScript y Tailwind CSS. Usa `npm`; no hay workspace de pnpm, Turbo ni Vite.
- Next.js está fijado en `16.5.0` en `package.json` y bloqueado en `package-lock.json`. Usa `npm ci` para instalar las dependencias exactas.
- Ejecuta `npm run dev` para iniciar la aplicación.
- PostgreSQL 17 corre localmente en Docker: `npm run db:up` lo inicia y `npm run db:down` lo detiene. Usa `npm run db:migrate` para aplicar migraciones y `npm run db:studio` para inspeccionar el esquema.
- Las variables locales van en `.env`; no publiques secretos. `.env.example` contiene valores de ejemplo.
- El usuario trabaja con otro desarrollador y dispone de poco tiempo para planificar tareas. No conviertas todas las historias de usuario en un backlog técnico por adelantado; desglosa solo la historia que se vaya a trabajar ahora.
- Para iniciar una tarea, resume el resultado esperado, el alcance, los archivos probables y cómo verificarlo. Comparte ese resumen con el otro desarrollador para evitar que ambos trabajen en los mismos archivos.
- Al guiar al desarrollador junior, divide el trabajo en pasos pequeños, da los comandos concretos y explica qué resultado esperar. No le asignes cambios de esquema, migraciones, autenticación o resolución de conflictos riesgosos sin coordinar una revisión.
- Cada persona o agente usa su propio clon o worktree y una rama por tarea; no editen el mismo directorio de trabajo en paralelo. Coordinen especialmente cambios en `package.json`/`package-lock.json`, `app/globals.css`, `lib/db/schema.ts`, `lib/db/migrations` y `AGENTS.md`.

### Instrucciones de verificación

- Ejecuta `npm run lint` y `npx tsc --noEmit` después de cambios de código.
- Ejecuta `npm run audit` para revisar código muerto, duplicación, tipos, ESLint y consistencia de las migraciones Drizzle. También puedes ejecutar cada paso con `npm run audit:dead`, `npm run audit:duplicates`, `npm run audit:types`, `npm run audit:lint` y `npm run audit:database`.
- Trata los resultados de Knip y jscpd como candidatos para revisar, no como autorización para borrar. Antes de retirar archivos, exports o dependencias, busca referencias estáticas y dinámicas, puntos de entrada de Next.js, imports dinámicos, configuración y usos externos. No elimines código solo porque una herramienta lo reporte.
- Al reemplazar o consolidar código, verifica que el comportamiento existente siga cubierto y no dejes implementaciones antiguas, imports sin uso ni archivos temporales.
- PostgreSQL usa Drizzle y Docker; `audit:database` comprueba la consistencia de las migraciones con Drizzle. No ejecutes comandos de Supabase ni agregues herramientas de Supabase: este proyecto no usa Supabase.
- No hay CI configurada actualmente. Si se incorpora una pipeline, agrega allí las auditorías y distingue hallazgos preexistentes de los introducidos por el cambio.
- `npm run build` está disponible para verificar una compilación de producción cuando el cambio afecte rutas, configuración o build.
- El repositorio no tiene actualmente un script de pruebas automatizadas ni una configuración de CI. No inventes comandos de pruebas.
- Si una verificación falla, corrige el problema antes de presentar el cambio para revisión.

### Reglas funcionales y técnicas

- Las funciones exportadas de servicios, consultas o integraciones deben llevar un docstring JSDoc breve en español. Explica su propósito y cualquier comportamiento, límite o efecto secundario relevante; no repitas información que ya expresan los tipos ni documentes helpers privados obvios. Mantén el docstring actualizado junto con la función.
- El catálogo público nunca revela precios internos. No inventes existencias ni métricas de ventas; el módulo de inventario se implementará aparte.
- Better Auth protege `/admin`. Cada Server Action verifica su propia sesión y el rol `admin`.
- PostgreSQL y Drizzle gestionan los datos y migraciones. No supongas que existe una conexión a una base de datos en la nube.
- Genera las migraciones nuevas con `npm run db:generate -- --name=<nombre_descriptivo>` y usa `snake_case` para indicar el cambio, por ejemplo `add_product_brands`. No renombres migraciones ya aplicadas ni edites manualmente el journal de Drizzle.
- Las imágenes se guardan localmente durante el desarrollo en `.local-storage/product-images` mediante `lib/storage/product-images.ts` y se sirven por una ruta autenticada. Conserva esta interfaz para cambiar a Vercel Blob antes del despliegue.
- El selector de categorías permite buscar y elegir varias categorías activas, pero no crearlas. Las categorías se crean, renombran y desactivan en Configuración (`/admin/settings`), solo por un admin.
- Las marcas se normalizan en `brands` y los productos guardan `brand_id`. El selector de marcas solo elige marcas activas; se crean y administran en Configuración. Al crear una, normaliza espacios, Unicode y mayúsculas para evitar duplicados.
- La descripción usa Tiptap y se guarda como HTML en `products.description`. El servidor debe sanear etiquetas y estilos permitidos antes de guardar, y admitir texto plano legado.

### Uso de IA por desarrolladores en formación

- Antes de editar, lee estas reglas y revisa el código existente relacionado. No generes una implementación nueva sin comprobar primero cómo resuelve el proyecto ese mismo problema.
- Trabaja solo en la tarea acordada. Antes de tocar archivos, explica en español sencillo qué vas a cambiar, qué archivos esperas modificar y cómo comprobarás el resultado. Si la tarea es grande, divídela en pasos pequeños y termina uno antes de ampliar el alcance.
- No entregues código que la persona no pueda entender. Explica brevemente las decisiones nuevas y los conceptos necesarios; si falta información sobre el comportamiento esperado, dilo en lugar de inventarlo.
- No aceptes código generado a ciegas: revisa el diff completo, comprueba que cada cambio corresponde a la tarea y elimina cambios accidentales. No hagas refactorizaciones, mejoras visuales ni limpiezas que no se hayan pedido.
- No silencies errores con `any`, aserciones de tipo, `@ts-ignore`, desactivaciones de ESLint o cambios de configuración sin justificar primero la causa y una alternativa segura.
- Antes de cambiar autenticación, permisos, esquema, migraciones, dependencias o almacenamiento, explica el impacto y coordina la revisión con el responsable. Nunca inventes datos, secretos o requisitos.
- Si se propone borrar datos o archivos, usar `git reset --hard`, `git clean`, `push --force`, editar una migración ya aplicada o modificar producción, detente: explica el riesgo y propone un procedimiento seguro. No ejecutes esas acciones por iniciativa propia.
- Si un comando falla, no ocultes el error ni declares que pasó. Explica qué verificaba, qué falló y cuál es el siguiente paso seguro.
- Al terminar, resume en español sencillo qué cambió, por qué, qué comandos ejecutaste y sus resultados. Señala cualquier parte que necesite revisión de una persona con más experiencia.

### Organización del código

- Mantén los componentes de una funcionalidad junto a su módulo, por ejemplo, en `app/admin/products`.
- Coloca en `components/ui` los componentes de interfaz que no dependan de entidades, acciones, consultas ni nombres de campos de un módulo específico. Usa `components/layout` para estructuras reutilizables de navegación y distribución.
- Extrae una abstracción compartida cuando exista comportamiento duplicado o un caso de reutilización claro. Evita generalizar componentes antes de que sus comportamientos estén definidos.
- Cuando dos componentes de dominio compartan una interacción, comparte esa interacción y conserva adaptadores específicos para sus reglas y campos del formulario.
- Los componentes compartidos reciben sus datos y acciones mediante props; no importan consultas, Server Actions ni lógica de autorización de un módulo.
- Mantén las páginas enfocadas en componer la interfaz. Ubica las lecturas de datos en `lib/<dominio>/queries.ts`, las mutaciones de Next.js en `actions.ts`, el parseo y construcción de URL en módulos del dominio y las funciones puras reutilizables en `lib/utils`.
- Usa nombres de archivo que describan la responsabilidad: `queries.ts` para lecturas, `actions.ts` para Server Actions, `urls.ts` para funciones de URL y `utils` para utilidades puras. Evita nombres genéricos como `service.ts` cuando un nombre más preciso aclare qué hace el módulo.
- Define los valores finitos compartidos en una constante con un tipo derivado; evita repetir cadenas de estado. Para banderas en URL, comprueba la presencia del parámetro en vez de comparar con `"1"`.
- Usa `lucide-react` para iconos. Evita crear mapas locales de SVG si el icono existe en la librería.
- Las reglas propias del proyecto en `AGENTS.md` se escriben en español y no deben enlazar archivos ubicados fuera del repositorio.

### Interfaz

- Los placeholders deben usar peso regular (400), sin heredar el peso de labels o botones. Mantener esta regla en toda la app y en próximos cambios.

- En cada campo de formulario, conserva un label visible y agrega ayuda contextual (?) accesible al pasar el cursor o enfocar con teclado. Incluye placeholders con ejemplos cuando el tipo de control los admita; no sustituyen el label ni deben contener instrucciones indispensables. Aplica esta convención a nuevas features y correcciones.
- Los listados editables que pueden crecer, como productos de una cotización, deben tener altura limitada y scroll interno accesible por teclado para evitar alargar toda la página.

- En formularios, muestra ayuda contextual mediante un icono `?` con tooltip al pasar el cursor o enfocar; evita instrucciones auxiliares fijas. Mantén visibles errores y avisos que la persona necesita atender.
- Mantén la dirección visual acordada: interfaz sobria, tonos verdes, fondo crema y tarjetas blancas; tipografía legible, controles compactos y español cotidiano.

### Trazabilidad de HU con herramientas existentes

- La autoridad son las HU completas actualizadas con el cliente; su ubicación y procedencia están documentadas en `docs/observabilidad.md`. El MVP antiguo con carrito no define el alcance vigente.
- Consultar `docs/observabilidad.md` y las HU afectadas antes de implementar. Los IDs originales se conservan en `docs/traceability/historias.sdoc`.
- Actualizar estado, brechas y relaciones `File` al cambiar una funcionalidad; no confundir `base/modified/new` con implementación. No evaluado, Pendiente, Parcial, Implementado y Verificado tienen significados distintos.
- Antes de afirmar vigencia, comparar los SHA256 del manifiesto con las fuentes de HU. La importación inicial no se sincroniza sola. Si una fuente cambió, actualizar su texto y hash conservando criterios e identidad.
- Ejecutar `npm run trace:check`, `npm run arch:check` y regenerar `npm run arch:graph` para cambios que afecten requisitos o dependencias. `arch:json` produce información estructurada utilizable por cualquier agente.
- No marcar Verificado por tener archivos, pasar tipos/lint o cerrar una tarea. Registrar criterios comprobados, evidencia, fecha y revisión de código. Mantener Sin verificar si faltan pruebas de aceptación.
- Usar StrictDoc y dependency-cruiser tal como están: no crear otro dashboard, MCP ni adaptador de resultados de pruebas. No incluir secretos, datos de clientes ni credenciales en sus informes.

### Revisión y commits

- Usa Conventional Commits, por ejemplo `feat(catalog): add product image gallery`.
- No trabajes directamente sobre `master`. Parte de `origin/master` actualizado y crea una rama propia por cambio; integra el trabajo mediante Pull Request revisado.
- Antes de integrar, actualiza tu rama con `origin/master`, resuelve conflictos en tu rama y ejecuta `npm run audit` y las verificaciones pertinentes. No reescribas ni fuerces el historial de ramas compartidas; nunca uses `push --force` sobre `master`.
- Coordina antes de cambiar dependencias o esquema. No generes migraciones en paralelo ni edites migraciones que ya se aplicaron; primero integra la rama base y luego genera la migración necesaria.
- Si hay un conflicto que no puedas resolver con certeza, conserva ambas versiones y pide coordinación; no uses `git reset --hard`, no descartes cambios ajenos y no elimines archivos para resolverlo rápido.
- No hagas commits automáticamente. Completa el cambio, verifica el código y presenta un resumen para que el usuario lo revise.
- Antes de `git commit`, pregunta explícitamente si el cambio está bien o si desea ajustes. Espera su aprobación clara; si solicita cambios, aplícalos y vuelve a pedir aprobación antes del commit.
- Los comentarios sobre la interfaz no cuentan como aprobación de commit salvo que el usuario confirme que autoriza registrar el cambio en Git.
