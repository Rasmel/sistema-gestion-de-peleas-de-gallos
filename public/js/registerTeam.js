async function loadTeamData() {
    const teamId = document.getElementById('teamSelector').value;
    if (!teamId) return;

    try {
        const response = await fetch(`/teams/details/${teamId}`);
        const data = await response.json();

        if (data.success) {
            document.getElementById('teamId').value = data.team.id;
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
                        <label class="block text-xs text-gray-500 uppercase">Nombre</label>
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
            
            Swal.fire('Cargado', 'Datos del equipo cargados correctamente', 'success');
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
            <label class="block text-xs text-gray-500 uppercase">Nombre</label>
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
        return Swal.fire('Error', 'El nombre de propietario y equipo son obligatorios', 'error');
    }

    const rows = document.querySelectorAll('.fighter-row');
    const fighters = [];
    let isValid = true;

    rows.forEach(row => {
        const code = row.querySelector('.fighter-code').value;
        const name = row.querySelector('.fighter-name').value;
        const weight = row.querySelector('.fighter-weight').value;

        if (!code || !name || !weight) {
            isValid = false;
        }

        fighters.push({ code, name, weight });
    });

    if (!isValid) {
        return Swal.fire('Error', 'Completa todos los datos de los colores', 'error');
    }

    // Check for duplicate codes globally in the form
    const codes = fighters.map(f => f.code.trim().toUpperCase());
    const duplicateCode = codes.find((code, index) => codes.indexOf(code) !== index);

    if (duplicateCode) {
        return Swal.fire({
            icon: 'error',
            title: 'Códigos Duplicados',
            text: `Has ingresado 2 o más códigos iguales (${duplicateCode}). Cada color debe tener un código único.`,
            confirmButtonText: 'Entendido'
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
