let currentFights = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Initial data fetch
    try {
        const response = await fetch('/fights/api/generate-data');
        const data = await response.json();

        if (data.error) {
             console.log("Redirecting due to unauthorized or error");
             return;
        }

        if (data.fights || data.unpaired) {
            renderResults(data.fights || [], data.unpaired || []);
            if (data.fights && data.fights.length > 0) {
                document.getElementById('pdfBtn').classList.remove('hidden');
                document.getElementById('excelBtn').classList.remove('hidden');
            }
        }
    } catch (error) {
        console.error('Error fetching initial generation data:', error);
    }

    // Toggle logic for matching mode
    const modeTeam = document.getElementById('modeTeam');
    const modeCity = document.getElementById('modeCity');

    modeTeam.addEventListener('change', () => {
        if (modeTeam.checked) {
            modeCity.checked = false;
        } else {
            modeCity.checked = true; // Mantener siempre uno activo
        }
    });

    modeCity.addEventListener('change', () => {
        if (modeCity.checked) {
            modeTeam.checked = false;
        } else {
            modeTeam.checked = true; // Mantener siempre uno activo
        }
    });

    // Ensure one is always active if desired, but user said "if you deactivate one..."
    // Let's stick to their specific request.
});

document.getElementById('generateBtn').addEventListener('click', async () => {
    const matchingMode = document.getElementById('modeCity').checked ? 'city' : 'team';
    
    Swal.fire({
        title: `Generando sorteo por ${matchingMode === 'city' ? 'ciudades' : 'equipos'}...`,
        timerProgressBar: true,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    try {
        const response = await fetch('/fights/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ matchingMode })
        });
        const data = await response.json();

        if (data.success) {
            Swal.close();
            currentFights = data.fights;
            renderResults(data.fights, data.unpaired);
            document.getElementById('pdfBtn').classList.remove('hidden');
            document.getElementById('excelBtn').classList.remove('hidden');
        } else {
            Swal.fire('Error', data.message, 'error');
        }

    } catch (error) {
        console.error(error);
        Swal.fire('Error', 'Error de conexión', 'error');
    }
});

document.getElementById('pdfBtn').addEventListener('click', () => {
    generatePDF();
});

document.getElementById('excelBtn').addEventListener('click', () => {
    exportToExcel();
});

function exportToExcel() {
    const tableBody = document.getElementById('pdfTableBody');
    // We reuse the logic to fill the hidden table so we have the same data
    generatePDFDataOnly(); 

    const table = document.querySelector('#pdfContent table');
    const wb = XLSX.utils.table_to_book(table, { sheet: "Sorteo de Peleas" });
    
    const now = new Date();
    const fileName = `Sorteo_Peleas_${now.getTime()}.xlsx`;
    XLSX.writeFile(wb, fileName);
}

function generatePDFDataOnly() {
    const tableBody = document.getElementById('pdfTableBody');
    tableBody.innerHTML = '';
    
    let fightsToPrint = [...currentFights];
    if (fightsToPrint.length === 0) {
        const matches = document.querySelectorAll('#matchesList > div.relative');
        matches.forEach((match) => {
            const divs = match.querySelectorAll('.w-5\\/12');
            const f1 = divs[0];
            const f2 = divs[1];
            
            fightsToPrint.push({
                f1_team_name: f1.querySelector('.font-bold').innerText,
                f1_weight_formateado: f1.querySelector('.font-mono').innerText,
                f1_code: f1.querySelectorAll('.text-xs')[0]?.innerText || '', 
                f1_owner_name: f1.querySelectorAll('.text-xs')[1]?.innerText || '',
                
                f2_team_name: f2.querySelector('.font-bold').innerText,
                f2_weight_formateado: f2.querySelector('.font-mono').innerText,
                f2_code: f2.querySelectorAll('.text-xs')[0]?.innerText || '',
                f2_owner_name: f2.querySelectorAll('.text-xs')[1]?.innerText || '',
            });
        });
    }

    fightsToPrint.forEach((f, i) => {
        const tr = document.createElement('tr');
        tr.style.pageBreakInside = 'avoid';
        tr.innerHTML = `
            <td style="padding: 5px 2px; border: 1px solid #000; text-align: center;">${i + 1}</td>
            <td style="padding: 5px 2px; border: 1px solid #000; font-weight: bold; word-break: break-word;">${f.f1_team_name}</td>
            <td style="padding: 5px 2px; border: 1px solid #000; text-align: center;">${f.f1_code}</td>
            <td style="padding: 5px 2px; border: 1px solid #000; text-align: center; font-weight: bold;">${f.f1_weight_formateado || formatWeight(f.f1_weight)}</td>
            <td style="padding: 5px 2px; border: 1px solid #000; word-break: break-word;">${f.f1_owner_name}</td>
            <td style="padding: 5px 2px; border: 1px solid #000; font-weight: bold; background-color: #fef2f2; word-break: break-word;">${f.f2_team_name}</td>
            <td style="padding: 5px 2px; border: 1px solid #000; text-align: center; background-color: #fef2f2;">${f.f2_code}</td>
            <td style="padding: 5px 2px; border: 1px solid #000; text-align: center; background-color: #fef2f2; font-weight: bold;">${f.f2_weight_formateado || formatWeight(f.f2_weight)}</td>
            <td style="padding: 5px 2px; border: 1px solid #000; background-color: #fef2f2; word-break: break-word;">${f.f2_owner_name}</td>
        `;
        tableBody.appendChild(tr);
    });
}

function generatePDF() {
    const element = document.getElementById('pdfContent');
    const pdfDate = document.getElementById('pdfDate');
    
    // Fill Date
    const now = new Date();
    pdfDate.innerText = `Generado el: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;

    // Fill table data
    generatePDFDataOnly();

    const opt = {
        margin:       [0.5, 0.4, 0.5, 0.4], // T, L, B, R
        filename:     `Sorteo_Peleas_${now.getTime()}.pdf`,
        image:        { type: 'jpeg', quality: 1 },
        html2canvas:  { 
            scale: 2, 
            useCORS: true, 
            logging: false,
            letterRendering: true,
            scrollX: 0,
            scrollY: 0
        },
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
    };

    // Previsualización y descarga
    html2pdf().from(element).set(opt).toPdf().get('pdf').then(function (pdf) {
        window.open(pdf.output('bloburl'), '_blank');
    });
}

function formatWeight(totalOz) {
    const val = parseInt(totalOz);
    const lbs = Math.floor(val / 16);
    const oz = val % 16;
    const ozStr = oz < 10 ? '0' + oz : oz;
    return `${lbs}.${ozStr}`;
}

function renderResults(fights, unpaired) {
    currentFights = fights; // Update global state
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
            card.className = 'relative flex justify-between items-center p-3 bg-gray-50 rounded border hover:bg-gray-100';
            card.innerHTML = `
                <div class="absolute top-0 left-0 text-xs font-bold text-gray-400">#${index + 1}</div>
                <div class="text-center w-5/12">
                    <div class="font-bold text-blue-700">${fight.f1_team_name}</div>
                    <div class="font-mono font-bold text-sm mt-1">${w1}</div>
                    <div class="text-xs text-gray-500">${fight.f1_code}</div>
                    <div class="text-xs text-gray-500">${fight.f1_owner_name}</div>
                </div>
                <div class="text-center w-2/12 font-bold text-red-600 flex flex-col items-center">
                    <span>VS</span>
                </div>
                <div class="text-center w-5/12">
                    <div class="font-bold text-blue-700">${fight.f2_team_name}</div>
                    <div class="font-mono font-bold text-sm mt-1">${w2}</div>
                    <div class="text-xs text-gray-500">${fight.f2_code}</div>
                    <div class="text-xs text-gray-500">${fight.f2_owner_name}</div>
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
                <span class="font-bold">${fighter.team_name}</span> 
                <span class="font-mono bg-yellow-100 px-1 rounded">${w}</span>
                <span class="text-gray-400 text-xs">(${parseInt(fighter.weight_oz)}oz)</span>
                - Propietario: ${fighter.owner_name}
            `;
            unpairedList.appendChild(li);
        });
    }
}
