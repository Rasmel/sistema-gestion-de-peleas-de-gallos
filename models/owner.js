const db = require('../config/database');

module.exports = {
    create: async (name, ciudadId) => {
        const [result] = await db.execute('INSERT INTO owners (name, ciudad_id) VALUES (?, ?)', [name, ciudadId]);
        return result.insertId;
    },
    getAll: async () => {
        const [rows] = await db.execute(`
            SELECT o.*, c.nombre as ciudad_nombre 
            FROM owners o 
            LEFT JOIN ciudades c ON o.ciudad_id = c.id 
            ORDER BY o.name ASC
        `);
        return rows;
    },
    findById: async (id) => {
        const [rows] = await db.execute('SELECT * FROM owners WHERE id = ?', [id]);
        return rows[0];
    },
    update: async (id, name, ciudadId) => {
        await db.execute('UPDATE owners SET name = ?, ciudad_id = ? WHERE id = ?', [name, ciudadId, id]);
    },
    delete: async (id) => {
        await db.execute('DELETE FROM owners WHERE id = ?', [id]);
    }
};
