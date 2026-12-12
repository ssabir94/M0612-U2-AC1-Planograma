// Estat centralitzat de la interfície
const state = {
  mode: 'select', // 'select' | 'draw'
  selectedItem: null,
  isDraggingItem: false,
  dragOffset: { x: 0, y: 0 },
  isDrawing: false,
  drawStart: { x: 0, y: 0 },
  cursorCoords: { x: 0, y: 0 },
  zoom: 1,
  topZIndex: 10
};

// Referències al DOM
const boardViewport = document.querySelector('.board-viewport');
const board = document.getElementById('planogram-board');
const canvas = document.getElementById('zones-canvas');
const ctx = canvas.getContext('2d');
const statusBar = document.getElementById('status-bar');
const contextMenu = document.getElementById('context-menu');

const btnSelect = document.getElementById('btn-mode-select');
const btnDraw = document.getElementById('btn-mode-draw');
const btnClear = document.getElementById('btn-clear-canvas');
const btnSave = document.getElementById('btn-save');
const btnExport = document.getElementById('btn-export');

// Ajust inicial de resolució del canvas
function resizeCanvas() {
  canvas.width = board.clientWidth;
  canvas.height = board.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- PAS 1: Coordenades relatives (ajustades al zoom) i monitoratge ---
function getBoardCoords(e) {
  // DONE: Retornar { x, y } arrodonits relatius a #planogram-board tenint en compte state.zoom

  // Obtenir la posició del tauler respecte a la finestra visible.
  const boardRect = board.getBoundingClientRect();

  // Restar la posició de la vora esquerra del tauler a la del punter.
  const x = e.clientX - boardRect.left;

  // Restar la posició de la vora superior del tauler a la del punter.
  const y = e.clientY - boardRect.top;

  // Ajustar les distàncies al zoom i retornar les coordenades arrodonides.
  return {
    x: Math.round(x / state.zoom),
    y: Math.round(y / state.zoom)
  };
}

// DONE: Actualitzar state.cursorCoords en moure el punter pel tauler

// Escoltar el moviment del punter sobre el tauler.
board.addEventListener('pointermove', (e) => {
  // Calcular i desar les coordenades del punter dins del tauler.
  state.cursorCoords = getBoardCoords(e);
});



// --- PAS 2: Drag & Drop des del catàleg ---
// DONE: Configurar dragstart a .catalog-item, dragover / drop a board i createPlacedItem(data, x, y)

// Obtenir tots els productes del catàleg.
const productesCataleg = document.querySelectorAll('.catalog-item');

for (const producte of productesCataleg) {
  // Escoltar l'inici de l'arrossegament de cada producte.
  producte.addEventListener('dragstart', (e) => {
    // Recollir el nom visible i els valors de data-type i data-color.
    const dadesProducte = {
      nom: producte.textContent.trim(),
      tipus: producte.dataset.type,
      color: producte.dataset.color
    };

    // Convertir l'objecte a text JSON i desar-lo a l'esdeveniment.
    e.dataTransfer.setData('application/json', JSON.stringify(dadesProducte));
  });
}

// Permetre deixar anar productes i fitxers sobre el tauler.
board.addEventListener('dragover', (e) => {
  e.preventDefault();
});


board.addEventListener('drop', (e) => {
  // Evitar que el navegador obri el fitxer en deixar-lo anar.
  e.preventDefault();

  // Obtenir el punt del tauler on s'ha deixat anar el producte o fitxer.
  const coords = getBoardCoords(e);
  const fitxers = e.dataTransfer.files;

  // PAS 8 — Comprovar si s'ha deixat anar un fitxer local.
  if (fitxers && fitxers.length > 0) {
    const fitxer = fitxers[0];

    // Crear la fitxa només si el primer fitxer és una imatge.
    if (fitxer.type.startsWith('image/')) {
      const imatgeURL = URL.createObjectURL(fitxer);
      const dadesImatge = {
        nom: fitxer.name,
        tipus: 'Imatge',
        color: '#475569'
      };

      createPlacedItem(dadesImatge, coords.x, coords.y, imatgeURL);
    }
    // Acabar de gestionar el fitxer local.
    return;
  }

  // Recuperar les dades si s'ha arrossegat un producte del catàleg.
  const textJSON = e.dataTransfer.getData('application/json');
  if (!textJSON) {
    return;
  }

  const dadesProducte = JSON.parse(textJSON);
  createPlacedItem(dadesProducte, coords.x, coords.y);
});

function createPlacedItem(dadesProducte, x, y, imatgeURL = null) {
  // Crear la fitxa i assignar-hi el nom, el tipus i el color.
  const fitxa = document.createElement('div');
  fitxa.classList.add('placed-item');
  fitxa.textContent = dadesProducte.nom;
  fitxa.dataset.type = dadesProducte.tipus;
  fitxa.style.backgroundColor = dadesProducte.color;

  // PAS 8 — Aplicar la imatge local com a fons si s'ha rebut una URL.
  if (imatgeURL) {
    fitxa.style.backgroundImage = 'url("' + imatgeURL + '")';
  }

  // Guardar el nom original per poder reconstruir el text visible.
  fitxa.dataset.baseName = dadesProducte.nom;

  // Afegir la fitxa al tauler per poder-ne mesurar la mida.
  board.appendChild(fitxa);

  // Restar mitja amplada i mitja alçada per centrar-la sota el punter.
  fitxa.style.left = (x - fitxa.offsetWidth / 2) + 'px';
  fitxa.style.top = (y - fitxa.offsetHeight / 2) + 'px';

  // 6.1b — Registrar la fitxa per detectar-ne els canvis de mida.
  observerFacings.observe(fitxa);

  // Retornar la fitxa creada per poder restaurar-ne les propietats.
  return fitxa;
}


// --- PAS 3: Selecció i moviment lliure (Pointer Events) ---
// TODO: Gestionar pointerdown, pointermove i pointerup per moure .placed-item

// 3.1 — Seleccionar una fitxa del tauler.
board.addEventListener('pointerdown', (e) => {
  // Permetre la selecció amb el botó principal en mode select.
  // Mantenir la selecció actual mentre hi hagi un arrossegament actiu.
  if (state.mode !== 'select' || e.button !== 0 || state.isDraggingItem) {
    return;
  }

  // Buscar la fitxa sobre la qual s'ha premut.
  const fitxa = e.target.closest('.placed-item');

  // Treure la marca de la fitxa seleccionada anteriorment.
  if (state.selectedItem) {
    state.selectedItem.classList.remove('selected');
  }

  // Desar la nova fitxa o el valor null si s'ha premut al fons.
  state.selectedItem = fitxa;

  // Acabar si s'ha premut el fons del tauler.
  if (!fitxa) {
    return;
  }

  // Marcar visualment la fitxa seleccionada.
  fitxa.classList.add('selected');

  // 3.2a — Preparar l'arrossegament.
  // Obtenir la posició del punter dins del tauler.
  const coords = getBoardCoords(e);

  // Guardar la distància entre la cantonada de la fitxa i el punter.
  state.dragOffset = {
    x: coords.x - fitxa.offsetLeft,
    y: coords.y - fitxa.offsetTop
  };

  // Capturar el punter per continuar rebent els seus esdeveniments.
  fitxa.setPointerCapture(e.pointerId);

  // Indicar que s'ha iniciat un arrossegament.
  state.isDraggingItem = true;
});

// 3.2b — Moure la fitxa dins del tauler i acabar l'arrossegament.
board.addEventListener('pointermove', (e) => {
  // Moure la fitxa només durant un arrossegament actiu.
  if (!state.isDraggingItem) {
    return;
  }

  const fitxa = state.selectedItem;

  // Comprovar que el moviment prové del punter capturat.
  if (!fitxa.hasPointerCapture(e.pointerId)) {
    return;
  }

  // Calcular la nova cantonada de la fitxa conservant el punt d'agafada.
  const coords = state.cursorCoords;
  const novaX = coords.x - state.dragOffset.x;
  const novaY = coords.y - state.dragOffset.y;

  // Calcular fins on pot arribar la cantonada sense que sobresurti la fitxa.
  const maxX = board.clientWidth - fitxa.offsetWidth;
  const maxY = board.clientHeight - fitxa.offsetHeight;

  // Limitar la posició entre zero i el màxim de cada eix.
  const x = Math.max(0, Math.min(novaX, maxX));
  const y = Math.max(0, Math.min(novaY, maxY));

  // Aplicar la posició a la fitxa.
  fitxa.style.left = x + 'px';
  fitxa.style.top = y + 'px';
});

// Acabar l'arrossegament i conservar la selecció.
function acabarArrossegament(e) {
  // Sortir si no hi ha cap arrossegament actiu.
  if (!state.isDraggingItem) {
    return;
  }

  const fitxa = state.selectedItem;

  // Alliberar només el punter que s'ha capturat en iniciar el moviment.
  if (!fitxa.hasPointerCapture(e.pointerId)) {
    return;
  }

  fitxa.releasePointerCapture(e.pointerId);
  state.isDraggingItem = false;
}

// Acabar el moviment en deixar anar el punter o si es cancel·la el gest.
board.addEventListener('pointerup', acabarArrossegament);
board.addEventListener('pointercancel', acabarArrossegament);



// --- PAS 4: Control per teclat (Keyboard Events) ---
// DONE: Moure amb fletxes (+ Shift per salts de 10px) i esborrar amb Delete/Backspace

// 4.1 — Moure la fitxa seleccionada amb les fletxes.
window.addEventListener('keydown', (e) => {
  // Sortir si no hi ha cap fitxa seleccionada.
  const fitxa = state.selectedItem;
  if (!fitxa) {
    return;
  }

  // 4.2 — Eliminar la fitxa seleccionada amb Delete o Backspace.
  if (e.key === 'Delete' || e.key === 'Backspace') {
    // Evitar l'acció per defecte associada a la tecla.
    e.preventDefault();

    // Eliminar la fitxa del tauler i buidar la selecció.
    fitxa.remove();
    state.selectedItem = null;

    // Donar per acabat l'arrossegament si la fitxa s'estava movent.
    state.isDraggingItem = false;

    // Acabar de gestionar aquesta tecla.
    return;
  }

  // Fer un pas de 10 píxels amb Majúscules i d'1 píxel en la resta de casos.
  const pas = e.shiftKey ? 10 : 1;

  // Partir de la posició actual de la fitxa dins del tauler.
  let x = fitxa.offsetLeft;
  let y = fitxa.offsetTop;

  // Canviar la coordenada que correspon a la fletxa premuda.
  switch (e.key) {
    case 'ArrowLeft':
      x -= pas;
      break;
    case 'ArrowRight':
      x += pas;
      break;
    case 'ArrowUp':
      y -= pas;
      break;
    case 'ArrowDown':
      y += pas;
      break;
    default:
      return;
  }

  // Evitar que la fletxa desplaci la pàgina.
  e.preventDefault();

  // Limitar la posició perquè tota la fitxa quedi dins del tauler.
  const maxX = board.clientWidth - fitxa.offsetWidth;
  const maxY = board.clientHeight - fitxa.offsetHeight;
  x = Math.max(0, Math.min(x, maxX));
  y = Math.max(0, Math.min(y, maxY));

  // Aplicar la nova posició a la fitxa.
  fitxa.style.left = x + 'px';
  fitxa.style.top = y + 'px';
});


// --- PAS 5: Dibuix en Canvas i requestAnimationFrame ---
// DONE: Canvi de modes, dibuix de rectangles amb previsualització, etiquetatge i bucle rAF

// 5.1 — Canviar el mode del tauler i netejar el canvas.
function canviarMode(mode) {
  // Desar el mode triat i comprovar si s'ha activat el dibuix.
  state.mode = mode;
  const modeDibuix = mode === 'draw';

  // Deixar passar el punter fins a les fitxes en mode selecció.
  canvas.style.pointerEvents = modeDibuix ? 'auto' : 'none';

  // Situar el canvas per sobre de les fitxes mentre es dibuixa.
  canvas.style.zIndex = modeDibuix ? String(state.topZIndex + 1) : '';

  // Marcar el botó que correspon al mode actiu.
  btnSelect.classList.toggle('active', !modeDibuix);
  btnDraw.classList.toggle('active', modeDibuix);
}

// Activar el mode selecció.
btnSelect.addEventListener('click', () => {
  canviarMode('select');
});

// Activar el mode dibuix.
btnDraw.addEventListener('click', () => {
  canviarMode('draw');
});

// Esborrar tota la superfície del canvas.
btnClear.addEventListener('click', () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
});


