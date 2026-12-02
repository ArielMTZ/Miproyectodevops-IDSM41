
const form = document.getElementById('project-form');
const table = document.getElementById('projects-table');
const mensaje = document.getElementById('mensaje');
const projectId = document.getElementById('project-id');
const dialog = document.getElementById('details-dialog');
const tasksPanel = document.getElementById('tasks-panel');
const tasksTable = document.getElementById('tasks-table');
const taskForm = document.getElementById('task-form');
const taskProject = document.getElementById('task-project');
const taskMessage = document.getElementById('task-message');
const assignedTasksTable = document.getElementById('assigned-tasks-table');
const assignedTasksMessage = document.getElementById('assigned-tasks-message');
const commentsPanel = document.getElementById('comments-panel');
const commentsList = document.getElementById('comments-list');
const commentForm = document.getElementById('comment-form');
const commentMessage = document.getElementById('comment-message');
const notificationCount = document.getElementById('notification-count');
const notificationList = document.getElementById('notification-list');
const notificationMessage = document.getElementById('notification-message');

const formTitle = document.getElementById('form-title');
const saveButton = document.getElementById('save-button');

let proyectos = [];
let proyectoSeleccionado = null;
let tareaSeleccionada = null;
let tareasProyecto = [];

// Formatear fechas para los campos HTML
function normalizarFecha(fecha) {
    if (!fecha) return '';

    return String(fecha).slice(0, 10);
}

// Mostrar mensajes
function mostrarMensaje(texto, error = false) {
    mensaje.textContent = texto;
    mensaje.className = error ? 'error' : 'success';
}

// Volver al modo de creación
function modoCrear() {
    projectId.value = '';

    formTitle.textContent = 'Crear proyecto';
    saveButton.textContent = 'Guardar proyecto';
}

// Limpiar el formulario sin generar ciclos de reset
function limpiarFormulario() {
    form.reset();
    modoCrear();
}

