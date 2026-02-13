async function loadTeamData() {
    const teamId = document.getElementById('teamSelector').value;
    if (!teamId) return;

    try {
        const response = await fetch(`/teams/details/${teamId}`);
        const data = await response.json();

        if (data.success) {
            document.getElementById('teamId').value = data.team.id;
            document.getElementById('ownerId').value = data.owner.id;
            document.getElementById('ownerName').value = data.owner.name;
            document.getElementById('teamName').value = data.team.name;
            document.getElementById('citySelect').value = data.owner.ciudad_id || '';

            // Show actions for owner and team
            document.getElementById('ownerActions').classList.remove('hidden');
            document.getElementById('teamActions').classList.remove('hidden');

            // Clear and populate fighters
            const container = document.getElementById('fightersContainer');
            container.innerHTML = '';
            
            data.fighters.forEach(f => {
                const row = document.createElement('div');
                row.className = 'fighter-row grid grid-cols-1 md:grid-cols-4 gap-4 bg-gray-50 p-4 rounded border relative mt-4';
                row.innerHTML = `
                    <div>
                        <label class="block text-xs text-gray-500 uppercase">Código</label>
                        <input type="text" class="fighter-code w-full border p-2 rounded bg-gray-200" value="${f.code}" readonly>
                    </div>
                    <div>
                        <label class="block text-xs text-gray-500 uppercase">Color</label>
                        <input type="text" class="fighter-name w-full border p-2 rounded" value="${f.name}">
                    </div>
                    <div>
                        <label class="block text-xs text-gray-500 uppercase">Peso (Lbs.Oz)</label>
                        <input type="number" step="0.01" class="fighter-weight w-full border p-2 rounded" value="${f.weight_formatted}" placeholder="Ej. 1.15">
                    </div>
                    <div class="flex items-end gap-2">
                        <button onclick="editFighter('${f.id}', '${f.code}', '${f.name}', '${f.weight_formatted}', '${data.team.id}')" class="bg-blue-100 text-blue-700 hover:bg-blue-200 p-2 rounded transition" title="Editar Color">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="deleteFighter('${f.id}')" class="bg-red-100 text-red-700 hover:bg-red-200 p-2 rounded transition" title="Eliminar Color">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `;
                container.appendChild(row);
            });
            
            Swal.fire('Cargado', 'Datos del galpón cargados correctamente', 'success');
            document.getElementById('deleteTeamBtn').classList.remove('hidden');
        }
    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'No se pudieron cargar los datos', 'error');
    }
}

function addFighterRow() {
    const container = document.getElementById('fightersContainer');
    const row = document.createElement('div');
    row.className = 'fighter-row grid grid-cols-1 md:grid-cols-4 gap-4 bg-gray-50 p-4 rounded border relative mt-4 shadow-inner';
    row.innerHTML = `
        <div>
            <label class="block text-xs text-blue-600 uppercase font-bold">Nuevo Código</label>
            <input type="text" class="fighter-code w-full border border-blue-200 p-2 rounded bg-blue-50" placeholder="Ej. P00X">
        </div>
        <div>
            <label class="block text-xs text-gray-500 uppercase">Color</label>
            <input type="text" class="fighter-name w-full border p-2 rounded" placeholder="Ej. Fighter Name">
        </div>
        <div>
            <label class="block text-xs text-gray-500 uppercase">Peso (Lbs.Oz)</label>
            <input type="number" step="0.01" class="fighter-weight w-full border p-2 rounded" placeholder="Ej. 1.15">
        </div>
        <div class="flex items-end">
            <button onclick="removeRow(this)" class="text-red-500 hover:text-red-700 font-bold"><i class="fas fa-trash"></i></button>
        </div>
    `;
    container.appendChild(row);
}

function removeRow(btn) {
    const row = btn.closest('.fighter-row');
    row.remove();
}

