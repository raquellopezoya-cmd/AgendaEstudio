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
}

// ---------- Estado ----------
let asignaturas = cargar("asignaturas_v2", POR_DEFECTO);  // [{id, nombre, color}]
let tareas = cargar("tareas_v2", []);   // [{id, texto, fecha, asignaturaId, hecha}]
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
function anadirTarea(texto, fecha, asignaturaId) {
  tareas.push({ id: Date.now(), texto, fecha, asignaturaId, hecha: false });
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
  const seleccionada = selectAsig.value;
  selectAsig.innerHTML = "";
  for (const a of asignaturas) {
    const opcion = document.createElement("option");
    opcion.value = a.id;
    opcion.textContent = a.nombre;
    selectAsig.appendChild(opcion);
  }
  if (asignaturas.some(a => a.id === seleccionada)) selectAsig.value = seleccionada;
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
    texto.textContent = t.texto;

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
}

// Redibuja todo lo que depende de las asignaturas
function refrescarTodo() {
  pintarDesplegable();
  pintarAjustes();
  pintar();
}

// ---------- Eventos ----------
formulario.addEventListener("submit", (e) => {
  e.preventDefault();
  anadirTarea(inputTexto.value.trim(), inputFecha.value, selectAsig.value);
  inputTexto.value = "";
  inputTexto.focus();
});

formAsignatura.addEventListener("submit", (e) => {
  e.preventDefault();
  if (anadirAsignatura(nuevaNombre.value.trim(), nuevaColor.value)) {
    nuevaNombre.value = "";
  }
});

document.getElementById("btn-ajustes").addEventListener("click", () => {
  panelAjustes.hidden = !panelAjustes.hidden;
});

document.querySelectorAll("#filtros button").forEach(boton => {
  boton.addEventListener("click", () => {
    filtroActual = boton.dataset.filtro;
    document.querySelectorAll("#filtros button").forEach(b => b.classList.remove("activo"));
    boton.classList.add("activo");
    pintar();
  });
});

inputFecha.value = hoyISO();
refrescarTodo();