// Realizar peticiones a la API
async function api(url, options = {}) {
    const respuesta = await fetch(url, {
        credentials: 'same-origin',
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    let datos = {};

    try {
        datos = await respuesta.json();
    } catch {
        datos = {};
    }

    if (respuesta.status === 401) {
        window.location.href = '/login/';
        throw new Error('Debes iniciar sesión.');
    }

    if (!respuesta.ok) {
        throw new Error(
            datos.mensaje ||
            (respuesta.status === 404
                ? 'La ruta no existe en el backend que está respondiendo. Puede estar ejecutándose otra copia o una versión anterior del servidor.'
                : `El servidor respondió con HTTP ${respuesta.status}.`)
        );
    }

    return datos;
}

// Crear celdas seguras para la tabla
function crearCelda(texto) {
    const td = document.createElement('td');
    td.textContent = texto ?? '';
    return td;
}

// Crear botones de acciones
function crearBoton(texto, accion, id, clase) {
    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = texto;
    button.dataset.action = accion;
    button.dataset.id = id;
    button.className = clase;

    return button;
}

// Mostrar los proyectos
function renderizarProyectos() {
    table.replaceChildren();

    if (proyectos.length === 0) {
        const tr = document.createElement('tr');
        const td = crearCelda('No hay proyectos registrados.');

        td.colSpan = 6;
        tr.appendChild(td);
        table.appendChild(tr);

        return;
    }

    proyectos.forEach(proyecto => {
        const tr = document.createElement('tr');

        tr.appendChild(crearCelda(proyecto.id_proyecto));
        tr.appendChild(crearCelda(proyecto.nombre));
        tr.appendChild(crearCelda(proyecto.estado));

        tr.appendChild(
            crearCelda(normalizarFecha(proyecto.fecha_inicio))
        );

        tr.appendChild(
            crearCelda(normalizarFecha(proyecto.fecha_fin))
        );

        const acciones = document.createElement('td');

        acciones.appendChild(
            crearBoton(
                'Consultar',
                'details',
                proyecto.id_proyecto,
                'secondary'
            )
        );

        acciones.appendChild(
            crearBoton(
                'Tareas',
                'tasks',
                proyecto.id_proyecto,
                'secondary'
            )
        );

        acciones.appendChild(
            crearBoton(
                'Editar',
                'edit',
                proyecto.id_proyecto,
                'edit'
            )
        );

        acciones.appendChild(
            crearBoton(
                'Eliminar',
                'delete',
                proyecto.id_proyecto,
                'delete'
            )
        );

        tr.appendChild(acciones);
        table.appendChild(tr);
    });
}

// Listar proyectos
async function listarProyectos() {
    try {
        proyectos = await api('/api/proyectos');
        const proyectoActual = taskProject.value;
        taskProject.replaceChildren(new Option('Selecciona un proyecto', ''));
        proyectos.forEach(proyecto => {
            taskProject.add(new Option(proyecto.nombre, proyecto.id_proyecto));
        });
        if (proyectos.some(proyecto => String(proyecto.id_proyecto) === proyectoActual)) {
            taskProject.value = proyectoActual;
        }
        renderizarProyectos();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

function informarTarea(texto, error = false) {
    taskMessage.textContent = texto;
    taskMessage.className = error ? 'error' : 'success';
}

function renderizarTareas() {
    tasksTable.replaceChildren();

    if (tareasProyecto.length === 0) {
        const fila = document.createElement('tr');
        const celda = crearCelda('Este proyecto todavía no tiene tareas.');
        celda.colSpan = 5;
        fila.appendChild(celda);
        tasksTable.appendChild(fila);
        return;
    }

    tareasProyecto.forEach(tarea => {
        const fila = document.createElement('tr');
        fila.append(
            crearCelda(tarea.titulo),
            crearCelda(tarea.estado),
            crearCelda(tarea.prioridad),
            crearCelda(normalizarFecha(tarea.fecha_vencimiento))
        );

        const acciones = document.createElement('td');
        const estado = document.createElement('select');
        estado.setAttribute('aria-label', `Nuevo estado para ${tarea.titulo}`);
        estado.dataset.statusId = tarea.id_tarea;
        [
            ['pendiente', 'Pendiente'],
            ['en_proceso', 'En proceso'],
            ['completada', 'Completada']
        ].forEach(([valor, etiqueta]) => {
            const opcion = new Option(etiqueta, valor);
            opcion.selected = valor === tarea.estado;
            estado.add(opcion);
        });

        const guardarEstado = crearBoton(
            'Actualizar estado',
            'save-status',
            tarea.id_tarea,
            'secondary'
        );
        const comentarios = crearBoton(
            'Comentarios',
            'comments',
            tarea.id_tarea,
            'secondary'
        );
        acciones.append(estado, guardarEstado, comentarios);
        fila.appendChild(acciones);
        tasksTable.appendChild(fila);
    });
}

async function abrirTareas(idProyecto) {
    tasksPanel.hidden = false;
    window.scrollTo({ top: tasksPanel.offsetTop, behavior: 'smooth' });

    if (!idProyecto) {
        proyectoSeleccionado = null;
        tareaSeleccionada = null;
        taskProject.value = '';
        document.getElementById('selected-project-name').textContent = '...';
        commentsPanel.hidden = true;
        tareasProyecto = [];
        renderizarTareas();
        informarTarea('Selecciona el proyecto donde quieres crear o consultar tareas.');
        return;
    }

    const proyecto = proyectos.find(
        item => String(item.id_proyecto) === String(idProyecto)
    );
    if (!proyecto) {
        throw new Error('No se encontró el proyecto seleccionado.');
    }

    proyectoSeleccionado = proyecto;
    taskProject.value = String(proyecto.id_proyecto);
    document.getElementById('selected-project-name').textContent = proyecto.nombre;
    commentsPanel.hidden = true;
    tareaSeleccionada = null;
    informarTarea('Cargando tareas...');

    const tareas = await api('/api/tareas');
    tareasProyecto = tareas.filter(
        tarea => Number(tarea.id_proyecto) === Number(proyecto.id_proyecto)
    );
    renderizarTareas();
    informarTarea('');
}

async function cargarComentarios(tarea) {
    tareaSeleccionada = tarea;
    commentsPanel.hidden = false;
    document.getElementById('selected-task-name').textContent = tarea.titulo;
    commentMessage.textContent = '';
    commentsList.replaceChildren();

    const comentarios = await api(`/api/tareas/${tarea.id_tarea}/comentarios`);
    if (comentarios.length === 0) {
        const item = document.createElement('li');
        item.textContent = 'Todavía no hay comentarios.';
        commentsList.appendChild(item);
        return;
    }

    comentarios.forEach(comentario => {
        const item = document.createElement('li');
        const autor = document.createElement('strong');
        autor.textContent = comentario.nombre;
        const contenido = document.createElement('p');
        contenido.textContent = comentario.contenido;
        const fecha = document.createElement('small');
        fecha.textContent = new Date(comentario.fecha_comentario).toLocaleString('es');
        item.append(autor, contenido, fecha);
        commentsList.appendChild(item);
    });
}

async function cargarNotificaciones() {
    notificationMessage.textContent = '';
    try {
        const resultado = await api('/api/notificaciones');
        notificationCount.textContent = resultado.contador_no_leidas;
        window.dispatchEvent(new CustomEvent('notifications:updated', {
            detail: resultado.contador_no_leidas
        }));
        notificationList.replaceChildren();

        if (resultado.notificaciones.length === 0) {
            const item = document.createElement('li');
            item.textContent = 'No tienes notificaciones.';
            notificationList.appendChild(item);
            return;
        }

        resultado.notificaciones.forEach(notificacion => {
            const item = document.createElement('li');
            if (notificacion.leida) item.classList.add('read');
            const contenido = document.createElement('p');
            contenido.textContent = notificacion.contenido;
            const detalle = document.createElement('small');
            detalle.textContent =
                `${notificacion.tipo} · ${new Date(notificacion.fecha_creacion).toLocaleString('es')}`;
            item.append(contenido, detalle);

            if (!notificacion.leida) {
                item.appendChild(crearBoton(
                    'Marcar como leída',
                    'read-notification',
                    notificacion.id_notificacion,
                    'secondary'
                ));
            }
            notificationList.appendChild(item);
        });
    } catch (error) {
        notificationList.replaceChildren();
        const item = document.createElement('li');
        item.textContent = 'No se pudieron cargar las notificaciones.';
        notificationList.appendChild(item);
        notificationMessage.textContent = error.message;
        notificationMessage.className = 'error';
    }
}

async function cargarTareasAsignadas() {
    assignedTasksMessage.textContent = '';
    assignedTasksTable.replaceChildren();

    try {
        const tareas = await api('/api/tareas/asignadas');
        if (tareas.length === 0) {
            const fila = document.createElement('tr');
            const celda = crearCelda('No tienes tareas asignadas.');
            celda.colSpan = 5;
            fila.appendChild(celda);
            assignedTasksTable.appendChild(fila);
            return;
        }

        tareas.forEach(tarea => {
            const fila = document.createElement('tr');
            fila.append(
                crearCelda(tarea.titulo),
                crearCelda(tarea.nombre_proyecto),
                crearCelda(tarea.estado),
                crearCelda(tarea.prioridad),
                crearCelda(normalizarFecha(tarea.fecha_vencimiento))
            );
            assignedTasksTable.appendChild(fila);
        });
    } catch (error) {
        const fila = document.createElement('tr');
        const celda = crearCelda('No se pudieron cargar las tareas asignadas.');
        celda.colSpan = 5;
        fila.appendChild(celda);
        assignedTasksTable.appendChild(fila);
        assignedTasksMessage.textContent = error.message;
        assignedTasksMessage.className = 'error';
    }
}

// Crear o actualizar proyectos
form.addEventListener('submit', async event => {
    event.preventDefault();

    const id = projectId.value;

    const datos = {
        nombre: document.getElementById('nombre').value.trim(),
        descripcion: document.getElementById('descripcion').value,
        estado: document.getElementById('estado').value,
        fecha_inicio:
            document.getElementById('fecha_inicio').value || null,
        fecha_fin:
            document.getElementById('fecha_fin').value || null
    };

    saveButton.disabled = true;

    try {
        if (id) {
            // ACTUALIZAR PROYECTO
            await api(`/api/proyectos/${id}`, {
                method: 'PUT',
                body: JSON.stringify(datos)
            });

            mostrarMensaje('Proyecto actualizado correctamente.');

        } else {
            // CREAR PROYECTO
            await api('/api/proyectos', {
                method: 'POST',
                body: JSON.stringify(datos)
            });

            mostrarMensaje('Proyecto creado correctamente.');
        }

        limpiarFormulario();

        await listarProyectos();

    } catch (error) {
        mostrarMensaje(error.message, true);

    } finally {
        saveButton.disabled = false;
    }
});

// Consultar, editar y eliminar
table.addEventListener('click', async event => {

    const button = event.target.closest('button[data-action]');

    if (!button || !table.contains(button)) {
        return;
    }

    const id = button.dataset.id;
    const accion = button.dataset.action;

    button.disabled = true;

    try {

        // CONSULTAR PROYECTO
        if (accion === 'details') {

            const proyecto = await api(`/api/proyectos/${id}`);

            const content =
                document.getElementById('details-content');

            content.replaceChildren();

            const campos = [
                ['Nombre', proyecto.nombre],
                ['Descripción', proyecto.descripcion],
                ['Estado', proyecto.estado],
                ['Fecha de inicio', normalizarFecha(proyecto.fecha_inicio)],
                ['Fecha de finalización', normalizarFecha(proyecto.fecha_fin)],
                ['ID del usuario', proyecto.id_usuario],
                ['Fecha de creación', proyecto.fecha_creacion]
            ];

            campos.forEach(([label, value]) => {
                const p = document.createElement('p');

                p.textContent =
                    `${label}: ${value ?? 'No especificado'}`;

                content.appendChild(p);
            });

            dialog.showModal();
        }

        else if (accion === 'tasks') {
            await abrirTareas(id);
        }

        // EDITAR PROYECTO
        else if (accion === 'edit') {

            const proyecto = await api(`/api/proyectos/${id}`);

            projectId.value = proyecto.id_proyecto;

            document.getElementById('nombre').value =
                proyecto.nombre;

            document.getElementById('descripcion').value =
                proyecto.descripcion || '';

            document.getElementById('estado').value =
                proyecto.estado;

            document.getElementById('fecha_inicio').value =
                normalizarFecha(proyecto.fecha_inicio);

            document.getElementById('fecha_fin').value =
                normalizarFecha(proyecto.fecha_fin);

            formTitle.textContent = 'Editar proyecto';

            saveButton.textContent = 'Actualizar proyecto';

            mostrarMensaje(
                `Editando proyecto: ${proyecto.nombre}`
            );

            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });

            document.getElementById('nombre').focus();
        }

        // ELIMINAR PROYECTO
        else if (accion === 'delete') {

            const confirmar = confirm(
                '¿Estás seguro de eliminar este proyecto?'
            );

            if (!confirmar) {
                return;
            }

            await api(`/api/proyectos/${id}`, {
                method: 'DELETE'
            });

            mostrarMensaje('Proyecto eliminado correctamente.');

            // Si se estaba editando el proyecto eliminado,
            // limpiar el formulario.
            if (projectId.value === id) {
                limpiarFormulario();
            }

            await listarProyectos();
        }

    } catch (error) {
        mostrarMensaje(error.message, true);

    } finally {
        button.disabled = false;
    }
});

document.getElementById('close-tasks').addEventListener('click', () => {
    tasksPanel.hidden = true;
    commentsPanel.hidden = true;
    proyectoSeleccionado = null;
    tareaSeleccionada = null;
});

document.getElementById('open-tasks').addEventListener('click', () => {
    abrirTareas('');
});

taskProject.addEventListener('change', () => {
    informarTarea('');
    abrirTareas(taskProject.value).catch(error => {
        informarTarea(error.message, true);
    });
});

taskForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!proyectoSeleccionado) return;

    const boton = document.getElementById('create-task');
    boton.disabled = true;
    const datos = {
        titulo: document.getElementById('task-title').value.trim(),
        descripcion: document.getElementById('task-description').value,
        estado: document.getElementById('task-status').value,
        prioridad: document.getElementById('task-priority').value,
        fecha_inicio: document.getElementById('task-start').value || null,
        fecha_vencimiento: document.getElementById('task-due').value || null,
        id_proyecto: Number(taskProject.value)
    };

    try {
        await api('/api/tareas', {
            method: 'POST',
            body: JSON.stringify(datos)
        });
        taskForm.reset();
        informarTarea('Tarea creada correctamente.');
        await abrirTareas(proyectoSeleccionado.id_proyecto);
    } catch (error) {
        informarTarea(error.message, true);
    } finally {
        boton.disabled = false;
    }
});

