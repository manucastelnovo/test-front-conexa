---
name: test-front-conexa
description: Aplica el estilo visual 'pastel ops' (crema, sidebar negro, tarjetas lima/coral/lavanda/menta, etiquetas mono) y sus componentes al crear o rediseñar páginas, dashboards o apps web.
---

# Pastel Ops UI

Estilo de dashboard/SaaS: lienzo crema cálido, sidebar negro, tarjetas de color pastel saturado con formas decorativas suaves, títulos grotescos grandes y apretados, y etiquetas pequeñas en monoespaciada mayúscula. Se siente amigable pero técnico.

Usá esta skill cuando el usuario pida una página, dashboard, panel de administración, landing de producto o pantalla de app "con este estilo", "estilo pastel ops" o similar. Funciona en HTML/CSS plano, React, Tailwind o MUI (ver sección final).

## 1. Principios

1. **Fondo crema, nunca blanco puro.** El blanco se usa solo para superficies dentro de tarjetas.
2. **Color = significado.** Cada color pastel identifica un tipo de cosa (paso, categoría, flujo) y se mantiene consistente en toda la página: el mismo color en el punto del sidebar, el nodo y el gráfico.
3. **Contraste fuerte en lo accionable.** Botón primario negro, contornos negros de 1.5px en chips y botones secundarios.
4. **Dos voces tipográficas.** Grotesca grande para contenido; mono mayúscula diminuta para metadatos ("01 · TRIGGER", "RUNS THIS WEEK", "DRAFT V12 · SAVED 2 MIN AGO").
5. **Decoración discreta.** Círculos de tinte más claro en esquinas de tarjetas de color, anillos concéntricos, una línea ondulada. Nunca más de un adorno por tarjeta.
6. **Aire.** Mucho padding, grilla clara, cero sombras duras.

## 2. Tokens (CSS variables)

Siempre empezá la hoja de estilos con este bloque y usá solo estas variables:

```css
:root {
  /* Base */
  --po-canvas: #F3F0E8;        /* fondo de página */
  --po-surface: #FAF8F3;       /* paneles principales */
  --po-surface-2: #FFFFFF;     /* tarjetas blancas, inputs */
  --po-ink: #111111;           /* texto principal, sidebar, botón primario */
  --po-ink-2: #3A3A3A;
  --po-muted: #77746C;         /* texto secundario */
  --po-line: #E3DFD5;          /* bordes suaves */
  --po-dot: #D6D2C7;           /* puntos de la grilla del lienzo */

  /* Acentos (fondo de tarjeta) + tinte para decoración */
  --po-lime: #D9F06B;    --po-lime-tint: #C9E34F;
  --po-coral: #F59A6E;   --po-coral-tint: #EE8457;
  --po-lilac: #B9A8F2;   --po-lilac-tint: #A592EC;
  --po-mint: #A9DEC4;    --po-mint-tint: #8FD1B1;

  /* Estado */
  --po-success: #CFEA5B;
  --po-warning: #F59A6E;
  --po-danger: #E5483B;

  /* Tipografía */
  --po-font: "Inter Tight", "Manrope", system-ui, sans-serif;
  --po-mono: "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace;

  /* Forma */
  --po-r-xl: 28px;   /* marco de la app */
  --po-r-lg: 18px;   /* tarjetas */
  --po-r-md: 12px;   /* nodos, botones */
  --po-r-sm: 8px;    /* chips pequeños, inputs internos */
  --po-r-pill: 999px;
  --po-stroke: 1.5px solid var(--po-ink);

  /* Espaciado (base 4) */
  --po-1: 4px; --po-2: 8px; --po-3: 12px; --po-4: 16px;
  --po-5: 20px; --po-6: 24px; --po-8: 32px; --po-10: 40px;
}
```

Cargá las fuentes con Google Fonts (`Inter Tight` 400/500/600/700 y `JetBrains Mono` 400/500).

### Escala tipográfica

| Rol | Tamaño | Peso | Tracking | Fuente |
|---|---|---|---|---|
| Display (título de página) | 44–56px | 600 | -0.04em | --po-font |
| KPI grande | 48–64px | 600 | -0.04em | --po-font |
| Título de tarjeta/nodo | 16–18px | 600 | -0.01em | --po-font |
| Cuerpo | 14px | 400 | 0 | --po-font |
| Secundario | 12–13px | 400 | 0 | --po-font, color --po-muted |
| Etiqueta mono | 10–11px | 500 | 0.08em, MAYÚSCULAS | --po-mono |

Separador en etiquetas mono: ` · ` (punto medio con espacios). Numerar pasos con dos dígitos: `01`, `02`…

## 3. Layout

