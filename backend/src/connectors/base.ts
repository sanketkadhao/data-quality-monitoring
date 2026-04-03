import logger from '@/monitoring/logger';

/**
 * Base class for all data source connectors
 */
export abstract class DataSourceConnector {
  protected name: string;
  protected config: any;
  protected connected: boolean = false;

  constructor(name: string, config: any) {
    this.name = name;
    this.config = config;
  }

  /**
   * Connect to the data source
   */
  abstract connect(): Promise<void>;

  /**
   * Disconnect from the data source
   */
  abstract disconnect(): Promise<void>;

  /**
   * Test the connection to the data source
   */
  abstract testConnection(): Promise<boolean>;

  /**
   * Get the schema of a table/collection
   */
  abstract getSchema(table: string): Promise<any>;

  /**
   * Get list of tables/collections
   */
  abstract listTables(): Promise<string[]>;

  /**
   * Get table statistics
   */
  abstract getTableStats(table: string): Promise<any>;

  /**
   * Fetch data from a table/collection
   */
  abstract fetchData(table: string, options?: any): Promise<any[]>;

  /**
   * Execute a query (for SQL-based sources)
   */
  abstract executeQuery?(query: string): Promise<any[]>;

  /**
   * Get row count for a table
   */
  abstract getRowCount(table: string): Promise<number>;

  /**
   * Check if connector is connected
   */
  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Get connector name
   */
  getName(): string {
    return this.name;
  }

  /**
   * Generic error handler
   */
  protected handleError(operation: string, error: any): never {
    const message = `${this.name} - ${operation} failed: ${error.message}`;
    logger.error(message, { error });
    throw new Error(message);
  }
}

/**
 * SQL-based data source connector (base for SQL databases)
 */
export abstract class SQLDataSourceConnector extends DataSourceConnector {
  protected client: any;

  async getSchema(table: string): Promise<any> {
    try {
      const query = this.buildSchemaQuery(table);
      const result = await this.executeQuery!(query);
      return this.parseSchemaResult(result);
    } catch (error) {
      this.handleError('getSchema', error);
    }
  }

  /**
   * Override this in subclasses
   */
  protected abstract buildSchemaQuery(table: string): string;

  /**
   * Override this in subclasses
   */
  protected abstract parseSchemaResult(result: any[]): any;
}

/**
 * NoSQL-based data source connector (base for MongoDB, etc.)
 */
export abstract class NoSQLDataSourceConnector extends DataSourceConnector {
  protected client: any;

  async getSchema(collection: string): Promise<any> {
    try {
      // Sample documents to infer schema
      const samples = await this.fetchData(collection, { limit: 100 });
      return this.inferSchemaFromSamples(samples);
    } catch (error) {
      this.handleError('getSchema', error);
    }
  }

  /**
   * Infer schema from sample documents
   */
  protected inferSchemaFromSamples(samples: any[]): any {
    if (samples.length === 0) return {};

    const schema: any = {};
    const allKeys = new Set<string>();

    // Collect all keys from samples
    samples.forEach((doc) => {
      Object.keys(doc).forEach((key) => {
        allKeys.add(key);
      });
    });

    // Infer types for each key
    allKeys.forEach((key) => {
      const types = new Set<string>();
      let nullCount = 0;

      samples.forEach((doc) => {
        const value = doc[key];
        if (value === null || value === undefined) {
          nullCount++;
        } else {
          types.add(typeof value);
        }
      });

      schema[key] = {
        types: Array.from(types),
        nullability: nullCount > 0,
        nullCount,
        percentage: ((nullCount / samples.length) * 100).toFixed(2),
      };
    });

    return schema;
  }
}

/**
 * Factory for creating connectors
 */
export class ConnectorFactory {
  private static connectors: Map<string, any> = new Map();

  static register(type: string, connectorClass: any) {
    this.connectors.set(type.toLowerCase(), connectorClass);
  }

  static create(type: string, name: string, config: any): DataSourceConnector {
    const ConnectorClass = this.connectors.get(type.toLowerCase());

    if (!ConnectorClass) {
      throw new Error(`Unknown connector type: ${type}`);
    }

    return new ConnectorClass(name, config);
  }

  static getRegisteredTypes(): string[] {
    return Array.from(this.connectors.keys());
  }
}
