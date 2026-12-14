import { createContext, useContext, useState } from "react";
import { apiRequest } from "../utils/api";

const AuthContext = createContext(null);

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  // POST /auth checks the password and sends back { token, user }
  async function login(email, password) {
    const data = await apiRequest("/auth", { method: "POST", body: { email, password } });
    setToken(data.token);
    setUser(data.user);
  }

  // POST /users only creates the account, it does not log in
  async function register(name, email, password) {
    return apiRequest("/users", { method: "POST", body: { name, email, password } });
  }

  // The token only lives in state, so forgetting it logs the user out
  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
