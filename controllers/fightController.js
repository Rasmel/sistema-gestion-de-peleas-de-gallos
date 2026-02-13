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
            const { matchingMode } = req.body; // 'city' or 'team'
            
            // RF-08: Get all fighters
            const allFighters = await Fighter.getAll();
            
            const canMatch = (f1, f2) => {
                const weightDiff = Math.abs(f1.weight_oz - f2.weight_oz);
                if (weightDiff > 1.0) return false;

                if (matchingMode === 'city') {
                    if (!f1.ciudad_id || !f2.ciudad_id) return f1.team_id !== f2.team_id; 
                    return f1.ciudad_id !== f2.ciudad_id;
                } else {
                    return f1.team_id !== f2.team_id;
                }
            };

            // Build Adjacency List to find all potential partners for each fighter
            const potentialPartners = new Map();
            allFighters.forEach(f => potentialPartners.set(f.id, []));

            for (let i = 0; i < allFighters.length; i++) {
                for (let j = i + 1; j < allFighters.length; j++) {
                    if (canMatch(allFighters[i], allFighters[j])) {
                        potentialPartners.get(allFighters[i].id).push(allFighters[j]);
                        potentialPartners.get(allFighters[j].id).push(allFighters[i]);
                    }
                }
            }

            const matches = [];
            const pairedIds = new Set();

            // HEURISTIC: Focus on fighters with the fewest options first (Degree-based matching)
            // This maximizes the chance that "difficult" fighters get a partner.
            
            const findMatches = () => {
                let changed = true;
                while (changed) {
                    changed = false;
                    
                    // Sort remaining fighters by how many available partners they have (ascending)
                    const sessionFighters = allFighters
                        .filter(f => !pairedIds.has(f.id))
                        .map(f => ({
                            ...f,
                            options: potentialPartners.get(f.id).filter(p => !pairedIds.has(p.id))
                        }))
                        .sort((a, b) => a.options.length - b.options.length);

                    for (const f1 of sessionFighters) {
                        if (f1.options.length === 0) continue;

                        // Identify the best partner for f1: 
                        // Those with the same weight get priority, then those with the fewest options
                        const bestPartners = f1.options.sort((a, b) => {
                            const diffA = Math.abs(f1.weight_oz - a.weight_oz);
                            const diffB = Math.abs(f1.weight_oz - b.weight_oz);
                            if (diffA !== diffB) return diffA - diffB;
                            
                            const optionsA = potentialPartners.get(a.id).filter(p => !pairedIds.has(p.id)).length;
                            const optionsB = potentialPartners.get(b.id).filter(p => !pairedIds.has(p.id)).length;
                            return optionsA - optionsB;
                        });

                        const f2 = bestPartners[0];
                        matches.push({ p1: f1, p2: f2 });
                        pairedIds.add(f1.id);
                        pairedIds.add(f2.id);
                        changed = true;
                        break; // Re-sort and re-evaluate counts after each match
                    }
                }
            };

            findMatches();

            // Save to DB
            await Fight.deleteAll(); // Clear old
            for (const m of matches) {
                await Fight.create(m.p1.id, m.p2.id);
            }

            // Get updated list from DB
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

            const unpairedList = allFighters.filter(f => !pairedIds.has(f.id)).map(f => ({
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
