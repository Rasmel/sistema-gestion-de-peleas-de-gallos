document.getElementById('generateBtn').addEventListener('click', async () => {
    Swal.fire({
        title: 'Generando sorteo...',
        timerProgressBar: true,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    try {
        const response = await fetch('/fights/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();

        if (data.success) {
            Swal.close();
            renderResults(data.fights, data.unpaired);
        } else {
            Swal.fire('Error', data.message, 'error');
        }

    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'Error de conexión', 'error');
    }
});

function formatWeight(totalOz) {
    const val = parseInt(totalOz);
    const lbs = Math.floor(val / 16);
    const oz = val % 16;
    const ozStr = oz < 10 ? '0' + oz : oz;
    return `${lbs}.${ozStr}`;
}

function renderResults(fights, unpaired) {
    const container = document.getElementById('resultsContainer');
    const matchesList = document.getElementById('matchesList');
    const unpairedList = document.getElementById('unpairedList');

    container.classList.remove('hidden');
    matchesList.innerHTML = '';
    unpairedList.innerHTML = '';

    if (fights.length === 0) {
        matchesList.innerHTML = '<p class="text-gray-500 italic">No se pudieron generar peleas.</p>';
    } else {
        fights.forEach((fight, index) => {
            const diff = Math.abs(fight.f1_weight - fight.f2_weight).toFixed(2);
            // Convert Total Oz to Lbs.Oz for display
            const w1 = formatWeight(fight.f1_weight);
            const w2 = formatWeight(fight.f2_weight);
            
            const card = document.createElement('div');
            card.className = 'flex justify-between items-center p-3 bg-gray-50 rounded border hover:bg-gray-100';
            card.innerHTML = `
                <div class="text-center w-5/12">
                    <div class="font-bold text-blue-700">${fight.f1_name}</div>
                    <div class="text-xs text-gray-500">${fight.f1_code}</div>
                    <div class="font-mono font-bold text-sm mt-1">${w1} <span class="text-gray-400 text-xs">(${parseInt(fight.f1_weight)}oz)</span></div>
                </div>
                <div class="text-center w-2/12 font-bold text-red-600 flex flex-col items-center">
                    <span>VS</span>
                    <span class="text-xs bg-gray-200 px-2 py-1 rounded mt-1">Diff: ${parseFloat(diff)}oz</span>
                </div>
                <div class="text-center w-5/12">
                    <div class="font-bold text-blue-700">${fight.f2_name}</div>
                    <div class="text-xs text-gray-500">${fight.f2_code}</div>
                    <div class="font-mono font-bold text-sm mt-1">${w2} <span class="text-gray-400 text-xs">(${parseInt(fight.f2_weight)}oz)</span></div>
                </div>
            `;
            matchesList.appendChild(card);
        });
    }

    if (unpaired.length === 0) {
        unpairedList.innerHTML = '<p class="text-green-600 italic">¡Todos los colores fueron emparejados!</p>';
    } else {
        unpaired.forEach(fighter => {
            const w = formatWeight(fighter.weight_oz);
            const li = document.createElement('li');
            li.innerHTML = `
                <span class="font-bold">${fighter.name}</span> 
                <span class="font-mono bg-yellow-100 px-1 rounded">${w}</span>
                <span class="text-gray-400 text-xs">(${parseInt(fighter.weight_oz)}oz)</span>
                - Galpón: ${fighter.team_name || ''}
            `;
            unpairedList.appendChild(li);
        });
    }
}
