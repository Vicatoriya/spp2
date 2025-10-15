import { useEffect, useState } from 'react';
import { fetchTasks, createTask, updateTask, deleteTask, updateTaskFiles } from './api';
import TaskForm from './components/TaskForm';
import TaskList from './components/TaskList';
import Filter from './components/Filter';
import './App.css';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');

  const loadTasks = async () => {
    const data = await fetchTasks();
    setTasks(data.map(t => ({ ...t, attachments: t.attachments || [] })));
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const filteredTasks = tasks.filter(task =>
    filter === 'all' ? true : task.status === filter
  );

  const handleCreate = async (formData) => {
    const newTask = await createTask(formData);
    setTasks(prev => [...prev, { ...newTask, attachments: newTask.attachments || [] }]);
  };

  const handleUpdate = async (id, data) => {
    const updatedTask = await updateTask(id, data);
    setTasks(prev => prev.map(t => t.id === id ? { ...updatedTask, attachments: updatedTask.attachments || [] } : t));
  };

  const handleDelete = async (id) => {
    await deleteTask(id);
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const handleFileUpdate = async (id, action, payload) => {
    try {
      if (action === 'update') {
        const formData = new FormData();
        payload.forEach(file => formData.append('attachments', file));
        await updateTaskFiles(id, formData);
      } else if (action === 'delete') {
        await updateTaskFiles(id, payload, 'DELETE');
      }
      await loadTasks();
    } catch (err) {
      console.error(err);
      alert('Ошибка при обновлении файла');
    }
  };

  return (
    <div className="container">
      <h1>Список задач</h1>

      <div className="card">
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
