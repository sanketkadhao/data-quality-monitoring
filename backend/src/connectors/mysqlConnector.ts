import { createConnection, Connection } from 'mysql2/promise';
import { SQLDataSourceConnector, ConnectorFactory } from './base';
import logger from '@/monitoring/logger';

export interface MySQLConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  timeout?: number;
}

export class MySQLConnector extends SQLDataSourceConnector {
  private connection: Connection | null = null;

  async connect(): Promise<void> {
    try {
      const config = this.config as MySQLConfig;

      this.connection = await createConnection({
        host: config.host,
        port: config.port || 3306,
        user: config.user,
        password: config.password,
        database: config.database,
        connectionLimit: 5,
        waitForConnections: true,
        enableKeepAlive: true,
      });

      this.connected = true;
      logger.info(`Connected to MySQL: ${this.name}`);
    } catch (error) {
      this.handleError('connect', error);
    }
  }

  async disconnect(): Promise<void> {
    try {
      if (this.connection) {
        await this.connection.end();
        this.connection = null;
      }
      this.connected = false;
      logger.info(`Disconnected from MySQL: ${this.name}`);
    } catch (error) {
      this.handleError('disconnect', error);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (!this.connection) {
        await this.connect();
      }

      await this.connection!.query('SELECT 1 as test');
      return true;
    } catch (error) {
      logger.error(`Connection test failed for ${this.name}`, error);
      return false;
    }
  }

  async listTables(): Promise<string[]> {
    try {
      const config = this.config as MySQLConfig;
      const query = `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = ?
        ORDER BY table_name
      `;

      const [rows] = await this.connection!.query(query, [config.database]);
      return (rows as any[]).map((row: any) => row.TABLE_NAME);
    } catch (error) {
      this.handleError('listTables', error);
    }
  }

  async getSchema(table: string): Promise<any> {
    try {
      const config = this.config as MySQLConfig;
      const query = `
        SELECT
          column_name,
          data_type,
          is_nullable,
          column_default,
          column_key
        FROM information_schema.columns
        WHERE table_schema = ?
        AND table_name = ?
        ORDER BY ordinal_position
      `;

      const [rows] = await this.connection!.query(query, [config.database, table]);

      const schema: any = {
        columns: {},
        primaryKeys: [],
      };

      (rows as any[]).forEach((row) => {
        schema.columns[row.COLUMN_NAME] = {
          type: row.DATA_TYPE,
          nullable: row.IS_NULLABLE === 'YES',
          defaultValue: row.COLUMN_DEFAULT,
        };

        if (row.COLUMN_KEY === 'PRI') {
          schema.primaryKeys.push(row.COLUMN_NAME);
        }
      });

      return schema;
    } catch (error) {
      this.handleError('getSchema', error);
    }
  }

  async getTableStats(table: string): Promise<any> {
    try {
      return {
        recordCount: await this.getRowCount(table),
      };
    } catch (error) {
      this.handleError('getTableStats', error);
    }
  }

  async getRowCount(table: string): Promise<number> {
    try {
      const query = `SELECT COUNT(*) as count FROM ${table}`;
      const [result] = await this.connection!.query(query);
      return (result as any)[0]?.count || 0;
    } catch (error) {
      this.handleError('getRowCount', error);
    }
  }

  async fetchData(table: string, options?: any): Promise<any[]> {
    try {
      let query = `SELECT * FROM ${table}`;

      if (options?.limit) {
        query += ` LIMIT ${options.limit}`;
      }
      if (options?.offset) {
        query += ` OFFSET ${options.offset}`;
      }

      const [rows] = await this.connection!.query(query);
      return rows as any[];
    } catch (error) {
      this.handleError('fetchData', error);
    }
  }

  async executeQuery(query: string): Promise<any[]> {
    try {
      const [rows] = await this.connection!.query(query);
      return rows as any[];
    } catch (error) {
      this.handleError('executeQuery', error);
    }
  }

  protected buildSchemaQuery(table: string): string {
    return `DESCRIBE ${table}`;
  }

  protected parseSchemaResult(result: any[]): any {
    const schema: any = {};
    result.forEach((row) => {
      schema[row.Field] = {
        type: row.Type,
        nullable: row.Null === 'YES',
      };
    });
    return schema;
  }
}

// Register the MySQL connector
ConnectorFactory.register('mysql', MySQLConnector);
ConnectorFactory.register('mysql2', MySQLConnector);
