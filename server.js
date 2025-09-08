const express = require('express');
const app = express();
const path = require('path');
const fs = require('fs');
const multer = require('multer');

let tasks = [];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir);
    }
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const safeFilename = Buffer.from(file.originalname, 'latin1').toString(
      'utf8'
    );
    cb(null, safeFilename);
  },
});
const upload = multer({ storage: storage });

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (req, res) => {
  res.render('index', { tasks: tasks, currentFilter: 'all' });
});

app.post('/tasks', upload.single('attachment'), (req, res) => {
  const newTask = {
    id: Date.now().toString(),
    title: req.body.title,
    dueDate: req.body.dueDate,
    status: req.body.status,
    attachment: req.file
      ? Buffer.from(req.file.originalname, 'latin1').toString('utf8')
      : null,
  };
  tasks.push(newTask);
  res.redirect('/');
});

app.post('/tasks/:id/update', (req, res) => {
  const taskId = req.params.id;
  const task = tasks.find((t) => t.id === taskId);
  if (task) {
    task.status = req.body.status;
    task.dueDate = req.body.dueDate;
  }
  res.redirect('/');
});

app.post('/tasks/:id/file', upload.single('attachment'), (req, res) => {
  const taskId = req.params.id;
  const task = tasks.find((t) => t.id === taskId);
  if (!task) {
    return res.status(404).send('Task not found.');
  }

  if (req.body.action === 'update') {
    if (req.file) {
      if (
        task.attachment &&
        fs.existsSync(path.join(__dirname, 'uploads', task.attachment))
      ) {
        fs.unlinkSync(path.join(__dirname, 'uploads', task.attachment));
      }
      task.attachment = Buffer.from(req.file.originalname, 'latin1').toString(
        'utf8'
      );
    }
  } else if (req.body.action === 'delete') {
    if (task.attachment) {
      const filePath = path.join(__dirname, 'uploads', task.attachment);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      task.attachment = null;
    }
  }

  res.redirect('/');
});

app.post('/tasks/:id/delete', (req, res) => {
  const taskId = req.params.id;
  const task = tasks.find((t) => t.id === taskId);
  if (task && task.attachment) {
    fs.unlinkSync(path.join(__dirname, 'uploads', task.attachment));
  }
  tasks = tasks.filter((t) => t.id !== taskId);
  res.redirect('/');
});

app.post('/filter', (req, res) => {
  const filterStatus = req.body.status;
  const filteredTasks =
    filterStatus === 'all'
      ? tasks
      : tasks.filter((task) => task.status === filterStatus);
  res.render('index', { tasks: filteredTasks, currentFilter: filterStatus });
});

app.listen(3000, () => {
  console.log('Server started!');
});