// 5.2 — Dibuixar zones amb nom al canvas.
let imatgeAnterior = null;

// Calcular la cantonada superior esquerra i la mida del rectangle.
function calcularZona(e) {
  const coords = getBoardCoords(e);

  // Limitar el punt final a la superfície del canvas.
  const finalX = Math.max(0, Math.min(coords.x, canvas.width));
  const finalY = Math.max(0, Math.min(coords.y, canvas.height));

  return {
    x: Math.min(state.drawStart.x, finalX),
    y: Math.min(state.drawStart.y, finalY),
    ample: Math.abs(finalX - state.drawStart.x),
    alt: Math.abs(finalY - state.drawStart.y)
  };
}

canvas.addEventListener('pointerdown', (e) => {
  // Començar només en mode dibuix i amb el botó principal.
  if (state.mode !== 'draw' || e.button !== 0 || state.isDrawing) {
    return;
  }

  // Guardar el punt inicial i copiar els píxels de les zones anteriors.
  state.drawStart = getBoardCoords(e);
  imatgeAnterior = ctx.getImageData(0, 0, canvas.width, canvas.height);

  // Capturar el punter i marcar el dibuix com a actiu.
  canvas.setPointerCapture(e.pointerId);
  state.isDrawing = true;
});

canvas.addEventListener('pointermove', (e) => {
  // Actualitzar la previsualització només amb el punter capturat.
  if (!state.isDrawing || !canvas.hasPointerCapture(e.pointerId)) {
    return;
  }

  // Restaurar els píxels anteriors i dibuixar el rectangle provisional.
  ctx.putImageData(imatgeAnterior, 0, 0);
  const zona = calcularZona(e);
  ctx.strokeRect(zona.x, zona.y, zona.ample, zona.alt);
});

