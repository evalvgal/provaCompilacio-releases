# Estructura de la web provaCompilacio-releases

La web és estàtica (GitHub Pages): no cal instal·lar res ni compilar.
Cal publicar-la tal com està; **no es pot obrir fent doble clic a `index.html`**
(els mòduls JS i els fragments HTML necessiten un servidor). Per provar-la en local:

    python3 -m http.server 8000      # i obrir http://localhost:8000

## Mapa de carpetes

    index.html                        Esquelet de la pàgina (capçalera, descàrregues, pestanyes, peu)
    partials/                         Contingut gran, carregat dins les pestanyes
      installation.html                 Pestanya «Instal·lació»
      quick-guide.html                  Pestanya «Guia ràpida» (per etapes)
      keyboard-shortcuts.html           Pestanya «Dreceres de teclat»
    Manual/                           PDF del manual (no inclòs en aquest paquet)

    styles/
      base/
        variables.css                   Colors i variables globals
        reset.css                       Reinici i tipografia general
        accessibility.css               Focus visible i moviment reduït (es carrega l'últim)
      layout/
        header.css                      Capçalera
        page.css                        Caixa de descàrrega i contingut principal
        footer.css                      Peu de pàgina
      components/
        icons.css                       Icones Windows / Apple
        buttons.css                     Botons de descàrrega
        version-pill.css                Etiqueta «Última versió disponible»
        tabs.css                        Pestanyes i panells
        release-history.css             Versions antigues (filtre, llistat, paginació)
        pdf-viewer.css                  Visor del manual PDF
        cards.css                       Targetes i graella de 2 columnes
        stage-blocks.css                Blocs per etapa educativa
        shortcuts-table.css             Cercador i taules de dreceres
        notice.css                      Notes i missatges d'error

    scripts/
      main.js                           Punt d'entrada: carrega parcials i arrenca els components
      config.js                         Constants (repositori, memòria cau, elements per pàgina...)
      core/
        html.js                         escapeHtml
        device.js                       Detecció de mòbil/tauleta
        partials.js                     Carregador dels fragments de /partials
      services/
        release-assets.js               Interpretar una release (fitxers, dates, claus de versió)
        releases-service.js             Consulta a GitHub + memòria cau
      ui/
        tabs.js                         Pestanyes (ratolí, tàctil i teclat)
        pdf-viewer.js                   Pestanya del manual PDF
        shortcut-search.js              Cercador de dreceres
        icons.js                        Icones SVG per als llistats
        latest-release.js               Etiqueta de versió i botons de descàrrega
        download-section.js             Orquestra la secció de descàrregues
        release-history/
          index.js                      Entrada del mòdul i esdeveniments
          state.js                      Estat (versions, filtre, pàgina)
          filter.js                     Desplegable de filtre
          list.js                       Llistat i paginació

## On toco si vull

| Vull...                                   | Fitxer                                                          |
|-------------------------------------------|-----------------------------------------------------------------|
| Canviar el text d'instal·lació            | partials/installation.html                                      |
| Afegir una activitat a la guia ràpida     | partials/quick-guide.html                                       |
| Afegir una drecera de teclat              | partials/keyboard-shortcuts.html (amb data-label a cada cel·la) |
| Canviar colors                            | styles/base/variables.css                                       |
| Canviar el repositori de GitHub           | scripts/config.js                                               |
| Canviar la versió mínima d'un sistema     | index.html (línies «Requereix ...»)                             |
| Canviar el nom del PDF del manual         | index.html (busca «Manual/»)                                    |

## Fitxers antics que cal esborrar del repositori

    styles/styles.css
    scripts/script.js
