import { Router } from 'express';
import { asyncHandler } from '@/api/middleware';
import { store } from '@/api/store';

const router = Router();

/**
 * GET /api/datasources
 * List all data sources
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const records = store
      .listDataSources()
      .filter((source) => !type || source.type === type);

    res.json({
      success: true,
      data: records,
      count: records.length,
    });
  }),
);

/**
 * POST /api/datasources
 * Create a new data source
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const record = store.createDataSource(req.body ?? {});

    res.status(201).json({
      success: true,
      data: record,
      message: 'Data source created',
    });
  }),
);

/**
 * GET /api/datasources/:id
 * Get data source details
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const record = store.getDataSource(req.params.id);
    if (!record) {
      res.status(404).json({ success: false, error: 'Data source not found' });
      return;
    }

    res.json({
      success: true,
      data: record,
    });
  }),
);

/**
 * PUT /api/datasources/:id
 * Update data source
 */
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const record = store.updateDataSource(req.params.id, req.body ?? {});
    if (!record) {
      res.status(404).json({ success: false, error: 'Data source not found' });
      return;
    }

    res.json({
      success: true,
      data: record,
      message: 'Data source updated',
    });
  }),
);

/**
 * DELETE /api/datasources/:id
 * Delete data source
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = store.deleteDataSource(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Data source not found' });
      return;
    }

    res.json({
      success: true,
      message: 'Data source deleted',
    });
  }),
);

/**
 * POST /api/datasources/:id/test
 * Test data source connection
 */
router.post(
  '/:id/test',
  asyncHandler(async (req, res) => {
    const record = store.getDataSource(req.params.id);
    if (!record) {
      res.status(404).json({ success: false, error: 'Data source not found' });
      return;
    }

    res.json({
      success: true,
      data: {
        connected: record.active,
        testedAt: new Date().toISOString(),
        requestConfig: req.body ?? {},
      },
    });
  }),
);

export default router;
