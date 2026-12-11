// Booking form with validation. A normal booking goes to /api/reservations (a table is
// assigned by the server); a special event goes to /api/events.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useReservations } from '../../context/ReservationsContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import ReservationCard from '../../components/reservations/ReservationCard.jsx';

const OPENING_TIME = '11:00';
const LAST_BOOKING_TIME = '21:00';
const MAX_GUESTS = 12;

const eventTypes = [
  'None',
  'Birthday',
  'Anniversary',
  'Corporate gathering',
  'Other',
];

const emptyForm = {
  date: '',
  time: '',
  guests: '2',
  eventType: 'None',
  requests: '',
};

// Today's date as "YYYY-MM-DD", the same format a date input uses.
function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// The current time as "HH:MM", the same format a time input uses.
function getCurrentTime() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');

  return `${hours}:${minutes}`;
}

// Returns an object with one message for each invalid field.
function validate(form) {
  const errors = {};

  // "YYYY-MM-DD" strings can be compared directly with < and >.
  if (form.date === '') {
    errors.date = 'Please choose a date.';
  } else if (form.date < getToday()) {
    errors.date = 'The date cannot be in the past.';
  }

  if (form.time === '') {
    errors.time = 'Please choose a time.';
  } else if (form.time < OPENING_TIME || form.time > LAST_BOOKING_TIME) {
    errors.time = 'We take bookings from 11:00 AM to 9:00 PM.';
  } else if (form.date === getToday() && form.time <= getCurrentTime()) {
    errors.time = 'That time has already passed today.';
  }

  const guests = Number(form.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS) {
    errors.guests = `Guests must be a whole number from 1 to ${MAX_GUESTS}.`;
  }

  return errors;
}

function Reservations() {
  const { user, loading } = useAuth();
  const { reservations, addReservation, cancelReservation } = useReservations();

  // The API already returns only this customer's bookings.
  const myReservations = user
    ? reservations.filter((reservation) => reservation.userId === user.id)
    : [];

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [message, setMessage] = useState('');

  // One handler for every input: the input's name matches a key in the form object.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((currentForm) => ({ ...currentForm, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const newErrors = validate(form);
    setErrors(newErrors);

    // Stop here if any field has an error.
    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      const reservation = await addReservation({
        date: form.date,
        time: form.time,
        guests: Number(form.guests),
        eventType: form.eventType,
        requests: form.requests.trim(),
      });

      setConfirmed(reservation);
      setForm(emptyForm);
      setErrors({});
    } catch (error) {
      // 409 = no free table at that time (double booking is blocked by the server)
      setErrors({ form: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (reservation) => {
    if (!window.confirm(`Cancel booking #${reservation.id}?`)) return;

    try {
      await cancelReservation(reservation);
      setMessage(`Booking #${reservation.id} was cancelled.`);
    } catch (error) {
      setMessage(`Could not cancel: ${error.message}`);
    }
  };

  if (loading) {
    return <p className="menu-empty">Loading...</p>;
  }

  // The API only accepts bookings from logged-in users.
  if (!user) {
    return (
      <section className="reservations-page">
        <header className="reservations-heading">
          <h1>Reservations</h1>
        </header>

        <div className="cart-empty">
          <p>Please log in to book a table or a special event.</p>
          <Link to="/login">Login</Link>
          <Link to="/register">Create an account</Link>
        </div>
      </section>
    );
  }

  // After a successful booking: show the confirmation.
  if (confirmed) {
    return (
      <section className="reservations-page">
        <header className="reservations-heading">
          <h1>Reservation received</h1>
        </header>

        <p className="confirmation-message">
          Thank you, {confirmed.customerName}! Your table request has been
          received. We will confirm it shortly.
        </p>

        <ReservationCard reservation={confirmed} />

        <div className="confirmation-actions">
          <button
            className="checkout-submit"
            type="button"
            onClick={() => setConfirmed(null)}
          >
            Book another table
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="reservations-page">
      <header className="reservations-heading">
        <h1>Reservations</h1>
      </header>

      <form
        className="checkout-form reservation-form"
        onSubmit={handleSubmit}
        noValidate
      >
        {errors.form && (
          <p className="auth-form-error" role="alert">
            {errors.form}
          </p>
        )}

        <p className="account-email">
          Booking as <strong>{user.name}</strong>
        </p>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="date">Date</label>
            <input
              id="date"
              name="date"
              type="date"
              min={getToday()}
              value={form.date}
              onChange={handleChange}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'date-error' : undefined}
            />
            {errors.date && (
              <p className="form-error" id="date-error">
                {errors.date}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="time">Time</label>
            <input
              id="time"
              name="time"
              type="time"
              min={OPENING_TIME}
              max={LAST_BOOKING_TIME}
              value={form.time}
              onChange={handleChange}
              aria-invalid={Boolean(errors.time)}
              aria-describedby={errors.time ? 'time-error' : undefined}
            />
            {errors.time && (
              <p className="form-error" id="time-error">
                {errors.time}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="guests">Guests</label>
            <input
              id="guests"
              name="guests"
              type="number"
              min="1"
              max={MAX_GUESTS}
              value={form.guests}
              onChange={handleChange}
              aria-invalid={Boolean(errors.guests)}
              aria-describedby={errors.guests ? 'guests-error' : undefined}
            />
            {errors.guests && (
              <p className="form-error" id="guests-error">
                {errors.guests}
              </p>
            )}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="eventType">Special event (optional)</label>
          <select
            id="eventType"
            name="eventType"
            value={form.eventType}
            onChange={handleChange}
          >
            {eventTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="requests">Special requests (optional)</label>
          <textarea
            id="requests"
            name="requests"
            value={form.requests}
            onChange={handleChange}
          />
        </div>

        <button
          className="checkout-submit"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Sending...' : 'Request reservation'}
        </button>
      </form>

      {myReservations.length > 0 && (
        <div className="reservations-history">
          <h2>Your reservations</h2>

          {message && (
            <p className="admin-message" role="status">
              {message}
            </p>
          )}

          <div className="orders-list">
            {myReservations.map((reservation) => (
              <div className="admin-order" key={reservation.key}>
                <ReservationCard reservation={reservation} />

                {reservation.status !== 'Cancelled' && (
                  <button
                    className="menu-clear"
                    type="button"
                    onClick={() => handleCancel(reservation)}
                  >
                    Cancel booking
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default Reservations;