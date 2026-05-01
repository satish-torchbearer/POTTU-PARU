const dotenv = require('dotenv');
const path = require('path');
const http = require('http');

// Load .env from project root
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { db } = require('./config/firebase');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const { initCronJobs } = require('./services/cronService');

// Route imports
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const restaurantOwnerRoutes = require('./routes/restaurantRoutes'); // Renamed to avoid confusion
const publicRestaurantRoutes = require('./routes/restaurant.routes'); // New public routes
const agentRoutes = require('./routes/agentRoutes');
const customerRoutes = require('./routes/customerRoutes');
const orderRoutes = require('./routes/order.routes');
const globalOrderRoutes = require('./routes/globalOrderRoutes');
const addressRoutes = require('./routes/address.routes');
const promoRoutes = require('./routes/promo.routes');
const aiRoutes = require('./routes/aiRoutes');

const { initSocket } = require('./socket/socketHandler');

const app = express();
const server = http.createServer(app);
const io = initSocket(server);
app.set('io', io);

const PORT = process.env.PORT || 5000;

// Firebase initialized via config/firebase.js automatically
// connectDB() removed as we migrated to Firestore

// ─── Global Middleware ────────────────────────────────────────
const isProduction = process.env.NODE_ENV === 'production';

app.use(helmet({
  contentSecurityPolicy: isProduction ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://apis.google.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.tailwindcss.com"],
      imgSrc: ["'self'", "data:", "https://*.firebaseapp.com", "https://firebasestorage.googleapis.com", "https://images.unsplash.com", "https://ui-avatars.com", "https://*.googleusercontent.com", "https://api.qrserver.com"],
      connectSrc: ["'self'", "https://*.googleapis.com", "https://*.firebaseio.com", "wss://*.firebaseio.com", "https://*.cloudfunctions.net"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'self'", "https://*.firebaseapp.com"],
    },
  } : false, // Disable CSP in development for easier debugging
}));
const allowedOrigins = process.env.NODE_ENV === 'production' 
  ? [process.env.CLIENT_URL] 
  : ['http://localhost:3000', process.env.CLIENT_URL, 'https://crispness-drippy-backspin.ngrok-free.dev'];

app.use(cors({
  origin: function(origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
// mongoSanitize removed as we are no longer using MongoDB
app.use(cookieParser());
app.use(morgan('dev'));

// Rate limiter — 100 requests per 15 min per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10,
  message: { success: false, message: 'Too many auth attempts' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 20,
  message: { success: false, message: 'Too many AI requests' }
});
app.use('/api/customer/mood-search', aiLimiter);

// ─── API Routes ───────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/public/ai', aiLimiter, aiRoutes); // Public AI Chat
app.use('/api/restaurants', publicRestaurantRoutes); // Public routes MUST be before protected ones if paths overlap
app.use('/api/restaurant', restaurantOwnerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/orders', globalOrderRoutes);
app.use('/api/customer/orders', orderRoutes);
app.use('/api/customer/addresses', addressRoutes);
app.use('/api/customer/promo', promoRoutes);
app.use('/api/customer', customerRoutes);

// ─── Static Files & Frontend ──────────────────────────────────
// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../client/dist')));

// Cache control — aggressive caching in production, no-cache in dev
if (isProduction) {
  // Let static assets be cached; index.html is always fresh
  app.use((req, res, next) => {
    if (req.path === '/' || req.path.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
    next();
  });
} else {
  app.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });
}

// The "catch-all" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.get('*', (req, res, next) => {
  // If the request is for an API route that wasn't found, 
  // don't serve index.html, let it fall through to 404
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

// Initialize scheduled tasks
initCronJobs();

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    api: "Pottu Paru API v1.0"
  });
});

app.get('/api', (req, res) => {
  res.json({ success: true, message: "Pottu Paru API Running" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ─── Global Error Handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error(`${err.name}: ${err.message}\n${err.stack}`);
  
  const statusCode = err.statusCode || 500;
  if (process.env.NODE_ENV === 'production') {
    res.status(statusCode).json({ success: false, message: 'Something went wrong' });
  } else {
    res.status(statusCode).json({ success: false, message: err.message, stack: err.stack });
  }
});

// ─── Start Server ─────────────────────────────────────────────
server.listen(PORT, () => {
  logger.info(`\n🍽️  Pottu Paru Server running on port ${PORT}`);
  logger.info(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`   API: http://localhost:${PORT}/api/health\n`);
  
  // Ensure indexes
  require('./utils/ensureIndexes')();
});

module.exports = app;
