# Planograma Studio

[Obrir la demo a GitHub Pages](https://ssabir94.github.io/M0612-U2-AC1-Planograma/) · [Consultar la guia en PDF](./Gu%C3%ADa%20-%20M0612-U2-AC1.pdf)

Editor visual per planificar la distribució de productes en una prestatgeria. Pràctica M0612 · U2-AC1 de Desenvolupament Web en Entorn Client.

## Com es fa servir

1. Arrossegar productes del catàleg o imatges de l’ordinador al tauler.
2. Seleccionar una fitxa per moure-la amb el ratolí o amb les fletxes. Amb Majúscules, cada pulsació la mou 10 píxels.
3. Eixamplar una fitxa per canviar el nombre de posicions que ocupa a la prestatgeria (*facings*). Fer clic dret per duplicar-la, portar-la al davant o eliminar-la.
4. Activar **Mode Dibuixar Zones** per dibuixar rectangles amb nom. Fer servir **Ctrl + roda** per ajustar el zoom del tauler.
5. Prémer **Desar** per recuperar les fitxes en tornar a obrir la pàgina, o **Exportar PNG** per descarregar una imatge amb les zones dibuixades i les fitxes representades amb el seu color i text.

## Tecnologies

HTML, CSS i JavaScript. La pràctica fa servir les API natives de Drag & Drop, Pointer Events, Canvas, ResizeObserver i localStorage. La barra d’estat s’actualitza amb requestAnimationFrame.