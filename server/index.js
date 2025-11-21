const express = require("express");
const app = express();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");
const { authMiddleware, SECRET_KEY } = require("./authMiddleware");
const users = require("./users");

let tasks = [];

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/me", authMiddleware, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username });
});


app.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ error: "Имя пользователя и пароль обязательны" });

  const existing = users.find(u => u.username === username);
  if (existing)
    return res.status(400).json({ error: "Пользователь уже существует" });

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: Date.now().toString(),
    username,
    passwordHash
  };

  users.push(newUser);

  const token = jwt.sign(
    { id: newUser.id, username: newUser.username },
    SECRET_KEY,
    { expiresIn: "1h" }
  );

  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax"
  });

  res.status(201).json({
    message: "Пользователь зарегистрирован и вошел",
    user: { id: newUser.id, username: newUser.username }
  });
});


app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);

  if (!user) return res.status(401).json({ error: "Неверные учетные данные" });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Неверные учетные данные" });

  const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY, { expiresIn: "1h" });

  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "lax"
  });

  res.json({ message: "Успешный вход" });
});

app.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Вы вышли" });
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = path.join(__dirname, "uploads");
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => cb(null, file.originalname),
});
const upload = multer({ storage });

app.use("/tasks", authMiddleware);

app.get("/tasks", (req, res) => {
  const { status } = req.query;
  const result = status && status !== "all"
    ? tasks.filter(t => t.status === status)
    : tasks;
  res.json(result);
});

app.get("/tasks/:id", (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  res.json(task);
});

app.post("/tasks", upload.array("attachments", 10), (req, res) => {
  const { title, dueDate, status } = req.body;
  if (!title || !status) return res.status(400).json({ error: "Title and status are required" });

  const newTask = {
    id: Date.now().toString(),
    title,
    dueDate: dueDate || "",
    status,
    attachments: req.files ? req.files.map(f => f.filename) : []
  };

  tasks.push(newTask);
  res.status(201).json(newTask);
});

app.patch("/tasks/:id", (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });

  const { title, dueDate, status } = req.body;
  if (title !== undefined) task.title = title;
  if (dueDate !== undefined) task.dueDate = dueDate;
  if (status !== undefined) task.status = status;

  res.json(task);
});

app.delete("/tasks/:id", (req, res) => {
  const index = tasks.findIndex(t => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Task not found" });

  tasks[index].attachments.forEach(file => {
    const filePath = path.join(__dirname, "uploads", file);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  });

  tasks.splice(index, 1);
  res.status(204).end();
});

app.get("/tasks/:id/files", (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  res.json(task.attachments);
});

app.post("/tasks/:id/files", upload.array("attachments", 10), (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  if (!req.files || req.files.length === 0) return res.status(400).json({ error: "No files uploaded" });

  task.attachments = task.attachments.concat(req.files.map(f => f.filename));
  res.json(task.attachments);
});

app.delete("/tasks/:id/files/:filename", (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });

  const fileIndex = task.attachments.indexOf(req.params.filename);
  if (fileIndex === -1) return res.status(404).json({ error: "File not found" });

  const filePath = path.join(__dirname, "uploads", task.attachments[fileIndex]);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  task.attachments.splice(fileIndex, 1);
  res.status(204).end();
});

app.listen(3000, () => console.log("✅ Server started on port 3000"));
