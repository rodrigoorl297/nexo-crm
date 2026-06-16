'use strict';
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');

const config = require('./config');
const apiRoutes = require('./routes');
const { limitadorGlobal } = require('./middlewares/rateLimit');
const { naoEncontrado, tratadorErros } = require('./middlewares/errorHandler');

const app = express();

app.set('trust proxy', 1);

// Seguranca
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      styleSrc: ["'self'", 'https://cdn.jsdelivr.net', "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", 'https://cdn.jsdelivr.net', 'data:'],
    },
  },
}));
app.use(cors());
app.use(compression());

// Body parsing
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting global na API
app.use('/api', limitadorGlobal);

// Rotas da API
app.use('/api', apiRoutes);

// Frontend estatico (SPA leve)
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir, { maxAge: config.env === 'production' ? '7d' : 0 }));

// Fallback SPA: qualquer rota nao-API serve o index
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// 404 para rotas de API nao encontradas
app.use('/api', naoEncontrado);

// Tratador central de erros
app.use(tratadorErros);

module.exports = app;
