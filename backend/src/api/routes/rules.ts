import { Router } from 'express';
import { asyncHandler } from '@/api/middleware';
import { store } from '@/api/store';

const router = Router();

/**
 * GET /api/rules
 * List all quality rules
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const datasetId =
      typeof req.query.datasetId === 'string' ? req.query.datasetId : undefined;
    const rules = store
      .listRules()
      .filter(
        (rule) =>
          !datasetId ||
          (typeof rule.ruleConfig.datasetId === 'string' &&
            rule.ruleConfig.datasetId === datasetId),
      );

    res.json({
      success: true,
      data: rules,
      count: rules.length,
    });
  }),
);

/**
 * POST /api/rules
 * Create a new quality rule
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const rule = store.createRule(req.body ?? {});

    res.status(201).json({
      success: true,
      data: rule,
      message: 'Rule created',
    });
  }),
);

/**
 * GET /api/rules/:id
 * Get rule details
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const rule = store.getRule(req.params.id);
    if (!rule) {
      res.status(404).json({ success: false, error: 'Rule not found' });
      return;
    }

    res.json({
      success: true,
      data: rule,
    });
  }),
);

/**
 * PUT /api/rules/:id
 * Update rule
 */
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const rule = store.updateRule(req.params.id, req.body ?? {});
    if (!rule) {
      res.status(404).json({ success: false, error: 'Rule not found' });
      return;
    }

    res.json({
      success: true,
      data: rule,
      message: 'Rule updated',
    });
  }),
);

/**
 * DELETE /api/rules/:id
 * Delete rule
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = store.deleteRule(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Rule not found' });
      return;
    }

    res.json({
      success: true,
      message: 'Rule deleted',
    });
  }),
);

/**
 * POST /api/rules/:id/execute
 * Manually execute rule
 */
router.post(
  '/:id/execute',
  asyncHandler(async (req, res) => {
    const execution = await store.executeRule(req.params.id, req.body?.datasetId);

    res.json({
      success: true,
      data: execution,
    });
  }),
);

/**
 * GET /api/rules/:id/executions
 * Get rule execution history
 */
router.get(
  '/:id/executions',
  asyncHandler(async (req, res) => {
    const executions = store.getRuleExecutions(req.params.id);

    res.json({
      success: true,
      data: executions,
      count: executions.length,
    });
  }),
);

export default router;
