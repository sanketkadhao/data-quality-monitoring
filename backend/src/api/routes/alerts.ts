import { Router } from 'express';
import { asyncHandler } from '@/api/middleware';
import { store } from '@/api/store';

const router = Router();

/**
 * GET /api/alerts
 * List all alerts
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const alerts = store.listAlerts();

    res.json({
      success: true,
      data: alerts,
      count: alerts.length,
    });
  }),
);

/**
 * POST /api/alerts
 * Create a new alert
 */
router.post(
  '/',
  asyncHandler(async (_req, res) => {
    const alert = store.createAlert(_req.body ?? {});

    res.status(201).json({
      success: true,
      data: alert,
      message: 'Alert created',
    });
  }),
);

/**
 * GET /api/alerts/:id
 * Get alert details
 */
router.get(
  '/:id',
  asyncHandler(async (_req, res) => {
    const alert = store.getAlert(_req.params.id);
    if (!alert) {
      res.status(404).json({ success: false, error: 'Alert not found' });
      return;
    }

    res.json({
      success: true,
      data: alert,
    });
  }),
);

/**
 * PUT /api/alerts/:id
 * Update alert
 */
router.put(
  '/:id',
  asyncHandler(async (_req, res) => {
    const alert = store.updateAlert(_req.params.id, _req.body ?? {});
    if (!alert) {
      res.status(404).json({ success: false, error: 'Alert not found' });
      return;
    }

    res.json({
      success: true,
      data: alert,
      message: 'Alert updated',
    });
  }),
);

/**
 * DELETE /api/alerts/:id
 * Delete alert
 */
router.delete(
  '/:id',
  asyncHandler(async (_req, res) => {
    const deleted = store.deleteAlert(_req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Alert not found' });
      return;
    }

    res.json({
      success: true,
      message: 'Alert deleted',
    });
  }),
);

/**
 * POST /api/alerts/:id/acknowledge
 * Acknowledge an alert
 */
router.post(
  '/:id/acknowledge',
  asyncHandler(async (req, res) => {
    const historyRecord = await store.acknowledgeAlert(
      req.params.id,
      req.body?.acknowledgedBy || 'demo-user',
    );
    if (!historyRecord) {
      res.status(404).json({ success: false, error: 'Alert not found or deduplicated' });
      return;
    }

    res.json({
      success: true,
      data: historyRecord,
      message: 'Alert acknowledged',
    });
  }),
);

/**
 * GET /api/alerts/history
 * Get alert history
 */
router.get(
  '/history/all',
  asyncHandler(async (_req, res) => {
    const history = store.getAlertHistory();

    res.json({
      success: true,
      data: history,
      count: history.length,
    });
  }),
);

export default router;
