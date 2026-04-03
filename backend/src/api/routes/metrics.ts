import { Router } from 'express';
import { asyncHandler } from '@/api/middleware';
import { store } from '@/api/store';

const router = Router();

/**
 * GET /api/metrics/:datasetId
 * Get metrics for a dataset
 */
router.get(
  '/:datasetId',
  asyncHandler(async (req, res) => {
    const metrics = await store.getDatasetMetrics(req.params.datasetId);

    res.json({
      success: true,
      data: metrics,
    });
  }),
);

/**
 * GET /api/metrics/:datasetId/quality-score
 * Get quality score over time
 */
router.get(
  '/:datasetId/quality-score',
  asyncHandler(async (req, res) => {
    const metrics = await store.getDatasetMetrics(req.params.datasetId);

    res.json({
      success: true,
      data: {
        current: metrics.metrics.find((metric) => metric.name === 'qualityScore')?.value ?? 0,
        history: metrics.qualityScoreHistory,
      },
    });
  }),
);

/**
 * GET /api/metrics/:datasetId/anomalies
 * Get detected anomalies
 */
router.get(
  '/:datasetId/anomalies',
  asyncHandler(async (req, res) => {
    const metrics = await store.getDatasetMetrics(req.params.datasetId);

    res.json({
      success: true,
      data: {
        anomalies: metrics.anomalies,
      },
    });
  }),
);

/**
 * GET /api/metrics/:datasetId/freshness
 * Get data freshness metrics
 */
router.get(
  '/:datasetId/freshness',
  asyncHandler(async (req, res) => {
    const metrics = await store.getDatasetMetrics(req.params.datasetId);

    res.json({
      success: true,
      data: metrics.freshness,
    });
  }),
);

export default router;
