import { connectDB, disconnectDB } from '../config/db';
import {
  MenuItem,
  Notification,
  Order,
  OrderItem,
  Payment,
  Reservation,
  Table,
} from '../models';

async function resetOrdersAndReservations() {
  await connectDB();

  const [
    ordersRes,
    orderItemsRes,
    paymentsRes,
    reservationsRes,
    notificationsRes,
    tablesRes,
    menuRes,
  ] = await Promise.all([
    Order.deleteMany({}),
    OrderItem.deleteMany({}),
    Payment.deleteMany({}),
    Reservation.deleteMany({}),
    Notification.deleteMany({ type: { $in: ['order', 'reservation'] } }),
    Table.updateMany({}, { $set: { status: 'available' }, $unset: { currentOrderId: 1 } }),
    MenuItem.updateMany({}, { $set: { orderCount: 0 } }),
  ]);

  console.log('Cleared & reset for fresh orders:');
  console.log(`- Orders deleted: ${ordersRes.deletedCount}`);
  console.log(`- OrderItems deleted: ${orderItemsRes.deletedCount}`);
  console.log(`- Payments deleted: ${paymentsRes.deletedCount}`);
  console.log(`- Reservations deleted: ${reservationsRes.deletedCount}`);
  console.log(`- Order/Reservation Notifications deleted: ${notificationsRes.deletedCount}`);
  console.log(`- Tables reset to available: ${tablesRes.modifiedCount} (matched ${tablesRes.matchedCount})`);
  console.log(`- MenuItems orderCount reset: ${menuRes.modifiedCount}`);

  await disconnectDB();
  process.exit(0);
}

resetOrdersAndReservations().catch((err) => {
  console.error('Reset failed:', err);
  process.exit(1);
});
