import { BigQuery } from '@google-cloud/bigquery';
import { SQLDataSourceConnector, ConnectorFactory } from './base';
import logger from '@/monitoring/logger';

export interface BigQueryConfig {
  projectId: string;
  keyFile?: string;
  credentials?: any;
  location?: string;
  dataset?: string;
}

export class BigQueryConnector extends SQLDataSourceConnector {
  private bigquery: BigQuery | null = null;

  async connect(): Promise<void> {
    try {
      const config = this.config as BigQueryConfig;

      const options: any = {
        projectId: config.projectId,
      };

      if (config.keyFile) {
        options.keyFilename = config.keyFile;
      } else if (config.credentials) {
        options.credentials = config.credentials;
      }

      if (config.location) {
        options.location = config.location;
      }

      this.bigquery = new BigQuery(options);

      // Verify connection
      await this.bigquery.getDatasets();

      this.connected = true;
      logger.info(`Connected to BigQuery: ${this.name}`);
    } catch (error) {
      this.handleError('connect', error);
    }
  }

  async disconnect(): Promise<void> {
    try {
      this.bigquery = null;
      this.connected = false;
      logger.info(`Disconnected from BigQuery: ${this.name}`);
    } catch (error) {
      this.handleError('disconnect', error);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (!this.bigquery) {
        await this.connect();
      }

      await this.bigquery!.getDatasets();
      return true;
    } catch (error) {
      logger.error(`Connection test failed for ${this.name}`, error);
      return false;
    }
  }

  async listTables(): Promise<string[]> {
    try {
      if (!this.bigquery) {
        await this.connect();
      }

      const config = this.config as BigQueryConfig;
      if (!config.dataset) {
        return [];
      }

      const dataset = this.bigquery!.dataset(config.dataset);
      const [tables] = await dataset.getTables();

      return tables.map((table) => table.id || '');
    } catch (error) {
      this.handleError('listTables', error);
    }
  }

  async getSchema(table: string): Promise<any> {
    try {
      if (!this.bigquery) {
        await this.connect();
      }

      const config = this.config as BigQueryConfig;
      if (!config.dataset) {
        throw new Error('Dataset not configured');
      }

      const dataset = this.bigquery!.dataset(config.dataset);
      const tableRef = dataset.table(table);
      const [metadata] = await tableRef.getMetadata();

      const schema: any = {
        columns: {},
        fields: metadata.schema?.fields || [],
      };

      if (metadata.schema?.fields) {
        metadata.schema.fields.forEach((field: any) => {
          schema.columns[field.name] = {
            type: field.type,
            mode: field.mode || 'NULLABLE',
            description: field.description,
          };
        });
      }

      return schema;
    } catch (error) {
      this.handleError('getSchema', error);
    }
  }

  async getTableStats(table: string): Promise<any> {
    try {
      if (!this.bigquery) {
        await this.connect();
      }

      const config = this.config as BigQueryConfig;
      if (!config.dataset) {
        throw new Error('Dataset not configured');
      }

      const dataset = this.bigquery!.dataset(config.dataset);
      const tableRef = dataset.table(table);
      const [metadata] = await tableRef.getMetadata();

      return {
        recordCount: metadata.numRows,
        sizeBytes: metadata.numBytes,
        location: metadata.location,
        createdTime: new Date(parseInt(metadata.creationTime)),
        modifiedTime: new Date(parseInt(metadata.lastModifiedTime)),
      };
    } catch (error) {
      this.handleError('getTableStats', error);
    }
  }

  async getRowCount(table: string): Promise<number> {
    try {
      const stats = await this.getTableStats(table);
      return parseInt(stats.recordCount || 0, 10);
    } catch (error) {
      this.handleError('getRowCount', error);
    }
  }

  async fetchData(table: string, options?: any): Promise<any[]> {
    try {
      if (!this.bigquery) {
        await this.connect();
      }

      const config = this.config as BigQueryConfig;
      if (!config.dataset) {
        throw new Error('Dataset not configured');
      }

      let query = `SELECT * FROM \`${config.projectId}.${config.dataset}.${table}\``;

      if (options?.limit) {
        query += ` LIMIT ${options.limit}`;
      } else {
        query += ' LIMIT 1000'; // Default limit for safety
      }

      const [rows] = await this.bigquery!.query({ query });
      return rows;
    } catch (error) {
      this.handleError('fetchData', error);
    }
  }

  async executeQuery(query: string): Promise<any[]> {
    try {
      if (!this.bigquery) {
        await this.connect();
      }

      const [rows] = await this.bigquery!.query({ query });
      return rows;
    } catch (error) {
      this.handleError('executeQuery', error);
    }
  }

  protected buildSchemaQuery(table: string): string {
    const config = this.config as BigQueryConfig;
    return `SELECT * FROM \`${config.projectId}.${config.dataset}.${table}\` LIMIT 1`;
  }

  protected parseSchemaResult(result: any[]): any {
    if (result.length === 0) return {};

    const sample = result[0];
    const schema: any = {};

    Object.entries(sample).forEach(([key, value]) => {
      let type: string = typeof value;
      if (value === null) {
        type = 'null';
      } else if (Array.isArray(value)) {
        type = 'array';
      } else if (value instanceof Date) {
        type = 'timestamp';
      }

      schema[key] = { type };
    });

    return schema;
  }
}

// Register the BigQuery connector
ConnectorFactory.register('bigquery', BigQueryConnector);
ConnectorFactory.register('google-bigquery', BigQueryConnector);
