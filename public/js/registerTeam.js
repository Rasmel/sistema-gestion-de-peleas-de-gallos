let globalTeams = [];
let globalOwners = [];
let allFightersData = [];
let currentPage = 1;
const recordsPerPage = 10;

document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/teams/api/register-data');
        const data = await response.json();

        if (data.error) {
            window.location.href = '/auth/login';
            return;
        }

        globalTeams = data.teams || [];
        globalOwners = data.owners || [];

        const teamSelector = document.getElementById('teamSelector');
        const citySelect = document.getElementById('citySelect');

        if (data.teams) {
            data.teams.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t.id;
                opt.textContent = t.name;
                teamSelector.appendChild(opt);
            });
        }

        if (data.ciudades) {
            data.ciudades.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.textContent = c.nombre;
                citySelect.appendChild(opt);
            });
        }

        // Load preview table
        loadPreviewTable();

        // Add change listener to teamSelector
        document.getElementById('teamSelector').addEventListener('change', () => {
            const teamId = document.getElementById('teamSelector').value;
            if (teamId) {
                loadTeamData();
            } else {
                // Clear form when selecting "-- Nuevo Registro --"
                document.getElementById('ownerName').value = '';
                document.getElementById('teamName').value = '';
                document.getElementById('teamId').value = '';
                document.getElementById('ownerId').value = '';
                document.getElementById('fightersContainer').innerHTML = '';
                addFighterRow();
                document.getElementById('deleteTeamBtn').classList.add('hidden');
            }
        });
    } catch (error) {
        console.error('Error loading initial data:', error);
    }

    // Pagination listeners
    document.getElementById('prev-btn').addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderPreviewPage();
        }
    });

    document.getElementById('next-btn').addEventListener('click', () => {
        const totalPages = Math.ceil(allFightersData.length / recordsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderPreviewPage();
        }
    });
});

async function loadPreviewTable() {
    try {
        const response = await fetch('/teams/fighters');
        allFightersData = await response.json();
        renderPreviewPage();
    } catch (error) {
        console.error('Error loading fighters preview:', error);
    }
}

async function refreshTeamsSelector() {
    try {
        const response = await fetch('/teams/api/register-data');
        const data = await response.json();
        
        if (data.teams) {
            globalTeams = data.teams;
            const teamSelector = document.getElementById('teamSelector');
            const currentValue = teamSelector.value;
            
            // Keep the first option
            teamSelector.innerHTML = '<option value="">-- Nuevo Registro --</option>';
            
            data.teams.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t.id;
                opt.textContent = t.name;
                if (t.id == currentValue) opt.selected = true;
                teamSelector.appendChild(opt);
            });
        }
    } catch (error) {
        console.error('Error refreshing teams selector:', error);
    }
}

function renderPreviewPage() {
    const tableBody = document.getElementById('preview-table-body');
    const pageInfo = document.getElementById('page-info');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');

    if (!tableBody) return;

    const totalPages = Math.ceil(allFightersData.length / recordsPerPage) || 1;
    if (currentPage > totalPages) currentPage = totalPages;

    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = startIndex + recordsPerPage;
    const pageData = allFightersData.slice(startIndex, endIndex);

    tableBody.innerHTML = pageData.map((f, index) => `
        <tr class="hover:bg-gray-50 transition-colors">
            <td class="px-2 py-2 text-gray-400 font-mono">${startIndex + index + 1}</td>
            <td class="px-2 py-2 font-medium text-gray-700 truncate max-w-[100px]" title="${f.owner_name || ''}">${f.owner_name || ''}</td>
            <td class="px-2 py-2 text-gray-600 truncate max-w-[100px]" title="${f.team_name}">${f.team_name}</td>
            <td class="px-2 py-2 text-gray-600 truncate max-w-[100px]" title="${f.ciudad_nombre || ''}">${f.ciudad_nombre || ''}</td>
            <td class="px-2 py-2 text-center">
                <span class="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded text-[10px] font-bold border border-blue-100">${f.code}</span>
            </td>
            <td class="px-2 py-2 text-gray-700 font-medium">${f.name}</td>
            <td class="px-2 py-2 text-right font-bold text-blue-600">${formatWeightFromOz(f.weight_oz)}</td>
        </tr>
    `).join('') || '<tr><td colspan="7" class="p-4 text-center text-gray-400 italic">Sin datos</td></tr>';

    pageInfo.textContent = `Pág ${currentPage} de ${totalPages}`;
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;
}

