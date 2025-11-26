const express = require("express");
const app = express();
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { authMiddleware, SECRET_KEY } = require("./authMiddleware");
const users = require("./users");

const http = require("http").createServer(app);
const io = require("socket.io")(http, {
  cors: { origin: "http://localhost:5173", credentials: true },
});

let tasks = [];

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/me", authMiddleware, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username });
});

app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: "Имя пользователя и пароль обязательны" });

  if (users.find(u => u.username === username)) return res.status(400).json({ error: "Пользователь уже существует" });

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = { id: Date.now().toString(), username, passwordHash };
  users.push(newUser);

  const token = jwt.sign({ id: newUser.id, username: newUser.username }, SECRET_KEY, { expiresIn: "1h" });
  res.cookie("token", token, { httpOnly: true, secure: false, sameSite: "lax" });
  res.status(201).json({ message: "Пользователь зарегистрирован и вошел", user: { id: newUser.id, username: newUser.username } });
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);
  if (!user) return res.status(401).json({ error: "Неверные учетные данные" });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Неверные учетные данные" });

  const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY, { expiresIn: "1h" });
  res.cookie("token", token, { httpOnly: true, secure: false, sameSite: "lax" });
  res.json({ message: "Успешный вход" });
});

app.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Вы вышли" });
});

io.use((socket, next) => {
  const cookieHeader = socket.handshake.headers.cookie || "";
  const cookies = Object.fromEntries(
    cookieHeader.split("; ").map(c => {
      const [key, ...v] = c.split("=");
      return [key, v.join("=")];
    })
  );

  const token = cookies.token;
  if (!token) return next(new Error("Auth error"));

  try {
    const payload = jwt.verify(token, SECRET_KEY);
    socket.user = payload;
    next();
  } catch (err) {
    next(new Error("Auth error"));
  }
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.user.username);

  socket.on("getTasks", (status) => {
    const result = status && status !== "all" ? tasks.filter(t => t.status === status) : tasks;
    socket.emit("tasks", result);
  });

  socket.on("createTaskWithFiles", (data) => {
    const { title, dueDate, status, files = [] } = data;
    if (!title || !status) return socket.emit("error", "Title and status required");

    const attachments = [];
    for (const file of files) {
      const filePath = path.join(__dirname, "uploads", file.name);
      const buffer = Buffer.from(file.content, "base64");
      fs.writeFileSync(filePath, buffer);
      attachments.push(file.name);
    }

    const newTask = { id: Date.now().toString(), title, dueDate: dueDate || "", status, attachments };
    tasks.push(newTask);

    io.emit("taskCreated", newTask);
  });

  socket.on("updateTask", (id, updates) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return socket.emit("error", "Task not found");
    Object.assign(task, updates);
    io.emit("taskUpdated", task);
  });

  socket.on("deleteTask", (id) => {
    const index = tasks.findIndex(t => t.id === id);
    if (index === -1) return socket.emit("error", "Task not found");

    tasks[index].attachments.forEach(file => {
      const filePath = path.join(__dirname, "uploads", file);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });

    const deleted = tasks.splice(index, 1)[0];
    io.emit("taskDeleted", deleted.id);
  });

  socket.on("getFiles", (taskId) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return socket.emit("error", "Task not found");
    socket.emit("files", task.attachments);
  });

  socket.on("addFilesToTask", (taskId, files) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return socket.emit("error", "Task not found");

    const attachments = [];
    for (const file of files) {
      const filePath = path.join(__dirname, "uploads", file.name);
      const buffer = Buffer.from(file.content, "base64");
      fs.writeFileSync(filePath, buffer);
      attachments.push(file.name);
    }

    task.attachments = task.attachments.concat(attachments);
    io.emit("filesUpdated", { id: task.id, attachments: task.attachments });
  });

  socket.on("deleteFile", (taskId, filename) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return socket.emit("error", "Task not found");

    const fileIndex = task.attachments.indexOf(filename);
    if (fileIndex === -1) return socket.emit("error", "File not found");

    const filePath = path.join(__dirname, "uploads", filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    task.attachments.splice(fileIndex, 1);
    io.emit("filesUpdated", { id: task.id, attachments: task.attachments });
  });
});

http.listen(3000, () => console.log("✅ Server started on port 3000"));