function acabarDibuix(e) {
  // Comprovar si l'esdeveniment correspon al dibuix actiu.
  if (!state.isDrawing || !canvas.hasPointerCapture(e.pointerId)) {
    return false;
  }

  // Retirar la previsualització i tancar el gest.
  ctx.putImageData(imatgeAnterior, 0, 0);
  imatgeAnterior = null;
  state.isDrawing = false;
  canvas.releasePointerCapture(e.pointerId);
  return true;
}

canvas.addEventListener('pointerup', (e) => {
  // Acabar el gest abans de demanar el nom.
  if (!acabarDibuix(e)) {
    return;
  }

  // Evitar crear una zona amb un simple clic.
  const zona = calcularZona(e);
  if (zona.ample === 0 || zona.alt === 0) {
    return;
  }

  // Confirmar la zona només si s'ha escrit un nom.
  const nom = prompt('Quin nom vols posar a aquesta zona?');
  if (nom === null || nom.trim() === '') {
    return;
  }

  // Dibuixar el rectangle definitiu i escriure-hi el nom.
  ctx.strokeRect(zona.x, zona.y, zona.ample, zona.alt);
  ctx.font = '14px Arial';
  ctx.textBaseline = 'top';
  ctx.fillText(nom.trim(), zona.x + 5, zona.y + 5);
});