tasksTable.addEventListener('click', async event => {
    const boton = event.target.closest('button[data-action]');
    if (!boton || !tasksTable.contains(boton)) return;

    const tarea = tareasProyecto.find(
        item => String(item.id_tarea) === boton.dataset.id
    );
    if (!tarea) return;

    boton.disabled = true;
    try {
        if (boton.dataset.action === 'comments') {
            await cargarComentarios(tarea);
        } else if (boton.dataset.action === 'save-status') {
            const select = tasksTable.querySelector(
                `[data-status-id="${boton.dataset.id}"]`
            );
            const resultado = await api(`/api/tareas/${tarea.id_tarea}/estado`, {
                method: 'PATCH',
                body: JSON.stringify({ estado: select.value })
            });
            informarTarea(resultado.mensaje);
            await abrirTareas(proyectoSeleccionado.id_proyecto);
            await cargarNotificaciones();
        }
    } catch (error) {
        if (boton.dataset.action === 'comments') {
            commentMessage.textContent = error.message;
            commentMessage.className = 'error';
        } else {
            informarTarea(error.message, true);
        }
    } finally {
        boton.disabled = false;
    }
});

commentForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!tareaSeleccionada) return;

    const boton = document.getElementById('send-comment');
    boton.disabled = true;
    try {
        const contenido = document.getElementById('comment-content').value.trim();
        await api(`/api/tareas/${tareaSeleccionada.id_tarea}/comentarios`, {
            method: 'POST',
            body: JSON.stringify({ contenido })
        });
        commentForm.reset();
        commentMessage.textContent = 'Comentario publicado.';
        commentMessage.className = 'success';
        await cargarComentarios(tareaSeleccionada);
        await cargarNotificaciones();
    } catch (error) {
        commentMessage.textContent = error.message;
        commentMessage.className = 'error';
    } finally {
        boton.disabled = false;
    }
});

notificationList.addEventListener('click', async event => {
    const boton = event.target.closest('button[data-action="read-notification"]');
    if (!boton || !notificationList.contains(boton)) return;

    boton.disabled = true;
    try {
        await api(`/api/notificaciones/${boton.dataset.id}/leida`, {
            method: 'PATCH'
        });
        await cargarNotificaciones();
    } catch (error) {
        notificationMessage.textContent = error.message;
        notificationMessage.className = 'error';
        boton.disabled = false;
    }
});

document.getElementById('refresh-notifications')
    .addEventListener('click', cargarNotificaciones);

document.getElementById('refresh-assigned-tasks')
    .addEventListener('click', cargarTareasAsignadas);

// Botón de cerrar detalles
document.getElementById('close-dialog')
    .addEventListener('click', () => {
        dialog.close();
    });

// Botón Limpiar: restablecer el formulario
form.addEventListener('reset', () => {
    modoCrear();
});

// Cargar proyectos al entrar
listarProyectos();
cargarNotificaciones();
cargarTareasAsignadas();
