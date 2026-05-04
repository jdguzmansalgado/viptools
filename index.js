require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const path = require('path');
const session = require('express-session');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.use(session({
    secret: 'VipersSecurity2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 3600000 }
}));

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'viptools_db',
    password: 'Vipers$1260$',
    port: 5432,
});

const proteger = (req, res, next) => {
    if (req.session.usuarioId) return next();
    res.status(401).send("No autorizado");
};

// --- AUTENTICACIÓN ---
app.post('/api/login', async (req, res) => {
    const { usuario, password } = req.body;
    try {
        const result = await pool.query('SELECT id FROM usuarios WHERE username = $1 AND password = $2', [usuario, password]);
        if (result.rows.length > 0) {
            req.session.usuarioId = result.rows[0].id;
            res.status(200).send("OK");
        } else { res.status(401).send("Error"); }
    } catch (err) { res.status(500).send(err.message); }
});

// --- DATOS OPERATIVOS ---
app.get('/api/inventario-total', proteger, async (req, res) => {
    const r = await pool.query('SELECT * FROM herramientas ORDER BY id DESC');
    res.json(r.rows);
});

app.get('/api/empleados-lista', proteger, async (req, res) => {
    const r = await pool.query('SELECT * FROM empleados ORDER BY nombre ASC');
    res.json(r.rows);
});

app.get('/api/disponibles-oficina', proteger, async (req, res) => {
    const r = await pool.query("SELECT * FROM herramientas WHERE estado = 'OFICINA'");
    res.json(r.rows);
});

app.get('/api/equipos-asignados-detalle', proteger, async (req, res) => {
    const query = `SELECT h.nombre as equipo_nombre, h.codigo_serial as serial, e.nombre || ' ' || e.apellido as empleado_nombre, m.cliente_destino as empresa_destino 
                   FROM herramientas h JOIN empleados e ON h.responsable_id = e.cedula 
                   JOIN movimientos m ON h.id = m.herramienta_id WHERE h.estado = 'CAMPO' AND m.tipo = 'SALIDA'`;
    const r = await pool.query(query);
    res.json(r.rows);
});

app.post('/api/salida-multiple', proteger, async (req, res) => {
    const { seriales, cedula_empleado, cliente_destino } = req.body;
    try {
        await pool.query('BEGIN');
        for (const serial of seriales) {
            const h = await pool.query('SELECT id FROM herramientas WHERE codigo_serial = $1', [serial]);
            await pool.query('INSERT INTO movimientos (herramienta_id, tecnico_id, cliente_destino, tipo, fecha_movimiento) VALUES ($1, $2, $3, $4, NOW())', 
            [h.rows[0].id, cedula_empleado, cliente_destino, 'SALIDA']);
            await pool.query("UPDATE herramientas SET estado = 'CAMPO', responsable_id = $1 WHERE id = $2", [cedula_empleado, h.rows[0].id]);
        }
        await pool.query('COMMIT');
        res.sendStatus(200);
    } catch (e) { await pool.query('ROLLBACK'); res.status(500).send(e.message); }
});

app.get('/api/stats-dashboard', proteger, async (req, res) => {
    const tecnico = await pool.query(`SELECT e.nombre || ' ' || e.apellido as tecnico, COUNT(h.id) as total FROM herramientas h JOIN empleados e ON h.responsable_id = e.cedula WHERE h.estado = 'CAMPO' GROUP BY tecnico ORDER BY total DESC LIMIT 1`);
    const riesgo = await pool.query(`SELECT COUNT(*) as total FROM herramientas h JOIN movimientos m ON h.id = m.herramienta_id WHERE h.estado = 'CAMPO' AND m.tipo = 'SALIDA' AND (CURRENT_DATE - m.fecha_movimiento::date) > 20`);
    res.json({ tecnico: tecnico.rows[0] || {tecnico:"N/A"}, alertas: riesgo.rows[0].total });
});

app.listen(3000, () => console.log("🚀 Servidor VIPTOOLS v29.0 Activo"));