jest.mock('../database/connection', () => ({
    execute: jest.fn()
}));

const request = require('supertest');
const bcrypt = require('bcryptjs');
const pool = require('../database/connection');
const app = require('../app');

const usuario = {
    id_usuario: 7,
    nombre: 'Usuario de prueba',
    correo: 'prueba@correo.com',
    rol: 'usuario'
};

let passwordHash;

beforeAll(async () => {
    passwordHash = await bcrypt.hash('Prueba123!', 4);
});

beforeEach(() => {
    pool.execute.mockReset();
});

async function iniciarSesion() {
    const agent = request.agent(app);
    pool.execute.mockResolvedValueOnce([[
        { ...usuario, password_hash: passwordHash }
    ]]);
    await agent.post('/api/auth/login')
        .send({ correo: usuario.correo, password: 'Prueba123!' })
        .expect(200);
    pool.execute.mockClear();
    return agent;
}

describe('Comentarios y notificaciones', () => {
    test('Mencionar a un usuario guarda comentario y notifica al destinatario', async () => {
        const agent = await iniciarSesion();
        const comentario = 'Revisa este avance @ana@ejemplo.com';
        pool.execute
            .mockResolvedValueOnce([[{ id_tarea: 25, titulo: 'Tarea de prueba' }]])
            .mockResolvedValueOnce([{ insertId: 51 }])
            .mockResolvedValueOnce([[{ id_usuario: 8 }]])
            .mockResolvedValueOnce([{ affectedRows: 1 }]);

        const respuesta = await agent
            .post('/api/tareas/25/comentarios')
            .send({ contenido: comentario })
            .expect(201);

        expect(respuesta.body.id_comentario).toBe(51);
        expect(pool.execute).toHaveBeenCalledWith(
            expect.stringContaining('LOWER(correo) IN'),
            ['ana@ejemplo.com']
        );
        expect(pool.execute).toHaveBeenLastCalledWith(
            expect.stringContaining('INSERT INTO notificaciones'),
            [
                8, 25, 'mencion',
                `Te mencionaron en un comentario de la tarea "Tarea de prueba": ${comentario}`
            ]
        );
    });

    test('No crea comentario si la tarea no pertenece al usuario ni está asignada', async () => {
        const agent = await iniciarSesion();
        pool.execute.mockResolvedValueOnce([[]]);

        await agent.post('/api/tareas/25/comentarios')
            .send({ contenido: 'Comentario privado' })
            .expect(404);
        expect(pool.execute).toHaveBeenCalledTimes(1);
    });

    test('Devuelve notificaciones y el contador solo del usuario autenticado', async () => {
        const agent = await iniciarSesion();
        const notificaciones = [{
            id_notificacion: 4,
            id_tarea: 25,
            tipo: 'asignacion',
            contenido: 'Te asignaron la tarea "Tarea de prueba".',
            leida: 0
        }];
        pool.execute
            .mockResolvedValueOnce([[{ contador_no_leidas: 1 }]])
            .mockResolvedValueOnce([notificaciones]);

        const respuesta = await agent.get('/api/notificaciones').expect(200);

        expect(respuesta.body).toEqual({
            contador_no_leidas: 1,
            notificaciones
        });
        expect(pool.execute).toHaveBeenNthCalledWith(
            1,
            expect.stringContaining('WHERE id_usuario = ? AND leida = 0'),
            [7]
        );
        expect(pool.execute).toHaveBeenNthCalledWith(
            2,
            expect.stringContaining('WHERE id_usuario = ?'),
            [7]
        );
    });

    test('Indica cómo aplicar la migración si faltan las tablas', async () => {
        const agent = await iniciarSesion();
        const log = jest.spyOn(console, 'error').mockImplementation(() => {});
        pool.execute.mockRejectedValueOnce({ code: 'ER_NO_SUCH_TABLE' });

        try {
            const respuesta = await agent.get('/api/notificaciones').expect(503);
            expect(respuesta.body.mensaje).toContain('migration_notificaciones.sql');
        } finally {
            log.mockRestore();
        }
    });

    test('Marca como leída únicamente una notificación del propio usuario y actualiza contador', async () => {
        const agent = await iniciarSesion();
        pool.execute
            .mockResolvedValueOnce([[{ id_notificacion: 4 }]])
            .mockResolvedValueOnce([{ affectedRows: 1 }])
            .mockResolvedValueOnce([[{ contador_no_leidas: 0 }]]);

        const respuesta = await agent
            .patch('/api/notificaciones/4/leida')
            .expect(200);

        expect(respuesta.body.contador_no_leidas).toBe(0);
        expect(pool.execute).toHaveBeenNthCalledWith(
            1,
            expect.stringContaining('WHERE id_notificacion = ? AND id_usuario = ?'),
            [4, 7]
        );
        expect(pool.execute).toHaveBeenNthCalledWith(
            2,
            expect.stringContaining('UPDATE notificaciones'),
            [4, 7]
        );
    });
});
