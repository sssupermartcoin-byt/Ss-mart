import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Define the 'users' table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  name: text('name'),
  phone: text('phone'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define the 'push_subscribers' table for notification subscribers
export const pushSubscribers = pgTable('push_subscribers', {
  id: serial('id').primaryKey(),
  phone: text('phone'),
  customerName: text('customer_name'),
  source: text('source').default('mandatory_gate'),
  permission: text('permission').default('granted'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define the 'store_notifications' table
export const storeNotifications = pgTable('store_notifications', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').default('offer'),
  targetPhone: text('target_phone'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define the 'customer_orders' table
export const customerOrders = pgTable('customer_orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull(),
  customerPhone: text('customer_phone'),
  customerName: text('customer_name'),
  totalAmount: integer('total_amount').default(0),
  paymentMethod: text('payment_method').default('gpay'),
  paymentStatus: text('payment_status').default('completed'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  orders: many(customerOrders),
}));
