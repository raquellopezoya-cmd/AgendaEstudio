// Valores por defecto (solo se usan la primera vez)
const ID_OTRA = "otra";
const POR_DEFECTO = [
  { id: "cal1", nombre: "CAL I", color: "#304a6e" },
  { id: "geo1", nombre: "GEO I", color: "#7ea8be" },
  { id: "fp",   nombre: "FP",    color: "#0f1c30" },
  { id: "ed",   nombre: "ED",    color: "#668dc0" },
  { id: "ec",   nombre: "EC",    color: "#295f73" },
  { id: "am1",  nombre: "AM I",  color: "#c0d0ef" },
  { id: ID_OTRA, nombre: "Otra", color: "#c2c6ce" },
];

const ICONOS = { tarea: "", examen: "[EX] ", entrega: "[ENT] " };
const NOMBRES_DIAS = ["L", "M", "X", "J", "V", "S", "D"];
const NOMBRES_DIA_LARGO = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const FRANJAS = [
  ["manana", "Mañana"],
  ["tarde", "Tarde"],
  ["noche", "Noche"],
];
const MAX_CHIPS = 3;

// Guardar y cargar (localStorage)
function cargar(clave, porDefecto) {
  try {
    const guardado = JSON.parse(localStorage.getItem(clave));
    if (guardado !== null) return guardado;
  } catch { /* si está corrupto, usamos el valor por defecto */ }
  return JSON.parse(JSON.stringify(porDefecto));
}

function guardar() {
  localStorage.setItem("asignaturas_v2", JSON.stringify(asignaturas));
  localStorage.setItem("tareas_v2", JSON.stringify(tareas));
  localStorage.setItem("eventos_cal_v1", JSON.stringify(eventosCal));
  localStorage.setItem("horario_v1", JSON.stringify(horario));
  localStorage.setItem("bloques_v1", JSON.stringify(bloques));
}

function hoyISO() {
  const d = new Date();
  return fechaISO(d.getFullYear(), d.getMonth(), d.getDate());
}

