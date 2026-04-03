import { Router } from 'express';
import { asyncHandler } from '@/api/middleware';
import { ApiResponse } from '@/types';

const router = Router();

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  checks: {
    database: string;
    redis: string;
    api: string;
  };
}

/**
 * GET /api/health
 * Return health status of the system
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const health: HealthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      checks: {
        database: 'unknown',
        redis: 'unknown',
        api: 'ok',
      },
    };

    const response: ApiResponse<HealthStatus> = {
      success: true,
      data: health,
    };

    res.status(200).json(response);
  }),
);

/**
 * GET /api/health/ready
 * Kubernetes readiness probe
 */
router.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    // Check if database is ready
    // This will be implemented when database service is ready
    res.json({ ready: true });
  }),
);

/**
 * GET /api/health/live
 * Kubernetes liveness probe
 */
router.get(
  '/live',
  asyncHandler(async (_req, res) => {
    res.json({ alive: true });
  }),
);

export default router;
