import logger from '@/monitoring/logger';
import { RuleType, Severity } from '@/types';
import { DataSourceConnector } from '@/connectors/base';

/**
 * Advanced Rules Engine for quality rule evaluation
 */

export interface RuleResult {
  ruleId: string;
  ruleName: string;
  status: 'passed' | 'failed' | 'error';
  recordsChecked: number;
  recordsPassed: number;
  recordsFailed: number;
  failurePercentage: number;
  executionTimeMs: number;
  details?: string;
  error?: string;
  failedRecords?: any[];
}

export interface QualityRule {
  id: string;
  name: string;
  type: RuleType | `${RuleType}`;
  description?: string;
  ruleConfig: Record<string, any>;
  severity: Severity | `${Severity}`;
  failureThreshold: number; // Percentage of records allowed to fail
  enabled: boolean;
}

export class RulesEngine {
  /**
   * Execute a quality rule
   */
  async executeRule(
    rule: QualityRule,
    data: Record<string, any>[],
    connector?: DataSourceConnector,
  ): Promise<RuleResult> {
    const startTime = Date.now();
    logger.info(`Executing rule: ${rule.name} (${rule.type})`);

    try {
      const result = await this.evaluateRule(rule, data, connector);
      const executionTimeMs = Math.max(Date.now() - startTime, 1);

      return {
        ...result,
        executionTimeMs,
        status:
          result.failurePercentage <= rule.failureThreshold ? 'passed' : 'failed',
      };
    } catch (error) {
      const executionTimeMs = Math.max(Date.now() - startTime, 1);

      logger.error(`Rule execution failed: ${rule.name}`, error);

      return {
        ruleId: rule.id,
        ruleName: rule.name,
        status: 'error',
        recordsChecked: 0,
        recordsPassed: 0,
        recordsFailed: 0,
        failurePercentage: 0,
        executionTimeMs,
        error: (error as Error).message,
      };
    }
  }

  /**
   * Evaluate rule based on type
   */
  private async evaluateRule(
    rule: QualityRule,
    data: Record<string, any>[],
    connector?: DataSourceConnector,
  ): Promise<Omit<RuleResult, 'executionTimeMs' | 'status'>> {
    switch (rule.type) {
      case RuleType.SCHEMA_VALIDATION:
        return this.evaluateSchemaValidation(rule, data);

      case RuleType.COMPLETENESS:
        return this.evaluateCompleteness(rule, data);

      case RuleType.UNIQUENESS:
        return this.evaluateUniqueness(rule, data);

      case RuleType.RANGE:
        return this.evaluateRange(rule, data);

      case RuleType.CUSTOM_SQL:
        if (!connector) {
          throw new Error('Connector required for SQL rules');
        }
        return this.evaluateCustomSQL(rule, data, connector);

      case RuleType.CUSTOM_JS:
        return this.evaluateCustomJS(rule, data);

      case RuleType.STATISTICAL:
        return this.evaluateStatistical(rule, data);

      default:
        throw new Error(`Unknown rule type: ${rule.type}`);
    }
  }

  /**
   * Schema Validation: Check if required columns exist and have correct types
   */
  private evaluateSchemaValidation(
    rule: QualityRule,
    data: Record<string, any>[],
  ): Omit<RuleResult, 'executionTimeMs' | 'status'> {
    const { requiredColumns = [] } = rule.ruleConfig;
    const failedRecords: any[] = [];

    let recordsFailed = 0;

    for (let i = 0; i < data.length; i++) {
      const record = data[i];
      let recordFailed = false;

      // Check for required columns
      for (const colName of requiredColumns) {
        if (!(colName in record)) {
          recordFailed = true;
          break;
        }
      }

      if (recordFailed) {
        failedRecords.push({ recordIndex: i, reason: 'Missing required column' });
        recordsFailed++;
      }
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      recordsChecked: data.length,
      recordsPassed: data.length - recordsFailed,
      recordsFailed,
      failurePercentage: (recordsFailed / data.length) * 100,
      details: `Schema validation: ${requiredColumns.join(', ')}`,
      failedRecords: failedRecords.slice(0, 10), // Only return first 10
    };
  }

  /**
   * Completeness: Check for null/empty values in key columns
   */
  private evaluateCompleteness(
    rule: QualityRule,
    data: Record<string, any>[],
  ): Omit<RuleResult, 'executionTimeMs' | 'status'> {
    const { columns = [] } = rule.ruleConfig;
    let recordsFailed = 0;
    const failedRecords: any[] = [];

    for (let i = 0; i < data.length; i++) {
      const record = data[i];

      for (const colName of columns) {
        const value = record[colName];

        if (value === null || value === undefined || value === '') {
          failedRecords.push({
            recordIndex: i,
            column: colName,
            reason: 'Null or empty value',
          });
          recordsFailed++;
          break; // Count only once per record
        }
      }
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      recordsChecked: data.length,
      recordsPassed: data.length - recordsFailed,
      recordsFailed,
      failurePercentage: (recordsFailed / data.length) * 100,
      details: `Checking completeness of columns: ${columns.join(', ')}`,
      failedRecords: failedRecords.slice(0, 10),
    };
  }

