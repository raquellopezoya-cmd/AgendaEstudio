// ---------- Valores por defecto (solo se usan la primera vez) ----------
const ID_OTRA = "otra";   // asignatura comodín: no se puede borrar ni renombrar

const POR_DEFECTO = [
  { id: "cal1",  nombre: "CAL I",  color: "#304a6e" },
  { id: "geo1",  nombre: "GEO I",  color: "#7ea8be" },
  { id: "fp",    nombre: "FP",     color: "#0f1c30" },
  { id: "ed",    nombre: "ED",     color: "#668dc0" },
  { id: "ec",    nombre: "EC",     color: "#295f73" },
  { id: "am1",   nombre: "AM I",   color: "#c0d0ef" },
  { id: ID_OTRA, nombre: "Otra",   color: "#c2c6ce" },
];

// ---------- Guardar y cargar (localStorage) ----------
function cargar(clave, porDefecto) {
  try {
    const guardado = JSON.parse(localStorage.getItem(clave));
    if (guardado) return guardado;
  } catch { /* si está corrupto, usamos el valor por defecto */ }
  return JSON.parse(JSON.stringify(porDefecto));   // copia, para no modificar la constante
}

function guardar() {
  localStorage.setItem("asignaturas_v2", JSON.stringify(asignaturas));
  localStorage.setItem("tareas_v2", JSON.stringify(tareas));
  localStorage.setItem("horario_v1", JSON.stringify(horario));
  localStorage.setItem("bloques_v1", JSON.stringify(bloques));
}

// ---------- Estado ----------
let asignaturas = cargar("asignaturas_v2", POR_DEFECTO);  // [{id, nombre, color}]
let tareas = cargar("tareas_v2", []);   // [{id, texto, fecha, asignaturaId, hecha}]
// [{id, titulo, tipo, asignaturaId, fecha, repite, inicio, fin, lugar}]
let horario = cargar("horario_v1", null);
if (horario === null) {
  // Migración: las clases fijas antiguas pasan a eventos que se repiten cada semana
  const viejas = cargar("clases_v1", []);
  horario = viejas.map(c => ({
    id: c.id, titulo: "", tipo: "clase", asignaturaId: c.asignaturaId,
    fecha: fechaISO(2000, 0, 3 + c.dia),   // el 3/1/2000 fue lunes
    repite: true, inicio: c.inicio, fin: c.fin, lugar: c.lugar || "",
  }));
}
let bloques = cargar("bloques_v1", []);  // [{id, asignaturaId, fecha, franja, texto}]
let filtroActual = "pendientes";

if (!asignaturas.some(a => a.id === ID_OTRA)) {   // por seguridad
  asignaturas.push({ id: ID_OTRA, nombre: "Otra", color: "#c2c6ce" });
}

// Devuelve la asignatura con ese id (o "Otra" si no existe)
function buscarAsignatura(id) {
  return asignaturas.find(a => a.id === id) || asignaturas.find(a => a.id === ID_OTRA);
}

// ---------- Referencias al HTML ----------
const formulario = document.getElementById("formulario");
const inputTexto = document.getElementById("texto");
const inputFecha = document.getElementById("fecha");
const selectAsig = document.getElementById("asignatura");
const lista = document.getElementById("lista");
const contador = document.getElementById("contador");

const panelAjustes = document.getElementById("ajustes");
const listaAsignaturas = document.getElementById("lista-asignaturas");
const formAsignatura = document.getElementById("form-asignatura");
const nuevaNombre = document.getElementById("nueva-nombre");
const nuevaColor = document.getElementById("nueva-color");

// ---------- Acciones sobre tareas ----------
function anadirTarea(texto, fecha, asignaturaId, tipo) {
  tareas.push({ id: Date.now(), texto, fecha, asignaturaId, tipo, hecha: false });
  guardar();
  pintar();
}

