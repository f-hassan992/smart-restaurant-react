// Table reservations AND special events from the backend, shown as one list.
// A booking with no special event -> /api/reservations (a table is assigned).
// A birthday, anniversary, corporate gathering... -> /api/events.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const ReservationsContext = createContext(null);

// The form says "Corporate gathering", the API expects "Corporate".
const toApiEventType = (eventType) =>
  eventType === 'Corporate gathering' ? 'Corporate' : eventType;

// Both kinds get the same shape, so ReservationCard can show either one.
function formatReservation(reservation) {
  return {
    ...reservation,
    kind: 'reservation',
    key: `reservation-${reservation.id}`,
    eventType: 'None',
    requests: '',
  };
}

function formatEvent(event) {
  return {
    ...event,
    kind: 'event',
    key: `event-${event.id}`,
    eventType: event.eventType === 'Corporate' ? 'Corporate gathering' : event.eventType,
    requests: event.requirements,
  };
}

// Newest date and time first.
const byDateDesc = (a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);

export function ReservationsProvider({ children }) {
  const { user } = useAuth();
  const [savedReservations, setReservations] = useState([]);
  // After logout there is no user, so the list is shown as empty.
  const reservations = user ? savedReservations : [];
  const [error, setError] = useState('');

  const loadReservations = useCallback(() => {
    if (!user) return Promise.resolve();

    // Admin sees everything; a customer sees only their own bookings.
    const suffix = user.role === 'admin' ? '' : '/my';

    return Promise.all([
      apiRequest(`/reservations${suffix}`),
      apiRequest(`/events${suffix}`),
    ])
      .then(([reservationData, eventData]) => {
        setReservations(
          [
            ...reservationData.reservations.map(formatReservation),
            ...eventData.events.map(formatEvent),
          ].sort(byDateDesc)
        );
        setError('');
      })
      .catch((err) => setError(err.message));
  }, [user]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  // Creates a reservation or an event and returns it for the confirmation.
  const addReservation = async (details) => {
    let booking;

    if (details.eventType === 'None') {
      const data = await apiRequest('/reservations', {
        method: 'POST',
        body: {
          date: details.date,
          time: details.time,
          guests: details.guests,
          type: 'Regular',
        },
      });
      booking = formatReservation(data.reservation);
    } else {
      const data = await apiRequest('/events', {
        method: 'POST',
        body: {
          eventType: toApiEventType(details.eventType),
          date: details.date,
          time: details.time,
          guests: details.guests,
          requirements: details.requests,
        },
      });
      booking = formatEvent(data.event);
    }

    setReservations((current) => [booking, ...current]);
    return booking;
  };

  const replaceBooking = (booking) => {
    setReservations((current) =>
      current.map((existing) => (existing.key === booking.key ? booking : existing))
    );
  };

  const format = (booking, data) =>
    booking.kind === 'event' ? formatEvent(data.event) : formatReservation(data.reservation);

  // Admin: PUT /api/reservations/:id/status or /api/events/:id/status
  const updateReservationStatus = async (booking, status) => {
    const data = await apiRequest(`/${booking.kind}s/${booking.id}/status`, {
      method: 'PUT',
      body: { status },
    });
    replaceBooking(format(booking, data));
  };

  // Customer: DELETE /api/reservations/:id or /api/events/:id (status becomes Cancelled)
  const cancelReservation = async (booking) => {
    const data = await apiRequest(`/${booking.kind}s/${booking.id}`, { method: 'DELETE' });
    replaceBooking(format(booking, data));
  };

  return (
    <ReservationsContext.Provider
      value={{
        reservations,
        error,
        loadReservations,
        addReservation,
        updateReservationStatus,
        cancelReservation,
      }}
    >
      {children}
    </ReservationsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReservations() {
  return useContext(ReservationsContext);
}