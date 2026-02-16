const bcrypt = require('bcrypt');
const User = require('../models/user');

const path = require('path');

module.exports = {
    loginPage: (req, res) => {
        if (req.session.userId) {
            return res.redirect('/dashboard');
        }
        res.sendFile(path.join(__dirname, '../views/login.html'));
    },

    login: async (req, res) => {
        const { username, password } = req.body;
        
        try {
            const user = await User.findByUsername(username);
            
            if (!user) {
                return res.status(401).json({ success: false, message: 'Usuario no encontrado' });
            }

            const match = await bcrypt.compare(password, user.password);
            
            if (!match) {
                return res.status(401).json({ success: false, message: 'Contraseña incorrecta' });
            }

            req.session.userId = user.id;
            req.session.username = user.username;
            res.json({ success: true, redirect: '/dashboard' });

        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, message: 'Error en el servidor' });
        }
    },

    logout: (req, res) => {
        req.session.destroy((err) => {
            if (err) console.error(err);
            res.redirect('/');
        });
    }
};
