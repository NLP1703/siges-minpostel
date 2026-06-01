// app.js
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const logger = require('./config/logger');
const { swaggerUi, swaggerSpec } = require('./config/swagger');

// Routes
const authRoutes = require('./routes/authRoutes');
const salleRoutes = require('./routes/salleRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();

// Derrière un reverse-proxy (nginx, Docker), nécessaire pour le rate-limit par IP.
app.set('trust proxy', 1);

// --- Sécurité ---
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        connectSrc: ["'self'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

// --- Performance ---
app.use(compression());

// --- Body parser ---
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// --- Logs HTTP ---
if (process.env.NODE_ENV !== 'test') {
  const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
  app.use(morgan(morganFormat, { stream: logger.stream }));
}

// --- Rate limiting ---
// Limiteur strict pour l'authentification (anti brute-force).
const authLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 10,
  message: { success: false, message: 'Trop de tentatives, réessayez plus tard' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiteur général plus large pour le reste de l'API.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.API_RATE_LIMIT_MAX) || 300,
  standardHeaders: true,
  legacyHeaders: false,
});

// --- Health check ---
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// --- Documentation API (Swagger) ---
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/docs.json', (req, res) => res.json(swaggerSpec));

// --- Static assets (favicon en dev) ---
app.use(express.static('../frontend/public'));

// --- API Routes ---
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/salles', apiLimiter, salleRoutes);
app.use('/api/reservations', apiLimiter, reservationRoutes);
app.use('/api/dashboard', apiLimiter, dashboardRoutes);
app.use('/api/users', apiLimiter, userRoutes);

// --- 404 Handler ---
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée',
    path: req.originalUrl,
  });
});

// --- Global Error Handler ---
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  logger.error(error.stack || error.message);

  if (error.message === 'Not allowed by CORS') {
    return res.status(403).json({ success: false, message: 'Origine non autorisée (CORS)' });
  }

  res.status(500).json({
    success: false,
    message: 'Erreur serveur interne',
    ...(process.env.NODE_ENV === 'development' && { details: error.message }),
  });
});

module.exports = app;
