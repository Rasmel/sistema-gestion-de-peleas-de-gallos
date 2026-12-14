let currentFights = [];
let globalUnpaired = [];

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
            currentFights = data.fights || [];
            globalUnpaired = data.unpaired || [];
            renderResults(currentFights, globalUnpaired);
            
            if (currentFights && currentFights.length > 0) {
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

    // View mode listener
    document.getElementById('viewMode').addEventListener('change', (e) => {
        const isJurado = e.target.value === 'jurado';
        document.querySelectorAll('.jurado-col').forEach(el => {
            isJurado ? el.classList.remove('hidden') : el.classList.add('hidden');
        });
    });

    // Unpaired btn listener
    document.getElementById('unpairedBtn').addEventListener('click', showUnpairedModal);
});

async function showUnpairedModal() {
    const listContent = document.getElementById('unpairedListContent');
    const modal = document.getElementById('unpairedModal');
    
    if (globalUnpaired.length === 0) {
        listContent.innerHTML = `
            <div class="text-center py-10">
                <i class="fas fa-check-circle text-green-500 text-5xl mb-4"></i>
                <p class="text-gray-500 italic">¡Todos los ejemplares fueron emparejados!</p>
            </div>`;
    } else {
        listContent.innerHTML = `
            <div class="overflow-x-auto border rounded-xl">
                <table class="w-full text-sm text-center">
                    <thead class="bg-gray-50 text-gray-600 font-bold uppercase text-xs">
                        <tr>
                            <th class="p-3 border-b">Galpón</th>
                            <th class="p-3 border-b">Propietario</th>
                            <th class="p-3 border-b">Peso</th>
                            <th class="p-3 border-b">Ciudad</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${globalUnpaired.map(f => `
                            <tr class="hover:bg-gray-50 border-b">
                                <td class="p-3 font-bold text-blue-700">${f.team_name}</td>
                                <td class="p-3">${f.owner_name}</td>
                                <td class="p-3 font-mono bg-yellow-50">${formatWeight(f.weight_oz)}</td>
                                <td class="p-3 text-xs text-gray-500 uppercase font-bold">${f.ciudad_nombre || 'N/A'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            <p class="text-xs text-gray-500 mt-4 text-center">
                Estos ejemplares no encontraron un oponente con una diferencia de peso menor a 1oz (o misma ciudad si el filtro está activo).
            </p>`;
    }

    modal.classList.remove('hidden');
}

function closeUnpairedModal() {
    document.getElementById('unpairedModal').classList.add('hidden');
}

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
            globalUnpaired = data.unpaired;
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
    // Fill the hidden table so we have the same data (including current edits)
    generatePDFDataOnly(); 

    const table = document.querySelector('#pdfContent table');
    const wb = XLSX.utils.table_to_book(table, { sheet: "Sorteo de Peleas" });
    
    const now = new Date();
    const fileName = `Sorteo_Peleas_${now.getTime()}.xlsx`;
    XLSX.writeFile(wb, fileName);
}

function generatePDFDataOnly() {
    const tableBody = document.getElementById('pdfTableBody');
    const pdfContent = document.getElementById('pdfContent');
    const pdfTable = pdfContent.querySelector('table');
    const isJurado = document.getElementById('viewMode').value === 'jurado';
    
    tableBody.innerHTML = '';
    
    // Dynamic styling for PDF
    pdfTable.style.fontSize = isJurado ? '10px' : '15px';
    pdfTable.style.width = '91%';
    pdfTable.style.tableLayout = 'fixed'; // Always fixed to force wrapping and prevent overflow
    pdfTable.style.wordWrap = 'break-word';
    
    // Update PDF headers with proportional widths
    const thead = pdfContent.querySelector('thead tr');
    if (isJurado) {
        thead.innerHTML = `
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: center; width: 3%;">N°</th>
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: left; width: 14%;">Galpón 1</th>
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: center; width: 5%;">Placa</th>
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: center; width: 5%;">Peso</th>
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: left; width: 10%;">Propietario</th>
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: left; width: 14%; background-color: #fef2f2;">Galpón 2</th>
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: center; width: 5%; background-color: #fef2f2;">Placa</th>
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: center; width: 5%; background-color: #fef2f2;">Peso</th>
            <th style="padding: 6px 1px; border: 1.5px solid #000; text-align: left; width: 10%; background-color: #fef2f2;">Propietario</th>
            <th style="padding: 6px 1px; border: 1.5 solid #000; text-align: center; width: 10%; background-color: #fffbeb;">GANADOR</th>
            <th style="padding: 6px 1px; border: 1.5 solid #000; text-align: center; width: 9%; background-color: #fffbeb;">TIEMPO</th>
            <th style="padding: 6px 1px; border: 1.5 solid #000; text-align: center; width: 10%; background-color: #fffbeb;">CIUDAD</th>
        `;
    } else {
        // Updated Public View Headers with VS and fixed widths
        thead.innerHTML = `
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: center; width: 4%;">N°</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: left; width: 16%;">Galpón 1</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: center; width: 8%;">Placa</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: center; width: 8%;">Peso</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: left; width: 14%;">Propietario</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: center; color: #dc2626; width: 4%;">VS</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: left; background-color: #fef2f2; width: 16%;">Galpón 2</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: center; background-color: #fef2f2; width: 8%;">Placa</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: center; background-color: #fef2f2; width: 8%;">Peso</th>
            <th style="padding: 8px 1px; border: 1.5px solid #000; text-align: left; background-color: #fef2f2; width: 14%;">Propietario</th>
        `;
    }

    const rows = document.querySelectorAll('#matchesList tr');
    rows.forEach((row, i) => {
        const cells = row.querySelectorAll('td');
        const tr = document.createElement('tr');
        tr.style.pageBreakInside = 'avoid';
        
        let extraColsHtml = '';
        if (isJurado) {
            const ganador = cells[10] ? cells[10].innerText : '';
            const tiempo = cells[11] ? cells[11].innerText : '';
            const ciudad = cells[12] ? cells[12].innerText : '';
            
            extraColsHtml = `
                <td style="padding: 6px 2px; border: 1px solid #000; text-align: center; font-weight: bold; word-wrap: break-word;">${ganador}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; text-align: center; word-wrap: break-word;">${tiempo}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; text-align: center; word-wrap: break-word;">${ciudad}</td>
            `;

            tr.innerHTML = `
                <td style="padding: 6px 2px; border: 1px solid #000; text-align: center; word-wrap: break-word;">${cells[0].innerText}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; font-weight: bold; word-wrap: break-word;">${cells[1].innerText}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; text-align: center; word-wrap: break-word;">${cells[2].innerText}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; text-align: center; font-weight: bold; word-wrap: break-word;">${cells[3].innerText}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; word-wrap: break-word;">${cells[4].innerText}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; font-weight: bold; background-color: #fef2f2; word-wrap: break-word;">${cells[6].innerText}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; text-align: center; background-color: #fef2f2; word-wrap: break-word;">${cells[7].innerText}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; text-align: center; background-color: #fef2f2; font-weight: bold; word-wrap: break-word;">${cells[8].innerText}</td>
                <td style="padding: 6px 2px; border: 1px solid #000; background-color: #fef2f2; word-wrap: break-word;">${cells[9].innerText}</td>
                ${extraColsHtml}
            `;
        } else {
            // For Public view, we include the VS column (cells[5])
            tr.innerHTML = `
                <td style="padding: 8px 2px; border: 1px solid #000; text-align: center; word-wrap: break-word;">${cells[0].innerText}</td>
                <td style="padding: 8px 2px; border: 1px solid #000; font-weight: bold; word-wrap: break-word;">${cells[1].innerText}</td>
                <td style="padding: 8px 2px; border: 1px solid #000; text-align: center; word-wrap: break-word;">${cells[2].innerText}</td>
                <td style="padding: 8px 2px; border: 1px solid #000; text-align: center; font-weight: bold; word-wrap: break-word;">${cells[3].innerText}</td>
                <td style="padding: 8px 2px; border: 1px solid #000; word-wrap: break-word;">${cells[4].innerText}</td>
                <td style="padding: 8px 2px; border: 1px solid #000; text-align: center; color: #dc2626; font-weight: black; font-style: italic; word-wrap: break-word;">VS</td>
                <td style="padding: 8px 2px; border: 1px solid #000; font-weight: bold; background-color: #fef2f2; word-wrap: break-word;">${cells[6].innerText}</td>
                <td style="padding: 8px 2px; border: 1px solid #000; text-align: center; background-color: #fef2f2; word-wrap: break-word;">${cells[7].innerText}</td>
                <td style="padding: 8px 2px; border: 1px solid #000; text-align: center; background-color: #fef2f2; font-weight: bold; word-wrap: break-word;">${cells[8].innerText}</td>
                <td style="padding: 8px 2px; border: 1px solid #000; background-color: #fef2f2; word-wrap: break-word;">${cells[9].innerText}</td>
            `;
        }
        tableBody.appendChild(tr);
    });
}

function generatePDF() {
    const element = document.getElementById('pdfContent');
    const pdfDate = document.getElementById('pdfDate');
    const isJurado = document.getElementById('viewMode').value === 'jurado';
    
    // Fill Date
    const now = new Date();
    pdfDate.innerText = `Generado el: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;

    // A4 Dimensions at 96 DPI: Portrait 794px, Landscape 1123px
    element.style.width = isJurado ? '1120px' : '790px';

    // Fill table data
    generatePDFDataOnly();

    const opt = {
        margin:       isJurado ? [0.2, 0.2, 0.2, 0.2] : [0.4, 0.4, 0.4, 0.4],
        filename:     `Sorteo_Peleas_${now.getTime()}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { 
            scale: 2, 
            useCORS: true, 
            logging: false,
            letterRendering: true,
            scrollX: 0,
            scrollY: 0
        },
        jsPDF:        { unit: 'in', format: 'a4', orientation: isJurado ? 'landscape' : 'portrait' },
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
    currentFights = fights; 
    globalUnpaired = unpaired;

    const container = document.getElementById('resultsContainer');
    const matchesList = document.getElementById('matchesList');
    const viewMode = document.getElementById('viewMode').value;
    const isJurado = viewMode === 'jurado';
    const matchCountSpan = document.getElementById('match-count');
    const unpairedBtn = document.getElementById('unpairedBtn');

    container.classList.remove('hidden');
    unpairedBtn.classList.remove('hidden');
    
    // Toggle main table headers
    document.querySelectorAll('.jurado-col').forEach(el => {
        isJurado ? el.classList.remove('hidden') : el.classList.add('hidden');
    });

    matchesList.innerHTML = '';
    matchCountSpan.textContent = `${fights.length} Peleas Generadas`;

    if (fights.length === 0) {
        matchesList.innerHTML = `<tr><td colspan="${isJurado ? 13 : 10}" class="p-10 text-gray-500 italic text-center">No se pudieron generar peleas con los criterios actuales.</td></tr>`;
    } else {
        fights.forEach((fight, index) => {
            const w1 = formatWeight(fight.f1_weight);
            const w2 = formatWeight(fight.f2_weight);
            
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-gray-50 border-b group';
            tr.innerHTML = `
                <td class="p-2 border font-mono font-bold text-gray-400">${index + 1}</td>
                <td class="p-2 border font-bold text-blue-800 uppercase">${fight.f1_team_name}</td>
                <td class="p-2 border font-bold">${fight.f1_code}</td>
                <td class="p-2 border font-mono">${w1}</td>
                <td class="p-2 border text-gray-600 text-left" title="${fight.f1_owner_name}">${fight.f1_owner_name}</td>
                <td class="p-2 border font-black text-red-600 italic text-lg">VS</td>
                <td class="p-2 border font-bold text-blue-800 bg-red-50/20 uppercase">${fight.f2_team_name}</td>
                <td class="p-2 border bg-red-50/20 font-bold">${fight.f2_code}</td>
                <td class="p-2 border bg-red-50/20 font-mono">${w2}</td>
                <td class="p-2 border bg-red-50/20 text-gray-600 text-left" title="${fight.f2_owner_name}">${fight.f2_owner_name}</td>
                <td class="jurado-col ${!isJurado ? 'hidden' : ''} p-2 border bg-yellow-50 outline-none focus:bg-white focus:ring-1 focus:ring-blue-300 transition-all font-bold text-blue-900" 
                    contenteditable="true"></td>
                <td class="jurado-col ${!isJurado ? 'hidden' : ''} p-2 border bg-yellow-50 outline-none focus:bg-white focus:ring-1 focus:ring-blue-300 transition-all font-bold text-green-900" 
                    contenteditable="true"></td>
                <td class="jurado-col ${!isJurado ? 'hidden' : ''} p-2 border bg-yellow-50 outline-none focus:bg-white focus:ring-1 focus:ring-blue-300 transition-all font-bold text-gray-900" 
                    contenteditable="true"></td>
            `;
            matchesList.appendChild(tr);
        });
    }
}

let sortDirection = 'asc';

function sortTableByTime() {
    const matchesList = document.getElementById('matchesList');
    const rows = Array.from(matchesList.querySelectorAll('tr'));
    const sortIcon = document.getElementById('sortIcon');

    if (rows.length === 0 || (rows.length === 1 && rows[0].innerText.includes('No se pudieron'))) return;

    rows.sort((a, b) => {
        // En el modo jurado, el tiempo está en el índice 11
        const timeA = a.children[11].innerText.trim();
        const timeB = b.children[11].innerText.trim();

        const valA = parseTimeToSeconds(timeA);
        const valB = parseTimeToSeconds(timeB);

        return sortDirection === 'asc' ? valA - valB : valB - valA;
    });

    // Cambiar dirección e ícono
    if (sortDirection === 'asc') {
        sortIcon.className = 'fas fa-sort-up text-blue-600';
        sortDirection = 'desc';
    } else {
        sortIcon.className = 'fas fa-sort-down text-blue-600';
        sortDirection = 'asc';
    }

    // Limpiar y reinsertar filas ordenadas
    matchesList.innerHTML = '';
    rows.forEach((row, index) => {
        row.children[0].innerText = index + 1; // Actualizamos el número de fila
        matchesList.appendChild(row);
    });
}

function addNewManualRow() {
    const matchesList = document.getElementById('matchesList');
    const index = matchesList.querySelectorAll('tr').length;
    const isJurado = document.getElementById('viewMode').value === 'jurado';

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-gray-50 border-b bg-green-50/10'; // Ligero tono diferente para filas manuales
    tr.innerHTML = `
        <td class="p-2 border font-mono font-bold text-gray-400">${index + 1}</td>
        <td class="p-2 border font-bold text-blue-800 uppercase outline-none focus:bg-white" contenteditable="true"></td>
        <td class="p-2 border font-bold outline-none focus:bg-white" contenteditable="true"></td>
        <td class="p-2 border font-mono outline-none focus:bg-white" contenteditable="true"></td>
        <td class="p-2 border text-gray-600 text-left outline-none focus:bg-white" contenteditable="true"></td>
        <td class="p-2 border font-black text-red-600 italic text-lg">VS</td>
        <td class="p-2 border font-bold text-blue-800 bg-red-50/20 uppercase outline-none focus:bg-white" contenteditable="true"></td>
        <td class="p-2 border bg-red-50/20 font-bold outline-none focus:bg-white" contenteditable="true"></td>
        <td class="p-2 border bg-red-50/20 font-mono outline-none focus:bg-white" contenteditable="true"></td>
        <td class="p-2 border bg-red-50/20 text-gray-600 text-left outline-none focus:bg-white" contenteditable="true"></td>
        <td class="jurado-col ${!isJurado ? 'hidden' : ''} p-2 border bg-yellow-50 outline-none focus:bg-white focus:ring-1 focus:ring-blue-300 transition-all font-bold text-blue-900" 
            contenteditable="true"></td>
        <td class="jurado-col ${!isJurado ? 'hidden' : ''} p-2 border bg-yellow-50 outline-none focus:bg-white focus:ring-1 focus:ring-blue-300 transition-all font-bold text-green-900" 
            contenteditable="true"></td>
        <td class="jurado-col ${!isJurado ? 'hidden' : ''} p-2 border bg-yellow-50 outline-none focus:bg-white focus:ring-1 focus:ring-blue-300 transition-all font-bold text-gray-900" 
            contenteditable="true"></td>
    `;
    matchesList.appendChild(tr);
}

function parseTimeToSeconds(timeStr) {
    if (!timeStr) return 999999; // Tiempos vacíos al final
    
    // Normalizar formatos como "1:30", "1.30" o solo segundos
    const cleanTime = timeStr.replace(',', '.');
    const parts = cleanTime.split(/[:.]/);
    
    if (parts.length === 2) {
        const min = parseInt(parts[0]) || 0;
        const sec = parseInt(parts[1]) || 0;
        return (min * 60) + sec;
    }
    
    const singleVal = parseInt(cleanTime);
    return isNaN(singleVal) ? 999999 : singleVal;
}
