const API_URL = "http://localhost:3000";

export const login = async (username, password) => {
  const res = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const logout = async () => {
  const res = await fetch(`${API_URL}/logout`, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const fetchTasks = async () => {
  const res = await fetch(`${API_URL}/tasks`, {
    credentials: "include",
  });
  if (res.status === 401) throw new Error("Unauthorized");
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const createTask = async (formData) => {
  const res = await fetch(`${API_URL}/tasks`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  if (res.status === 401) throw new Error("Unauthorized");
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const updateTask = async (id, data) => {
  const res = await fetch(`${API_URL}/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    credentials: "include",
  });
  if (res.status === 401) throw new Error("Unauthorized");
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const deleteTask = async (id) => {
  const res = await fetch(`${API_URL}/tasks/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (res.status === 401) throw new Error("Unauthorized");
  if (!res.ok) throw new Error(await res.text());
};

export const fetchTaskFiles = async (taskId) => {
  const res = await fetch(`${API_URL}/tasks/${taskId}/files`, {
    credentials: "include",
  });
  if (res.status === 401) throw new Error("Unauthorized");
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const addTaskFiles = async (taskId, files) => {
  const formData = new FormData();
  files.forEach(f => formData.append("attachments", f));
  const res = await fetch(`${API_URL}/tasks/${taskId}/files`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  if (res.status === 401) throw new Error("Unauthorized");
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const deleteTaskFile = async (taskId, fileName) => {
  const res = await fetch(`${API_URL}/tasks/${taskId}/files/${encodeURIComponent(fileName)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (res.status === 401) throw new Error("Unauthorized");
  if (!res.ok) throw new Error(await res.text());
};

export const register = async (username, password) => {
  const res = await fetch(`${API_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
    credentials: "include",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};
