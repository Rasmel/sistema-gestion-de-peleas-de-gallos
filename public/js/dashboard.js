// Helper to get formatted select options
function getOwnerOptions(selectedId = null) {
    const owners = JSON.parse(document.getElementById('ownersData').innerHTML);
    return owners.map(o => `<option value="${o.id}" ${o.id == selectedId ? 'selected' : ''}>${o.name}</option>`).join('');
}
function getTeamOptions(selectedId = null) {
    const teams = JSON.parse(document.getElementById('teamsData').innerHTML);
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
