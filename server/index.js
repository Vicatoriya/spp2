const express = require("express");
const app = express();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const cors = require("cors");

let tasks = [];

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

function safeFileName(filename) {
  const base = path.basename(filename);
  return encodeURIComponent(base);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = path.join(__dirname, "uploads");
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, safeFileName(file.originalname));
  },
});
const upload = multer({ storage });

app.get("/tasks", (req, res) => {
  const { status } = req.query;
  if (status && status !== "all") {
    res.json(tasks.filter((t) => t.status === status));
  } else {
    res.json(tasks);
  }
});

app.get("/tasks/:id", (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  res.json(task);
});

app.post("/tasks", upload.array("attachments", 10), (req, res) => {
  const { title, dueDate, status } = req.body;
  if (!title || !status) {
    return res.status(400).json({ error: "Title and status are required" });
  }

  const newTask = {
    id: Date.now().toString(),
    title,
    dueDate,
    status,
    attachments: req.files ? req.files.map(f => f.filename) : [],
  };

  tasks.push(newTask);
  res.status(201).json(newTask);
});

app.patch("/tasks/:id", (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });

  const { title, dueDate, status } = req.body;
  if (title !== undefined) task.title = title;
  if (dueDate !== undefined) task.dueDate = dueDate;
  if (status !== undefined) task.status = status;

  res.json(task);
});

app.put("/tasks/:id/files", upload.array("attachments", 10), (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: "No files uploaded" });
  }

  task.attachments = task.attachments.concat(req.files.map(f => f.filename));
  res.json(task);
});

app.delete("/tasks/:id/files/:filename", (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });

  const filename = decodeURIComponent(req.params.filename);
  if (!task.attachments.includes(filename)) {
    return res.status(404).json({ error: "File not found" });
  }

  const filePath = path.join(__dirname, "uploads", filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  task.attachments = task.attachments.filter(f => f !== filename);
  res.status(204).end();
});

app.delete("/tasks/:id", (req, res) => {
  const index = tasks.findIndex((t) => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Task not found" });

  tasks[index].attachments.forEach(filename => {
    const filePath = path.join(__dirname, "uploads", filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  });

  tasks.splice(index, 1);
  res.status(204).end();
});

app.listen(3000, () => console.log("✅ Server started on port 3000"));
