import logger from '@/monitoring/logger';
import { calculateZScore, calculateIQR } from '@/utils/helpers';

/**
 * Advanced Quality Engine for detecting data quality issues
 */

export interface ColumnProfile {
  name: string;
  type: string;
  count: number;
  nullCount: number;
  nullPercentage: number;
  uniqueCount: number;
  uniquePercentage: number;
  // Numeric stats
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  // String stats
  minLength?: number;
  maxLength?: number;
  avgLength?: number;
  // Categorical
  topValues?: Array<{ value: string; count: number; percentage: number }>;
}

export interface DataProfile {
  datasetName: string;
  totalRecords: number;
  timestamp: Date;
  columns: Record<string, ColumnProfile>;
  recordSize: number;
}

export interface AnomalyResult {
  columnName: string;
  type: 'statistical' | 'pattern' | 'distribution' | 'cardinality';
  severity: 'low' | 'medium' | 'high' | 'critical';
  score: number; // 0-1 confidence
  details: string;
  affectedRecordCount?: number;
  affectedRecordPercentage?: number;
}

export class QualityEngine {
  /**
   * Profile a dataset to understand its characteristics
   */
  async profileDataset(data: Record<string, any>[], datasetName: string): Promise<DataProfile> {
    logger.info(`Profiling dataset: ${datasetName}`, { recordCount: data.length });

    const profile: DataProfile = {
      datasetName,
      totalRecords: data.length,
      timestamp: new Date(),
      columns: {},
      recordSize: 0,
    };

    if (data.length === 0) {
      return profile;
    }

    // Get all column names from first record
    const columns = Object.keys(data[0]);

    // Profile each column
    for (const columnName of columns) {
      const columnData = data.map((row) => row[columnName]);
      profile.columns[columnName] = this.profileColumn(columnName, columnData);
    }

    // Calculate average record size in bytes
    profile.recordSize = JSON.stringify(data[0]).length;

    return profile;
  }

  /**
   * Profile a single column
   */
  private profileColumn(name: string, data: any[]): ColumnProfile {
    const profile: ColumnProfile = {
      name,
      type: this.inferType(data),
      count: data.length,
      nullCount: data.filter((v) => v === null || v === undefined).length,
      nullPercentage: 0,
      uniqueCount: 0,
      uniquePercentage: 0,
    };

    profile.nullPercentage = (profile.nullCount / data.length) * 100;

    // Get non-null values
    const nonNullData = data.filter((v) => v !== null && v !== undefined);

    // Count unique values
    const uniqueValues = new Set(nonNullData);
    profile.uniqueCount = uniqueValues.size;
    profile.uniquePercentage = (profile.uniqueCount / data.length) * 100;

    // Type-specific profiling
    if (profile.type === 'number') {
      const numbers = nonNullData.map((v) => Number(v));
      profile.min = Math.min(...numbers);
      profile.max = Math.max(...numbers);
      profile.mean = numbers.reduce((a, b) => a + b, 0) / numbers.length;
      profile.median = this.calculateMedian(numbers);
      profile.stdDev = this.calculateStdDev(numbers, profile.mean!);
    } else if (profile.type === 'string') {
      const strings = nonNullData.map((v) => String(v));
      const lengths = strings.map((s) => s.length);
      profile.minLength = Math.min(...lengths);
      profile.maxLength = Math.max(...lengths);
      profile.avgLength = lengths.reduce((a, b) => a + b, 0) / lengths.length;

      // Top values
      const valueCounts = this.countTopValues(strings, 10);
      profile.topValues = valueCounts.map(({ value, count }) => ({
        value,
        count,
        percentage: (count / strings.length) * 100,
      }));
    } else if (profile.type === 'categorical') {
      const valueCounts = this.countTopValues(nonNullData, 10);
      profile.topValues = valueCounts.map(({ value, count }) => ({
        value: String(value),
        count,
        percentage: (count / nonNullData.length) * 100,
      }));
    }

    return profile;
  }

