const db = require('../config/database');

module.exports = {
    create: async (name) => {
        const [result] = await db.execute('INSERT INTO owners (name) VALUES (?)', [name]);
        return result.insertId;
    },
    getAll: async () => {
        const [rows] = await db.execute('SELECT * FROM owners ORDER BY name ASC');
        return rows;
    },
    findById: async (id) => {
        const [rows] = await db.execute('SELECT * FROM owners WHERE id = ?', [id]);
        return rows[0];
    },
    update: async (id, name) => {
        await db.execute('UPDATE owners SET name = ? WHERE id = ?', [name, id]);
    },
    delete: async (id) => {
        await db.execute('DELETE FROM owners WHERE id = ?', [id]);
    }
};
