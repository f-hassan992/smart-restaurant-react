// Admin reservations: review table bookings and special events, then approve or cancel them.
import { useEffect, useState } from 'react';
import { useReservations } from '../../context/ReservationsContext.jsx';
import ReservationCard from '../../components/reservations/ReservationCard.jsx';

const statuses = ['Pending', 'Approved', 'Cancelled'];

function AdminReservations() {
  const { reservations, error, loadReservations, updateReservationStatus } =
    useReservations();
  const [statusFilter, setStatusFilter] = useState('All');
  const [message, setMessage] = useState('');

  // Near real time: ask the API for new bookings every 10 seconds.
  useEffect(() => {
    const timer = setInterval(loadReservations, 10000);
    return () => clearInterval(timer);
  }, [loadReservations]);

  const changeStatus = async (reservation, status) => {
    try {
      await updateReservationStatus(reservation, status);
      setMessage(`#${reservation.id} is now ${status}.`);
    } catch (err) {
      setMessage(`Could not update #${reservation.id}: ${err.message}`);
    }
  };

  const visibleReservations =
    statusFilter === 'All'
      ? reservations
      : reservations.filter(
          (reservation) => reservation.status === statusFilter
        );

  const handleCancel = (reservation) => {
    if (
      window.confirm(
        `Cancel reservation #${reservation.id} for ${reservation.customerName}?`
      )
    ) {
      changeStatus(reservation, 'Cancelled');
    }
  };

  return (
    <section className="admin-page">
      <header className="admin-heading">
        <h1>Reservations</h1>

        <div className="admin-filter">
          <label htmlFor="reservation-filter">Show</label>
          <select
            id="reservation-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All reservations</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </header>

      {error && (
        <p className="auth-form-error" role="alert">
          Could not load reservations: {error}
        </p>
      )}

      {message && (
        <p className="admin-message" role="status">
          {message}
        </p>
      )}

      <p className="menu-count" role="status">
        Showing {visibleReservations.length} of {reservations.length}{' '}
        reservations
      </p>

      {visibleReservations.length === 0 ? (
        <p className="menu-empty">
          {reservations.length === 0
            ? 'No reservations have been made yet.'
            : 'No reservations have this status.'}
        </p>
      ) : (
        <div className="orders-list">
          {visibleReservations.map((reservation) => (
            <div className="admin-order" key={reservation.key}>
              <ReservationCard reservation={reservation} />

              <div className="admin-status-control">
                <span className="order-meta">
                  Phone: {reservation.phone}
                </span>

                <div className="admin-actions">
                  <button
                    className="admin-primary-button"
                    type="button"
                    disabled={reservation.status === 'Approved'}
                    onClick={() => changeStatus(reservation, 'Approved')}
                  >
                    Approve
                  </button>

                  <button
                    className="menu-clear"
                    type="button"
                    disabled={reservation.status === 'Cancelled'}
                    onClick={() => handleCancel(reservation)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminReservations;