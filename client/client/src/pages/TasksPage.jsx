import { useEffect, useState } from 'react';
import { fetchTasks, createTask, updateTask, deleteTask, addTaskFiles, deleteTaskFile, logout } from '../api';
import TaskForm from '../components/TaskForm';
import TaskList from '../components/TaskList';
import Filter from '../components/Filter';

export default function TasksPage({ onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(null);

  const loadTasks = async () => {
    try {
      const data = await fetchTasks();
      setTasks(data.map(t => ({ ...t, attachments: t.attachments || [] })));
    } catch (err) {
      if (err.message === "Unauthorized") {
        onLogout();
      } else {
        setError("Ошибка загрузки задач");
      }
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const filteredTasks = tasks.filter(task =>
    filter === 'all' ? true : task.status === filter
  ); 

  const handleCreate = async (formData) => {
    try {
      const newTask = await createTask(formData);
      setTasks(prev => [...prev, { ...newTask, attachments: newTask.attachments || [] }]);
    } catch (err) {
      if (err.message === "Unauthorized") onLogout();
    }
  };

  const handleUpdate = async (id, data) => {
    try {
      const updatedTask = await updateTask(id, data);
      setTasks(prev => prev.map(t => t.id === id ? { ...updatedTask, attachments: updatedTask.attachments || [] } : t));
    } catch (err) {
      if (err.message === "Unauthorized") onLogout();
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteTask(id);
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      if (err.message === "Unauthorized") onLogout();
    }
  };

const handleFileUpdate = async (taskId, action, payload) => {
  try {
    if (action === "update") {
      const base64Files = await Promise.all(
        payload.map(file => {
          return new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                name: file.name,
                content: reader.result.split(",")[1],
              });
            reader.readAsDataURL(file);
          });
        })
      );

      await addTaskFiles(taskId, base64Files);
    } 
    else if (action === "delete") {
      await deleteTaskFile(taskId, payload);
    }

    await loadTasks();
  } catch (err) {
    if (err.message === "Unauthorized") onLogout();
  }
};


  const handleLogout = async () => {
    await logout();
    onLogout();
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Список задач</h1>
        <button onClick={handleLogout}>Выйти</button>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="card">
        <h2>Добавить новую задачу</h2>
        <TaskForm onSubmit={handleCreate} />
      </div>

      <div className="card">
        <h2>Фильтр задач</h2>
        <Filter filter={filter} setFilter={setFilter} />
      </div>

      <h2>Список задач</h2>
      <TaskList
        tasks={filteredTasks}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        onFileUpdate={handleFileUpdate}
      />
    </div>
  );
}
