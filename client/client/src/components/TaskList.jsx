import TaskItem from './TaskItem';

export default function TaskList({ tasks, onUpdate, onDelete, onFileUpdate }) {
  if (!tasks.length) return <p style={{ textAlign: 'center', color: '#666' }}>Нет задач для отображения.</p>;

  return (
    <ul className="task-list" style={{ listStyle: 'none', padding: 0 }}>
      {tasks.map(task => (
        <TaskItem
          key={task.id}
          task={task}
          onUpdate={onUpdate}
          onDelete={onDelete}
          onFileUpdate={onFileUpdate}
        />
      ))}
    </ul>
  );
}
