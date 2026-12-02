const projectSelect = document.getElementById('task-project');
const taskForm = document.getElementById('task-form');
const taskTable = document.getElementById('tasks-table');
const taskMessage = document.getElementById('task-message');
const assignedTasksTable = document.getElementById('assigned-tasks-table');
const assignedTasksMessage = document.getElementById('assigned-tasks-message');
const commentsPanel = document.getElementById('comments-panel');
const commentsList = document.getElementById('comments-list');
const commentForm = document.getElementById('comment-form');
const commentMessage = document.getElementById('comment-message');
const createTaskButton = document.getElementById('create-task');

let tareasProyecto = [];
let tareaSeleccionada = null;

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
        window.location.assign('/login/');
        throw new Error('Debes iniciar sesión.');
    }

    if (!respuesta.ok) {
        throw new Error(datos.mensaje || `El servidor respondió con HTTP ${respuesta.status}.`);
    }

    return datos;
}

function crearCelda(valor) {
    const celda = document.createElement('td');
    celda.textContent = valor ?? '';
    return celda;
}

function informarTarea(texto, error = false) {
    taskMessage.textContent = texto;
    taskMessage.className = error ? 'error' : 'success';
}

function notificarCambio() {
    window.dispatchEvent(new Event('notifications:refresh'));
}

function renderizarTareas() {
    taskTable.replaceChildren();

    if (!projectSelect.value) {
        const fila = document.createElement('tr');
        const celda = crearCelda('Selecciona un proyecto para consultar sus tareas.');
        celda.colSpan = 5;
        fila.appendChild(celda);
        taskTable.appendChild(fila);
        return;
    }

    if (tareasProyecto.length === 0) {
        const fila = document.createElement('tr');
        const celda = crearCelda('Este proyecto todavía no tiene tareas.');
        celda.colSpan = 5;
        fila.appendChild(celda);
        taskTable.appendChild(fila);
        return;
    }

    tareasProyecto.forEach(tarea => {
        const fila = document.createElement('tr');
        fila.append(
            crearCelda(tarea.titulo),
            crearCelda(tarea.estado),
            crearCelda(tarea.prioridad),
            crearCelda(tarea.fecha_vencimiento)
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

        const actualizar = document.createElement('button');
        actualizar.type = 'button';
        actualizar.textContent = 'Actualizar estado';
        actualizar.dataset.action = 'save-status';
        actualizar.dataset.id = tarea.id_tarea;
        actualizar.className = 'secondary';

        const comentarios = document.createElement('button');
        comentarios.type = 'button';
        comentarios.textContent = 'Comentarios';
        comentarios.dataset.action = 'comments';
        comentarios.dataset.id = tarea.id_tarea;
        comentarios.className = 'secondary';

        acciones.append(estado, actualizar, comentarios);
        fila.appendChild(acciones);
        taskTable.appendChild(fila);
    });
}

async function cargarTareasProyecto() {
    commentsPanel.hidden = true;
    tareaSeleccionada = null;

    if (!projectSelect.value) {
        tareasProyecto = [];
        createTaskButton.disabled = true;
        renderizarTareas();
        return false;
    }

    createTaskButton.disabled = true;
    informarTarea('Cargando tareas...');

    try {
        const tareas = await api('/api/tareas');
        tareasProyecto = tareas.filter(
            tarea => Number(tarea.id_proyecto) === Number(projectSelect.value)
        );
        createTaskButton.disabled = false;
        renderizarTareas();
        informarTarea('');
        return true;
    } catch (error) {
        tareasProyecto = [];
        renderizarTareas();
        informarTarea(error.message, true);
        return false;
    } finally {
        createTaskButton.disabled = !projectSelect.value;
    }
}

async function cargarProyectos() {
    projectSelect.disabled = true;
    try {
        const proyectos = await api('/api/proyectos');
        projectSelect.replaceChildren(new Option('Selecciona un proyecto', ''));
        proyectos.forEach(proyecto => {
            projectSelect.add(new Option(proyecto.nombre, proyecto.id_proyecto));
        });

        const proyectoInicial = new URLSearchParams(window.location.search).get('proyecto');
        if (proyectos.some(item => String(item.id_proyecto) === proyectoInicial)) {
            projectSelect.value = proyectoInicial;
            document.querySelector('.page-shortcuts [aria-controls="task-editor-panel"]').click();
        }

        projectSelect.disabled = proyectos.length === 0;
        await cargarTareasProyecto();
        if (proyectos.length === 0) {
            informarTarea('Primero crea un proyecto para poder agregar tareas.', true);
        }
    } catch (error) {
        projectSelect.replaceChildren(new Option('No se pudieron cargar los proyectos', ''));
        informarTarea(error.message, true);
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
                crearCelda(tarea.fecha_vencimiento)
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

projectSelect.addEventListener('change', cargarTareasProyecto);
document.getElementById('refresh-assigned-tasks')
    .addEventListener('click', cargarTareasAsignadas);

taskForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!projectSelect.value) return;

    createTaskButton.disabled = true;
    const proyecto = projectSelect.value;
    const datos = {
        titulo: document.getElementById('task-title').value.trim(),
        descripcion: document.getElementById('task-description').value,
        estado: document.getElementById('task-status').value,
        prioridad: document.getElementById('task-priority').value,
        fecha_inicio: document.getElementById('task-start').value || null,
        fecha_vencimiento: document.getElementById('task-due').value || null,
        id_proyecto: Number(proyecto)
    };

    try {
        await api('/api/tareas', {
            method: 'POST',
            body: JSON.stringify(datos)
        });
        taskForm.reset();
        projectSelect.value = proyecto;
        if (await cargarTareasProyecto()) {
            informarTarea('Tarea creada correctamente.');
        } else {
            taskMessage.textContent =
                `Tarea creada, pero no se pudo actualizar la lista: ${taskMessage.textContent}`;
        }
        notificarCambio();
    } catch (error) {
        informarTarea(error.message, true);
    } finally {
        createTaskButton.disabled = !projectSelect.value;
    }
});

taskTable.addEventListener('click', async event => {
    const boton = event.target.closest('button[data-action]');
    if (!boton || !taskTable.contains(boton)) return;

    const tarea = tareasProyecto.find(
        item => String(item.id_tarea) === boton.dataset.id
    );
    if (!tarea) return;

    boton.disabled = true;
    try {
        if (boton.dataset.action === 'comments') {
            await cargarComentarios(tarea);
        } else if (boton.dataset.action === 'save-status') {
            const estado = taskTable.querySelector(
                `[data-status-id="${boton.dataset.id}"]`
            );
            const resultado = await api(`/api/tareas/${tarea.id_tarea}/estado`, {
                method: 'PATCH',
                body: JSON.stringify({ estado: estado.value })
            });
            if (await cargarTareasProyecto()) {
                informarTarea(resultado.mensaje);
            } else {
                taskMessage.textContent =
                    `${resultado.mensaje} No se pudo actualizar la lista: ${taskMessage.textContent}`;
            }
            notificarCambio();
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
        notificarCambio();
    } catch (error) {
        commentMessage.textContent = error.message;
        commentMessage.className = 'error';
    } finally {
        boton.disabled = false;
    }
});

cargarProyectos();
cargarTareasAsignadas();
