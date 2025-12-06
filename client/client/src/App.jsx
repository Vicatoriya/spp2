import { useState, useEffect } from "react";
import AuthPage from "./pages/AuthPage.jsx";
import TasksPage from "./pages/TasksPage";
import "./App.css";

const GRAPHQL_URL = "http://localhost:3000/graphql";

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            query: `query Me { me { id username } }` 
          }),
          credentials: "include",
        });

        const json = await res.json();
        if (json.data && json.data.me) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      } catch (err) {
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  useEffect(() => {
    const handleLogoutEvent = () => {
      setIsAuthenticated(false);
    };

    window.addEventListener("auth:logout", handleLogoutEvent);

    return () => {
      window.removeEventListener("auth:logout", handleLogoutEvent);
    };
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <>
      {isAuthenticated ? (
        <TasksPage onLogout={() => setIsAuthenticated(false)} />
      ) : (
        <AuthPage onLogin={() => setIsAuthenticated(true)} />
      )}
    </>
  );
}