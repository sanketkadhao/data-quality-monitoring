import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Real-Time Data Quality Monitoring API',
      description: 'Advanced data quality monitoring system with anomaly detection, schema validation, and real-time alerting',
      version: '1.0.0',
      contact: {
        name: 'Data Quality Team',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    components: {
      schemas: {
        DataSource: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            type: { type: 'string', enum: ['postgres', 'mysql', 'mongodb', 'bigquery', 'snowflake', 'redshift'] },
            credentials: { type: 'object' },
            active: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Dataset: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            dataSourceId: { type: 'string' },
            schema: { type: 'object' },
            recordCount: { type: 'number' },
            active: { type: 'boolean' },
          },
        },
        QualityRule: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            type: {
              type: 'string',
              enum: ['schema_validation', 'completeness', 'uniqueness', 'range', 'custom_sql', 'custom_js', 'statistical'],
            },
            ruleConfig: { type: 'object' },
            severity: { type: 'string', enum: ['info', 'warning', 'error', 'critical'] },
            failureThreshold: { type: 'number' },
            enabled: { type: 'boolean' },
          },
        },
        RuleResult: {
          type: 'object',
          properties: {
            ruleId: { type: 'string' },
            ruleName: { type: 'string' },
            status: { type: 'string', enum: ['passed', 'failed', 'error'] },
            recordsChecked: { type: 'number' },
            recordsPassed: { type: 'number' },
            recordsFailed: { type: 'number' },
            failurePercentage: { type: 'number' },
            executionTimeMs: { type: 'number' },
          },
        },
        Alert: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            condition: { type: 'string' },
            enabled: { type: 'boolean' },
            notificationChannels: {
              type: 'array',
              items: { type: 'string' },
            },
            targets: { type: 'object' },
          },
        },
        HealthStatus: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
            uptime: { type: 'number' },
            checks: {
              type: 'object',
              properties: {
                database: { type: 'string' },
                redis: { type: 'string' },
                api: { type: 'string' },
              },
            },
          },
        },
      },
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token for API authentication',
        },
      },
    },
  },
  apis: [
    './src/api/routes/health.ts',
    './src/api/routes/dataSources.ts',
    './src/api/routes/datasets.ts',
    './src/api/routes/rules.ts',
    './src/api/routes/alerts.ts',
    './src/api/routes/metrics.ts',
  ],
};

const specs = swaggerJsdoc(options);

export function setupSwagger(app: Express) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, { swaggerOptions: { deepLinking: true } }));
  return specs;
}

export default specs;
