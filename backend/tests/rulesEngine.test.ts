import { describe, it, expect } from '@jest/globals';
import { RulesEngine } from '@/services/rulesEngine';

describe('RulesEngine', () => {
  const rulesEngine = new RulesEngine();

  describe('executeRule', () => {
    it('should evaluate completeness rule', async () => {
      const rule = {
        id: 'test-rule-1',
        name: 'Test Completeness',
        type: 'completeness' as const,
        ruleConfig: { columns: ['id', 'email'] },
        severity: 'error' as const,
        failureThreshold: 5,
        enabled: true,
      };

      const data = [
        { id: 1, email: 'test@example.com' },
        { id: 2, email: 'user@example.com' },
        { id: 3, email: null }, // This should fail
      ];

      const result = await rulesEngine.executeRule(rule, data);

      expect(result.ruleName).toBe('Test Completeness');
      expect(result.recordsChecked).toBe(3);
      expect(result.recordsFailed).toBe(1);
      expect(result.failurePercentage).toBeCloseTo(33.33, 1);
    });

    it('should evaluate uniqueness rule', async () => {
      const rule = {
        id: 'test-rule-2',
        name: 'Test Uniqueness',
        type: 'uniqueness' as const,
        ruleConfig: { columns: ['email'] },
        severity: 'error' as const,
        failureThreshold: 0,
        enabled: true,
      };

      const data = [
        { id: 1, email: 'test@example.com' },
        { id: 2, email: 'user@example.com' },
        { id: 3, email: 'test@example.com' }, // Duplicate
      ];

      const result = await rulesEngine.executeRule(rule, data);

      expect(result.recordsFailed).toBe(1);
      expect(result.failurePercentage).toBeCloseTo(33.33, 1);
    });

    it('should evaluate range rule', async () => {
      const rule = {
        id: 'test-rule-3',
        name: 'Test Range',
        type: 'range' as const,
        ruleConfig: { column: 'price', minValue: 0, maxValue: 1000 },
        severity: 'warning' as const,
        failureThreshold: 10,
        enabled: true,
      };

      const data = [
        { id: 1, price: 100 },
        { id: 2, price: 500 },
        { id: 3, price: 2000 }, // Out of range
      ];

      const result = await rulesEngine.executeRule(rule, data);

      expect(result.recordsFailed).toBe(1);
    });

    it('should evaluate custom JavaScript rule', async () => {
      const rule = {
        id: 'test-rule-4',
        name: 'Test Custom JS',
        type: 'custom_js' as const,
        ruleConfig: {
          expression: 'row.price > 0 && row.name && row.name.length > 0',
        },
        severity: 'error' as const,
        failureThreshold: 10,
        enabled: true,
      };

      const data = [
        { id: 1, name: 'Product A', price: 100 },
        { id: 2, name: 'Product B', price: 0 }, // Fails price check
        { id: 3, name: '', price: 50 }, // Fails name check
      ];

      const result = await rulesEngine.executeRule(rule, data);

      expect(result.recordsFailed).toBe(2);
    });

    it('should evaluate statistical rule', async () => {
      const rule = {
        id: 'test-rule-5',
        name: 'Test Statistical',
        type: 'statistical' as const,
        ruleConfig: { column: 'temperature', method: 'zscore', threshold: 2 },
        severity: 'warning' as const,
        failureThreshold: 10,
        enabled: true,
      };

      const data = [
        { id: 1, temperature: 20 },
        { id: 2, temperature: 21 },
        { id: 3, temperature: 19 },
        { id: 4, temperature: 22 },
        { id: 5, temperature: 100 }, // Outlier
      ];

      const result = await rulesEngine.executeRule(rule, data);

      expect(result.recordsFailed).toBeGreaterThan(0);
    });

    it('should return passed status when failures are below threshold', async () => {
      const rule = {
        id: 'test-rule-6',
        name: 'Test Threshold',
        type: 'completeness' as const,
        ruleConfig: { columns: ['email'] },
        severity: 'warning' as const,
        failureThreshold: 50, // Allow up to 50% failures
        enabled: true,
      };

      const data = [
        { id: 1, email: 'test@example.com' },
        { id: 2, email: null },
        { id: 3, email: 'user@example.com' },
      ];

      const result = await rulesEngine.executeRule(rule, data);

      expect(result.status).toBe('passed');
    });

    it('should return failed status when failures exceed threshold', async () => {
      const rule = {
        id: 'test-rule-7',
        name: 'Test Threshold Exceeded',
        type: 'completeness' as const,
        ruleConfig: { columns: ['email'] },
        severity: 'error' as const,
        failureThreshold: 0, // No failures allowed
        enabled: true,
      };

      const data = [
        { id: 1, email: 'test@example.com' },
        { id: 2, email: null },
      ];

      const result = await rulesEngine.executeRule(rule, data);

      expect(result.status).toBe('failed');
    });
  });

  describe('getRuleTemplates', () => {
    it('should return predefined rule templates', () => {
      const templates = rulesEngine.getRuleTemplates();

      expect(templates['email_format']).toBeDefined();
      expect(templates['no_nulls']).toBeDefined();
      expect(templates['unique_ids']).toBeDefined();
      expect(templates['price_range']).toBeDefined();
      expect(templates['no_duplicates']).toBeDefined();
      expect(templates['recent_data']).toBeDefined();
    });

    it('email_format template should be a custom JS rule', () => {
      const templates = rulesEngine.getRuleTemplates();
      const rule = templates['email_format'];

      expect(rule.type).toBe('custom_js');
      expect(rule.ruleConfig.expression).toContain('@');
    });

    it('no_nulls template should be a completeness rule', () => {
      const templates = rulesEngine.getRuleTemplates();
      const rule = templates['no_nulls'];

      expect(rule.type).toBe('completeness');
      expect(rule.ruleConfig.columns).toBeDefined();
    });
  });

  describe('executeRules', () => {
    it('should execute multiple rules', async () => {
      const rules = [
        {
          id: 'rule-1',
          name: 'Rule 1',
          type: 'completeness' as const,
          ruleConfig: { columns: ['id'] },
          severity: 'error' as const,
          failureThreshold: 0,
          enabled: true,
        },
        {
          id: 'rule-2',
          name: 'Rule 2',
          type: 'uniqueness' as const,
          ruleConfig: { columns: ['id'] },
          severity: 'error' as const,
          failureThreshold: 0,
          enabled: true,
        },
      ];

      const data = [
        { id: 1 },
        { id: 2 },
        { id: 3 },
      ];

      const results = await rulesEngine.executeRules(rules, data);

      expect(results.length).toBe(2);
      expect(results.every((r) => r.executionTimeMs > 0)).toBe(true);
    });

    it('should skip disabled rules', async () => {
      const rules = [
        {
          id: 'rule-1',
          name: 'Rule 1',
          type: 'completeness' as const,
          ruleConfig: { columns: ['id'] },
          severity: 'error' as const,
          failureThreshold: 0,
          enabled: false, // Disabled
        },
        {
          id: 'rule-2',
          name: 'Rule 2',
          type: 'uniqueness' as const,
          ruleConfig: { columns: ['id'] },
          severity: 'error' as const,
          failureThreshold: 0,
          enabled: true,
        },
      ];

      const data = [{ id: 1 }, { id: 2 }];

      const results = await rulesEngine.executeRules(rules, data);

      expect(results.length).toBe(1);
      expect(results[0].ruleId).toBe('rule-2');
    });
  });
});
