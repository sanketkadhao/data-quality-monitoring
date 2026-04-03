import { Pool } from 'pg';
import { SQLDataSourceConnector, ConnectorFactory } from './base';
import logger from '@/monitoring/logger';

export interface PostgreSQLConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  timeout?: number;
  maxConnections?: number;
}

export class PostgreSQLConnector extends SQLDataSourceConnector {
  private pool: any = null;

  async connect(): Promise<void> {
    try {
      const config = this.config as PostgreSQLConfig;

      this.pool = new Pool({
        host: config.host,
        port: config.port || 5432,
        user: config.username,
        password: config.password,
        database: config.database,
        statement_timeout: config.timeout || 30000,
        max: config.maxConnections || 20,
      });

      // Test the connection
      const client = await this.pool.connect();
      client.release();

      this.connected = true;
      logger.info(`Connected to PostgreSQL: ${this.name}`);
    } catch (error) {
      this.handleError('connect', error);
    }
  }

  async disconnect(): Promise<void> {
    try {
      if (this.pool) {
        await this.pool.end();
        this.pool = null;
      }
      this.connected = false;
      logger.info(`Disconnected from PostgreSQL: ${this.name}`);
    } catch (error) {
      this.handleError('disconnect', error);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (!this.pool) {
        await this.connect();
      }

      const client = await this.pool!.connect();
      const result = await client.query('SELECT 1 as test');
      client.release();

      return result.rowCount === 1;
    } catch (error) {
      logger.error(`Connection test failed for ${this.name}`, error);
      return false;
    }
  }

  async listTables(): Promise<string[]> {
    try {
      const query = `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `;

      const result = await this.executeQuery(query);
      return result.map((row: any) => row.table_name);
    } catch (error) {
      this.handleError('listTables', error);
    }
  }

  async getSchema(table: string): Promise<any> {
    try {
      const query = `
        SELECT
          column_name,
          data_type,
          is_nullable,
          column_default,
          character_maximum_length
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = $1
        ORDER BY ordinal_position
      `;

      const client = await this.pool!.connect();
      const result = await client.query(query, [table]);
      client.release();

      const schema: any = {
        columns: {},
        primaryKeys: [],
        indexes: [],
      };

      // Parse columns
      result.rows.forEach((row: any) => {
        schema.columns[row.column_name] = {
          type: row.data_type,
          nullable: row.is_nullable === 'YES',
          defaultValue: row.column_default,
          maxLength: row.character_maximum_length,
        };
      });

      // Get primary keys
      const pkQuery = `
        SELECT column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_schema = 'public'
        AND tc.table_name = $1
        AND tc.constraint_type = 'PRIMARY KEY'
      `;

      const pkClient = await this.pool!.connect();
      const pkResult = await pkClient.query(pkQuery, [table]);
      pkClient.release();

      schema.primaryKeys = pkResult.rows.map((row: any) => row.column_name);

      return schema;
    } catch (error) {
      this.handleError('getSchema', error);
    }
  }

  async getTableStats(table: string): Promise<any> {
    try {
      const query = `
        SELECT
          (SELECT count(*) FROM ${table}) as record_count,
          pg_size_pretty(pg_total_relation_size('${table}')) as size,
          last_vacuum,
          last_autovacuum,
          n_tup_ins as inserts,
          n_tup_upd as updates,
          n_tup_del as deletes,
          n_live_tup as live_rows,
          n_dead_tup as dead_rows
        FROM pg_stat_user_tables
        WHERE relname = '${table}'
      `;

      const result = await this.executeQuery(query);
      return result[0] || {};
    } catch (error) {
      this.handleError('getTableStats', error);
    }
  }

  async getRowCount(table: string): Promise<number> {
    try {
      const query = `SELECT COUNT(*) as count FROM ${table}`;
      const result = await this.executeQuery(query);
      return parseInt(result[0]?.count || 0, 10);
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

      return await this.executeQuery(query);
    } catch (error) {
      this.handleError('fetchData', error);
    }
  }

  async executeQuery(query: string): Promise<any[]> {
    try {
      if (!this.pool) {
        await this.connect();
      }

      const client = await this.pool!.connect();
      try {
        const result = await client.query(query);
        return result.rows;
      } finally {
        client.release();
      }
    } catch (error) {
      this.handleError('executeQuery', error);
    }
  }

  protected buildSchemaQuery(table: string): string {
    return `
      SELECT
        column_name,
        data_type,
        is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = '${table}'
    `;
  }

  protected parseSchemaResult(result: any[]): any {
    const schema: any = {};

    result.forEach((row) => {
      schema[row.column_name] = {
        type: row.data_type,
        nullable: row.is_nullable === 'YES',
      };
    });

    return schema;
  }
}

// Register the PostgreSQL connector
ConnectorFactory.register('postgres', PostgreSQLConnector);
ConnectorFactory.register('postgresql', PostgreSQLConnector);
