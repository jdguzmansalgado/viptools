document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('view-dash')) cambiarVista('dash');
});

function cambiarVista(vista) {
    document.querySelectorAll('.view-section').forEach(v => v.style.display = 'none');
    document.getElementById(`view-${vista}`).style.display = 'block';

    if (vista === 'dash') cargarDashboard();
    if (vista === 'inv') cargarInventario();
    if (vista === 'asig') cargarLogistica();
    if (vista === 'emp') cargarEmpleados();
}

async function cargarInventario() {
    const res = await fetch('/api/inventario-total');
    const datos = await res.json();
    document.getElementById('t-inv').innerHTML = datos.map(h => `
        <tr><td>${h.nombre}</td><td>${h.codigo_serial}</td><td>${h.estado}</td></tr>`).join('');
}

async function cargarEmpleados() {
    const res = await fetch('/api/empleados-lista');
    const datos = await res.json();
    document.getElementById('t-emp').innerHTML = datos.map(e => `
        <tr><td>${e.cedula}</td><td>${e.nombre} ${e.apellido}</td><td>${e.cargo}</td></tr>`).join('');
}

async function cargarLogistica() {
    const resOf = await fetch('/api/disponibles-oficina');
    const oficina = await resOf.json();
    document.getElementById('t-asig-oficina').innerHTML = oficina.map(h => `
        <tr><td><input type="checkbox" class="h-sel" value="${h.codigo_serial}"></td><td>${h.nombre}</td><td>${h.codigo_serial}</td></tr>`).join('');

    const resCa = await fetch('/api/equipos-asignados-detalle');
    const campo = await resCa.json();
    document.getElementById('t-asig-campo').innerHTML = campo.map(h => `
        <tr><td>${h.equipo_nombre}</td><td>${h.empleado_nombre}</td><td>${h.empresa_destino}</td></tr>`).join('');

    const resTec = await fetch('/api/empleados-lista');
    const tecnicos = await resTec.json();
    document.getElementById('select-tecnico').innerHTML = tecnicos.map(t => `<option value="${t.cedula}">${t.nombre} ${t.apellido}</option>`).join('');
}

async function registrarSalida() {
    const seriales = Array.from(document.querySelectorAll('.h-sel:checked')).map(cb => cb.value);
    const tecnico = document.getElementById('select-tecnico').value;
    const cliente = document.getElementById('cliente-destino').value;

    if (!seriales.length || !tecnico || !cliente) return alert("Complete los datos");

    const res = await fetch('/api/salida-multiple', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seriales, cedula_empleado: tecnico, cliente_destino: cliente })
    });
    if (res.ok) { alert("Salida Exitosa"); cargarLogistica(); }
}

async function cargarDashboard() {
    const res = await fetch('/api/stats-dashboard');
    const data = await res.json();
    document.getElementById('top-tecnico').innerText = data.tecnico.tecnico;
    document.getElementById('kpi-riesgo').innerText = data.alertas;
}