async function submitForm() {
    const teamId = document.getElementById('teamId').value;
    const ownerName = document.getElementById('ownerName').value;
    const teamName = document.getElementById('teamName').value;
    const ciudadId = document.getElementById('citySelect').value;
    
    if (!ownerName || !teamName || !ciudadId) {
        return Swal.fire('Error', 'El nombre de propietario, galpón y ciudad son obligatorios', 'error');
    }

    const rows = document.querySelectorAll('.fighter-row');
    const fighters = [];
    let errorMessage = null;

    for (const row of rows) {
        const code = row.querySelector('.fighter-code').value.trim();
        const name = row.querySelector('.fighter-name').value.trim();
        const weight = row.querySelector('.fighter-weight').value;

        if (!code || !name || !weight) {
            errorMessage = 'Completa todos los datos de los colores (Código, Nombre y Peso).';
            break;
        }

        // Validate Weight Format (Lbs.Oz where Oz < 16)
        if (weight) {
            const parts = weight.toString().split('.');
            if (parts.length > 1) {
                const oz = parseInt(parts[1]);
                if (oz >= 16) {
                    errorMessage = `El peso "${weight}" no es válido. Las onzas no pueden ser 16 o más.`;
                    break;
                }
            }
        }

        fighters.push({ code, name, weight });
    }

    if (errorMessage) {
        return Swal.fire('Error de Validación', errorMessage, 'error');
    }

    // Check for duplicate codes globally in the form
    const codes = fighters.map(f => f.code.trim().toUpperCase());
    const duplicateCode = codes.find((code, index) => codes.indexOf(code) !== index);

    if (duplicateCode) {
        return Swal.fire({
            icon: 'error',
            title: 'Código Repetido',
            text: `El código "${duplicateCode}" ya está en la lista. Usa códigos diferentes para cada color.`,
            confirmButtonText: 'Corregir'
        });
    }

    try {
        const response = await fetch('/teams/register-unified', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ teamId, ownerName, teamName, fighters, ciudadId })
        });
        const data = await response.json();

        if (data.success) {
            Swal.fire({
                title: 'Éxito!',
                text: data.message,
                icon: 'success'
            }).then(() => {
                window.location.href = '/dashboard';
            });
        } else {
            Swal.fire('Aviso', data.message || 'Error al guardar', 'warning');
        }
    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'Fallo en la comunicación con el servidor', 'error');
    }
}

// --- Dashboard-like CRUD functionality for loaded data ---

function getOwnerOptions(selectedId = null) {
    const owners = JSON.parse(document.getElementById('ownersData').innerHTML);
    return owners.map(o => `<option value="${o.id}" ${o.id == selectedId ? 'selected' : ''}>${o.name}</option>`).join('');
}

function getTeamOptions(selectedId = null) {
    const teams = JSON.parse(document.getElementById('teamsData').innerHTML);
    return teams.map(t => `<option value="${t.id}" ${t.id == selectedId ? 'selected' : ''}>${t.name}</option>`).join('');
}

async function editCurrentOwner() {
    const id = document.getElementById('ownerId').value;
    const currentName = document.getElementById('ownerName').value;
    if (!id) return;
    await editOwner(id, currentName);
}

async function deleteCurrentOwner() {
    const id = document.getElementById('ownerId').value;
    if (!id) return;
    await deleteOwner(id);
}

async function editCurrentTeam() {
    const id = document.getElementById('teamId').value;
    const currentName = document.getElementById('teamName').value;
    const currentOwnerId = document.getElementById('ownerId').value;
    if (!id) return;
    await editTeam(id, currentName, currentOwnerId);
}

async function editOwner(id, currentName) {
    const { value: name } = await Swal.fire({
        title: 'Editar Propietario',
        input: 'text',
        inputLabel: 'Nombre del Propietario',
        inputValue: currentName,
        showCancelButton: true,
        inputValidator: (value) => { if (!value) return 'Debes escribir un nombre'; }
    });

    if (name) {
        try {
            const res = await fetch(`/teams/owners/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
            const data = await res.json();
            if (res.ok) {
                Swal.fire('Actualizado', '', 'success').then(() => location.reload());
            } else {
                Swal.fire('Error', data.message || 'No se pudo actualizar', 'error');
            }
        } catch (e) { Swal.fire('Error', 'Error de red', 'error'); }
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
            if (res.ok) {
                Swal.fire('Eliminado', 'Galpón eliminado con éxito', 'success').then(() => location.reload());
            } else throw new Error();
        } catch (e) { Swal.fire('Error', 'No se pudo eliminar el galpón', 'error'); }
    }
}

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
            const data = await res.json();
            if (res.ok) {
                Swal.fire('Actualizado', '', 'success').then(() => location.reload());
            } else {
                Swal.fire('Error', data.message || 'Error al actualizar', 'error');
            }
        } catch (e) { Swal.fire('Error', 'Error de red', 'error'); }
    }
}

async function editFighter(id, code, name, weight, teamId) {
    const html = `
        <div class="text-left mb-2 text-xs text-gray-500">Formato: Lbs.Oz (Ej: 4.03 = 4 lbs 3 oz)</div>
        <input id="swal-f-code" class="swal2-input" placeholder="Código" value="${code}">
        <input id="swal-f-name" class="swal2-input" placeholder="Color" value="${name}">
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
        } catch (e) { 
            console.error(e);
            Swal.fire('Error', 'Error de red', 'error'); 
        }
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