  /**
   * Detect anomalies in dataset
   */
  async detectAnomalies(
    data: Record<string, any>[],
    profile: DataProfile,
    previousProfile?: DataProfile,
  ): Promise<AnomalyResult[]> {
    const anomalies: AnomalyResult[] = [];

    logger.info('Detecting anomalies', { recordCount: data.length });

    // Statistical anomaly detection
    for (const [columnName, columnProfile] of Object.entries(profile.columns)) {
      const numericValues = data
        .map((row) => Number(row[columnName]))
        .filter((value) => !isNaN(value));

      if (numericValues.length >= 10) {
        const columnAnomalies = this.detectNumericAnomalies(
          data.map((row) => row[columnName]),
          columnProfile,
        );
        anomalies.push(...columnAnomalies);
      }
    }

    // Cardinality changes
    if (previousProfile) {
      const cardinalityAnomalies = this.detectCardinalityChanges(profile, previousProfile);
      anomalies.push(...cardinalityAnomalies);
    }

    // Null rate changes
    const nullAnomalies = this.detectNullAnomalies(profile);
    anomalies.push(...nullAnomalies);

    return anomalies;
  }

  /**
   * Detect numeric anomalies using multiple methods
   */
  private detectNumericAnomalies(
    data: any[],
    profile: ColumnProfile,
  ): AnomalyResult[] {
    const results: AnomalyResult[] = [];
    const numbers = data
      .filter((v) => v !== null && v !== undefined)
      .map((v) => Number(v));

    if (numbers.length < 10) return results; // Need minimum data points

    // Z-score method
    const zScores = numbers.map((v) => calculateZScore(v, profile.mean!, profile.stdDev!));
    const outlierCount = zScores.filter((z) => Math.abs(z) > 3).length;

    if (outlierCount > 0) {
      results.push({
        columnName: profile.name,
        type: 'statistical',
        severity: outlierCount > numbers.length * 0.1 ? 'high' : 'medium',
        score: Math.max(Math.min(outlierCount / numbers.length, 1), 0.7),
        details: `${outlierCount} values are statistical outliers (|Z-score| > 3)`,
        affectedRecordCount: outlierCount,
        affectedRecordPercentage: (outlierCount / numbers.length) * 100,
      });
    }

    // IQR method
    const { q1, q3, iqr } = calculateIQR(numbers);
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;
    const iqrOutliers = numbers.filter((v) => v < lowerBound || v > upperBound);

    if (iqrOutliers.length > 0) {
      results.push({
        columnName: profile.name,
        type: 'statistical',
        severity: 'medium',
        score: Math.max(Math.min(iqrOutliers.length / numbers.length, 0.8), 0.7),
        details: `${iqrOutliers.length} values outside IQR bounds [${lowerBound.toFixed(
          2,
        )}, ${upperBound.toFixed(2)}]`,
        affectedRecordCount: iqrOutliers.length,
        affectedRecordPercentage: (iqrOutliers.length / numbers.length) * 100,
      });
    }

    return results;
  }

  /**
   * Detect changes in cardinality
   */
  private detectCardinalityChanges(
    current: DataProfile,
    previous: DataProfile,
  ): AnomalyResult[] {
    const results: AnomalyResult[] = [];

    for (const [columnName, currentProfile] of Object.entries(current.columns)) {
      const previousProfile = previous.columns[columnName];

      if (!previousProfile) {
        results.push({
          columnName,
          type: 'cardinality',
          severity: 'high',
          score: 0.8,
          details: 'New column detected (not in previous profile)',
        });
        continue;
      }

      const cardinalityChange =
        Math.abs(currentProfile.uniqueCount - previousProfile.uniqueCount) /
        previousProfile.uniqueCount;

      if (cardinalityChange > 0.5) {
        // More than 50% change
        results.push({
          columnName,
          type: 'cardinality',
          severity: cardinalityChange > 1.0 ? 'high' : 'medium',
          score: Math.min(cardinalityChange, 1),
          details: `Cardinality changed by ${(cardinalityChange * 100).toFixed(1)}% (${
            previousProfile.uniqueCount
          } → ${currentProfile.uniqueCount})`,
        });
      }
    }

    return results;
  }