// Retirar el rectangle provisional si el navegador cancel·la el gest.
canvas.addEventListener('pointercancel', acabarDibuix);

// 5.3 — Actualitzar la barra d'estat amb requestAnimationFrame.
function updateStatusLoop() {
  // Llegir les últimes coordenades desades.
  const coords = state.cursorCoords;

  // Obtenir el nom de la fitxa seleccionada o mostrar "Cap".
  const fitxa = state.selectedItem;
  const nom = fitxa ? fitxa.textContent : 'Cap';

  // Convertir el factor de zoom en un percentatge.
  const zoom = Math.round(state.zoom * 100);

  // Preparar el text i actualitzar la barra només si ha canviat.
  const text = `Coords: X: ${coords.x}, Y: ${coords.y} | Zoom: ${zoom}% | Seleccionat: ${nom}`;
  if (statusBar.textContent !== text) {
    statusBar.textContent = text;
  }

  // Programar la següent actualització abans del pròxim repintat.
  requestAnimationFrame(updateStatusLoop);
}

// Iniciar el bucle una sola vegada quan es carrega el fitxer.
requestAnimationFrame(updateStatusLoop);


// --- PAS 6: ResizeObserver (facings) i WheelEvent (Zoom) ---
// TODO: Observar amplada de .placed-item i implementar Ctrl + Roda del ratolí

// 6.1a — Calcular els facings quan canvia l'amplada d'una fitxa.
const observerFacings = new ResizeObserver((entries) => {
  for (const entry of entries) {
    // Identificar la fitxa observada i llegir-ne l'amplada interior.
    const fitxa = entry.target;
    const amplada = entry.contentRect.width;

    // Arrodonir el nombre de blocs de 110 píxels i garantir un mínim d'1.
    const facings = Math.max(1, Math.round(amplada / 110));

    // Recuperar el nom original i afegir el recompte si és superior a 1.
    const nomBase = fitxa.dataset.baseName;
    fitxa.textContent = facings > 1 ? nomBase + ' (x' + facings + ')' : nomBase;
  }
});

