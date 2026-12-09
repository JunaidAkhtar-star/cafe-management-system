import { Response } from 'express';
import { Notification, Reservation, Table } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { ApiError, asyncHandler } from '../utils/apiError';
import { sendEmail, sendSms } from '../services/emailService';
import { getIO } from '../config/socket';

export const createReservation = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const reservationCode = `RES-${Math.floor(10000 + Math.random() * 90000)}`;
  const reservation = await Reservation.create({
    ...req.body,
    reservationCode,
    customerId: req.user?.id,
    status: 'pending',
  });

  await Notification.insertMany([
    {
      recipientRole: 'super_admin',
      title: `New Table Reservation (${reservationCode})`,
      message: `${reservation.customerName} • ${reservation.guests} guests on ${reservation.date} at ${reservation.timeSlot}`,
      type: 'reservation',
      link: '/admin/reservations',
    },
    {
      recipientRole: 'manager',
      title: `New Table Reservation (${reservationCode})`,
      message: `${reservation.customerName} • ${reservation.guests} guests on ${reservation.date} at ${reservation.timeSlot}`,
      type: 'reservation',
      link: '/admin/reservations',
    },
    {
      recipientRole: 'waiter',
      title: `New Table Reservation (${reservationCode})`,
      message: `${reservation.customerName} • ${reservation.guests} guests on ${reservation.date} at ${reservation.timeSlot}`,
      type: 'reservation',
      link: '/pos?tab=reservations',
    },
  ]);

  getIO()
    ?.to('role:super_admin')
    .to('role:manager')
    .to('role:waiter')
    .to('pos')
    .emit('reservation:new', reservation);

  await sendEmail({
    to: reservation.customerEmail,
    subject: `Reservation Request Received — ${reservationCode} | Mootku Cafe & Resto`,
    html: `<h2>We received your table request!</h2><p>Hi ${reservation.customerName}, your reservation (${reservationCode}) for <strong>${reservation.guests} guests</strong> on <strong>${reservation.date} at ${reservation.timeSlot}</strong> is currently pending confirmation.</p>`,
  });

  if (reservation.customerPhone) {
    void sendSms({
      to: reservation.customerPhone,
      body: `Mootku Cafe: Hi ${reservation.customerName}, we received your table request (${reservationCode}) for ${reservation.guests} guests on ${reservation.date} at ${reservation.timeSlot}.`,
    });
  }

  res.status(201).json({ success: true, reservation });
});

export const listReservations = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { date, status } = req.query;
  const filter: Record<string, unknown> = {};

  if (req.user?.role === 'customer') {
    filter.customerId = req.user.id;
  }
  if (date) filter.date = date;
  if (status && status !== 'all') filter.status = status;

  const reservations = await Reservation.find(filter)
    .populate('tableId', 'tableNumber zone capacity')
    .sort({ date: 1, timeSlot: 1 });

  res.json({ success: true, reservations });
});

export const updateReservation = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { status, tableId, date, timeSlot, sendConfirmation } = req.body;
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, 'Reservation not found.');

  if (status) reservation.status = status;
  if (date) reservation.date = date;
  if (timeSlot) reservation.timeSlot = timeSlot;

  if (tableId) {
    const table = await Table.findById(tableId);
    if (table) {
      reservation.tableId = table._id;
      reservation.tableNumber = table.tableNumber;
      if (status === 'confirmed') {
        table.status = 'reserved';
        await table.save();
      } else if (status === 'seated') {
        table.status = 'occupied';
        await table.save();
      }
    }
  }

  if (status === 'confirmed' || sendConfirmation) {
    reservation.confirmationSent = true;
    await sendEmail({
      to: reservation.customerEmail,
      subject: `Table Confirmed — ${reservation.reservationCode} | Mootku Cafe & Resto`,
      html: `<h2>Your table is confirmed!</h2><p>Hi ${reservation.customerName}, we look forward to hosting you on <strong>${reservation.date} at ${reservation.timeSlot}</strong>${
        reservation.tableNumber ? ` at <strong>Table ${reservation.tableNumber}</strong>` : ''
      }.</p>`,
    });

    if (reservation.customerPhone) {
      void sendSms({
        to: reservation.customerPhone,
        body: `Mootku Cafe: Your table reservation (${reservation.reservationCode}) is CONFIRMED for ${reservation.date} at ${reservation.timeSlot}${
          reservation.tableNumber ? ` (Table ${reservation.tableNumber})` : ''
        }.`,
      });
    }
  }

  await reservation.save();
  getIO()?.emit('reservation:updated', reservation);

  res.json({ success: true, reservation });
});
