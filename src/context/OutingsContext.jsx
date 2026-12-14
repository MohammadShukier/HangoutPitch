import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../utils/api";
import { useAuth } from "./AuthContext";

const OutingsContext = createContext(null);

export default function OutingsProvider({ children }) {
  const { token, logout } = useAuth();
  const [outings, setOutings] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState("");

  // All outing requests go through here so an expired token (401) logs the user out
  async function authRequest(path, options = {}) {
    try {
      return await apiRequest(path, { ...options, token });
    } catch (err) {
      if (err.status === 401) {
        logout();
      }
      throw err;
    }
  }

  // Load the list when a token arrives (login). The cleanup runs when the token goes away (logout),
  // so the next user starts with an empty list and a loading screen.
  // The token was just made by login, so this first request can't get a 401.
  useEffect(() => {
    if (!token) return;

    async function loadOutings() {
      try {
        const data = await apiRequest("/outings", { token });
        setOutings(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoaded(true);
      }
    }
    loadOutings();

    return () => {
      setOutings([]);
      setIsLoaded(false);
      setError("");
    };
  }, [token]);

  // Used by pull to refresh and "Try again" on Home
  async function reloadOutings() {
    try {
      const data = await authRequest("/outings");
      setOutings(data);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoaded(true);
    }
  }

  // The server gives the new outing its id, creator and the creator's "going" RSVP.
  // It goes on top of the list so the user sees it straight away.
  async function addOuting(values) {
    const created = await authRequest("/outings", { method: "POST", body: values });
    setOutings((current) => [created, ...current]);
  }

  async function updateOuting(id, changes) {
    const updated = await authRequest(`/outings/${id}`, { method: "PATCH", body: changes });
    setOutings((current) => current.map((o) => (o.id === id ? updated : o)));
  }

  // Only removed from the list after the server confirms (204), so a failed delete keeps it
  async function deleteOuting(id) {
    await authRequest(`/outings/${id}`, { method: "DELETE" });
    setOutings((current) => current.filter((o) => o.id !== id));
  }

  // The server returns the whole updated outing, so we swap it into the list
  async function setMyResponse(id, response) {
    const updated = await authRequest(`/outings/${id}/response`, {
      method: "PUT",
      body: { response },
    });
    setOutings((current) => current.map((o) => (o.id === id ? updated : o)));
  }

  return (
    <OutingsContext.Provider
      value={{
        outings,
        isLoaded,
        error,
        reloadOutings,
        addOuting,
        updateOuting,
        deleteOuting,
        setMyResponse,
      }}
    >
      {children}
    </OutingsContext.Provider>
  );
}

export function useOutings() {
  return useContext(OutingsContext);
}
