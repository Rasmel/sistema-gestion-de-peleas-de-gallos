const Owner = require('../models/owner');
const Team = require('../models/team');
const Fighter = require('../models/fighter');
const db = require('../config/database');

// --- Helper: Weight Logic (Anglo-Saxon System) ---
// Format: Lbs.Oz (e.g., 1.15 => 1 lb 15 oz)
// Internal: Total Ounces (1.15 => 31 oz)

function toTotalOz(input) {
    if (!input) return null;
    const str = input.toString();
    const parts = str.split('.');
    
    const lbs = parseInt(parts[0], 10);
    let oz = 0;
    
    if (parts.length > 1) {
        // Ensure "05" is 5, "15" is 15.
        // Validate it's not like "1.150"
        if (parts[1].length > 2) return null; // Prevent confusion
        oz = parseInt(parts[1], 10);
    }

    if (isNaN(lbs) || isNaN(oz)) return null;
    if (oz < 0 || oz > 15) return null; // RF-14

    return (lbs * 16) + oz; // RF-15 Normalization
}

function fromTotalOz(total) {
    if (total === null || total === undefined) return '0.00';
    const val = parseFloat(total);
    if (isNaN(val)) return '0.00';
    
    const lbs = Math.floor(val / 16);
    const oz = val % 16;
    // Format oz to always have 2 decimal places if fractional, or just pad integer?
    // User wants "1.15" (1 lb 15 oz).
    // If oz is 15.5 -> 15.5.
    // Let's keep it simple: integer ounces logic mostly, but if float in DB, handle it.
    
    // For pure integer ounces:
    // 31 oz -> 1 lb 15 oz -> "1.15"
    
    // If fractional oz (which technically violates RF-15 "unit homogeneous in total oz" unless we allow fractions):
    // "Interpret weight internally as homogeneous unit".
    // "Range 0-15 oz".
    // Let's format oz to 2 chars if integer, or more if float.
    
    const ozFormatted = oz < 10 ? '0' + parseFloat(oz.toFixed(2)) : parseFloat(oz.toFixed(2));
    return `${lbs}.${ozFormatted}`;
}

