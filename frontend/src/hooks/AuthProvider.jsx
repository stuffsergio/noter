import { useCallback, useEffect, useMemo, useState } from "react";
import { getMe, login as loginRequest, logout as logoutRequest, register as registerRequest } from "@/services";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");

  const refreshUser = useCallback(async () => {
    try {
      const data = await getMe();
      setUser(data.user);
      setStatus("authenticated");
      return data.user;
    } catch {
      setUser(null);
      setStatus("anonymous");
      return null;
    }
  }, []);

  useEffect(() => {
    let live = true;
    getMe()
      .then((data) => {
        if (!live) return;
        setUser(data.user);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!live) return;
        setUser(null);
        setStatus("anonymous");
      });
    return () => {
      live = false;
    };
  }, []);

  const login = useCallback(async (data) => {
    const result = await loginRequest(data);
    setUser(result.user);
    setStatus("authenticated");
    return result.user;
  }, []);

  const register = useCallback(async (data) => {
    const result = await registerRequest(data);
    setUser(result.user);
    setStatus("authenticated");
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
    setStatus("anonymous");
  }, []);

  const value = useMemo(
    () => ({ user, status, login, register, logout, refreshUser }),
    [user, status, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
