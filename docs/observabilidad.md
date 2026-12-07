# Trazabilidad y arquitectura local

Se usan **StrictDoc 0.33.0** y **dependency-cruiser 18.9.0**. Son herramientas existentes: no se desarrolla un panel, servicio de negocio ni aplicación adicional. Las herramientas se instalan en `.local-storage/observability`, fuera de las dependencias compartidas de Next.js.

## Fuente de verdad

Las HU completas actualizadas con el cliente son la autoridad funcional. Sus fragmentos editables están en `../../documentacion/hu_source/hus/` desde este checkout. El PDF antiguo del MVP no define el flujo vigente: el catálogo no muestra precios y la operación se formaliza mediante cotización, conservando trazabilidad en la aplicación aunque la conversación ocurra en WhatsApp.

`docs/traceability/historias.sdoc` contiene una importación de las 117 HU, con texto íntegro y los mismos IDs. No sustituye a los originales ni autoriza modificar sus criterios. `source-manifest.json` guarda SHA256 de cada fragmento importado. Si cambia una HU, Codex debe cotejar el hash y actualizar su bloque antes de usar este informe como vigente; StrictDoc no sincroniza automáticamente esos Markdown externos.

El piloto inicial revisa 30 HU de catálogo, identificación, solicitudes y cotizaciones. Las demás figuran como **No evaluado**, que no equivale a pendiente. Los estados son revisión estática inicial, no aceptación del cliente.

## Abrir las vistas

Desde `worktrees/review-cotizaciones`, en PowerShell:

```powershell
npm run trace:serve
```

Abrir <http://127.0.0.1:5111>. El servidor nativo incluye edición, tabla, trazabilidad, estadísticas, búsqueda, cobertura de referencias al código y mapa de requisitos. `--watch` actualiza la vista al cambiar las especificaciones en disco. El servidor se limita a localhost; no publicarlo en la red.

En otra terminal:

```powershell
npm run arch:graph
npm run arch:serve
```

Abrir <http://127.0.0.1:5112/architecture.html>. Es el HTML interactivo nativo de dependency-cruiser, servido por `http.server` de Python. Permite resaltar dependencias. El archivo generado no es un editor ni se actualiza sin volver a ejecutar `arch:graph`.

## Comandos para Codex y revisión

| Comando | Qué verifica o produce |
|---|---|
| `npm run trace:check` | Parseo nativo de HU, IDs y referencias a archivos; genera HTML. Un enlace roto hace fallar el comando. No certifica la lógica del requisito. |
| `npm run trace:serve` | Interfaz nativa con seguimiento de cambios de documentos, puerto 5111. |
| `npm run arch:check` | Dependencias no resolubles, ciclos y la regla que impide consultar módulos privados de datos desde UI genérica. |
| `npm run arch:json` | Grafo nativo en JSON que Codex puede leer para analizar impacto. |
| `npm run arch:graph` | HTML interactivo con dependencias agrupadas por módulo. |
| `npm run arch:serve` | Sirve solo la carpeta de informes en localhost:5112. |

La configuración arquitectónica está en `.dependency-cruiser.cjs`; los imports se resuelven con `tsconfig.json`, incluidos aliases `@/`. Los ciclos son avisos y los imports no resolubles o accesos prohibidos son errores. No se integra en `audit` hasta revisar esta línea base; los comandos se ejecutan explícitamente.

## Estados y evidencias

- **No evaluado:** falta revisar la HU; no inferir implementación por su título.
- **Pendiente:** revisada y sin recorrido funcional que cumpla el requisito.
- **Parcial:** parte implementada; el comentario señala brechas.
- **Implementado:** hay evidencia en código para el alcance revisado; aún sin verificación integral vinculada.
- **Verificado:** reservarlo para criterios comprobados con resultado, fecha y revisión de código identificables. Ninguna HU de esta línea base se marca así.

El `status: base/modified/new` de los Markdown originales describe el estado documental, no implementación. No reutilizarlo como progreso.