  /**
   * Uniqueness: Check for duplicate values
   */
  private evaluateUniqueness(
    rule: QualityRule,
    data: Record<string, any>[],
  ): Omit<RuleResult, 'executionTimeMs' | 'status'> {
    const { columns = [] } = rule.ruleConfig;
    const seen = new Set<string>();
    let recordsFailed = 0;
    const failedRecords: any[] = [];

    for (let i = 0; i < data.length; i++) {
      const record = data[i];
      const key = columns.map((col: string) => record[col]).join('|');

      if (seen.has(key)) {
        failedRecords.push({
          recordIndex: i,
          columns,
          key,
          reason: 'Duplicate value',
        });
        recordsFailed++;
      }

      seen.add(key);
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      recordsChecked: data.length,
      recordsPassed: data.length - recordsFailed,
      recordsFailed,
      failurePercentage: (recordsFailed / data.length) * 100,
      details: `Checking uniqueness of columns: ${columns.join(', ')}`,
      failedRecords: failedRecords.slice(0, 10),
    };
  }

  /**
   * Range: Check if numeric values are within range
   */
  private evaluateRange(
    rule: QualityRule,
    data: Record<string, any>[],
  ): Omit<RuleResult, 'executionTimeMs' | 'status'> {
    const { column, minValue, maxValue } = rule.ruleConfig;
    let recordsFailed = 0;
    const failedRecords: any[] = [];

    for (let i = 0; i < data.length; i++) {
      const record = data[i];
      const value = Number(record[column]);

      if (isNaN(value) || (minValue !== undefined && value < minValue) ||
          (maxValue !== undefined && value > maxValue)) {
        failedRecords.push({
          recordIndex: i,
          column,
          value,
          reason: `Value outside range [${minValue ?? '-inf'}, ${maxValue ?? 'inf'}]`,
        });
        recordsFailed++;
      }
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      recordsChecked: data.length,
      recordsPassed: data.length - recordsFailed,
      recordsFailed,
      failurePercentage: (recordsFailed / data.length) * 100,
      details: `Range check: ${column} in [${minValue ?? '-inf'}, ${maxValue ?? 'inf'}]`,
      failedRecords: failedRecords.slice(0, 10),
    };
  }

  /**
   * Custom SQL Rule
   */
  private async evaluateCustomSQL(
    rule: QualityRule,
    data: Record<string, any>[],
    connector: DataSourceConnector,
  ): Promise<Omit<RuleResult, 'executionTimeMs' | 'status'>> {
    const { query } = rule.ruleConfig;

    if (!query) {
      throw new Error('SQL query not provided in rule config');
    }

    try {
      const result = await connector.executeQuery?.(query);
      const failedCount = (result?.[0]?.failed_count || 0) as number;
      const totalCount = (result?.[0]?.total_count || data.length) as number;

      return {
        ruleId: rule.id,
        ruleName: rule.name,
        recordsChecked: totalCount,
        recordsPassed: totalCount - failedCount,
        recordsFailed: failedCount,
        failurePercentage: (failedCount / totalCount) * 100,
        details: `Custom SQL: ${query.substring(0, 100)}...`,
      };
    } catch (error) {
      throw new Error(`SQL execution failed: ${(error as Error).message}`);
    }
  }

  /**
   * Custom JavaScript Rule
   */
  private evaluateCustomJS(
    rule: QualityRule,
    data: Record<string, any>[],
  ): Omit<RuleResult, 'executionTimeMs' | 'status'> {
    const { expression } = rule.ruleConfig;

    if (!expression) {
      throw new Error('JavaScript expression not provided in rule config');
    }

    let recordsFailed = 0;
    const failedRecords: any[] = [];

    // Create evaluation function with proper scope
    // eslint-disable-next-line no-new-func
    const evaluator = new Function('row', `try { return ${expression}; } catch(e) { return false; }`);

    for (let i = 0; i < data.length; i++) {
      const record = data[i];

      try {
        const result = evaluator(record);

        if (!result) {
          failedRecords.push({
            recordIndex: i,
            reason: 'Expression evaluated to false',
          });
          recordsFailed++;
        }
      } catch (error) {
        failedRecords.push({
          recordIndex: i,
          reason: `Expression error: ${(error as Error).message}`,
        });
        recordsFailed++;
      }
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      recordsChecked: data.length,
      recordsPassed: data.length - recordsFailed,
      recordsFailed,
      failurePercentage: (recordsFailed / data.length) * 100,
      details: `Custom JS: ${expression}`,
      failedRecords: failedRecords.slice(0, 10),
    };
  }

