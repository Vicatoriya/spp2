import { useState, useEffect } from "react";
import AuthPage from "./pages/AuthPage.jsx";
import TasksPage from "./pages/TasksPage";
import "./App.css";
import {connectSocket} from './api.js'

const API_URL = "http://localhost:3000";

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch(`${API_URL}/me`, {
          credentials: "include",
        });
        if (res.ok) {
          setIsAuthenticated(true);
          connectSocket();
        }
      } catch (err) {
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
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
