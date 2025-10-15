import { useState } from 'react';

export default function TaskItem({ task, onUpdate, onDelete, onFileUpdate }) {
  const [status, setStatus] = useState(task.status);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [files, setFiles] = useState([]);

  const handleUpdate = (e) => {
    e.preventDefault();
    onUpdate(task.id, { status, dueDate });
  };

  const handleFileSubmit = (e) => {
    e.preventDefault();
    if (files.length === 0) return;
    onFileUpdate(task.id, 'update', files);
    setFiles([]);
  };

  const handleFileDelete = (filename) => {
    onFileUpdate(task.id, 'delete', filename);
  };

  const statusClasses = {
    'pending': 'status-badge pending',
    'in-progress': 'status-badge in-progress',
    'completed': 'status-badge completed'
  };

  return (
    <li className="task-item" style={{ marginBottom: '15px', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
      <div className="task-details" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="task-title" style={{ fontWeight: 600, fontSize: '1.25em' }}>{task.title}</span>
        <span className={statusClasses[task.status]} style={{ padding: '6px 12px', borderRadius: '20px', textTransform: 'capitalize' }}>
          {task.status === 'pending' ? 'Ожидает' : task.status === 'in-progress' ? 'В процессе' : 'Выполнена'}
        </span>
      </div>

      <p className="task-meta">Ожидаемая дата: {task.dueDate || '—'}</p>

      {(task.attachments || []).length > 0 && (
        <div className="attachments task-meta">
          <p>Прикрепленные файлы:</p>
          <ul>
            {(task.attachments || []).map(filename => (
              <li key={filename} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <a
                  href={`http://localhost:3000/uploads/${encodeURIComponent(filename)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {filename}
                </a>
                <button onClick={() => handleFileDelete(filename)} className="icon-button delete-icon" type="button">🗑</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleUpdate} style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
        <select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="pending">Ожидает</option>
          <option value="in-progress">В процессе</option>
          <option value="completed">Выполнена</option>
        </select>
        <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
        <button type="submit">Обновить</button>
      </form>

      <form
        onSubmit={handleFileSubmit}
        style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '10px' }}
      >
        <input
          type="file"
          multiple
          onChange={e => setFiles(Array.from(e.target.files))}
          style={{ flexGrow: 1 }}
        />
        <button type="submit" className="icon-button upload-icon">💾</button>
      </form>

      <button onClick={() => onDelete(task.id)} className="delete-button" style={{ marginTop: '10px' }}>Удалить задачу</button>
    </li>
  );
}
