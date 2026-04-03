import express from 'express';
import 'express-async-errors';
import { Server } from 'socket.io';
import { createServer } from 'http';
import logger from '@/monitoring/logger';
import {
  errorHandler,
  requestLogger,
  corsMiddleware,
  authMiddleware,
} from '@/api/middleware';
import { register } from '@/monitoring/metrics';

// Import routes
import healthRoutes from '@/api/routes/health';
import dataSourceRoutes from '@/api/routes/dataSources';
import datasetRoutes from '@/api/routes/datasets';
import ruleRoutes from '@/api/routes/rules';
import alertRoutes from '@/api/routes/alerts';
import metricsRoutes from '@/api/routes/metrics';

export const app = express();
export const httpServer = createServer(app);

// Add WebSocket support
export const io = new Server(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(corsMiddleware);
app.use(requestLogger);

// WebSocket connection handling
io.on('connection', (socket) => {
  logger.info('WebSocket client connected', {
    socketId: socket.id,
  });

  socket.on('disconnect', () => {
    logger.info('WebSocket client disconnected', {
      socketId: socket.id,
    });
  });

  // Handle real-time monitoring subscriptions
  socket.on('subscribe:quality-metrics', (datasetId: string) => {
    socket.join(`dataset:${datasetId}`);
    logger.debug('Client subscribed to dataset', { datasetId, socketId: socket.id });
  });

  socket.on('unsubscribe:quality-metrics', (datasetId: string) => {
    socket.leave(`dataset:${datasetId}`);
  });
});

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/datasources', authMiddleware, dataSourceRoutes);
app.use('/api/datasets', authMiddleware, datasetRoutes);
app.use('/api/rules', authMiddleware, ruleRoutes);
app.use('/api/alerts', authMiddleware, alertRoutes);
app.use('/api/metrics', authMiddleware, metricsRoutes);

// Prometheus metrics endpoint
app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
  });
});

// Error handler (must be last)
app.use(errorHandler);

export default { app, httpServer, io };
