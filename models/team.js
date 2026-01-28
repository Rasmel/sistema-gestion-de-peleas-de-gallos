const db = require('../config/database');

module.exports = {
    create: async (name, ownerId) => {
        const [result] = await db.execute('INSERT INTO teams (name, owner_id) VALUES (?, ?)', [name, ownerId]);
        return result.insertId;
    },
    getAll: async () => {
        const [rows] = await db.execute(`
            SELECT t.*, o.name as owner_name 
            FROM teams t 
            JOIN owners o ON t.owner_id = o.id 
            ORDER BY t.name ASC
        `);
        return rows;
    },
    findById: async (id) => {
        const [rows] = await db.execute('SELECT * FROM teams WHERE id = ?', [id]);
        return rows[0];
    },
    update: async (id, name, ownerId) => {
        await db.execute('UPDATE teams SET name = ?, owner_id = ? WHERE id = ?', [name, ownerId, id]);
    },
    delete: async (id) => {
        await db.execute('DELETE FROM teams WHERE id = ?', [id]);
    }
};
