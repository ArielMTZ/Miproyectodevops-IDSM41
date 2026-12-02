const nombreUsuario = document.getElementById('header-user-name');
const botonCerrarSesion = document.getElementById('logout-button');
const mensajeHeader = document.getElementById('header-message');

async function cargarUsuario() {
    try {
        const respuesta = await fetch('/api/auth/sesion', {
            credentials: 'same-origin'
        });

        if (respuesta.status === 401) {
            window.location.replace('/login/');
            return;
        }

        const datos = await respuesta.json();
        if (!respuesta.ok) {
            throw new Error(datos.mensaje || 'No se pudo cargar el usuario.');
        }

        nombreUsuario.textContent = datos.usuario.nombre;
    } catch {
        mensajeHeader.textContent = 'No se pudo cargar el usuario.';
    }
}

botonCerrarSesion.addEventListener('click', async () => {
    botonCerrarSesion.disabled = true;
    mensajeHeader.textContent = '';

    try {
        const respuesta = await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'same-origin'
        });

        if (!respuesta.ok) {
            const datos = await respuesta.json();
            throw new Error(datos.mensaje || 'No se pudo cerrar sesión.');
        }

        window.location.replace('/login/');
    } catch (error) {
        mensajeHeader.textContent =
            error.message || 'No se pudo cerrar sesión. Intenta nuevamente.';
        botonCerrarSesion.disabled = false;
    }
});

cargarUsuario();
