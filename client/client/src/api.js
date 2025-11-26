import { io } from "socket.io-client";

const API_URL = "http://localhost:3000";

let socket;

export const connectSocket = async () => {
  socket = io(API_URL, {
    withCredentials: true,
  });

  return new Promise((resolve, reject) => {
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", (err) => reject(err));
  });
};

export const login = async (username, password) => {
  const res = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  connectSocket();

  return data;
};

export const logout = async () => {
  const res = await fetch(`${API_URL}/logout`, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) throw new Error(await res.text());
  if (socket) socket.disconnect();
  return res.json();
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

export const fetchTasks = (status = "all") => {
  console.log('fetch')
  return new Promise((resolve) => {
    socket.emit("getTasks", status);
    socket.once("tasks", (tasks) => resolve(tasks));
  });
};

export const updateTask = (id, updates) => {
  return new Promise((resolve, reject) => {
    socket.emit("updateTask", id, updates);
    socket.once("taskUpdated", (task) => resolve(task));
    socket.once("error", (err) => reject(err));
  });
};

export const deleteTask = (id) => {
  return new Promise((resolve, reject) => {
    socket.emit("deleteTask", id);
    socket.once("taskDeleted", (deletedId) => resolve(deletedId));
    socket.once("error", (err) => reject(err));
  });
};

export const fetchTaskFiles = (taskId) => {
  return new Promise((resolve, reject) => {
    socket.emit("getFiles", taskId);
    socket.once("files", (files) => resolve(files));
    socket.once("error", (err) => reject(err));
  });
};

export const deleteTaskFile = (taskId, filename) => {
  return new Promise((resolve, reject) => {
    socket.emit("deleteFile", taskId, filename);
    socket.once("filesUpdated", ({ attachments }) => resolve(attachments));
    socket.once("error", (err) => reject(err));
  });
};

export const createTask = (taskData) => {
  return new Promise((resolve, reject) => {
    socket.emit("createTaskWithFiles", taskData);
    socket.once("taskCreated", (task) => resolve(task));
    socket.once("error", (err) => reject(err));
  });
};

export const addTaskFiles = (taskId, files) => {
  return new Promise((resolve, reject) => {
    socket.emit("addFilesToTask", taskId, files);
    socket.once("filesUpdated", ({ attachments }) => resolve(attachments));
    socket.once("error", (err) => reject(err));
  });
};
