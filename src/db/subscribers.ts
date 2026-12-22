import { db } from './index.ts';
import { pushSubscribers } from './schema.ts';

export async function insertPushSubscriber(data: {
  phone?: string | null;
  customerName?: string | null;
  source?: string | null;
  permission?: string | null;
}) {
  try {
    const result = await db.insert(pushSubscribers)
      .values({
        phone: data.phone || null,
        customerName: data.customerName || null,
        source: data.source || 'mandatory_gate',
        permission: data.permission || 'granted',
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database insertPushSubscriber failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}

export async function getPushSubscribersFromDb() {
  try {
    return await db.select().from(pushSubscribers);
  } catch (error) {
    console.error("Database getPushSubscribersFromDb failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
