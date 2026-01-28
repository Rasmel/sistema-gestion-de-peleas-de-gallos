const Fighter = require('../models/fighter');
const Fight = require('../models/fight');

module.exports = {
    getGeneratePage: async (req, res) => {
        try {
            const formatWeight = (total) => {
                const lbs = Math.floor(total / 16);
                const oz = (total % 16).toFixed(0).padStart(2, '0');
                return `${lbs}.${oz}`;
            };

            // 1. Get saved fights
            let savedFights = await Fight.getAll();
            savedFights = savedFights.map(m => ({
                ...m,
                f1_weight_formateado: formatWeight(m.f1_weight),
                f2_weight_formateado: formatWeight(m.f2_weight),
                diff: Math.abs(m.f1_weight - m.f2_weight).toFixed(0)
            }));

            // 2. Identify who is paired to find who is NOT
            const pairedIds = new Set();
            savedFights.forEach(f => {
                // Assuming f contains participant IDs or we can fetch them
                // Actually Fight.getAll returns names and weights, but maybe not IDs of fighters directly?
                // Let's check models/fight.js
            });

            // Re-fetch all fighters to find unpaired ones
            const allFighters = await Fighter.getAll();
            
            // To find paired IDs correctly, we might need fighter IDs in Fight.getAll
            // Let's assume we have them or add them.
            // Wait, I'll just check who is in the fights table.
            const [rows] = await require('../config/database').execute('SELECT fighter1_id, fighter2_id FROM fights');
            rows.forEach(r => {
                pairedIds.add(r.fighter1_id);
                pairedIds.add(r.fighter2_id);
            });

            const unpairedList = allFighters.filter(f => !pairedIds.has(f.id)).map(f => ({
                ...f,
                peso_formateado: formatWeight(f.weight_oz)
            }));

            res.render('generateFights.html', { 
                fights: savedFights, 
                unpaired: unpairedList, 
                generated: savedFights.length > 0 || unpairedList.length > 0 
            });
        } catch (error) {
            console.error(error);
            res.status(500).send('Error loading page');
        }
    },

    generateFights: async (req, res) => {
        try {
            // RF-08: Get all fighters
            const fighters = await Fighter.getAll();
            
            // Logic (RF-09, 10, 11)
            // Priority:
            // 1. Equal weight (diff = 0)
            // 2. Diff <= 1 oz
            // Max matches, min unpaired.
            
            // Sort fighters by weight to make finding neighbors easier
            fighters.sort((a, b) => parseFloat(a.weight_oz) - parseFloat(b.weight_oz));

            const matches = [];
            const unpaired = new Set(fighters.map(f => f.id));
            const pairedIds = new Set();

            // Helper to add match
            const addMatch = (f1, f2) => {
                matches.push({ p1: f1, p2: f2 });
                pairedIds.add(f1.id);
                pairedIds.add(f2.id);
                unpaired.delete(f1.id);
                unpaired.delete(f2.id);
            };

            // Pass 1: Exact matches (Greedy: check neighbor)
            // We iterate and try to pair i and i+1 if equal.
            // But wait, what if we have 3 equal weights? A, B, C. Pair A-B, C is left.
            // Grouping by weight might be better for exact matches.
            
            let i = 0;
            while (i < fighters.length - 1) {
                // If already paired (shouldn't happen with simple iteration but good check)
                if (pairedIds.has(fighters[i].id)) { i++; continue; }

                const f1 = fighters[i];
                const f2 = fighters[i+1];

                if (Math.abs(f1.weight_oz - f2.weight_oz) === 0) {
                    addMatch(f1, f2);
                    i += 2; // skip both
                } else {
                    i++;
                }
            }

            // Pass 2: Diff <= 1 (Greedy on remainders)
            // Get current unpaired list, sorted
            const remaining = fighters.filter(f => !pairedIds.has(f.id));
            
            i = 0;
            while (i < remaining.length - 1) {
                const f1 = remaining[i];
                const f2 = remaining[i+1];
                
                // Diff check
                if (Math.abs(f1.weight_oz - f2.weight_oz) <= 1.0) {
                    addMatch(f1, f2);
                    i += 2;
                } else {
                    i++;
                }
            }

            // Save to DB
            await Fight.deleteAll(); // Clear old
            for (const m of matches) {
                await Fight.create(m.p1.id, m.p2.id);
            }

            // Get updated list from DB (RF-12 wants to show results)
            let savedFights = await Fight.getAll();
            const formatWeight = (total) => {
                const lbs = Math.floor(total / 16);
                const oz = (total % 16).toFixed(0).padStart(2, '0');
                return `${lbs}.${oz}`;
            };

            savedFights = savedFights.map(m => ({
                ...m,
                f1_weight_formateado: formatWeight(m.f1_weight),
                f2_weight_formateado: formatWeight(m.f2_weight)
            }));

            const unpairedList = fighters.filter(f => !pairedIds.has(f.id)).map(f => ({
                ...f,
                peso_formateado: formatWeight(f.weight_oz)
            }));

            res.json({ success: true, fights: savedFights, unpaired: unpairedList });

        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, message: 'Error generating fights' });
        }
    }
};