module.exports = {
    // --- Dashboard & Data ---
    getDashboardData: async (req, res) => {
        try {
            const owners = await Owner.getAll();
            const teams = await Team.getAll();
            const fighters = await Fighter.getAll();
            
            fighters.forEach(f => {
                const total = parseFloat(f.weight_oz || 0);
                const lbs = Math.floor(total / 16);
                const oz = (total % 16).toFixed(0).padStart(2, '0');
                f.peso_formateado = `${lbs}.${oz}`;
            });
            
            res.json({ 
                owners, 
                teams, 
                fighters, 
                user: req.session.username 
            });
        } catch (err) {
            console.error('Error in getDashboardData:', err);
            res.status(500).json({ error: 'Error loading dashboard data' });
        }
    },

    getRegisterPage: async (req, res) => {
        const path = require('path');
        res.sendFile(path.join(__dirname, '../views/registerTeam.html'));
    },

    getRegisterData: async (req, res) => {
        try {
            const [teams] = await db.execute('SELECT * FROM teams ORDER BY name ASC');
            const [owners] = await db.execute('SELECT * FROM owners ORDER BY name ASC');
            const [ciudades] = await db.execute('SELECT * FROM ciudades ORDER BY nombre ASC');
            res.json({ teams, owners, ciudades });
        } catch (err) {
            res.status(500).json({ error: 'Error al cargar los datos' });
        }
    },

    getTeamDetails: async (req, res) => {
        try {
            const { id } = req.params;
            const [teamRows] = await db.execute('SELECT * FROM teams WHERE id = ?', [id]);
            if (teamRows.length === 0) return res.status(404).json({ success: false });

            const team = teamRows[0];
            const [ownerRows] = await db.execute('SELECT * FROM owners WHERE id = ?', [team.owner_id]);
            const [rawFighters] = await db.execute('SELECT * FROM fighters WHERE team_id = ?', [id]);

            const fighters = rawFighters.map(f => ({
                ...f,
                weight_formatted: fromTotalOz(f.weight_oz) // helper for frontend inputs
            }));

            res.json({ success: true, team, owner: ownerRows[0], fighters });
        } catch (err) {
            res.status(500).json({ success: false });
        }
    },

    // --- Unified Registration (RF-03 to RF-07) ---
    registerUnified: async (req, res) => {
        const { teamId, ownerName, teamName, fighters, ciudadId } = req.body;

        if (!ownerName || !teamName || !fighters || fighters.length === 0 || !ciudadId) {
            return res.status(400).json({ success: false, message: 'Faltan campos obligatorios (Propietario, Galpón, Colores y Ciudad)' });
        }

        try {
            // --- VALIDATION PHASE (Before any DB change) ---
            
            // ... (rest of validation) ...
            
            // 1. Validate all fighter weights and codes in current request
            const seenCodes = new Set();
            for (const f of fighters) {
                if (!f.code || !f.name || !f.weight) {
                    return res.status(400).json({ success: false, message: 'Todos los campos de los colores son obligatorios' });
                }
                
                // Weight format check
                const totalOz = toTotalOz(f.weight);
                if (totalOz === null) {
                    return res.status(400).json({ 
                        success: false, 
                        message: `El peso "${f.weight}" de ${f.name} no es válido. Las onzas no pueden ser 16 o más.` 
                    });
                }
                
                // ... (existing code for duplicate checks) ...
                // Internal duplicates
                const upperCode = f.code.trim().toUpperCase();
                if (seenCodes.has(upperCode)) {
                    return res.status(400).json({ success: false, message: `El código "${f.code}" está repetido en el formulario.` });
                }
                seenCodes.add(upperCode);

                // External duplicates (DB check)
                const [existingFighter] = await db.execute('SELECT id, team_id, code FROM fighters WHERE code = ?', [f.code]);
                if (existingFighter.length > 0) {
                    // If it's a new team (no teamId) OR if it belongs to someone else
                    if (!teamId || existingFighter[0].team_id != teamId) {
                         return res.status(400).json({ success: false, message: `El código "${f.code}" ya está registrado a otro galpón.` });
                    }
                }
            }

            // 2. Validate Team name if new
            if (!teamId) {
                const [existingTeams] = await db.execute('SELECT id FROM teams WHERE name = ?', [teamName]);
                if (existingTeams.length > 0) {
                    return res.status(400).json({ success: false, message: `El galpón "${teamName}" ya está registrado.` });
                }
            }

            // --- EXECUTION PHASE ---
            let finalOwnerId;
            let finalTeamId = teamId;

            // 1. Handle Owner
            const [existingOwners] = await db.execute('SELECT id FROM owners WHERE name = ?', [ownerName]);
            if (existingOwners.length > 0) {
                finalOwnerId = existingOwners[0].id;
                await Owner.update(finalOwnerId, ownerName, ciudadId);
            } else {
                finalOwnerId = await Owner.create(ownerName, ciudadId);
            }

            // 2. Handle Team
            if (finalTeamId) {
                await Team.update(finalTeamId, teamName, finalOwnerId);
            } else {
                finalTeamId = await Team.create(teamName, finalOwnerId);
            }

            // 3. Handle Fighters
            for (const f of fighters) {
                const totalOz = toTotalOz(f.weight);
                const [existingFighter] = await db.execute('SELECT id FROM fighters WHERE code = ?', [f.code]);
                
                if (existingFighter.length > 0) {
                    await Fighter.update(existingFighter[0].id, f.code, f.name, totalOz, finalTeamId);
                } else {
                    await Fighter.create(f.code, f.name, totalOz, finalTeamId);
                }
            }

            res.json({ success: true, message: 'Datos guardados con éxito' });

        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, message: 'Error en el servidor: ' + error.message });
        }
    },

    getCities: async (req, res) => {
        try {
            const [rows] = await db.execute('SELECT * FROM ciudades ORDER BY nombre ASC');
            res.json(rows);
        } catch (err) {
            res.status(500).json({ error: 'Error al cargar ciudades' });
        }
    },

    // --- CRUD Owners ---
    getOwners: async (req, res) => {
        const owners = await Owner.getAll();
        res.json(owners);
    },
    createOwner: async (req, res) => {
        try {
            const { name, ciudadId } = req.body;
            await Owner.create(name, ciudadId);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    },
    updateOwner: async (req, res) => {
        try {
            const { id } = req.params;
            const { name, ciudadId } = req.body;
            await Owner.update(id, name, ciudadId);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    },
    deleteOwner: async (req, res) => {
        try {
            const { id } = req.params;
            await Owner.delete(id);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    },

    // --- CRUD Teams ---
    getTeams: async (req, res) => {
        const teams = await Team.getAll();
        res.json(teams);
    },
    createTeam: async (req, res) => {
        try {
            const { name, ownerId } = req.body;
            await Team.create(name, ownerId);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    },
    updateTeam: async (req, res) => {
        try {
            const { id } = req.params;
            const { name, ownerId } = req.body;
            await Team.update(id, name, ownerId);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    },
    deleteTeam: async (req, res) => {
        try {
            const { id } = req.params;
            await Team.delete(id);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    },

    // --- CRUD Fighters ---
    getFighters: async (req, res) => {
        const fighters = await Fighter.getAll();
        res.json(fighters);
    },
    createFighter: async (req, res) => {
        try {
            const { code, name, weight, teamId } = req.body;
            // Validate Weight
            const totalOz = toTotalOz(weight);
            if (totalOz === null) return res.status(400).json({ success: false, message: 'Peso inválido (Formato Lbs.Oz, max 15oz)' });

            // Unique code check
            const [existing] = await db.execute('SELECT id FROM fighters WHERE code = ?', [code]);
            if (existing.length > 0) {
                return res.status(400).json({ success: false, message: `El código "${code}" ya está registrado.` });
            }

            await Fighter.create(code, name, totalOz, teamId);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    },
    updateFighter: async (req, res) => {
        try {
            const { id } = req.params;
            const { code, name, weight, teamId } = req.body;
            
            // Validate Weight
            const totalOz = toTotalOz(weight);
            if (totalOz === null) return res.status(400).json({ success: false, message: 'Peso inválido (Formato Lbs.Oz, max 15oz)' });

            // Unique code check (excluding current id)
            const [existing] = await db.execute('SELECT id FROM fighters WHERE code = ? AND id != ?', [code, id]);
            if (existing.length > 0) {
                return res.status(400).json({ success: false, message: `El código "${code}" ya está en uso por otro color.` });
            }

            await Fighter.update(id, code, name, totalOz, teamId);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    },
    deleteFighter: async (req, res) => {
        try {
            const { id } = req.params;
            await Fighter.delete(id);
            res.json({ success: true });
        } catch (e) { res.status(500).json({ success: false, error: e.message }); }
    }
};
