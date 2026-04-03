import { MongoClient, Db } from 'mongodb';
import { NoSQLDataSourceConnector, ConnectorFactory } from './base';
import logger from '@/monitoring/logger';

export interface MongoDBConfig {
  uri: string;
  database: string;
  username?: string;
  password?: string;
  authSource?: string;
  timeout?: number;
}

export class MongoDBConnector extends NoSQLDataSourceConnector {
  private mongoClient: MongoClient | null = null;
  private db: Db | null = null;

  async connect(): Promise<void> {
    try {
      const config = this.config as MongoDBConfig;

      let uri = config.uri;

      // Handle timeout
      const timeout = config.timeout || 30000;
      uri += (uri.includes('?') ? '&' : '?') + `serverSelectionTimeoutMS=${timeout}`;

      this.mongoClient = new MongoClient(uri);
      await this.mongoClient.connect();

      this.db = this.mongoClient.db(config.database);

      // Verify connection
      await this.db.admin().ping();

      this.connected = true;
      logger.info(`Connected to MongoDB: ${this.name}`);
    } catch (error) {
      this.handleError('connect', error);
    }
  }

  async disconnect(): Promise<void> {
    try {
      if (this.mongoClient) {
        await this.mongoClient.close();
        this.mongoClient = null;
        this.db = null;
      }
      this.connected = false;
      logger.info(`Disconnected from MongoDB: ${this.name}`);
    } catch (error) {
      this.handleError('disconnect', error);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (!this.db) {
        await this.connect();
      }

      await this.db!.admin().ping();
      return true;
    } catch (error) {
      logger.error(`Connection test failed for ${this.name}`, error);
      return false;
    }
  }

  async listTables(): Promise<string[]> {
    try {
      if (!this.db) {
        await this.connect();
      }

      const collections = await this.db!.listCollections().toArray();
      return collections.map((col) => col.name);
    } catch (error) {
      this.handleError('listTables', error);
    }
  }

  async getSchema(collection: string): Promise<any> {
    try {
      if (!this.db) {
        await this.connect();
      }

      // Get sample documents
      const col = this.db!.collection(collection);
      const samples = await col.find().limit(100).toArray();

      return this.inferSchemaFromSamples(samples);
    } catch (error) {
      this.handleError('getSchema', error);
    }
  }

  async getTableStats(collection: string): Promise<any> {
    try {
      if (!this.db) {
        await this.connect();
      }

      const col = this.db!.collection(collection);
      const count = await col.countDocuments();
      const stats = await this.db!.command({ collStats: collection });

      return {
        documentCount: count,
        storageSize: stats.size,
        avgDocumentSize: stats.avgObjSize,
        indexCount: Object.keys(stats.indexSizes || {}).length,
      };
    } catch (error) {
      this.handleError('getTableStats', error);
    }
  }

  async getRowCount(collection: string): Promise<number> {
    try {
      if (!this.db) {
        await this.connect();
      }

      const col = this.db!.collection(collection);
      return await col.countDocuments();
    } catch (error) {
      this.handleError('getRowCount', error);
    }
  }

  async fetchData(collection: string, options?: any): Promise<any[]> {
    try {
      if (!this.db) {
        await this.connect();
      }

      const col = this.db!.collection(collection);
      let query = col.find();

      if (options?.limit) {
        query = query.limit(options.limit);
      }

      if (options?.offset) {
        query = query.skip(options.offset);
      }

      return await query.toArray();
    } catch (error) {
      this.handleError('fetchData', error);
    }
  }

  async executeQuery(query: string): Promise<any[]> {
    try {
      if (!this.db) {
        await this.connect();
      }

      const parsedQuery = JSON.parse(query) as {
        collection?: string;
        pipeline?: Record<string, unknown>[];
      };

      if (!parsedQuery.collection) {
        throw new Error('MongoDB query must include a collection name');
      }

      const col = this.db!.collection(parsedQuery.collection);
      if (Array.isArray(parsedQuery.pipeline) && parsedQuery.pipeline.length > 0) {
        return await col.aggregate(parsedQuery.pipeline).toArray();
      }

      return await col.find().toArray();
    } catch (error) {
      this.handleError('executeQuery', error);
    }
  }
}

// Register the MongoDB connector
ConnectorFactory.register('mongodb', MongoDBConnector);
ConnectorFactory.register('mongo', MongoDBConnector);