function formatWeightFromOz(total) {
    const lbs = Math.floor(total / 16);
    const oz = (total % 16).toFixed(0).padStart(2, '0');
    return `${lbs}.${oz}`;
}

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

            // Clear and populate fighters
            const container = document.getElementById('fightersContainer');
            container.innerHTML = '';
            
            data.fighters.forEach(f => {
                const row = document.createElement('div');
                row.className = 'fighter-row grid grid-cols-1 md:grid-cols-7 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-200 relative group transition-all hover:border-blue-300';
                row.innerHTML = `
                    <div class="md:col-span-2">
                        <label class="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Código</label>
                        <input type="text" class="fighter-code w-full border p-1.5 rounded text-sm uppercase bg-gray-100" value="${f.code}" readonly>
                    </div>
                    <div class="md:col-span-2">
                        <label class="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Color</label>
                        <input type="text" class="fighter-name w-full border p-1.5 rounded text-sm" value="${f.name}">
                    </div>
                    <div class="md:col-span-2">
                        <label class="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Peso (Lbs.Oz)</label>
                        <input type="number" step="0.01" class="fighter-weight w-full border p-1.5 rounded text-sm" value="${f.weight_formatted}">
                    </div>
                    <div class="flex items-end justify-center gap-1">
                        <button onclick="editFighter('${f.id}', '${f.code}', '${f.name}', '${f.weight_formatted}', '${data.team.id}')" class="text-blue-500 hover:text-blue-700 p-1.5" title="Guardar cambios">
                            <i class="fas fa-check-circle"></i>
                        </button>
                        <button onclick="deleteFighter('${f.id}')" class="text-red-400 hover:text-red-600 p-1.5" title="Eliminar fila">
                            <i class="fas fa-trash-alt"></i>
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
    row.className = 'fighter-row grid grid-cols-1 md:grid-cols-7 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-200 relative group transition-all hover:border-blue-300';
    row.innerHTML = `
        <div class="md:col-span-2">
            <label class="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Código</label>
            <input type="text" class="fighter-code w-full border p-1.5 rounded text-sm uppercase" placeholder="P001" required>
        </div>
        <div class="md:col-span-2">
            <label class="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Color</label>
            <input type="text" class="fighter-name w-full border p-1.5 rounded text-sm" placeholder="Rocky" required>
        </div>
        <div class="md:col-span-2">
            <label class="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Peso (Lbs.Oz)</label>
            <input type="number" step="0.01" class="fighter-weight w-full border p-1.5 rounded text-sm" placeholder="1.15" required>
        </div>
        <div class="flex items-end justify-center">
            <button onclick="removeRow(this)" class="text-red-400 hover:text-red-600 transition-colors p-1.5" title="Eliminar fila">
                <i class="fas fa-trash-alt"></i>
            </button>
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
                title: '¡Guardado!',
                text: 'Los datos se han registrado correctamente.',
                icon: 'success',
                showConfirmButton: false,
                timer: 1500
            }).then(() => {
                // Refresh preview, teams list and reset form instead of redirecting
                loadPreviewTable();
                refreshTeamsSelector();
                document.getElementById('ownerName').value = '';
                document.getElementById('teamName').value = '';
                document.getElementById('teamId').value = '';
                document.getElementById('ownerId').value = '';
                document.getElementById('fightersContainer').innerHTML = '';
                addFighterRow(); // Add one empty row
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
    return globalOwners.map(o => `<option value="${o.id}" ${o.id == selectedId ? 'selected' : ''}>${o.name}</option>`).join('');
}

function getTeamOptions(selectedId = null) {
    return globalTeams.map(t => `<option value="${t.id}" ${t.id == selectedId ? 'selected' : ''}>${t.name}</option>`).join('');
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
