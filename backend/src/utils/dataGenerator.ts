import logger from '@/monitoring/logger';

/**
 * Data Generator - Create realistic sample data for testing and demos
 */

export class DataGenerator {
  private static firstNames = [
    'John', 'Jane', 'Bob', 'Alice', 'Charlie', 'Diana', 'Eve', 'Frank',
    'Grace', 'Henry', 'Isabella', 'Jack', 'Katerina', 'Leo', 'Mia', 'Noah',
  ];

  private static lastNames = [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller',
    'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez',
  ];

  private static domains = [
    'example.com', 'test.com', 'demo.com', 'sample.org',
    'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com',
  ];

  private static productNames = [
    'Laptop', 'Mouse', 'Keyboard', 'Monitor', 'USB Cable',
    'Headphones', 'Webcam', 'Printer', 'Router', 'External SSD',
  ];

  private static countryCodes = ['US', 'UK', 'CA', 'AU', 'DE', 'FR', 'JP', 'CN', 'IN', 'BR'];
  private static currencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'INR'];

  /**
   * Generate customer data
   */
  static generateCustomers(count: number = 100): Record<string, any>[] {
    const customers = [];

    for (let i = 1; i <= count; i++) {
      const firstName = this.randomElement(this.firstNames);
      const lastName = this.randomElement(this.lastNames);
      const domain = this.randomElement(this.domains);

      customers.push({
        id: i,
        name: `${firstName} ${lastName}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domain}`,
        phone: `+${this.randomInt(1, 99)} ${this.randomInt(100, 999)} ${this.randomInt(100000, 999999)}`,
        country: this.randomElement(this.countryCodes),
        customer_lifetime_value: this.randomInt(100, 50000),
        signup_date: this.randomDate(new Date(2020, 0, 1), new Date(2024, 0, 1)),
        last_purchase_date: this.randomDate(new Date(2023, 0, 1), new Date()),
        is_active: Math.random() > 0.2,
        tier: this.randomElement(['bronze', 'silver', 'gold', 'platinum']),
      });
    }

    return customers;
  }

  /**
   * Generate order data
   */
  static generateOrders(count: number = 1000, customerIds: number[]): Record<string, any>[] {
    const orders = [];

    for (let i = 1; i <= count; i++) {
      const customerId = this.randomElement(customerIds);
      const orderDate = this.randomDate(new Date(2023, 0, 1), new Date());

      orders.push({
        id: i,
        customer_id: customerId,
        order_date: orderDate,
        ship_date: new Date(orderDate.getTime() + this.randomInt(1, 10) * 24 * 60 * 60 * 1000),
        total_amount: Number((Math.random() * 5000).toFixed(2)),
        tax: Number((Math.random() * 500).toFixed(2)),
        shipping_cost: Number((this.randomInt(5, 100)).toFixed(2)),
        status: this.randomElement(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
        payment_method: this.randomElement(['credit_card', 'debit_card', 'paypal', 'bank_transfer']),
        currency: this.randomElement(this.currencies),
      });
    }

    return orders;
  }

  /**
   * Generate product data
   */
  static generateProducts(count: number = 50): Record<string, any>[] {
    const products = [];

    for (let i = 1; i <= count; i++) {
      const name = this.randomElement(this.productNames);

      products.push({
        id: i,
        name: `${name} ${String.fromCharCode(65 + (i % 26))}`,
        category: this.randomElement(['Electronics', 'Accessories', 'Storage', 'Networking']),
        price: Number((Math.random() * 2000 + 10).toFixed(2)),
        cost: Number((Math.random() * 1000 + 5).toFixed(2)),
        stock_quantity: this.randomInt(0, 500),
        reorder_level: this.randomInt(10, 100),
        supplier: `Supplier ${String.fromCharCode(65 + (i % 10))}`,
        is_active: Math.random() > 0.1,
        last_restock_date: this.randomDate(new Date(2024, 0, 1), new Date()),
        rating: Number((Math.random() * 2 + 3).toFixed(1)),
      });
    }

    return products;
  }

  /**
   * Generate with anomalies (for testing anomaly detection)
   */
  static generateWithAnomalies(
    count: number = 100,
    anomalyRate: number = 0.05,
  ): Record<string, any>[] {
    const data = [];

    for (let i = 1; i <= count; i++) {
      const isAnomaly = Math.random() < anomalyRate;

      data.push({
        id: i,
        value: isAnomaly ? this.randomInt(-10000, 100000) : this.randomInt(10, 1000),
        name: `Record ${i}`,
        status: isAnomaly ? null : this.randomElement(['active', 'inactive']),
        created_at: this.randomDate(new Date(2024, 0, 1), new Date()),
        score: isAnomaly ? 0 : Number((Math.random() * 100).toFixed(2)),
      });
    }

    return data;
  }

  /**
   * Generate time series data
   */
  static generateTimeSeries(
    count: number = 100,
    startDate: Date = new Date(),
  ): Record<string, any>[] {
    const data = [];
    const baseValue = 50;

    for (let i = 0; i < count; i++) {
      const date = new Date(startDate);
      date.setHours(date.getHours() + i);

      // Add some trend and noise
      const trend = i * 0.1;
      const noise = (Math.random() - 0.5) * 10;
      const seasonality = Math.sin((i / 24) * Math.PI * 2) * 5;

      data.push({
        timestamp: date,
        value: Math.max(0, baseValue + trend + noise + seasonality),
        metric_type: 'quality_score',
        metadata: {
          region: this.randomElement(['US', 'EU', 'APAC']),
          source: this.randomElement(['api', 'database', 'stream']),
        },
      });
    }

    return data;
  }

  /**
   * Generate data with null values
   */
  static generateWithNulls(
    count: number = 100,
    nullRate: number = 0.1,
  ): Record<string, any>[] {
    const data = [];

    for (let i = 1; i <= count; i++) {
      const record: Record<string, any> = {
        id: i,
        email: Math.random() > nullRate ? `user${i}@example.com` : null,
        phone: Math.random() > nullRate ? `+1${this.randomInt(100000000, 999999999)}` : null,
        address: Math.random() > nullRate ? `${this.randomInt(1, 999)} Main St` : null,
        city: Math.random() > nullRate ? this.randomElement(['New York', 'Los Angeles', 'Chicago']) : null,
        country: Math.random() > nullRate ? this.randomElement(this.countryCodes) : null,
      };

      data.push(record);
    }

    return data;
  }

  /**
   * Generate schema-varied data (for schema drift testing)
   */
  static generateWithSchemaVariation(
    count: number = 50,
    baseSchema: Record<string, any>,
    _variations: number = 3,
  ): Record<string, any>[] {
    const data = [];

    for (let i = 0; i < count; i++) {
      const record = { ...baseSchema };

      // Add new columns midway
      if (i > count * 0.5) {
        record.new_column = `New Value ${i}`;
      }

      // Remove columns midway
      if (i > count * 0.7) {
        delete record.optional_field;
      }

      data.push(record);
    }

    return data;
  }

  /**
   * Get comprehensive sample dataset
   */
  static getSampleDataset(): {
    customers: Record<string, any>[];
    orders: Record<string, any>[];
    products: Record<string, any>[];
  } {
    const customers = this.generateCustomers(50);
    const customerIds = customers.map((c) => c.id);
    const orders = this.generateOrders(200, customerIds);
    const products = this.generateProducts(25);

    return { customers, orders, products };
  }

  // Helper methods
  private static randomElement<T>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)];
  }

  private static randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  private static randomDate(start: Date, end: Date): Date {
    return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  }
}

/**
 * CLI tool to generate and export sample data
 */
export async function generateSampleData() {
  logger.info('Generating sample data...');

  try {
    const dataset = DataGenerator.getSampleDataset();

    // Generate additional test datasets
    const anomalousData = DataGenerator.generateWithAnomalies(500, 0.1);
    const timeSeriesData = DataGenerator.generateTimeSeries(168); // 1 week
    const nullyData = DataGenerator.generateWithNulls(300, 0.15);

    logger.info('Sample data generated successfully', {
      customers: dataset.customers.length,
      orders: dataset.orders.length,
      products: dataset.products.length,
      anomalousRecords: anomalousData.length,
      timeSeriesPoints: timeSeriesData.length,
      nullyRecords: nullyData.length,
    });

    return {
      ...dataset,
      anomalousData,
      timeSeriesData,
      nullyData,
    };
  } catch (error) {
    logger.error('Failed to generate sample data', error);
    throw error;
  }
}

export default DataGenerator;
