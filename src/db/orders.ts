import { db } from './index.ts';
import { customerOrders } from './schema.ts';

export async function insertCustomerOrder(data: {
  orderNumber: string;
  customerPhone?: string | null;
  customerName?: string | null;
  totalAmount?: number | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
}) {
  try {
    const result = await db.insert(customerOrders)
      .values({
        orderNumber: data.orderNumber,
        customerPhone: data.customerPhone || null,
        customerName: data.customerName || null,
        totalAmount: data.totalAmount || 0,
        paymentMethod: data.paymentMethod || 'gpay',
        paymentStatus: data.paymentStatus || 'completed',
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database insertCustomerOrder failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}

export async function getCustomerOrdersFromDb() {
  try {
    return await db.select().from(customerOrders);
  } catch (error) {
    console.error("Database getCustomerOrdersFromDb failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
