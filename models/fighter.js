const db = require('../config/database');

module.exports = {
    create: async (code, name, weightOz, teamId) => {
        const [result] = await db.execute(
            'INSERT INTO fighters (code, name, weight_oz, team_id) VALUES (?, ?, ?, ?)', 
            [code, name, weightOz, teamId]
        );
        return result.insertId;
    },
    getAll: async () => {
        const [rows] = await db.execute(`
            SELECT f.*, t.name as team_name, o.name as owner_name, t.owner_id, o.ciudad_id, c.nombre as ciudad_nombre
            FROM fighters f 
            JOIN teams t ON f.team_id = t.id 
            JOIN owners o ON t.owner_id = o.id
            LEFT JOIN ciudades c ON o.ciudad_id = c.id
            ORDER BY o.name, t.name, f.name
        `);
        return rows;
    },
    findById: async (id) => {
        const [rows] = await db.execute('SELECT * FROM fighters WHERE id = ?', [id]);
        return rows[0];
    },
    update: async (id, code, name, weightOz, teamId) => {
        await db.execute(
            'UPDATE fighters SET code = ?, name = ?, weight_oz = ?, team_id = ? WHERE id = ?', 
            [code, name, weightOz, teamId, id]
        );
    },
    delete: async (id) => {
        await db.execute('DELETE FROM fighters WHERE id = ?', [id]);
    }
};