function alternarHecha(id) {
  const tarea = tareas.find(t => t.id === id);
  if (tarea) tarea.hecha = !tarea.hecha;
  guardar();
  pintar();
}

function borrarTarea(id) {
  tareas = tareas.filter(t => t.id !== id);
  guardar();
  pintar();
}

// ---------- Acciones sobre asignaturas ----------
function nombreEnUso(nombre, ignorarId) {
  return asignaturas.some(a =>
    a.id !== ignorarId && a.nombre.toLowerCase() === nombre.toLowerCase());
}

function anadirAsignatura(nombre, color) {
  if (nombreEnUso(nombre, null)) {
    alert("Ya existe una asignatura con ese nombre.");
    return false;
  }
  asignaturas.push({ id: "a" + Date.now(), nombre, color });
  guardar();
  refrescarTodo();
  return true;
}

function cambiarColor(id, color) {
  buscarAsignatura(id).color = color;
  guardar();
  refrescarTodo();
}

function renombrarAsignatura(id, nombreNuevo) {
  const asig = buscarAsignatura(id);
  nombreNuevo = nombreNuevo.trim();
  if (nombreNuevo === "" || nombreEnUso(nombreNuevo, id)) {
    alert("El nombre está vacío o ya existe.");
  } else {
    asig.nombre = nombreNuevo;   // las tareas guardan el id, así que se actualizan solas
    guardar();
  }
  refrescarTodo();   // si no se aceptó, vuelve a mostrarse el nombre anterior
}

function borrarAsignatura(id) {
  const asig = buscarAsignatura(id);
  const afectadas = tareas.filter(t => t.asignaturaId === id).length;
  const aviso = afectadas > 0
    ? `¿Borrar "${asig.nombre}"? Sus ${afectadas} tarea(s) pasarán a "Otra".`
    : `¿Borrar "${asig.nombre}"?`;
  if (!confirm(aviso)) return;

  tareas.forEach(t => { if (t.asignaturaId === id) t.asignaturaId = ID_OTRA; });
  horario.forEach(ev => { if (ev.asignaturaId === id) ev.asignaturaId = ID_OTRA; });
  bloques.forEach(b => { if (b.asignaturaId === id) b.asignaturaId = ID_OTRA; });
  asignaturas = asignaturas.filter(a => a.id !== id);
  guardar();
  refrescarTodo();
}

// ---------- Dibujar ----------
function hoyISO() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;   // YYYY-MM-DD, como el input date
}

function pintarDesplegable() {
    for (const idSelect of ["asignatura", "ev-asig", "bloque-asig"]) {
    const sel = document.getElementById(idSelect);
    const seleccionada = sel.value;
    sel.innerHTML = "";
    for (const a of asignaturas) {
      const opcion = document.createElement("option");
      opcion.value = a.id;
      opcion.textContent = a.nombre;
      sel.appendChild(opcion);
    }
    if (asignaturas.some(a => a.id === seleccionada)) sel.value = seleccionada;
  }
}

function pintarAjustes() {
  listaAsignaturas.innerHTML = "";
  for (const a of asignaturas) {
    const li = document.createElement("li");

    const color = document.createElement("input");
    color.type = "color";
    color.value = a.color;
    color.addEventListener("change", () => cambiarColor(a.id, color.value));

    const nombre = document.createElement("input");
    nombre.type = "text";
    nombre.value = a.nombre;
    if (a.id === ID_OTRA) {
      nombre.disabled = true;           // "Otra" no se renombra
    } else {
      nombre.addEventListener("change", () => renombrarAsignatura(a.id, nombre.value));
    }

    li.append(color, nombre);

    if (a.id !== ID_OTRA) {             // "Otra" no se borra
      const borrar = document.createElement("button");
      borrar.className = "borrar";
      borrar.textContent = "🗑️";
      borrar.addEventListener("click", () => borrarAsignatura(a.id));
      li.appendChild(borrar);
    }
    listaAsignaturas.appendChild(li);
  }
}

