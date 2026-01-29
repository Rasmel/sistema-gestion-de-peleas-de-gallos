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
                    <div class="flex items-end">
                        <span class="text-gray-400 italic text-xs">Existente</span>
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
    
    if (!ownerName || !teamName) {
        return Swal.fire('Error', 'El nombre de propietario y galpón son obligatorios', 'error');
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
            body: JSON.stringify({ teamId, ownerName, teamName, fighters })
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

async function deleteSelectedOwner() {
    const ownerId = document.getElementById('ownerId').value;
    if (!ownerId) return;

    const result = await Swal.fire({
        title: '¿Borrar Propietario?',
        text: "Al borrar al Propietario, también se borrarán sus Galpones y sus Colores registrados.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar todo'
    });

    if (result.isConfirmed) {
        try {
            const res = await fetch(`/teams/owners/${ownerId}`, { method: 'DELETE' });
            if (res.ok) {
                Swal.fire('Eliminado', 'Propietario y Galpón eliminados con éxito', 'success').then(() => window.location.reload());
            } else throw new Error();
        } catch (e) { Swal.fire('Error', 'No se pudo eliminar el propietario', 'error'); }
    }
}