- **Marco de app:** contenedor redondeado (`--po-r-xl`), borde `--po-stroke` de 2px, fondo `--po-surface`, sobre `--po-canvas`. Opcional: formas orgánicas grandes de color (círculos/blobs) parcialmente fuera del marco detrás de él.
- **Grilla:** sidebar fijo 220–240px | contenido flexible. Dentro del contenido: columna principal + columna lateral de 280–320px para métricas y listas.
- **Header de página:** fila superior con buscador y acciones a la derecha; debajo badge de estado + breadcrumb mono; título display; descripción corta (máx. 2 líneas, `--po-muted`); a la derecha avatares + botones.
- **Lienzo/área de trabajo:** fondo `--po-surface` con grilla de puntos (`radial-gradient(var(--po-dot) 1px, transparent 1px) 0 0 / 16px 16px`), borde `1px solid var(--po-line)`, radio `--po-r-lg`.
- Gaps entre tarjetas: 16px. Padding de tarjetas: 20–24px.

## 4. Componentes

Prefijo de clases: `po-`. Implementá solo los que la página necesite, pero respetando estas specs.

### Sidebar
Fondo `--po-ink`, texto `#EDEBE4`, radio `--po-r-lg` (inserto dentro del marco con 8px de margen). Contiene: logo (ícono de 4 círculos lima + palabra en 22px/600), secciones con etiqueta mono en `#7A776F`, ítems de navegación, lista de categorías con punto de color y contador, tarjeta CTA abajo, y bloque de usuario al pie.

```css
.po-nav-item{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:var(--po-r-sm);color:#D8D5CC;font-size:14px}
.po-nav-item:hover{background:#1E1E1E}
.po-nav-item.is-active{background:var(--po-lime);color:var(--po-ink);font-weight:600}
.po-nav-count{margin-left:auto;font:500 11px var(--po-mono);color:#8A877F}
.is-active .po-nav-count{background:var(--po-ink);color:var(--po-lime);padding:2px 8px;border-radius:var(--po-r-pill)}
.po-dot{width:10px;height:10px;border-radius:3px} /* cuadradito de color de categoría */
```

### Tarjeta CTA (sidebar)
Fondo coral, título 18px/600 en dos líneas, texto 12px, anillos concéntricos decorativos en la esquina inferior derecha (3–4 `border:1.5px solid rgba(17,17,17,.25)` circulares).

### Buscador con filtros
Pill blanca con borde `--po-stroke`, ícono lupa, placeholder `--po-muted`, y chips de filtro a la derecha dentro del mismo pill.

```css
.po-search{display:flex;align-items:center;gap:8px;height:40px;padding:0 6px 0 14px;background:var(--po-surface-2);border:var(--po-stroke);border-radius:var(--po-r-pill)}
.po-chip{font-size:12px;padding:4px 10px;border:1px solid var(--po-ink);border-radius:var(--po-r-pill);background:transparent}
.po-chip.is-on{background:var(--po-ink);color:#fff}
```

### Badge de estado
```css
.po-badge{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:var(--po-r-pill);font-size:12px;font-weight:600;background:var(--po-mint)}
.po-badge::before{content:"";width:6px;height:6px;border-radius:50%;background:#1F8A55}
```
Variantes: Live = menta, Draft = `--po-line`, Paused = lila, Error = coral.

### Breadcrumb / meta
Una línea mono: `AUTOMATIONS / PEOPLE OPS · LAST RUN 2 MIN AGO`, color `--po-muted`.

### Botones
```css
.po-btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 18px;border-radius:var(--po-r-md);font:600 14px var(--po-font);border:var(--po-stroke);cursor:pointer}
.po-btn--primary{background:var(--po-ink);color:#fff}
.po-btn--secondary{background:var(--po-surface-2);color:var(--po-ink)}
.po-icon-btn{width:40px;height:40px;border-radius:50%;background:var(--po-ink);color:#fff;display:grid;place-items:center}
```
El primario lleva una flecha diagonal ↗ después del texto.

### Grupo de avatares
Círculos de 28px con iniciales (11px/600), cada uno con fondo pastel distinto, borde 2px `--po-surface`, solapados -8px. Último: "+3" sobre `--po-ink-2` con texto blanco.

### Tarjeta de nodo (paso de flujo)
Fondo de acento según el tipo, radio `--po-r-md`, padding 14–16px, ancho 180–220px. Arriba etiqueta mono `01 · TRIGGER` (opacidad .7), luego título 16–17px/600, luego subtítulo 12px. Círculo decorativo de `*-tint` de ~60px cortado en la esquina superior o inferior derecha.

Variante **neutra/validación**: fondo `--po-surface-2`, borde `--po-stroke`, y debajo tags mono pequeños (`name`, `email`, `role`) en pills con borde 1px.

Asignación sugerida: trigger = lima, ruta/decisión = coral, IA/agente = lila, notificación/salida = menta, validación = neutra.

### Conectores
Líneas de 1.5px `--po-ink`, ortogonales (ángulos rectos), con pequeños cuadrados de 6px en las uniones. Etiquetas de rama en mono 11px sobre la línea (`if valid`, `else`). Opciones de rama: pills blancas con borde y un punto de color a la izquierda.