Las relaciones `File` muestran archivos reales. Las rutas TS/TSX se enlazan a nivel archivo; no se promete análisis semántico de funciones de TypeScript en StrictDoc. La configuración declara literalmente los segmentos dinámicos `[id]`, `[token]` y rutas catch-all porque sus comodines no incluyen corchetes. Las relaciones a pruebas deben señalar qué criterios cubren: la existencia de un test no demuestra la HU completa.

No se configuró importación automática de resultados Node/Vitest/Playwright: StrictDoc documenta sabores JUnit específicos y no se ha confirmado un informe compatible de este proyecto. No se fabrican resultados ni se desarrollará un adaptador propio. Mientras tanto se conservan evidencias manuales explícitas y enlaces a pruebas existentes.

El grafo representa imports estáticos, no todas las rutas implícitas de Next.js, flujos de ejecución, relaciones SQL, RLS o datos reales. No necesita credenciales de PostgreSQL ni Supabase. Nunca incluir `.env`, imágenes privadas, datos de clientes o tokens en los documentos o informes.

## Rutina al realizar un cambio

1. Identificar IDs y criterios vigentes de las HU afectadas; revisar las fuentes, no el MVP antiguo.
2. Leer sus comentarios y archivos relacionados; usar `arch:json` para comprobar dependencias.
3. Actualizar estado y enlaces nativos de StrictDoc al modificar código. Registrar brechas y comprobaciones reales; no marcar verificado por cerrar tareas.
4. Si cambian requisitos, cotejar el texto contra la fuente completa y actualizar el hash. Mantener una sola evaluación: los estados viven en SDoc, no en otro dashboard.
5. Ejecutar `trace:check`, `arch:check`, las comprobaciones pertinentes del proyecto y regenerar `arch:graph`. Revisar el diff junto con el código. Las exportaciones son artefactos locales ignorados por Git.

Codex usa las CLI existentes y puede editar sus archivos de configuración. No requiere un MCP propio, un proveedor de IA adicional ni cambiar el agente.

## Reinstalación aislada en Windows

Requisitos: Node 24, npm, Python 3.10+ y `uv`. Desde la raíz del checkout:

```powershell
uv venv .local-storage/observability/venv
uv pip install --python .local-storage/observability/venv/Scripts/python.exe -r requirements-observability.txt
New-Item -ItemType Directory -Force .local-storage/observability/node, .local-storage/observability/reports | Out-Null
Copy-Item tools/observability/package.json, tools/observability/package-lock.json .local-storage/observability/node/
npm ci --prefix .local-storage/observability/node --ignore-scripts --no-audit --no-fund
```

Graphviz portátil 14.1.3 se descarga desde [la página oficial](https://graphviz.org/download/), junto con su SHA256. Verificar la suma y extraer en `.local-storage/observability/graphviz/`, conservando la carpeta `Graphviz-14.1.3-win64/bin`. No es necesario modificar el PATH global: `arch:graph` configura el PATH solo para su proceso. El manifiesto y lock de `tools/observability` son dependencias de herramientas, no otro proyecto de software.

Comprobar después `trace:check`, `arch:check` y `arch:graph`. Los scripts usan rutas de ejecutables Windows; otros sistemas requieren ajustar esas rutas, no modificar la aplicación.

## Resultado de la instalación inicial

- StrictDoc: 117 HU importadas; revisión estática de 30 (11 Implementado, 15 Parcial y 4 Pendiente); otras 87 No evaluado. Cero HU declaradas Verificadas.
- dependency-cruiser: 158 módulos y 341 dependencias; sin infracciones de las reglas iniciales. No equivale a ausencia de defectos arquitectónicos.
- `npm run audit` y `trace:check` completados correctamente.
- El test de preparación de migración de categorías tiene siete casos, todos omitidos al ejecutarlo sin su configuración de integración. No se registran como aprobados ni verifican A-32.
- Revisadas visualmente la portada nativa de StrictDoc y la vista general del grafo. Comprobado por HTTP un enlace real de una ruta dinámica `[id]`. La inspección completa del documento mediante el navegador automatizado se atascó; no se presenta como validación visual completa.
