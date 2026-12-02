# Express Minimarket

Proyecto Desarrollado por Juan Jose Zambrano que consiste en una aplicación web estática de apoyo para minitiendas: controla productos y stock, registra ventas y compras, organiza proveedores, sigue el dinero del negocio y consulta reportes. Todo se guarda en el navegador (`localStorage`), sin servidor ni instalación.

## Estado

**Producto completo.** Las 12 pantallas están construidas, enlazadas y funcionando con datos de demostración y estados vacíos. Fases 1–8 cerradas; queda únicamente la revisión visual manual descrita en `verificacion/checklist-manual.md`.

## Cómo abrir la aplicación

1. Abrir https://juancheetoss-beep.github.io/Minimarket-Express/inicio_sesion.html en el navegador.
2. No requiere servidor, `npm` ni compilación.
3. Recorrer las 12 pantallas desde el menú superior.

## Usuarios de demostración

| Usuario | Contraseña | Nombre | Rol |
|---|---|---|---|
| `admin` | `admin123` | Ana Torres | Administrador(a) |
| `vendedor` | `vendedor123` | Luis Ramírez | Vendedor(a) / Cajista |

- La sesión se guarda en `localStorage` (`em_sesion`).
- **Modo prototipo:** el acceso es libre; no hay guardas de sesión ni redirecciones por rol. El perfil y los permisos se muestran, pero no bloquean la navegación.
- Los datos de demostración se cargan la primera vez. El botón **"Restablecer datos de demostración"** del perfil (visible para el rol administrador) borra los datos y vuelve a sembrarlos; no borra la sesión.

## Estructura

```text
aplicacion/            ← producto final (12 pantallas)
├─ 12 archivos .html  ← inicio_rapido, index, productos, ventas, historial_ventas,
│                        compras, proveedores, dinero, reportes, usuarios,
│                        perfil, inicio_sesion
├─ css/               ← estilos.css (tokens y base), componentes.css, responsive.css
└─ js/                ← datos.js, ui.js, sesion.js y pantallas/ (1 por pantalla)

prototipo inicial HTML/  ← referencia histórica sin CSS (solo lectura)
plantilla base/          ← guía viva de estilos (plantilla.css + plantilla.html)
verificacion/            ← comprobaciones de desarrollo (no forma parte del producto)
*.md                     ← documentación del proyecto
```

## Base técnica

| Archivo | Contenido |
|---|---|
| `aplicacion/css/estilos.css` | Tokens en `:root`, reset, tipografía, utilidades y componentes C01–C05 |
| `aplicacion/css/componentes.css` | Componentes C06–C20 y piezas compartidas (etiquetas, resumen, participación, operaciones) |
| `aplicacion/css/responsive.css` | Menú colapsable, rejillas, formularios y tablas de 360 a 1440 px; movimiento reducido e impresión |
| `aplicacion/js/datos.js` | `EM`: almacenamiento, semilla de demostración, productos, ventas, compras, proveedores, dinero, alertas, usuarios, roles, reportes, CSV |
| `aplicacion/js/ui.js` | `UI`: mensajes, diálogo de confirmación, menú móvil, navegación activa, tablas, anuncios y descargas |
| `aplicacion/js/sesion.js` | `Sesion`: sesión actual, rol, barra de usuario, inicio/cierre, nombre y contraseña |

Los scripts son clásicos (sin módulos ES) y se cargan con `defer`, en ese orden, antes del script de cada pantalla.

## Documentación

| Documento | Contenido |
|---|---|
| `historias_usuario.markdown` | HU-01 a HU-12 con criterios de aceptación |
| `R_funcionales.md` | RF01 a RF21 y su trazabilidad con las historias |
| `mapa_navegacion.md` | Mapa Mermaid de las 12 pantallas y cobertura de RF |
| `list-componentes.md` | C01 a C20: fragmentos, clases/IDs, función y pantallas |
| `plantilla base/plantilla.html` | Guía visual de componentes y estados |
| `.opencode/skills/finalizar-express-minimarket/` | Plan de ejecución del producto |
| `AGENTS.md` | Reglas de trabajo y estructura |

## Requisitos y alcance

- **RF01–RF13:** productos, ventas, historial, compras, proveedores y dinero.
- **RF14–RF16:** panel con indicadores, responsividad y alertas de stock.
- **RF17:** persistencia en `localStorage`.
- **RF18:** inicio de sesión y perfil con rol y permisos.
- **RF19:** administración de usuarios y roles.
- **RF20:** reportes por período, CSV e impresión.
- **RF21:** pantalla de accesos rápidos.

Pantallas: 12 (las 9 del prototipo + usuarios, reportes e inicio rápido). Todas comparten el mismo menú, la barra de usuario y el estilo base, y son responsivas de 360 px a 1440 px.

### Trazabilidad rápida

| Pantalla | RF | HU |
|---|---|---|
| `inicio_sesion.html` | RF18 | HU-09 |
| `index.html` | RF14, RF16 | HU-07, HU-08 |
| `productos.html` | RF01–RF03, RF16 | HU-01, HU-08 |
| `ventas.html` | RF04–RF06 | HU-02 |
| `historial_ventas.html` | RF07 | HU-03 |
| `compras.html` | RF08, RF09 | HU-04 |
| `proveedores.html` | RF10, RF11 | HU-05 |
| `dinero.html` | RF12, RF13 | HU-06 |
| `perfil.html` | RF18 | HU-09 |
| `usuarios.html` | RF19 | HU-10 |
| `reportes.html` | RF20 | HU-11 |
| `inicio_rapido.html` | RF21 | HU-12 |

## Verificación

Desde la raíz del proyecto (requiere Node solo para las comprobaciones, no para la aplicación):

```text
node verificacion/verificar.js
```

Comprueba pantallas esperadas, IDs duplicados, enlaces internos, referencias ARIA y de formularios, estilos/scripts inline, sintaxis de JavaScript, variables CSS y hojas de estilo. El checklist visual y de uso está en `verificacion/checklist-manual.md`.

Última ejecución: **0 fallos y 0 avisos**; 12 pantallas, 15 archivos JS y 58 variables CSS verificadas. Además se ejecutaron pruebas automatizadas en Edge headless sobre las 12 pantallas: render y datos semilla, estados vacíos, validaciones, CRUD, compras, ventas, usuarios, reportes, reinicio de la demo, anchos de 360 a 1440 px sin scroll horizontal y controles táctiles. La inspección visual final sigue siendo manual.

## Fases del proyecto

| Fase | Estado |
|---|---|
| 1. Documentación (RF19–RF21, HU-10–HU-12, mapa, componentes C16–C20) | Completada |
| 2. Base técnica (`aplicacion/css` y `aplicacion/js`) | Completada |
| 3. Migración de las 9 pantallas existentes | Completada |
| 4. Pantallas nuevas (`usuarios`, `reportes`, `inicio_rapido`) | Completada |
| 5. Responsive de las 12 | Completada |
| 6. Accesibilidad | Completada |
| 7. QA (matriz RF01–RF21) | Completada |
| 8. Cierre de documentación | Completada |

## Mejoras futuras

Backend y multiusuario real, cifrado de contraseñas, PWA/offline avanzado, facturación fiscal, escáner de código de barras, integraciones externas y gráficas con librerías. El proyecto prioriza mantenerse en HTML, CSS y JavaScript puros.