### Control de zoom
Pill blanca con borde `--po-line`: `−  80%  +`, porcentaje en mono.

### Control segmentado
Contenedor `--po-ink` pill, padding 4px; segmentos 13px texto `#CFCCC3`; el activo con fondo `--po-lime`, texto `--po-ink`, radio `--po-r-sm`.

### Tarjeta KPI con barras
Fondo lima, radio `--po-r-lg`, padding 20px. Etiqueta mono arriba, número KPI grande, delta `+18% vs last week` (12px, el porcentaje en 600). Gráfico de barras abajo: barras de 10px de ancho hechas de segmentos horizontales apilados (líneas de 2px con 2px de gap, color `--po-ink` al 70%), la barra destacada sólida con un tooltip pill negro encima (`214`). Etiquetas de días en mono 10px. Círculo decorativo `--po-lime-tint` en esquina superior derecha.

### Tarjeta de stat simple
Fondo lila, etiqueta mono, número grande (`98.2%`), y una línea ondulada decorativa (SVG path sinusoidal, stroke 6px, color `--po-lilac-tint`, linecap round).

### Lista de actividad ("Recent runs")
Encabezado: título 16px/600 + pill negra pequeña (`Today`). Cada fila: tarjeta blanca radio `--po-r-md`, padding 12px; avatar cuadrado-redondeado con iniciales y borde; nombre 14px/600; estado 12px `--po-muted`; barra de progreso segmentada (5 segmentos de 4px de alto con gap 3px, completos en el color del estado); ícono de estado circular 28px a la derecha con borde `--po-stroke` (✓ sobre lima = ok, spinner sobre lila = en curso, ! sobre coral = detenido).

### Cursor colaborativo (opcional)
Flecha negra + pill negra pequeña con el nombre y un punto lima.

### Bloque de usuario
Avatar circular lila 32px, nombre 14px/600, rol 12px `#8A877F`, ícono de salir a la derecha.

## 5. Iconos y decoración

- Iconos lineales de 1.5px (Lucide o Phosphor "regular"), 16–18px.
- Decoraciones permitidas: círculo de tinte cortado en esquina, anillos concéntricos, línea ondulada, blobs grandes de fondo fuera del marco, línea ondulada negra saliendo del marco. Una por tarjeta como máximo.
- Sin gradientes, sin sombras grandes. Si hace falta elevación: `box-shadow: 0 1px 0 rgba(17,17,17,.04)`.

## 6. Cómo aplicar el estilo a otra página

1. Identificá el contenido de la nueva página y mapeá cada sección a un componente de arriba (métricas → tarjetas KPI/stat, listas → lista de actividad, procesos → nodos + conectores, navegación → sidebar).
2. Definí la asignación de colores por tipo de entidad antes de escribir código y mantenela.
3. Pegá el bloque de tokens, cargá las fuentes y construí el layout (marco → sidebar → header → contenido principal + columna lateral).
4. Usá textos realistas del dominio del usuario; etiquetas mono para todo metadato.
5. Revisá: ¿fondo crema?, ¿un solo primario negro por zona?, ¿colores consistentes?, ¿etiquetas mono en mayúscula?, ¿contraste AA en texto sobre pastel (texto siempre `--po-ink`)?
6. Responsive: bajo 1024px la columna lateral pasa abajo; bajo 768px el sidebar se vuelve barra superior negra con menú.

## 7. Equivalencias

**Tailwind:** extendé `theme.colors` con `canvas, surface, ink, muted, line, lime, coral, lilac, mint` y `fontFamily` con `sans: Inter Tight`, `mono: JetBrains Mono`; radios `xl:28px, lg:18px, md:12px`.

**MUI (`createTheme`):**
```js
createTheme({
  palette: {
    background: { default: '#F3F0E8', paper: '#FAF8F3' },
    text: { primary: '#111111', secondary: '#77746C' },
    primary: { main: '#111111', contrastText: '#FFFFFF' },
    secondary: { main: '#D9F06B', contrastText: '#111111' },
    success: { main: '#A9DEC4' }, warning: { main: '#F59A6E' }, info: { main: '#B9A8F2' },
    divider: '#E3DFD5',
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Inter Tight", system-ui, sans-serif',
    h1: { fontWeight: 600, letterSpacing: '-0.04em' },
    overline: { fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.08em' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { border: '1.5px solid #111', height: 40 } } },
    MuiPaper: { styleOverrides: { root: { boxShadow: 'none' } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 999 } } },
  },
})
```

## 8. Qué evitar

- No copiar la marca, logo ni nombre del diseño original de referencia; usar nombres propios del proyecto del usuario.
- No usar blanco puro de fondo de página ni negro en tarjetas grandes de contenido (solo sidebar, botones, pills).
- No mezclar más de 4 acentos ni inventar colores nuevos.
- No usar mono para títulos ni grotesca para etiquetas de metadatos.
