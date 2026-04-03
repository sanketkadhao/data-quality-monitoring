// MongoDB Demo Database Initialization
// Sample data for testing MongoDB connector

db = db.getSiblingDB('demo_db');

// Create collections
db.createCollection('users');
db.createCollection('events');
db.createCollection('logs');

// Insert sample users
db.users.insertMany([
  {
    _id: ObjectId(),
    username: 'john_doe',
    email: 'john@example.com',
    age: 28,
    country: 'US',
    created_at: new Date('2023-03-15'),
    last_login: new Date('2024-03-29'),
    is_active: true
  },
  {
    _id: ObjectId(),
    username: 'jane_smith',
    email: 'jane@example.com',
    age: 35,
    country: 'UK',
    created_at: new Date('2023-06-20'),
    last_login: new Date('2024-03-28'),
    is_active: true
  },
  {
    _id: ObjectId(),
    username: 'bob_wilson',
    email: 'bob@example.com',
    age: 42,
    country: 'CA',
    created_at: new Date('2023-01-10'),
    last_login: new Date('2024-03-25'),
    is_active: false
  }
]);

// Insert sample events
db.events.insertMany([
  {
    _id: ObjectId(),
    user_id: db.users.findOne({ username: 'john_doe' })._id,
    event_type: 'login',
    timestamp: new Date('2024-03-29T10:30:00'),
    metadata: { ip: '192.168.1.1', browser: 'Chrome' }
  },
  {
    _id: ObjectId(),
    user_id: db.users.findOne({ username: 'jane_smith' })._id,
    event_type: 'purchase',
    timestamp: new Date('2024-03-28T14:15:00'),
    metadata: { amount: 99.99, product: 'Laptop' }
  },
  {
    _id: ObjectId(),
    user_id: db.users.findOne({ username: 'bob_wilson' })._id,
    event_type: 'login',
    timestamp: new Date('2024-03-25T09:00:00'),
    metadata: { ip: '192.168.1.100', browser: 'Firefox' }
  }
]);

// Insert sample logs
db.logs.insertMany([
  {
    _id: ObjectId(),
    level: 'INFO',
    message: 'Application started',
    timestamp: new Date('2024-03-29T08:00:00'),
    service: 'api'
  },
  {
    _id: ObjectId(),
    level: 'WARNING',
    message: 'High memory usage detected',
    timestamp: new Date('2024-03-29T10:15:00'),
    service: 'worker'
  },
  {
    _id: ObjectId(),
    level: 'ERROR',
    message: 'Database connection failed',
    timestamp: new Date('2024-03-29T10:45:00'),
    service: 'api'
  }
]);

// Create indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ username: 1 });
db.events.createIndex({ user_id: 1 });
db.events.createIndex({ timestamp: -1 });
db.logs.createIndex({ timestamp: -1 });
db.logs.createIndex({ level: 1 });

print('MongoDB demo database initialized successfully!');