  /**
   * Detect unusual null rates
   */
  private detectNullAnomalies(profile: DataProfile): AnomalyResult[] {
    const results: AnomalyResult[] = [];

    for (const [, columnProfile] of Object.entries(profile.columns)) {
      // Flag if null rate is unusually high (>50%)
      if (columnProfile.nullPercentage > 50) {
        results.push({
          columnName: columnProfile.name,
          type: 'pattern',
          severity: columnProfile.nullPercentage > 75 ? 'critical' : 'high',
          score: columnProfile.nullPercentage / 100,
          details: `High null percentage: ${columnProfile.nullPercentage.toFixed(2)}%`,
          affectedRecordCount: columnProfile.nullCount,
          affectedRecordPercentage: columnProfile.nullPercentage,
        });
      }
    }

    return results;
  }

  /**
   * Detect schema changes by comparing profiles
   */
  detectSchemaChanges(
    current: DataProfile,
    previous: DataProfile,
  ): Array<{
    type: string;
    details: string;
    severity: string;
  }> {
    const changes: Array<{ type: string; details: string; severity: string }> = [];

    const currentCols = new Set(Object.keys(current.columns));
    const previousCols = new Set(Object.keys(previous.columns));

    // New columns
    for (const col of currentCols) {
      if (!previousCols.has(col)) {
        changes.push({
          type: 'column_added',
          details: `New column: ${col} (${current.columns[col].type})`,
          severity: 'warning',
        });
      }
    }

    // Removed columns
    for (const col of previousCols) {
      if (!currentCols.has(col)) {
        changes.push({
          type: 'column_removed',
          details: `Column removed: ${col}`,
          severity: 'error',
        });
      }
    }

    // Type changes
    for (const col of currentCols) {
      if (previousCols.has(col)) {
        const prevType = previous.columns[col].type;
        const currType = current.columns[col].type;
        if (prevType !== currType) {
          changes.push({
            type: 'column_type_changed',
            details: `Column ${col} type changed: ${prevType} → ${currType}`,
            severity: 'error',
          });
        }
      }
    }

    return changes;
  }

  /**
   * Calculate data quality score (0-100)
   */
  calculateQualityScore(profile: DataProfile, anomalies: AnomalyResult[]): number {
    let score = 100;

    // Deduct for null values (each 10% null = -5 points)
    for (const col of Object.values(profile.columns)) {
      score -= (col.nullPercentage / 10) * 5;
    }

    // Deduct for anomalies
    for (const anomaly of anomalies) {
      const deduction = (anomaly.affectedRecordPercentage || 10) * (anomaly.score * 10);
      score -= deduction;
    }

    // Bonus for high cardinality (diversity)
    const highCardinalityCols = Object.values(profile.columns).filter(
      (col) => col.uniquePercentage > 80,
    ).length;
    score += highCardinalityCols * 2;

    return Math.max(0, Math.min(100, score));
  }

  // Helper methods
  private inferType(data: any[]): string {
    const nonNull = data.find((v) => v !== null && v !== undefined);

    if (!nonNull) return 'unknown';

    if (typeof nonNull === 'number') return 'number';
    if (typeof nonNull === 'boolean') return 'boolean';
    if (nonNull instanceof Date) return 'date';
    if (Array.isArray(nonNull)) return 'array';
    if (typeof nonNull === 'object') return 'object';

    // Try to parse as number
    const num = Number(nonNull);
    if (!isNaN(num)) return 'number';

    return 'string';
  }

  private calculateMedian(numbers: number[]): number {
    const sorted = [...numbers].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  }

  private calculateStdDev(numbers: number[], mean: number): number {
    const variance = numbers.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / numbers.length;
    return Math.sqrt(variance);
  }

  private countTopValues(
    data: any[],
    limit: number = 10,
  ): Array<{ value: any; count: number }> {
    const counts = new Map<any, number>();

    for (const value of data) {
      counts.set(value, (counts.get(value) || 0) + 1);
    }

    return Array.from(counts.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }
}

export default new QualityEngine();
