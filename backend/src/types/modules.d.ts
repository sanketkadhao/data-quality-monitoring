declare module 'swagger-jsdoc' {
  const swaggerJsdoc: (options: unknown) => unknown;
  export default swaggerJsdoc;
}

declare module 'swagger-ui-express' {
  import { RequestHandler } from 'express';

  const swaggerUi: {
    serve: RequestHandler[];
    setup: (spec: unknown, options?: unknown) => RequestHandler;
  };

  export default swaggerUi;
}

declare module 'pg' {
  export class Pool {
    constructor(config?: any);
    connect(): Promise<any>;
    end(): Promise<void>;
  }

  export type PoolClient = any;
}
