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
            
            // Priority matches:
            // 1. Equal weight (diff = 0) and different team
            // 2. Diff <= 1 oz and different team
            
            // Sort fighters by weight to make finding neighbors easier
            fighters.sort((a, b) => parseFloat(a.weight_oz) - parseFloat(b.weight_oz));

            const matches = [];
            const pairedIds = new Set();

            // Pass 1: Exact matches (0 diff) - different teams
            for (let i = 0; i < fighters.length; i++) {
                if (pairedIds.has(fighters[i].id)) continue;
                
                const f1 = fighters[i];
                // Look for an exact weight partner from a different team
                for (let j = i + 1; j < fighters.length; j++) {
                    if (pairedIds.has(fighters[j].id)) continue;
                    const f2 = fighters[j];

                    if (f2.weight_oz > f1.weight_oz) break; // Weight increased

                    if (f1.team_id !== f2.team_id) {
                        matches.push({ p1: f1, p2: f2 });
                        pairedIds.add(f1.id);
                        pairedIds.add(f2.id);
                        break;
                    }
                }
            }

            // Pass 2: Diff <= 1.0 oz - different teams
            for (let i = 0; i < fighters.length; i++) {
                if (pairedIds.has(fighters[i].id)) continue;
                
                const f1 = fighters[i];
                for (let j = i + 1; j < fighters.length; j++) {
                    if (pairedIds.has(fighters[j].id)) continue;
                    const f2 = fighters[j];

                    const diff = Math.abs(f1.weight_oz - f2.weight_oz);
                    if (diff > 1.0) break; // Too heavy from here

                    if (f1.team_id !== f2.team_id) {
                        matches.push({ p1: f1, p2: f2 });
                        pairedIds.add(f1.id);
                        pairedIds.add(f2.id);
                        break;
                    }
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
