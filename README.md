# 📅 Agenda de estudio

Aplicación web de agenda de estudio pensada para uso personal en el día a día, accesible tanto desde ordenador como desde móvil.

🔗 **Enlace directo:** [https://raquellopezoya-cmd.github.io/AgendaEstudio/](https://raquellopezoya-cmd.github.io/AgendaEstudio/)

## 🗂️ Qué incluye y cómo funciona

La aplicación está organizada en varias secciones pensadas para tener la planificación diaria y semanal a la vista:

- **Hoy de un vistazo:** resumen diario que cruza las tareas del día, los bloques de estudio y los eventos del horario.
- **Calendario mensual:** vista por mes para navegar entre fechas, seleccionar un día y añadir eventos puntuales con asignatura y lugar opcional.
- **Formulario unificado:** permite crear tareas, exámenes o entregas con fecha, asignatura, lugar y, si se desea, asociarlas directamente a un bloque de estudio.
- **Tareas del día:** pestañas rápidas para saltar entre días, marcar tareas como hechas, editarlas o moverlas sin tener que borrarlas.
- **Bloques de estudio:** cuadrícula semanal dividida por franjas para organizar sesiones de estudio y moverlas o editarlas cuando cambian los planes.
- **Horario semanal:** vista por horas al estilo calendario semanal, con posibilidad de añadir eventos haciendo clic en una franja, marcar repetición semanal, editar o mover.
- **Ajustes y personalización:** gestión de asignaturas (añadir, renombrar, cambiar color y borrar de forma segura), modo oscuro/claro, secciones plegables con estado guardado y copia de seguridad manual mediante archivos `.json`.

## 💾 Guardado de datos y uso entre dispositivos

- **Almacenamiento local (`localStorage`):** los datos se guardan automáticamente en el navegador de cada dispositivo, por lo que cierras la pestaña o apagas el equipo y sigues teniendo lo que guardaste en ese navegador.
- **Ordenador y móvil:** al no usar base de datos en la nube por ahora, el ordenador y el móvil mantienen su propio almacenamiento local independiente.
- **Pasar datos de un dispositivo a otro:** desde **Ajustes → Copia entre dispositivos** puedes usar **Exportar datos** para descargar un archivo `.json` y **Importar datos** para cargarlo en otro dispositivo o hacer copias de seguridad.

## 📁 Estructura del proyecto

```text
AgendaEstudio/
├── index.html      # Estructura principal, formularios, secciones y modal de edición
├── css/
│   └── style.css   # Estilos, diseño adaptable, modo oscuro y cuadrículas
└── js/
    └── app.js      # Lógica de estado, calendarios, horario, resumen y exportar/importar JSON
```

## ▶️ Probar y desplegar

Al ser una web estática, no requiere instalación de dependencias ni servidor de base de datos:

```bash
git clone https://github.com/raquellopezoya-cmd/AgendaEstudio.git
cd AgendaEstudio
```

- **En local:** puedes abrir `index.html` o servir la carpeta con un servidor local (como Live Server en Visual Studio Code).
- **En web:** publicada mediante GitHub Pages en [https://raquellopezoya-cmd.github.io/AgendaEstudio/](https://raquellopezoya-cmd.github.io/AgendaEstudio/), y en el móvil puedes usar **Añadir a pantalla de inicio** para abrirla como acceso directo.

## 🧰 Herramientas

- HTML5, CSS3 y JavaScript
- `localStorage` y JSON para persistencia local y exportación/importación manual
- Visual Studio Code como editor
- Git y GitHub (GitHub Pages) para el control de versiones y publicación

## 👤 Autora

Raquel López Oya · [@raquellopezoya-cmd](https://github.com/raquellopezoya-cmd)
