import { describe, it, expect } from '@jest/globals';
import { QualityEngine } from '@/services/qualityEngine';

describe('QualityEngine', () => {
  const qualityEngine = new QualityEngine();

  describe('profileDataset', () => {
    it('should profile a dataset correctly', async () => {
      const data = [
        { id: 1, email: 'test@example.com', age: 25 },
        { id: 2, email: 'user@example.com', age: 30 },
        { id: 3, email: null, age: 35 },
      ];

      const profile = await qualityEngine.profileDataset(data, 'test_dataset');

      expect(profile.datasetName).toBe('test_dataset');
      expect(profile.totalRecords).toBe(3);
      expect(profile.columns['id']).toBeDefined();
      expect(profile.columns['email'].nullCount).toBe(1);
      expect(profile.columns['email'].nullPercentage).toBeCloseTo(33.33, 1);
    });

    it('should handle empty datasets', async () => {
      const profile = await qualityEngine.profileDataset([], 'empty_dataset');

      expect(profile.totalRecords).toBe(0);
      expect(Object.keys(profile.columns).length).toBe(0);
    });

    it('should infer column types correctly', async () => {
      const data = [
        { name: 'Alice', age: 25, active: true, joined_at: new Date() },
        { name: 'Bob', age: 30, active: false, joined_at: new Date() },
      ];

      const profile = await qualityEngine.profileDataset(data, 'types_test');

      expect(profile.columns['name'].type).toBe('string');
      expect(profile.columns['age'].type).toBe('number');
      expect(profile.columns['active'].type).toBe('boolean');
      expect(profile.columns['joined_at'].type).toBe('date');
    });
  });

  describe('detectAnomalies', () => {
    it('should detect numeric outliers', async () => {
      const data = Array.from({ length: 100 }, (_, i) => ({
        value: i * 10, // 0, 10, 20, ..., 990
      }));

      // Add outlier
      data.push({ value: 10000 });

      const profile = await qualityEngine.profileDataset(data, 'outlier_test');
      const anomalies = await qualityEngine.detectAnomalies(data, profile);

      expect(anomalies.length).toBeGreaterThan(0);
      expect(anomalies.some((a) => a.type === 'statistical')).toBe(true);
    });

    it('should detect high null rates', async () => {
      const data = [
        { name: 'Alice', email: 'alice@example.com' },
        { name: 'Bob', email: null },
        { name: 'Charlie', email: null },
        { name: 'David', email: null },
      ];

      const profile = await qualityEngine.profileDataset(data, 'null_test');
      const anomalies = await qualityEngine.detectAnomalies(data, profile);

      const nullAnomalies = anomalies.filter((a) => a.type === 'pattern');
      expect(nullAnomalies.length).toBeGreaterThan(0);
    });
  });

  describe('calculateQualityScore', () => {
    it('should calculate quality score between 0-100', async () => {
      const data = [
        { id: 1, name: 'Alice', email: 'alice@example.com' },
        { id: 2, name: 'Bob', email: 'bob@example.com' },
      ];

      const profile = await qualityEngine.profileDataset(data, 'score_test');
      const anomalies = await qualityEngine.detectAnomalies(data, profile);
      const score = qualityEngine.calculateQualityScore(profile, anomalies);

      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should lower score for high null percentages', async () => {
      const highNullData = [
        { id: 1, email: 'test@example.com' },
        ...Array(9).fill(null).map((_, i) => ({ id: i + 2, email: null })),
      ];

      const profile = await qualityEngine.profileDataset(highNullData, 'high_null');
      const anomalies = await qualityEngine.detectAnomalies(highNullData, profile);
      const score = qualityEngine.calculateQualityScore(profile, anomalies);

      expect(score).toBeLessThan(85); // Should be significantly lowered
    });
  });

  describe('detectSchemaChanges', () => {
    it('should detect new columns', () => {
      const previous = {
        datasetName: 'test',
        totalRecords: 10,
        timestamp: new Date(),
        recordSize: 100,
        columns: {
          id: {
            name: 'id',
            type: 'number',
            count: 10,
            nullCount: 0,
            nullPercentage: 0,
            uniqueCount: 10,
            uniquePercentage: 100,
          },
        },
      };

      const current = {
        ...previous,
        columns: {
          ...previous.columns,
          email: {
            name: 'email',
            type: 'string',
            count: 10,
            nullCount: 0,
            nullPercentage: 0,
            uniqueCount: 10,
            uniquePercentage: 100,
          },
        },
      };

      const changes = qualityEngine.detectSchemaChanges(current, previous);

      expect(changes.some((c) => c.type === 'column_added')).toBe(true);
      expect(changes.some((c) => c.details.includes('email'))).toBe(true);
    });

    it('should detect removed columns', () => {
      const previous = {
        datasetName: 'test',
        totalRecords: 10,
        timestamp: new Date(),
        recordSize: 100,
        columns: {
          id: {
            name: 'id',
            type: 'number',
            count: 10,
            nullCount: 0,
            nullPercentage: 0,
            uniqueCount: 10,
            uniquePercentage: 100,
          },
          email: {
            name: 'email',
            type: 'string',
            count: 10,
            nullCount: 0,
            nullPercentage: 0,
            uniqueCount: 10,
            uniquePercentage: 100,
          },
        },
      };

      const current = {
        ...previous,
        columns: {
          id: previous.columns.id,
        },
      };

      const changes = qualityEngine.detectSchemaChanges(current, previous);

      expect(changes.some((c) => c.type === 'column_removed')).toBe(true);
      expect(changes.some((c) => c.details.includes('email'))).toBe(true);
    });

    it('should detect type changes', () => {
      const previous = {
        datasetName: 'test',
        totalRecords: 10,
        timestamp: new Date(),
        recordSize: 100,
        columns: {
          age: {
            name: 'age',
            type: 'number',
            count: 10,
            nullCount: 0,
            nullPercentage: 0,
            uniqueCount: 10,
            uniquePercentage: 100,
          },
        },
      };

      const current = {
        ...previous,
        columns: {
          age: {
            ...previous.columns.age,
            type: 'string', // Type changed
          },
        },
      };

      const changes = qualityEngine.detectSchemaChanges(current, previous);

      expect(changes.some((c) => c.type === 'column_type_changed')).toBe(true);
    });
  });
});