// 6.2 — Ajustar el zoom del tauler amb Ctrl i la roda.
boardViewport.addEventListener('wheel', (e) => {
  // Deixar que la roda desplaci la pàgina si no es prem Ctrl.
  if (!e.ctrlKey) {
    return;
  }

  // Aturar el zoom del navegador i comprovar si hi ha moviment vertical.
  e.preventDefault();
  if (e.deltaY === 0) {
    return;
  }

  // Ampliar en girar la roda cap amunt i reduir en girar-la cap avall.
  const canvi = e.deltaY < 0 ? 0.1 : -0.1;
  const nouZoom = state.zoom + canvi;

  // Arrodonir a una xifra decimal i limitar el zoom entre 0.5 i 2.
  const zoomArrodonit = Math.round(nouZoom * 10) / 10;
  state.zoom = Math.max(0.5, Math.min(zoomArrodonit, 2));

  // Aplicar l'escala al tauler.
  board.style.transform = 'scale(' + state.zoom + ')';
}, { passive: false });



// --- PAS 7: Menú contextual personalitzat (contextmenu) ---
// TODO: Mostrar #context-menu amb clic dret i implementar duplicar, portar al davant i eliminar

// 7.1 — Seleccionar una fitxa i obrir el menú amb el clic dret.
board.addEventListener('contextmenu', (e) => {
  // Buscar la fitxa sobre la qual s'ha fet clic dret.
  const fitxa = e.target.closest('.placed-item');
  if (!fitxa) {
    return;
  }

  // Evitar que s'obri el menú del navegador sobre la fitxa.
  e.preventDefault();

  // Treure la marca de la fitxa seleccionada anteriorment.
  if (state.selectedItem) {
    state.selectedItem.classList.remove('selected');
  }

  // Desar i marcar la fitxa sobre la qual s'ha obert el menú.
  state.selectedItem = fitxa;
  fitxa.classList.add('selected');

  // Col·locar el menú al punt del clic i mostrar-lo.
  contextMenu.style.left = e.clientX + 'px';
  contextMenu.style.top = e.clientY + 'px';
  contextMenu.hidden = false;
});

// 7.2 — Tancar el menú contextual en fer clic a fora.
window.addEventListener('click', (e) => {
  // Amagar el menú si el clic s'ha fet fora del menú.
  if (!contextMenu.contains(e.target)) {
    contextMenu.hidden = true;
  }
});

// 7.3 — Executar l'acció triada al menú contextual.
contextMenu.addEventListener('click', (e) => {
  // Identificar l'opció premuda i recuperar la fitxa seleccionada.
  const opcio = e.target.closest('[data-action]');
  const fitxa = state.selectedItem;

  if (!opcio || !fitxa) {
    return;
  }

  switch (opcio.dataset.action) {
    case 'duplicate': {
      // Clonar la fitxa i situar la còpia 20 píxels més avall i a la dreta.
      const copia = fitxa.cloneNode(true);
      copia.style.left = (fitxa.offsetLeft + 20) + 'px';
      copia.style.top = (fitxa.offsetTop + 20) + 'px';

      // Afegir la còpia al tauler i observar-ne els canvis de mida.
      board.appendChild(copia);
      observerFacings.observe(copia);

      // Passar la selecció de la fitxa original a la còpia.
      fitxa.classList.remove('selected');
      copia.classList.add('selected');
      state.selectedItem = copia;
      break;
    }

    case 'front':
      // Assignar un nivell superior als que ja s'han fet servir.
      state.topZIndex += 1;
      fitxa.style.zIndex = state.topZIndex;
      break;

    case 'delete':
      // Deixar d'observar la fitxa, eliminar-la i buidar la selecció.
      observerFacings.unobserve(fitxa);
      fitxa.remove();
      state.selectedItem = null;
      break;
  }

  // Amagar el menú després d'executar l'acció.
  contextMenu.hidden = true;
});


// --- PAS 8: Importació d'imatges locals (dataTransfer.files + ObjectURL) ---
// DONEE: Suportar arrossegar fitxers d'imatge des de l'escriptori al drop del board

// --- PAS 9: Persistència (localStorage), beforeunload i Exportació PNG ---
// DONE: Avís de sortida, desar/carregar estat i exportar composició a PNG

