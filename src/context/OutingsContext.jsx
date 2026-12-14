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

  function addOuting(newOuting) {
    setOutings((current) => {
      const nextId = Math.max(0, ...current.map((o) => o.id)) + 1;
      return [...current, { ...newOuting, id: nextId }];
    });
  }

  function updateOuting(id, changes) {
    setOutings((current) =>
      current.map((o) => (o.id === id ? { ...o, ...changes } : o))
    );
  }

  function deleteOuting(id) {
    setOutings((current) => current.filter((o) => o.id !== id));
  }

  function setMyResponse(id, name, response) {
    setOutings((current) =>
      current.map((o) => {
        if (o.id !== id) return o;
        const hasAnswered = o.responses.some((r) => r.name === name);
        const responses = hasAnswered
          ? o.responses.map((r) => (r.name === name ? { ...r, response } : r))
          : [...o.responses, { name, response }];
        return { ...o, responses };
      })
    );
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