function fechaISO(año, mes, dia) {
  return `${año}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function sumarDiasISO(iso, deltaDias) {
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(a, m - 1, d + deltaDias);
  return fechaISO(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

// Estado
let asignaturas = cargar("asignaturas_v2", POR_DEFECTO);
let tareas = cargar("tareas_v2", []);
let eventosCal = cargar("eventos_cal_v1", []);
let bloques = cargar("bloques_v1", []);
let horario = cargar("horario_v1", null);

if (horario === null) {
  const viejas = cargar("clases_v1", []);
  horario = viejas.map(c => ({
    id: c.id,
    titulo: "",
    asignaturaId: c.asignaturaId,
    fecha: fechaISO(2000, 0, 3 + c.dia),
    repite: true,
    inicio: c.inicio,
    fin: c.fin,
    lugar: c.lugar || "",
  }));
}

if (!asignaturas.some(a => a.id === ID_OTRA)) {
  asignaturas.push({ id: ID_OTRA, nombre: "Otra", color: "#c2c6ce" });
}

let diaFiltroActual = hoyISO();
let mesVisible = new Date();
mesVisible.setDate(1);
let diaSeleccionado = hoyISO();

function lunesDe(fecha) {
  const d = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

let semanaVisible = lunesDe(new Date());
let horarioVisible = lunesDe(new Date());

// Referencias al HTML
const formulario = document.getElementById("formulario");
const inputTexto = document.getElementById("texto");
const inputFecha = document.getElementById("fecha");
const inputTipo = document.getElementById("tipo");
const selectAsig = document.getElementById("asignatura");
const selectFranjaBloque = document.getElementById("franja-bloque");
const filtrosDias = document.getElementById("filtros-dias");
const lista = document.getElementById("lista");
const contador = document.getElementById("contador");

const panelAjustes = document.getElementById("ajustes");
const listaAsignaturas = document.getElementById("lista-asignaturas");
const formAsignatura = document.getElementById("form-asignatura");
const nuevaNombre = document.getElementById("nueva-nombre");
const nuevaColor = document.getElementById("nueva-color");

const calGrid = document.getElementById("cal-grid");
const calTitulo = document.getElementById("cal-titulo");
const semGrid = document.getElementById("sem-grid");
const semTitulo = document.getElementById("sem-titulo");
const horGrid = document.getElementById("hor-grid");
const horTitulo = document.getElementById("hor-titulo");

function buscarAsignatura(id) {
  const encontrada = asignaturas.find(a => a.id === id);
  if (encontrada) return encontrada;
  return asignaturas.find(a => a.id === ID_OTRA) || { id: ID_OTRA, nombre: "Otra", color: "#c2c6ce" };
}

function textoSobre(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminosidad = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminosidad > 0.6 ? "#000" : "#fff";
}

// Acciones sobre tareas y bloques
function anadirTarea(texto, fecha, asignaturaId, tipo, franjaBloque) {
  const baseId = Date.now();

  tareas.push({
    id: baseId,
    texto,
    fecha,
    asignaturaId,
    tipo,
    hecha: false,
  });

  if (franjaBloque) {
    bloques.push({
      id: baseId + 1,
      asignaturaId,
      fecha,
      franja: franjaBloque,
      texto,
    });
  }

  guardar();
  pintar();
  if (franjaBloque) pintarSemana();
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

// Acciones sobre asignaturas
function nombreEnUso(nombre, ignorarId) {
  return asignaturas.some(
    a => a.id !== ignorarId && a.nombre.toLowerCase() === nombre.toLowerCase()
  );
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
    asig.nombre = nombreNuevo;
  }
  guardar();
  refrescarTodo();
}

function borrarAsignatura(id) {
  const asig = buscarAsignatura(id);
  const afectadas = tareas.filter(t => t.asignaturaId === id).length;
  const aviso = afectadas > 0
    ? `¿Borrar "${asig.nombre}"? Sus ${afectadas} tarea(s) pasarán a "Otra".`
    : `¿Borrar "${asig.nombre}"?`;
  if (!confirm(aviso)) return;

  tareas.forEach(t => { if (t.asignaturaId === id) t.asignaturaId = ID_OTRA; });
  eventosCal.forEach(ev => { if (ev.asignaturaId === id) ev.asignaturaId = ID_OTRA; });
  horario.forEach(ev => { if (ev.asignaturaId === id) ev.asignaturaId = ID_OTRA; });
  bloques.forEach(b => { if (b.asignaturaId === id) b.asignaturaId = ID_OTRA; });
  asignaturas = asignaturas.filter(a => a.id !== id);

  guardar();
  refrescarTodo();
}

// Dibujar desplegables y ajustes
function pintarDesplegable() {
  for (const idSelect of ["asignatura", "cal-ev-asig", "ev-asig"]) {
    const sel = document.getElementById(idSelect);
    const seleccionada = sel.value;
    sel.innerHTML = "";
    for (const a of asignaturas) {
      const opcion = document.createElement("option");
      opcion.value = a.id;
      opcion.textContent = a.nombre;
      sel.appendChild(opcion);
    }
    if (asignaturas.some(a => a.id === seleccionada)) {
      sel.value = seleccionada;
    }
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
      nombre.disabled = true;
    } else {
      nombre.addEventListener("change", () => renombrarAsignatura(a.id, nombre.value));
    }

    li.append(color, nombre);

    if (a.id !== ID_OTRA) {
      const borrar = document.createElement("button");
      borrar.className = "borrar";
      borrar.textContent = "X";
      borrar.title = "Borrar asignatura";
      borrar.addEventListener("click", () => borrarAsignatura(a.id));
      li.appendChild(borrar);
    }

    listaAsignaturas.appendChild(li);
  }
}

// Pestañas de días: Hoy, Sábado, Domingo...
function etiquetaPestanaDia(iso, offset) {
  if (offset === 0) return "Hoy";
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(a, m - 1, d);
  return NOMBRES_DIA_LARGO[dt.getDay()];
}

function pintarPestanasDias() {
  filtrosDias.innerHTML = "";
  const hoy = hoyISO();

  const fechasPestana = [];
  for (let i = 0; i < 7; i++) {
    fechasPestana.push(sumarDiasISO(hoy, i));
  }

  if (!fechasPestana.includes(diaFiltroActual)) {
    fechasPestana.push(diaFiltroActual);
  }

  fechasPestana.forEach((iso, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = idx < 7 ? etiquetaPestanaDia(iso, idx) : iso;
    btn.title = iso;
    if (iso === diaFiltroActual) btn.classList.add("activo");
    btn.addEventListener("click", () => {
      diaFiltroActual = iso;
      pintar();
    });
    filtrosDias.appendChild(btn);
  });
}

// Dibujar lista de tareas del día seleccionado
function pintar() {
  pintarPestanasDias();
  lista.innerHTML = "";

  const delDia = tareas
    .filter(t => t.fecha === diaFiltroActual)
    .sort((a, b) => Number(a.hecha) - Number(b.hecha));

  for (const t of delDia) {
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
    borrar.textContent = "X";
    borrar.title = "Borrar tarea";
    borrar.addEventListener("click", () => borrarTarea(t.id));

    li.append(check, texto, etiqueta, fecha, borrar);
    lista.appendChild(li);
  }

  const pendientesDia = delDia.filter(t => !t.hecha).length;
  contador.textContent = `${pendientesDia} tarea(s) pendiente(s) en ${diaFiltroActual}`;

  pintarCalendario();
}

// Calendario mensual
function pintarCalendario() {
  calGrid.innerHTML = "";
  const año = mesVisible.getFullYear();
  const mes = mesVisible.getMonth();

  calTitulo.textContent = mesVisible.toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
  });

  for (const d of NOMBRES_DIAS) {
    const c = document.createElement("div");
    c.className = "cal-dia-semana";
    c.textContent = d;
    calGrid.appendChild(c);
  }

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

    const delDia = eventosCal.filter(ev => ev.fecha === fecha);

    for (const ev of delDia.slice(0, MAX_CHIPS)) {
      const asig = buscarAsignatura(ev.asignaturaId);
      const chip = document.createElement("div");
      chip.className = "cal-chip evento";
      chip.style.background = asig.color;
      chip.style.color = textoSobre(asig.color);
      chip.textContent = ev.titulo;
      chip.title = `${asig.nombre}: ${ev.titulo} (clic para borrar)`;
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        if (confirm(`¿Borrar "${ev.titulo}" del calendario?`)) {
          eventosCal = eventosCal.filter(x => x.id !== ev.id);
          guardar();
          pintarCalendario();
        }
      });
      celda.appendChild(chip);
    }

    if (delDia.length > MAX_CHIPS) {
      const mas = document.createElement("div");
      mas.className = "cal-mas";
      mas.textContent = `+${delDia.length - MAX_CHIPS} más`;
      celda.appendChild(mas);
    }

    celda.addEventListener("click", () => {
      diaSeleccionado = fecha;
      diaFiltroActual = fecha;
      inputFecha.value = fecha;
      document.getElementById("cal-ev-fecha").value = fecha;
      pintar();
    });

    calGrid.appendChild(celda);
  }
}

function cambiarMes(delta) {
  mesVisible.setMonth(mesVisible.getMonth() + delta);
  pintarCalendario();
}

// Bloques de estudio: mañana / tarde / noche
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
    dias.push(new Date(semanaVisible.getFullYear(), semanaVisible.getMonth(), semanaVisible.getDate() + i));
  }

  const iso = dias.map(d => fechaISO(d.getFullYear(), d.getMonth(), d.getDate()));
  const corto = { day: "numeric", month: "short" };
  semTitulo.textContent = `${dias[0].toLocaleDateString("es-ES", corto)} - ${dias[6].toLocaleDateString("es-ES", { ...corto, year: "numeric" })}`;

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
          celda.appendChild(
            chipSem(asig, b.texto, asig.nombre, b.texto, () => {
              bloques = bloques.filter(x => x.id !== b.id);
              guardar();
              pintarSemana();
            })
          );
        });
      semGrid.appendChild(celda);
    }
  }
}

function cambiarSemana(delta) {
  semanaVisible.setDate(semanaVisible.getDate() + 7 * delta);
  pintarSemana();
}

// Horario (tipo Google Calendar, 07:00 a 00:00)
const HORA_INI = 7;
const HORA_FIN = 24;
const PASO = 30;
const PX_MIN = 0.8;

function aMinutos(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function aHora(min) {
  const horas = Math.floor(min / 60) % 24;
  return String(horas).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
}

function diaSemanaDe(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return (new Date(a, m - 1, d).getDay() + 6) % 7;
}

function ocurreEn(ev, iso) {
  if (ev.fecha === iso) return true;
  return ev.repite && iso > ev.fecha && diaSemanaDe(iso) === diaSemanaDe(ev.fecha);
}

function disponerSolapes(evs) {
  evs.sort((a, b) => a.ini - b.ini || b.fin - a.fin);
  const grupos = [];
  let grupo = [], finGrupo = -1;

  for (const e of evs) {
    if (grupo.length && e.ini >= finGrupo) {
      grupos.push(grupo);
      grupo = [];
      finGrupo = -1;
    }
    grupo.push(e);
    finGrupo = Math.max(finGrupo, e.fin);
  }
  if (grupo.length) grupos.push(grupo);

  for (const g of grupos) {
    const finColumnas = [];
    for (const e of g) {
      let c = finColumnas.findIndex(f => f <= e.ini);
      if (c === -1) {
        c = finColumnas.length;
        finColumnas.push(e.fin);
      } else {
        finColumnas[c] = e.fin;
      }
      e.col = c;
    }
    g.forEach(e => { e.ncols = finColumnas.length; });
  }
}

function prepararEvento(fecha, min) {
  document.getElementById("ev-fecha").value = fecha;
  document.getElementById("ev-inicio").value = aHora(min);
  document.getElementById("ev-fin").value = aHora(Math.min(min + 60, 23 * 60 + 45));
  document.getElementById("hor-detalles").open = true;
  document.getElementById("ev-titulo").focus();
}

function pintarHorario() {
  horGrid.innerHTML = "";
  const dias = [];
  for (let i = 0; i < 7; i++) {
    dias.push(new Date(horarioVisible.getFullYear(), horarioVisible.getMonth(), horarioVisible.getDate() + i));
  }

  const iso = dias.map(d => fechaISO(d.getFullYear(), d.getMonth(), d.getDate()));
  const corto = { day: "numeric", month: "short" };
  horTitulo.textContent = `${dias[0].toLocaleDateString("es-ES", corto)} - ${dias[6].toLocaleDateString("es-ES", { ...corto, year: "numeric" })}`;

  const esquina = document.createElement("div");
  esquina.className = "hor-cab";
  horGrid.appendChild(esquina);

  dias.forEach((d, i) => {
    const c = document.createElement("div");
    c.className = "hor-cab";
    if (iso[i] === hoyISO()) c.classList.add("hoy");
    c.textContent = `${NOMBRES_DIAS[i]} ${d.getDate()}`;
    horGrid.appendChild(c);
  });

  const alto = (HORA_FIN - HORA_INI) * 60 * PX_MIN;
  const colHoras = document.createElement("div");
  colHoras.className = "hor-horas";
  colHoras.style.height = alto + "px";

  for (let h = HORA_INI; h < HORA_FIN; h++) {
    const etiqueta = document.createElement("div");
    etiqueta.className = "hor-hora";
    etiqueta.style.top = (h - HORA_INI) * 60 * PX_MIN + "px";
    etiqueta.textContent = aHora(h * 60);
    colHoras.appendChild(etiqueta);
  }
  horGrid.appendChild(colHoras);

  for (let i = 0; i < 7; i++) {
    const col = document.createElement("div");
    col.className = "hor-col";
    if (iso[i] === hoyISO()) col.classList.add("hoy");
    col.style.height = alto + "px";

    for (let m = HORA_INI * 60; m < HORA_FIN * 60; m += PASO) {
      const slot = document.createElement("div");
      slot.className = "hor-slot" + (m % 60 === 0 ? " hora" : "");
      slot.style.height = PASO * PX_MIN + "px";
      slot.title = aHora(m);
      slot.addEventListener("click", () => prepararEvento(iso[i], m));
      col.appendChild(slot);
    }

    const delDia = horario
      .filter(ev => ocurreEn(ev, iso[i]))
      .map(ev => ({
        ev,
        ini: aMinutos(ev.inicio),
        fin: ev.fin === "00:00" ? 24 * 60 : aMinutos(ev.fin),
      }));

    disponerSolapes(delDia);

    for (const o of delDia) {
      const ini = Math.max(o.ini, HORA_INI * 60);
      const fin = Math.min(o.fin, HORA_FIN * 60);
      if (fin <= ini) continue;

      const asig = buscarAsignatura(o.ev.asignaturaId);
      const nombre = o.ev.titulo || asig.nombre;

      const caja = document.createElement("div");
      caja.className = "hor-ev";
      caja.style.top = (ini - HORA_INI * 60) * PX_MIN + "px";
      caja.style.height = (fin - ini) * PX_MIN + "px";
      caja.style.left = (o.col / o.ncols) * 100 + "%";
      caja.style.width = 100 / o.ncols + "%";
      caja.style.background = asig.color;
      caja.style.color = textoSobre(asig.color);
      caja.title = `${nombre} (${o.ev.inicio}-${o.ev.fin}) clic para borrar`;
      caja.textContent = nombre;

      const detalle = document.createElement("small");
      detalle.textContent = o.ev.lugar
        ? `${o.ev.inicio}-${o.ev.fin} ${o.ev.lugar}`
        : `${o.ev.inicio}-${o.ev.fin}`;
      caja.appendChild(detalle);

      caja.addEventListener("click", () => {
        const aviso = o.ev.repite
          ? `¿Borrar "${nombre}"? Se borrará de todas las semanas.`
          : `¿Borrar "${nombre}"?`;
        if (confirm(aviso)) {
          horario = horario.filter(x => x.id !== o.ev.id);
          guardar();
          pintarHorario();
        }
      });

      col.appendChild(caja);
    }

    horGrid.appendChild(col);
  }
}

function cambiarHorario(delta) {
  horarioVisible.setDate(horarioVisible.getDate() + 7 * delta);
  pintarHorario();
}

function refrescarTodo() {
  pintarDesplegable();
  pintarAjustes();
  pintar();
  pintarSemana();
  pintarHorario();
}

// Eventos
document.getElementById("form-cal-evento").addEventListener("submit", (e) => {
  e.preventDefault();
  eventosCal.push({
    id: Date.now(),
    titulo: document.getElementById("cal-ev-titulo").value.trim(),
    fecha: document.getElementById("cal-ev-fecha").value,
    asignaturaId: document.getElementById("cal-ev-asig").value,
  });
  guardar();
  pintarCalendario();
  document.getElementById("cal-ev-titulo").value = "";
});

formulario.addEventListener("submit", (e) => {
  e.preventDefault();
  anadirTarea(
    inputTexto.value.trim(),
    inputFecha.value,
    selectAsig.value,
    inputTipo.value,
    selectFranjaBloque.value
  );
  inputTexto.value = "";
  selectFranjaBloque.value = "";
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

document.getElementById("mes-ant").addEventListener("click", () => cambiarMes(-1));
document.getElementById("mes-sig").addEventListener("click", () => cambiarMes(1));
document.getElementById("mes-hoy").addEventListener("click", () => {
  mesVisible = new Date();
  mesVisible.setDate(1);
  diaSeleccionado = hoyISO();
  diaFiltroActual = hoyISO();
  inputFecha.value = diaSeleccionado;
  document.getElementById("cal-ev-fecha").value = diaSeleccionado;
  pintar();
});

document.getElementById("sem-ant").addEventListener("click", () => cambiarSemana(-1));
document.getElementById("sem-sig").addEventListener("click", () => cambiarSemana(1));
document.getElementById("sem-hoy").addEventListener("click", () => {
  semanaVisible = lunesDe(new Date());
  pintarSemana();
});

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
  const finMin = fin === "00:00" ? 24 * 60 : aMinutos(fin);
  if (finMin <= aMinutos(inicio)) {
    alert("La hora de fin debe ser posterior a la de inicio.");
    return;
  }
  horario.push({
    id: Date.now(),
    titulo: document.getElementById("ev-titulo").value.trim(),
    asignaturaId: document.getElementById("ev-asig").value,
    fecha: document.getElementById("ev-fecha").value,
    repite: document.getElementById("ev-repite").checked,
    inicio,
    fin,
    lugar: document.getElementById("ev-lugar").value.trim(),
  });
  guardar();
  pintarHorario();
  document.getElementById("ev-titulo").value = "";
  document.getElementById("ev-lugar").value = "";
});

// Valores iniciales
inputFecha.value = hoyISO();
document.getElementById("cal-ev-fecha").value = hoyISO();
document.getElementById("ev-fecha").value = hoyISO();
refrescarTodo();