let dashboardData = { owners: [], teams: [], fighters: [] };

document.addEventListener('DOMContentLoaded', async () => {
    const tableBody = document.getElementById('fighters-table-body');
    const usernameDisplay = document.getElementById('username-display');

    try {
        const response = await fetch('/api/dashboard');
        const data = await response.json();

        if (data.error) {
            window.location.href = '/auth/login';
            return;
        }

        dashboardData = data;
        usernameDisplay.textContent = data.user || '';

        if (data.fighters && data.fighters.length > 0) {
            tableBody.innerHTML = data.fighters.map((fighter, index) => `
                <tr class="hover:bg-blue-50 transition-colors">
                    <td class="px-4 py-3">
                        <span class="font-medium text-gray-700">${index + 1}</span>
                    </td>
                    <td class="px-4 py-3">
                        <div class="flex items-center justify-between group">
                            <span>${fighter.owner_name}</span>
                        </div>
                    </td>
                    <td class="px-4 py-3">
                        <div class="flex items-center justify-between group">
                            <span class="font-medium text-gray-700">${fighter.team_name}</span>
                        </div>
                    </td>
                    <td class="px-4 py-3">
                        <span class="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-mono">${fighter.code}</span>
                    </td>
                    <td class="px-4 py-3 font-bold text-gray-900">${fighter.name}</td>
                    <td class="px-4 py-3">
                        <span class="text-blue-600 font-bold">${fighter.peso_formateado}</span>
                    </td>
                    <td class="px-4 py-3 text-right space-x-2">
                        <button onclick="editFighter(${fighter.id}, '${fighter.code}', '${fighter.name}', '${fighter.peso_formateado}', ${fighter.team_id})" class="text-blue-500 hover:text-blue-700">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="deleteFighter(${fighter.id})" class="text-red-500 hover:text-red-700">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        } else {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="px-4 py-8 text-center text-gray-500 italic">No hay registros encontrados. Usa el Registro Unificado para comenzar.</td>
                </tr>
            `;
        }
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
    }
});

// Helper to get formatted select options
function getOwnerOptions(selectedId = null) {
    const owners = dashboardData.owners;
    return owners.map(o => `<option value="${o.id}" ${o.id == selectedId ? 'selected' : ''}>${o.name}</option>`).join('');
}
function getTeamOptions(selectedId = null) {
    const teams = dashboardData.teams;
    return teams.map(t => `<option value="${t.id}" ${t.id == selectedId ? 'selected' : ''}>${t.name}</option>`).join('');
}

// --- Owner CRUD ---
async function editOwner(id, currentName) {
    const { value: name } = await Swal.fire({
        title: 'Editar Propietario',
        input: 'text',
        inputLabel: 'Nombre del Propietario',
        inputValue: currentName,
        showCancelButton: true,
        inputValidator: (value) => {
            if (!value) return 'Debes escribir un nombre';
        }
    });

    if (name) {
        try {
            const res = await fetch(`/teams/owners/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
            if (res.ok) {
                Swal.fire('Actualizado', '', 'success').then(() => location.reload());
            } else throw new Error();
        } catch (e) { Swal.fire('Error', 'No se pudo actualizar', 'error'); }
    }
}

async function deleteOwner(id) {
    const result = await Swal.fire({
        title: '¿Estás seguro?',
        text: "Esto borrará al Propietario, sus Galpones y todos sus Colores.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar todo'
    });

    if (result.isConfirmed) {
        try {
            const res = await fetch(`/teams/owners/${id}`, { method: 'DELETE' });
            if (res.ok) {
                Swal.fire('Eliminado', 'Propietario, galpones y colores eliminados', 'success').then(() => location.reload());
            } else throw new Error();
        } catch (e) { Swal.fire('Error', 'No se pudo eliminar', 'error'); }
    }
}

// --- Team CRUD ---
async function editTeam(id, currentName, currentOwnerId) {
    const html = `
        <input id="swal-team-name" class="swal2-input" placeholder="Nombre del Galpón" value="${currentName}">
        <select id="swal-team-owner" class="swal2-input">${getOwnerOptions(currentOwnerId)}</select>
    `;
    
    const { value: formValues } = await Swal.fire({
        title: 'Editar Galpón',
        html: html,
        focusConfirm: false,
        showCancelButton: true,
        preConfirm: () => {
            return {
                name: document.getElementById('swal-team-name').value,
                ownerId: document.getElementById('swal-team-owner').value
            }
        }
    });

    if (formValues) {
        if (!formValues.name) return Swal.fire('Error', 'Nombre requerido', 'error');
        try {
            const res = await fetch(`/teams/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formValues)
            });
            if (res.ok) {
                Swal.fire('Actualizado', '', 'success').then(() => location.reload());
            } else throw new Error();
        } catch (e) { Swal.fire('Error', 'Error al actualizar', 'error'); }
    }
}

async function deleteTeam(id) {
    const result = await Swal.fire({
        title: '¿Estás seguro?',
        text: "Se eliminarán los colores asociados.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Eliminar'
    });

    if (result.isConfirmed) {
        try {
            const res = await fetch(`/teams/${id}`, { method: 'DELETE' });
            if (res.ok) location.reload(); else Swal.fire('Error', '', 'error');
        } catch (e) { Swal.fire('Error', '', 'error'); }
    }
}

// --- Fighter CRUD ---
async function editFighter(id, code, name, weight, teamId) {
    const html = `
        <div class="text-left mb-2 text-xs text-gray-500">Formato: Lbs.Oz (Ej: 4.03 = 4 lbs 3 oz)</div>
        <input id="swal-f-code" class="swal2-input" placeholder="Código" value="${code}">
        <input id="swal-f-name" class="swal2-input" placeholder="Nombre" value="${name}">
        <input id="swal-f-weight" type="text" class="swal2-input" placeholder="Peso (Lbs.Oz)" value="${weight}">
        <select id="swal-f-team" class="swal2-input">${getTeamOptions(teamId)}</select>
    `;

    const { value: form } = await Swal.fire({
        title: 'Editar Color',
        html: html,
        focusConfirm: false,
        showCancelButton: true,
        preConfirm: () => {
            return {
                code: document.getElementById('swal-f-code').value,
                name: document.getElementById('swal-f-name').value,
                weight: document.getElementById('swal-f-weight').value,
                teamId: document.getElementById('swal-f-team').value
            }
        }
    });

    if (form) {
        if (!form.code || !form.name || !form.weight) return Swal.fire('Error', 'Campos vacíos', 'error');
        try {
            const res = await fetch(`/teams/fighters/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();
            if (res.ok) {
                location.reload();
            } else {
                Swal.fire('Error', data.message || 'Error al actualizar', 'error');
            }
        } catch (e) { Swal.fire('Error', 'Error de red', 'error'); }
    }
}

async function deleteFighter(id) {
    const result = await Swal.fire({
        title: '¿Confirmar eliminación?',
        icon: 'warning',
        showCancelButton: true
    });
    if (result.isConfirmed) {
        try { fetch(`/teams/fighters/${id}`, { method: 'DELETE' }).then(() => location.reload()); }
        catch (e) {}
    }
}
