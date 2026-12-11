// Orders from the backend. Customers get their own orders (GET /api/orders/my),
// the admin gets every order (GET /api/orders).
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const OrdersContext = createContext(null);

// Renames the API fields to the names OrderCard already uses.
function formatOrder(order) {
  return {
    ...order,
    placedAt: order.createdAt,
    items: order.items.map((item) => ({
      id: item.menuItemId,
      name: item.name,
      price: item.unitPrice,
      quantity: item.quantity,
    })),
  };
}

export function OrdersProvider({ children }) {
  const { user } = useAuth();
  const [savedOrders, setOrders] = useState([]);
  // After logout there is no user, so the list is shown as empty.
  const orders = user ? savedOrders : [];
  const [error, setError] = useState('');

  // Runs again whenever the logged-in user changes.
  const loadOrders = useCallback(() => {
    if (!user) return Promise.resolve();

    const path = user.role === 'admin' ? '/orders' : '/orders/my';

    return apiRequest(path)
      .then((data) => {
        setOrders(data.orders.map(formatOrder));
        setError('');
      })
      .catch((err) => setError(err.message));
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // POST /api/orders. The server checks the dishes and calculates the total.
  const placeOrder = async (details) => {
    const data = await apiRequest('/orders', {
      method: 'POST',
      body: {
        orderType: details.orderType,
        customerName: details.customerName,
        phone: details.phone,
        address: details.address,
        items: details.items.map((item) => ({
          menuItemId: item.id,
          quantity: item.quantity,
        })),
      },
    });

    const newOrder = formatOrder(data.order);
    setOrders((currentOrders) => [newOrder, ...currentOrders]);
    return newOrder;
  };

  // PUT /api/orders/:id/status (admin)
  const updateOrderStatus = async (id, status) => {
    const data = await apiRequest(`/orders/${id}/status`, {
      method: 'PUT',
      body: { status },
    });
    const updated = formatOrder(data.order);
    setOrders((currentOrders) =>
      currentOrders.map((order) => (order.id === id ? updated : order))
    );
  };

  return (
    <OrdersContext.Provider
      value={{ orders, error, loadOrders, placeOrder, updateOrderStatus }}
    >
      {children}
    </OrdersContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOrders() {
  return useContext(OrdersContext);
}