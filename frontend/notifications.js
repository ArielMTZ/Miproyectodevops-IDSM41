const notificationCount = document.getElementById('notification-count');
const notificationList = document.getElementById('notification-list');
const notificationMessage = document.getElementById('notification-message');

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

function crearCeldaNotificacion(notificacion) {
    const item = document.createElement('li');
    if (notificacion.leida) item.classList.add('read');

    const contenido = document.createElement('p');
    contenido.textContent = notificacion.contenido;
    const detalle = document.createElement('small');
    detalle.textContent =
        `${notificacion.tipo} · ${new Date(notificacion.fecha_creacion).toLocaleString('es')}`;
    item.append(contenido, detalle);

    if (!notificacion.leida) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.textContent = 'Marcar como leída';
        boton.dataset.id = notificacion.id_notificacion;
        boton.className = 'secondary';
        item.appendChild(boton);
    }

    return item;
}

async function cargarNotificaciones() {
    notificationMessage.textContent = '';
    notificationMessage.className = '';

    try {
        const resultado = await api('/api/notificaciones');
        notificationCount.textContent = String(resultado.contador_no_leidas);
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
            notificationList.appendChild(crearCeldaNotificacion(notificacion));
        });
    } catch (error) {
        notificationMessage.textContent = error.message;
        notificationMessage.className = 'error';
        notificationList.replaceChildren();
        const item = document.createElement('li');
        item.textContent = 'No se pudieron cargar las notificaciones.';
        notificationList.appendChild(item);
    }
}

document.getElementById('refresh-notifications')
    .addEventListener('click', cargarNotificaciones);

notificationList.addEventListener('click', async event => {
    const boton = event.target.closest('button[data-id]');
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

cargarNotificaciones();