function pintar() {
  lista.innerHTML = "";

  let visibles = tareas.filter(t => {
    if (filtroActual === "pendientes") return !t.hecha;
    if (filtroActual === "hechas") return t.hecha;
    return true;
  });

  visibles.sort((a, b) => a.fecha.localeCompare(b.fecha));

  for (const t of visibles) {
    const asig = buscarAsignatura(t.asignaturaId);

    const li = document.createElement("li");
    li.style.borderLeftColor = asig.color;
    if (t.hecha) li.classList.add("hecha");
    if (!t.hecha && t.fecha < hoyISO()) li.classList.add("vencida");

    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = t.hecha;
    check.addEventListener("change", () => alternarHecha(t.id));

    const texto = document.createElement("span");
    texto.className = "texto";
    texto.textContent = (ICONOS[t.tipo] || "") + t.texto;
    if (t.tipo === "examen") texto.style.fontWeight = "bold";

    const etiqueta = document.createElement("span");
    etiqueta.className = "etiqueta";
    etiqueta.textContent = asig.nombre;

    const fecha = document.createElement("span");
    fecha.className = "fecha";
    fecha.textContent = t.fecha;

    const borrar = document.createElement("button");
    borrar.className = "borrar";
    borrar.textContent = "🗑️";
    borrar.addEventListener("click", () => borrarTarea(t.id));

    li.append(check, texto, etiqueta, fecha, borrar);
    lista.appendChild(li);
  }

  const pendientes = tareas.filter(t => !t.hecha).length;
  contador.textContent = `${pendientes} tarea(s) pendiente(s)`;
  pintarCalendario();
}

// Redibuja todo lo que depende de las asignaturas
function refrescarTodo() {
  pintarDesplegable();
  pintarAjustes();
  pintar();
  pintarSemana();
  pintarHorario();
}
// ---------- Calendario mensual ----------
const ICONOS = { tarea: "", examen: "📝 ", entrega: "📦 " };
const NOMBRES_DIAS = ["L", "M", "X", "J", "V", "S", "D"];
const MAX_CHIPS = 3;

let mesVisible = new Date();
mesVisible.setDate(1);
let diaSeleccionado = hoyISO();

const calGrid = document.getElementById("cal-grid");
const calTitulo = document.getElementById("cal-titulo");

// Devuelve "#000" o "#fff" según el color de fondo, para que el texto se lea
function textoSobre(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminosidad = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminosidad > 0.6 ? "#000" : "#fff";
}

