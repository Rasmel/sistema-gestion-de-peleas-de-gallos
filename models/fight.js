const db = require('../config/database');

module.exports = {
    create: async (fighter1Id, fighter2Id) => {
        await db.execute(
            'INSERT INTO fights (fighter1_id, fighter2_id) VALUES (?, ?)', 
            [fighter1Id, fighter2Id]
        );
    },
    deleteAll: async () => {
        await db.execute('DELETE FROM fights');
    },
    getAll: async () => {
        const [rows] = await db.execute(`
            SELECT f.id, 
                   f1.name as f1_name, f1.weight_oz as f1_weight, f1.code as f1_code,
                   f2.name as f2_name, f2.weight_oz as f2_weight, f2.code as f2_code,
                   f.created_at
            FROM fights f
            JOIN fighters f1 ON f.fighter1_id = f1.id
            JOIN fighters f2 ON f.fighter2_id = f2.id
            ORDER BY f.created_at DESC
        `);
        return rows;
    }
};
