import { useState } from "react";

export default function TaskForm({ onSubmit }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState("pending");
  const [attachments, setAttachments] = useState([]);

  const handleFileChange = (e) => {
    const newFiles = Array.from(e.target.files);
    setAttachments((prev) => {
      const existingNames = prev.map((f) => f.name);
      const uniqueNewFiles = newFiles.filter((f) => !existingNames.includes(f.name));
      return [...prev, ...uniqueNewFiles];
    });
    e.target.value = "";
  };

  const handleRemoveFile = (fileName) => {
    setAttachments((prev) => prev.filter((f) => f.name !== fileName));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const filesToSend = await Promise.all(
      attachments.map(file => 
        new Promise(resolve => {
          const reader = new FileReader();
          reader.onload = () => resolve({ 
            name: file.name, 
            content: reader.result.split(",")[1]
          });
          reader.readAsDataURL(file);
        })
      )
    );
    const taskData = { title, dueDate, status, files: filesToSend };

    try {
      await onSubmit(taskData);
    } catch (err) {
      console.error(err);
    }

    setTitle("");
    setDueDate("");
    setStatus("pending");
    setAttachments([]);
  };


  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "15px",
      }}
    >
      <h3 style={{ margin: 0, textAlign: "center" }}>Добавить задачу</h3>

      <input
        type="text"
        placeholder="Заголовок задачи"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        style={{ padding: "8px" }}
      />

      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        style={{ padding: "8px" }}
      />

      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        style={{ padding: "8px" }}
      >
        <option value="pending">Ожидает</option>
        <option value="in-progress">В процессе</option>
        <option value="completed">Выполнена</option>
      </select>

      <label style={{ fontSize: "0.9em", color: "#666" }}>Прикрепить файлы</label>
      <input type="file" multiple onChange={handleFileChange} />

      {attachments.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {attachments.map((file) => (
            <li
              key={file.name}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "5px 0",
                borderBottom: "1px solid #ddd",
                fontSize: "0.9em",
              }}
            >
              <span>{file.name}</span>
              <button
                type="button"
                onClick={() => handleRemoveFile(file.name)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#d00",
                  cursor: "pointer",
                  fontSize: "0.9em",
                }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="submit"
        style={{
          background: "#007bff",
          color: "white",
          border: "none",
          padding: "10px",
          borderRadius: "5px",
          cursor: "pointer",
        }}
      >
        Добавить задачу
      </button>
    </form>
  );
}
