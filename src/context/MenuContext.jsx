// Shared menu state, loaded from the backend (GET /api/menu).
// The admin functions send the change to the API first, then update the list.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { tagFromApi, tagsToApi } from '../api/dietary.js';

const MenuContext = createContext(null);

const formatItem = (item) => ({ ...item, dietary: item.dietary.map(tagFromApi) });
const toApiItem = (details) => ({ ...details, dietary: tagsToApi(details.dietary) });

export function MenuProvider({ children }) {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // GET /api/menu (public). State is set in .then(), after the answer arrives.
  const loadMenu = useCallback(
    () =>
      apiRequest('/menu')
        .then((data) => {
          setMenuItems(data.items.map(formatItem));
          setError('');
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  // Replaces one item in the list with the version the API returned.
  const replaceItem = (item) => {
    setMenuItems((currentItems) =>
      currentItems.map((existing) => (existing.id === item.id ? item : existing))
    );
  };

  // Create: POST /api/menu (admin)
  const addMenuItem = async (details) => {
    const data = await apiRequest('/menu', { method: 'POST', body: toApiItem(details) });
    setMenuItems((currentItems) => [...currentItems, formatItem(data.item)]);
  };

  // Update: PUT /api/menu/:id (admin)
  const updateMenuItem = async (id, changes) => {
    const data = await apiRequest(`/menu/${id}`, { method: 'PUT', body: toApiItem(changes) });
    replaceItem(formatItem(data.item));
  };

  // Delete: DELETE /api/menu/:id (admin)
  const deleteMenuItem = async (id) => {
    await apiRequest(`/menu/${id}`, { method: 'DELETE' });
    setMenuItems((currentItems) => currentItems.filter((item) => item.id !== id));
  };

  // Available <-> sold out: PATCH /api/menu/:id/availability (admin)
  const toggleAvailability = async (id) => {
    const data = await apiRequest(`/menu/${id}/availability`, { method: 'PATCH' });
    replaceItem(formatItem(data.item));
  };

  return (
    <MenuContext.Provider
      value={{
        menuItems,
        loading,
        error,
        loadMenu,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        toggleAvailability,
      }}
    >
      {children}
    </MenuContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMenu() {
  return useContext(MenuContext);
}