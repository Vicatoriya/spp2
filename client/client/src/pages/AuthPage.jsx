import { useState } from "react";
import { login, register } from "../api";

export default function AuthPage({ onLogin }) {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (isLoginMode) {
        await login(username, password);
        onLogin();
      } else {
        if (password !== confirm) {
          setError("Пароли не совпадают");
          return;
        }
        await register(username, password);
        onLogin()
      }
    } catch (err) {
      setError(isLoginMode ? "Неверный логин или пароль" : "Пользователь с таким именем уже зарегестрирован");
    }
  };

  return (
    <div className="auth-container">
      <h2>{isLoginMode ? "Вход" : "Регистрация"}</h2>

      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          Имя пользователя:
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>

        <label>
          Пароль:
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {!isLoginMode && (
          <label>
            Повторите пароль:
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </label>
        )}

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <button type="submit">{isLoginMode ? "Войти" : "Зарегистрироваться"}</button>
      </form>

      <div className="auth-switch">
        {isLoginMode ? (
          <p>
            Нет аккаунта?{" "}
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setIsLoginMode(false);
                setError("");
                setSuccess("");
              }}
            >
              Зарегистрироваться
            </button>
          </p>
        ) : (
          <p>
            Уже есть аккаунт?{" "}
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setIsLoginMode(true);
                setError("");
                setSuccess("");
              }}
            >
              Войти
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
