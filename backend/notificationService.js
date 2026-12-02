const pool = require('../database/connection');

const TIPOS_NOTIFICACION = {
    ASIGNACION: 'asignacion',
    CAMBIO_ESTADO: 'cambio_estado',
    MENCION: 'mencion'
};

async function notificarUsuarios({ idUsuarios, idTarea, tipo, contenido }) {
    const destinatarios = [...new Set(idUsuarios)]
        .filter(id => Number.isInteger(id) && id > 0);

    if (destinatarios.length === 0) {
        return;
    }

    const valores = destinatarios.flatMap(id => [id, idTarea, tipo, contenido]);
    const filas = destinatarios.map(() => '(?, ?, ?, ?)').join(', ');

    await pool.execute(
        `INSERT INTO notificaciones (id_usuario, id_tarea, tipo, contenido)
         VALUES ${filas}`,
        valores
    );
}

function contenidoAsignacion(titulo) {
    return `Te asignaron la tarea "${titulo}".`;
}

function contenidoCambioEstado(titulo, estadoAnterior, estadoNuevo) {
    return `La tarea "${titulo}" cambió de estado de ${estadoAnterior} a ${estadoNuevo}.`;
}

function contenidoMencion(titulo, comentario) {
    return `Te mencionaron en un comentario de la tarea "${titulo}": ${comentario}`;
}

module.exports = {
    TIPOS_NOTIFICACION,
    notificarUsuarios,
    contenidoAsignacion,
    contenidoCambioEstado,
    contenidoMencion
};