// 9.1 — Avisar abans de sortir si hi ha fitxes al tauler.
window.addEventListener('beforeunload', (e) => {
  // Buscar si hi ha almenys una fitxa col·locada al tauler.
  const fitxa = board.querySelector('.placed-item');

  // Demanar confirmació abans de sortir si s'ha trobat una fitxa.
  if (fitxa) {
    e.preventDefault();
  }
});

// 9.2 — Desar i recuperar les fitxes del planograma.
const clauPlanograma = 'planograma_data';

btnSave.addEventListener('click', () => {
  const fitxes = board.querySelectorAll('.placed-item');
  const dadesPlanograma = [];

  // Recollir les propietats de cada fitxa col·locada.
  for (const fitxa of fitxes) {
    dadesPlanograma.push({
      baseName: fitxa.dataset.baseName,
      type: fitxa.dataset.type,
      color: fitxa.style.backgroundColor,
      left: fitxa.offsetLeft,
      top: fitxa.offsetTop,
      width: fitxa.offsetWidth,
      zIndex: fitxa.style.zIndex
    });
  }

  // Convertir la llista a JSON i desar-la al navegador.
  localStorage.setItem(clauPlanograma, JSON.stringify(dadesPlanograma));
});

function carregarPlanograma() {
  // Recuperar el JSON desat i sortir si encara no hi ha cap desat.
  const textJSON = localStorage.getItem(clauPlanograma);
  if (textJSON === null) {
    return;
  }

  const dadesPlanograma = JSON.parse(textJSON);

  for (const dades of dadesPlanograma) {
    // Reutilitzar la funció que crea i registra les fitxes.
    const fitxa = createPlacedItem({
      nom: dades.baseName,
      tipus: dades.type,
      color: dades.color
    }, dades.left, dades.top);

    // Aplicar la posició exacta desada, l'amplada i l'ordre de la fitxa.
    fitxa.style.left = dades.left + 'px';
    fitxa.style.top = dades.top + 'px';
    fitxa.style.width = dades.width + 'px';
    fitxa.style.zIndex = dades.zIndex;

    // Recuperar el nivell més alt per a l'opció Portar al davant.
    state.topZIndex = Math.max(state.topZIndex, Number(dades.zIndex) || 0);
  }
}


// 9.3 — Exportar el planograma com a imatge PNG.
btnExport.addEventListener('click', () => {
  // Crear un canvas auxiliar amb les dimensions del tauler.
  const canvasExport = document.createElement('canvas');
  canvasExport.width = board.clientWidth;
  canvasExport.height = board.clientHeight;
  const ctxExport = canvasExport.getContext('2d');

  // Pintar el fons blanc i copiar les zones del canvas original.
  ctxExport.fillStyle = '#ffffff';
  ctxExport.fillRect(0, 0, canvasExport.width, canvasExport.height);
  ctxExport.drawImage(canvas, 0, 0);

  // Ordenar les fitxes per dibuixar primer les que queden al darrere.
  const fitxes = Array.from(board.querySelectorAll('.placed-item'));
  fitxes.sort((a, b) => {
    const nivellA = Number(getComputedStyle(a).zIndex) || 0;
    const nivellB = Number(getComputedStyle(b).zIndex) || 0;
    return nivellA - nivellB;
  });

  // Preparar l'estil del text que es dibuixarà al centre de cada fitxa.
  ctxExport.font = 'bold 14px Arial';
  ctxExport.textAlign = 'center';
  ctxExport.textBaseline = 'middle';

  for (const fitxa of fitxes) {
    const x = fitxa.offsetLeft;
    const y = fitxa.offsetTop;
    const ample = fitxa.offsetWidth;
    const alt = fitxa.offsetHeight;

    // Dibuixar el rectangle amb el color de la fitxa.
    ctxExport.fillStyle = fitxa.style.backgroundColor;
    ctxExport.fillRect(x, y, ample, alt);

    // Escriure el text visible al centre i limitar-ne l'amplada.
    ctxExport.fillStyle = '#ffffff';
    ctxExport.fillText(fitxa.textContent, x + ample / 2, y + alt / 2, ample - 12);
  }

  // Convertir el canvas a PNG i iniciar la descàrrega.
  const enllac = document.createElement('a');
  enllac.href = canvasExport.toDataURL('image/png');
  enllac.download = 'planograma.png';
  enllac.click();
});

// Carregar les fitxes desades quan s'executa el fitxer.
carregarPlanograma();