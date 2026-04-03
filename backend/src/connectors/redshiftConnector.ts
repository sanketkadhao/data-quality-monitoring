import { PostgreSQLConnector } from './postgresConnector';
import { ConnectorFactory } from './base';
import logger from '@/monitoring/logger';

/**
 * AWS Redshift Connector
 * Extends PostgreSQL connector as Redshift is compatible with PostgreSQL protocol
 */
export class RedshiftConnector extends PostgreSQLConnector {
  async connect(): Promise<void> {
    try {
      // Redshift uses IAM authentication, but for now we support standard auth
      logger.info(`Attempting to connect to Redshift: ${this.name}`);

      await super.connect();

      this.connected = true;
      logger.info(`Connected to Redshift: ${this.name}`);
    } catch (error) {
      this.handleError('connect', error);
    }
  }

  async listTables(): Promise<string[]> {
    try {
      // Redshift specific query
      const query = `
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
      `;

      const result = await this.executeQuery(query);
      return result.map((row: any) => row.tablename);
    } catch (error) {
      this.handleError('listTables', error);
    }
  }

  async getSchema(table: string): Promise<any> {
    try {
      // Use Redshift's system catalog
      const query = `
        SELECT
          a.attname as column_name,
          t.typname as data_type,
          a.attnotnull::boolean as nullable
        FROM pg_attribute a
        JOIN pg_type t ON a.atttypid = t.oid
        WHERE a.attrelid = '${table}'::regclass
        AND a.attnum > 0
        ORDER BY a.attnum
      `;

      const result = await this.executeQuery(query);

      const schema: any = {
        columns: {},
      };

      result.forEach((row: any) => {
        schema.columns[row.column_name] = {
          type: row.data_type,
          nullable: !row.nullable,
        };
      });

      return schema;
    } catch (error) {
      // Fall back to parent implementation
      return await super.getSchema(table);
    }
  }
}

// Register the Redshift connector
ConnectorFactory.register('redshift', RedshiftConnector);
ConnectorFactory.register('aws-redshift', RedshiftConnector);