function fechaISO(año, mes, dia) {   // mes: 0-11
  return `${año}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function pintarCalendario() {
  calGrid.innerHTML = "";
  const año = mesVisible.getFullYear();
  const mes = mesVisible.getMonth();
  calTitulo.textContent = mesVisible.toLocaleDateString("es-ES", { month: "long", year: "numeric" });

  // Cabecera L M X J V S D
  for (const d of NOMBRES_DIAS) {
    const c = document.createElement("div");
    c.className = "cal-dia-semana";
    c.textContent = d;
    calGrid.appendChild(c);
  }

  // Huecos antes del día 1 (la semana empieza en lunes)
  const huecos = (new Date(año, mes, 1).getDay() + 6) % 7;
  for (let i = 0; i < huecos; i++) {
    const v = document.createElement("div");
    v.className = "cal-celda vacia";
    calGrid.appendChild(v);
  }

  const diasMes = new Date(año, mes + 1, 0).getDate();
  const hoy = hoyISO();

  for (let dia = 1; dia <= diasMes; dia++) {
    const fecha = fechaISO(año, mes, dia);
    const celda = document.createElement("div");
    celda.className = "cal-celda";
    if (fecha === hoy) celda.classList.add("hoy");
    if (fecha === diaSeleccionado) celda.classList.add("seleccionada");

    const num = document.createElement("div");
    num.className = "cal-num";
    num.textContent = dia;
    celda.appendChild(num);

    // Los exámenes primero, luego el resto
    const delDia = tareas
      .filter(t => t.fecha === fecha)
      .sort((a, b) => (b.tipo === "examen") - (a.tipo === "examen"));

    for (const t of delDia.slice(0, MAX_CHIPS)) {
      const asig = buscarAsignatura(t.asignaturaId);
      const chip = document.createElement("div");
      chip.className = "cal-chip";
      if (t.hecha) chip.classList.add("hecha");
      if (t.tipo === "examen") chip.classList.add("examen");
      chip.style.background = asig.color;
      chip.style.color = textoSobre(asig.color);
      chip.textContent = (ICONOS[t.tipo] || "") + t.texto;
      chip.title = `${asig.nombre}: ${t.texto}`;
      celda.appendChild(chip);
    }
    if (delDia.length > MAX_CHIPS) {
      const mas = document.createElement("div");
      mas.className = "cal-mas";
      mas.textContent = `+${delDia.length - MAX_CHIPS} más`;
      celda.appendChild(mas);
    }

    // Clic: el formulario usa ese día
    celda.addEventListener("click", () => {
      diaSeleccionado = fecha;
      inputFecha.value = fecha;
      pintarCalendario();
      inputTexto.focus();
    });
    calGrid.appendChild(celda);
  }
}

function cambiarMes(delta) {
  mesVisible.setMonth(mesVisible.getMonth() + delta);
  pintarCalendario();
}

// ---------- Vista semanal ----------
const FRANJAS = [["manana", "Mañana"], ["tarde", "Tarde"], ["noche", "Noche"]];

function lunesDe(fecha) {
  const d = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));   // retrocede hasta el lunes
  return d;
}

let semanaVisible = lunesDe(new Date());
const semGrid = document.getElementById("sem-grid");
const semTitulo = document.getElementById("sem-titulo");

function celdaSem(texto, clases) {
  const c = document.createElement("div");
  c.className = "sem-cel " + clases;
  c.textContent = texto;
  return c;
}

function chipSem(asig, texto, detalle, titulo, alBorrar) {
  const chip = document.createElement("div");
  chip.className = "sem-chip";
  chip.style.background = asig.color;
  chip.style.color = textoSobre(asig.color);
  chip.title = titulo + " (clic para borrar)";
  chip.textContent = texto;
  if (detalle) {
    const small = document.createElement("small");
    small.textContent = detalle;
    chip.appendChild(small);
  }
  chip.addEventListener("click", () => {
    if (confirm(`¿Borrar "${titulo}"?`)) alBorrar();
  });
  return chip;
}

function pintarSemana() {
  semGrid.innerHTML = "";

  const dias = [];
  for (let i = 0; i < 7; i++) {
    dias.push(new Date(semanaVisible.getFullYear(), semanaVisible.getMonth(),
                       semanaVisible.getDate() + i));
  }
  const iso = dias.map(d => fechaISO(d.getFullYear(), d.getMonth(), d.getDate()));

  const corto = { day: "numeric", month: "short" };
  semTitulo.textContent =
    `${dias[0].toLocaleDateString("es-ES", corto)} – ` +
    `${dias[6].toLocaleDateString("es-ES", { ...corto, year: "numeric" })}`;

  semGrid.appendChild(celdaSem("", "sem-cab"));
  dias.forEach((d, i) => {
    const c = celdaSem(`${NOMBRES_DIAS[i]} ${d.getDate()}`, "sem-cab");
    if (iso[i] === hoyISO()) c.classList.add("hoy");
    semGrid.appendChild(c);
  });

  for (const [clave, nombre] of FRANJAS) {
    semGrid.appendChild(celdaSem(nombre, "sem-etq"));
    for (let i = 0; i < 7; i++) {
      const celda = celdaSem("", "");
      bloques
        .filter(b => b.fecha === iso[i] && b.franja === clave)
        .forEach(b => {
          const asig = buscarAsignatura(b.asignaturaId);
          celda.appendChild(chipSem(asig, b.texto, asig.nombre, b.texto,
            () => { bloques = bloques.filter(x => x.id !== b.id); guardar(); pintarSemana(); }));
        });
      semGrid.appendChild(celda);
    }
  }
}

function cambiarSemana(delta) {
  semanaVisible.setDate(semanaVisible.getDate() + 7 * delta);
  pintarSemana();
}

// ---------- Eventos ----------

// Tareas
formulario.addEventListener("submit", (e) => {
  e.preventDefault();
  anadirTarea(inputTexto.value.trim(), inputFecha.value, selectAsig.value,
              document.getElementById("tipo").value);
  inputTexto.value = "";
  inputTexto.focus();
});

document.querySelectorAll("#filtros button").forEach(boton => {
  boton.addEventListener("click", () => {
    filtroActual = boton.dataset.filtro;
    document.querySelectorAll("#filtros button").forEach(b => b.classList.remove("activo"));
    boton.classList.add("activo");
    pintar();
  });
});

// Ajustes
document.getElementById("btn-ajustes").addEventListener("click", () => {
  panelAjustes.hidden = !panelAjustes.hidden;
});

// Calendario mensual
document.getElementById("mes-ant").addEventListener("click", () => cambiarMes(-1));
document.getElementById("mes-sig").addEventListener("click", () => cambiarMes(1));
document.getElementById("mes-hoy").addEventListener("click", () => {
  mesVisible = new Date();
  mesVisible.setDate(1);
  diaSeleccionado = hoyISO();
  inputFecha.value = diaSeleccionado;
  pintarCalendario();
});

// Horario (tipo Google Calendar)
document.getElementById("hor-ant").addEventListener("click", () => cambiarHorario(-1));
document.getElementById("hor-sig").addEventListener("click", () => cambiarHorario(1));
document.getElementById("hor-hoy").addEventListener("click", () => {
  horarioVisible = lunesDe(new Date());
  pintarHorario();
});

document.getElementById("form-evento").addEventListener("submit", (e) => {
  e.preventDefault();
  const inicio = document.getElementById("ev-inicio").value;
  const fin = document.getElementById("ev-fin").value;
  if (fin <= inicio) {
    alert("La hora de fin debe ser posterior a la de inicio.");
    return;
  }
  horario.push({
    id: Date.now(),
    titulo: document.getElementById("ev-titulo").value.trim(),
    tipo: document.getElementById("ev-tipo").value,
    asignaturaId: document.getElementById("ev-asig").value,
    fecha: document.getElementById("ev-fecha").value,
    repite: document.getElementById("ev-repite").checked,
    inicio, fin,
    lugar: document.getElementById("ev-lugar").value.trim(),
  });
  guardar();
  pintarHorario();
  document.getElementById("ev-titulo").value = "";
  document.getElementById("ev-lugar").value = "";
});

// Rejilla de estudio (mañana / tarde / noche)
document.getElementById("sem-ant").addEventListener("click", () => cambiarSemana(-1));
document.getElementById("sem-sig").addEventListener("click", () => cambiarSemana(1));
document.getElementById("sem-hoy").addEventListener("click", () => {
  semanaVisible = lunesDe(new Date());
  pintarSemana();
});

document.getElementById("form-bloque").addEventListener("submit", (e) => {
  e.preventDefault();
  bloques.push({
    id: Date.now(),
    asignaturaId: document.getElementById("bloque-asig").value,
    fecha: document.getElementById("bloque-fecha").value,
    franja: document.getElementById("bloque-franja").value,
    texto: document.getElementById("bloque-texto").value.trim(),
  });
  guardar();
  pintarSemana();
  document.getElementById("bloque-texto").value = "";
});

// Valores iniciales
inputFecha.value = hoyISO();
document.getElementById("ev-fecha").value = hoyISO();
document.getElementById("bloque-fecha").value = hoyISO();
refrescarTodo();