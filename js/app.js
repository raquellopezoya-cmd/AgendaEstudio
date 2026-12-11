// ---------- Configuración: edita esto a tu gusto ----------
const ASIGNATURAS = {
  "Cal I": "#e74c3c",
  "FP": "#3498db",
  "ED": "#2ecc71",
  "Otra": "#999999",
};

// ---------- Estado ----------
let tareas = cargarTareas();      // array de objetos {id, texto, fecha, asignatura, hecha}
let filtroActual = "pendientes";

// ---------- Referencias al HTML ----------
const formulario = document.getElementById("formulario");
const inputTexto = document.getElementById("texto");
const inputFecha = document.getElementById("fecha");
const selectAsig = document.getElementById("asignatura");
const lista = document.getElementById("lista");
const contador = document.getElementById("contador");

// Rellenar el desplegable con las asignaturas
for (const nombre in ASIGNATURAS) {
  const opcion = document.createElement("option");
  opcion.value = nombre;
  opcion.textContent = nombre;
  selectAsig.appendChild(opcion);
}

// ---------- Guardar y cargar (localStorage) ----------
function guardarTareas() {
  localStorage.setItem("tareas", JSON.stringify(tareas));
}

function cargarTareas() {
  try {
    return JSON.parse(localStorage.getItem("tareas")) || [];
  } catch {
    return [];
  }
}

// ---------- Acciones ----------
function anadirTarea(texto, fecha, asignatura) {
  tareas.push({ id: Date.now(), texto, fecha, asignatura, hecha: false });
  guardarTareas();
  pintar();
}

function alternarHecha(id) {
  const tarea = tareas.find(t => t.id === id);
  if (tarea) tarea.hecha = !tarea.hecha;
  guardarTareas();
  pintar();
}

function borrarTarea(id) {
  tareas = tareas.filter(t => t.id !== id);
  guardarTareas();
  pintar();
}

// ---------- Dibujar la lista ----------
function hoyISO() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;   // formato YYYY-MM-DD, como el input date
}

function pintar() {
  lista.innerHTML = "";

  // 1. Filtrar
  let visibles = tareas.filter(t => {
    if (filtroActual === "pendientes") return !t.hecha;
    if (filtroActual === "hechas") return t.hecha;
    return true;
  });

  // 2. Ordenar por fecha (las fechas ISO se comparan bien como texto)
  visibles.sort((a, b) => a.fecha.localeCompare(b.fecha));

  // 3. Crear un <li> por tarea
  for (const t of visibles) {
    const li = document.createElement("li");
    li.style.borderLeftColor = ASIGNATURAS[t.asignatura] || "#999";
    if (t.hecha) li.classList.add("hecha");
    if (!t.hecha && t.fecha < hoyISO()) li.classList.add("vencida");

    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = t.hecha;
    check.addEventListener("change", () => alternarHecha(t.id));

    const texto = document.createElement("span");
    texto.className = "texto";
    texto.textContent = t.texto;          // textContent: nunca interpreta HTML

    const etiqueta = document.createElement("span");
    etiqueta.className = "etiqueta";
    etiqueta.textContent = t.asignatura;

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

  // 4. Contador
  const pendientes = tareas.filter(t => !t.hecha).length;
  contador.textContent = `${pendientes} tarea(s) pendiente(s)`;
}

// ---------- Eventos ----------
formulario.addEventListener("submit", (e) => {
  e.preventDefault();                       // evita que la página se recargue
  anadirTarea(inputTexto.value.trim(), inputFecha.value, selectAsig.value);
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

inputFecha.value = hoyISO();   // por defecto, la fecha de hoy
pintar();