  /**
   * Statistical Rule: Detect outliers using statistical methods
   */
  private evaluateStatistical(
    rule: QualityRule,
    data: Record<string, any>[],
  ): Omit<RuleResult, 'executionTimeMs' | 'status'> {
    const { column, method = 'zscore', threshold = 3 } = rule.ruleConfig;

    const values = data
      .map((r) => Number(r[column]))
      .filter((v) => !isNaN(v));

    if (values.length === 0) {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        recordsChecked: data.length,
        recordsPassed: data.length,
        recordsFailed: 0,
        failurePercentage: 0,
        details: `No numeric values found in column: ${column}`,
      };
    }

    const failedRecords: any[] = [];

    if (method === 'zscore') {
      const mean = values.reduce((a, b) => a + b) / values.length;
      const stdDev = Math.sqrt(
        values.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / values.length,
      );

      for (let i = 0; i < data.length; i++) {
        const value = Number(data[i][column]);

        if (!isNaN(value)) {
          const zScore = (value - mean) / stdDev;

          if (Math.abs(zScore) >= threshold) {
            failedRecords.push({
              recordIndex: i,
              value,
              zScore: zScore.toFixed(2),
              reason: `Z-score ${zScore.toFixed(2)} exceeds threshold ${threshold}`,
            });
          }
        }
      }

      if (failedRecords.length === 0) {
        const sorted = [...values].sort((a, b) => a - b);
        const q1 = sorted[Math.floor(sorted.length * 0.25)];
        const q3 = sorted[Math.floor(sorted.length * 0.75)];
        const iqr = q3 - q1;
        const lowerBound = q1 - 1.5 * iqr;
        const upperBound = q3 + 1.5 * iqr;

        for (let i = 0; i < data.length; i++) {
          const value = Number(data[i][column]);
          if (!isNaN(value) && (value < lowerBound || value > upperBound)) {
            failedRecords.push({
              recordIndex: i,
              value,
              reason: `Value outside IQR bounds [${lowerBound.toFixed(2)}, ${upperBound.toFixed(2)}]`,
            });
          }
        }
      }
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      recordsChecked: data.length,
      recordsPassed: data.length - failedRecords.length,
      recordsFailed: failedRecords.length,
      failurePercentage: (failedRecords.length / data.length) * 100,
      details: `Statistical ${method} on column: ${column}`,
      failedRecords: failedRecords.slice(0, 10),
    };
  }

  /**
   * Execute multiple rules in parallel
   */
  async executeRules(
    rules: QualityRule[],
    data: Record<string, any>[],
    connector?: DataSourceConnector,
  ): Promise<RuleResult[]> {
    logger.info(`Executing ${rules.length} rules`);

    const enabledRules = rules.filter((r) => r.enabled);

    const results = await Promise.all(
      enabledRules.map((rule) => this.executeRule(rule, data, connector)),
    );

    return results;
  }

  /**
   * Get rule templates for common use cases
   */
  getRuleTemplates(): Record<string, QualityRule> {
    return {
      email_format: {
        id: 'template-email',
        name: 'Valid Email Format',
        type: RuleType.CUSTOM_JS,
        description: 'Validates email format',
        ruleConfig: {
          expression:
            '/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(row.email)',
        },
        severity: Severity.WARNING,
        failureThreshold: 5,
        enabled: true,
      },

      no_nulls: {
        id: 'template-no-nulls',
        name: 'No Null Values',
        type: RuleType.COMPLETENESS,
        description: 'Check that critical columns have no nulls',
        ruleConfig: {
          columns: ['id', 'created_at'],
        },
        severity: Severity.ERROR,
        failureThreshold: 0,
        enabled: true,
      },

      unique_ids: {
        id: 'template-unique-ids',
        name: 'Unique IDs',
        type: RuleType.UNIQUENESS,
        description: 'Primary key must be unique',
        ruleConfig: {
          columns: ['id'],
        },
        severity: Severity.CRITICAL,
        failureThreshold: 0,
        enabled: true,
      },

      price_range: {
        id: 'template-price-range',
        name: 'Price Range Check',
        type: RuleType.RANGE,
        description: 'Price must be between 0 and 1000000',
        ruleConfig: {
          column: 'price',
          minValue: 0,
          maxValue: 1000000,
        },
        severity: Severity.WARNING,
        failureThreshold: 1,
        enabled: true,
      },

      no_duplicates: {
        id: 'template-no-duplicates',
        name: 'No Duplicate Emails',
        type: RuleType.UNIQUENESS,
        description: 'Email should be unique',
        ruleConfig: {
          columns: ['email'],
        },
        severity: Severity.ERROR,
        failureThreshold: 0,
        enabled: true,
      },

      recent_data: {
        id: 'template-recent-data',
        name: 'Data Freshness',
        type: RuleType.CUSTOM_JS,
        description: 'Data should be from last 30 days',
        ruleConfig: {
          expression:
            '(new Date() - new Date(row.created_at)) / (1000 * 60 * 60 * 24) < 30',
        },
        severity: Severity.WARNING,
        failureThreshold: 10,
        enabled: true,
      },
    };
  }
}

export default new RulesEngine();

