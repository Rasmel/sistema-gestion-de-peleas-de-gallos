const express = require('express');
const session = require('express-session');
const path = require('path');
const dotenv = require('dotenv');
const routes = require('./routes/index');
const authRoutes = require('./routes/auth');
const teamRoutes = require('./routes/teams');
const fightRoutes = require('./routes/fights');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// View engine setup
app.engine('html', require('ejs').renderFile);
app.set('view engine', 'html');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/node_modules', express.static(path.join(__dirname, 'node_modules'))); // Expose node_modules for sweetalert2/tailwind if needed locally, but CDN used mostly

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // Set to true if using HTTPS
}));

// Routes
app.use('/', routes);
app.use('/auth', authRoutes);
app.use('/teams', teamRoutes);
app.use('/fights', fightRoutes);

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
