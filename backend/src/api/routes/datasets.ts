import { Router } from 'express';
import { asyncHandler } from '@/api/middleware';
import { store } from '@/api/store';

const router = Router();

/**
 * GET /api/datasets
 * List all datasets
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const datasets = store.listDatasets();

    res.json({
      success: true,
      data: datasets,
      count: datasets.length,
    });
  }),
);

/**
 * POST /api/datasets/import
 * Import dataset from URL or uploaded text content
 */
router.post(
  '/import',
  asyncHandler(async (req, res) => {
    const dataset = await store.importDataset(req.body);

    res.status(201).json({
      success: true,
      data: dataset,
      message: 'Dataset imported',
    });
  }),
);

/**
 * GET /api/datasets/:id/entries
 * Browse dataset rows with pagination/search/sort
 */
router.get(
  '/:id/entries',
  asyncHandler(async (req, res) => {
    const entries = store.getDatasetEntries(req.params.id, {
      page: req.query.page ? Number(req.query.page) : undefined,
      pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortOrder:
        req.query.sortOrder === 'desc' || req.query.sortOrder === 'asc'
          ? req.query.sortOrder
          : undefined,
    });

    res.json({
      success: true,
      data: entries,
    });
  }),
);

/**
 * POST /api/datasets/:id/entries
 * Add a row to a dataset
 */
router.post(
  '/:id/entries',
  asyncHandler(async (req, res) => {
    const entry = store.addDatasetEntry(req.params.id, req.body ?? {});

    res.status(201).json({
      success: true,
      data: entry,
      message: 'Entry added',
    });
  }),
);

/**
 * PUT /api/datasets/:id/entries/:rowId
 * Update a dataset row
 */
router.put(
  '/:id/entries/:rowId',
  asyncHandler(async (req, res) => {
    const entry = store.updateDatasetEntry(req.params.id, req.params.rowId, req.body ?? {});
    if (!entry) {
      res.status(404).json({ success: false, error: 'Dataset row not found' });
      return;
    }

    res.json({
      success: true,
      data: entry,
      message: 'Entry updated',
    });
  }),
);

/**
 * DELETE /api/datasets/:id/entries/:rowId
 * Delete a dataset row
 */
router.delete(
  '/:id/entries/:rowId',
  asyncHandler(async (req, res) => {
    const deleted = store.deleteDatasetEntry(req.params.id, req.params.rowId);
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Dataset row not found' });
      return;
    }

    res.json({
      success: true,
      message: 'Entry deleted',
    });
  }),
);

/**
 * POST /api/datasets
 * Create a new dataset
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const dataset = store.createDataset(req.body ?? {});

    res.status(201).json({
      success: true,
      data: dataset,
      message: 'Dataset created',
    });
  }),
);

/**
 * GET /api/datasets/:id
 * Get dataset details
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const dataset = store.getDatasetSummary(req.params.id);
    if (!dataset) {
      res.status(404).json({ success: false, error: 'Dataset not found' });
      return;
    }

    res.json({
      success: true,
      data: dataset,
    });
  }),
);

/**
 * GET /api/datasets/:id/quality
 * Get quality metrics for dataset
 */
router.get(
  '/:id/quality',
  asyncHandler(async (req, res) => {
    const quality = await store.getDatasetQuality(req.params.id);

    res.json({
      success: true,
      data: quality,
    });
  }),
);

/**
 * GET /api/datasets/:id/schema
 * Get current schema
 */
router.get(
  '/:id/schema',
  asyncHandler(async (req, res) => {
    const schema = store.getDatasetSchema(req.params.id);

    res.json({
      success: true,
      data: schema,
    });
  }),
);

/**
 * GET /api/datasets/:id/profile
 * Get data profile/statistics
 */
router.get(
  '/:id/profile',
  asyncHandler(async (req, res) => {
    const profile = await store.getDatasetProfile(req.params.id);

    res.json({
      success: true,
      data: profile,
    });
  }),
);

export default router;
