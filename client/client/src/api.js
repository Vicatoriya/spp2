const API_URL = "http://localhost:3000";

// Получить список задач
export const fetchTasks = async () => {
  const res = await fetch(`${API_URL}/tasks`);
  if (!res.ok) throw new Error("Ошибка при загрузке задач");
  return res.json();
};

// Создать задачу (с несколькими файлами)

export const createTask = async (formData) => {
  const res = await fetch(`${API_URL}/tasks`, {
    method: "POST",
    body: formData, // FormData с ключами: title, dueDate, status, attachments[]
  });

  if (!res.ok) {
    const text = await res.text(); // получаем текст ошибки с сервера
    throw new Error("Ошибка при создании задачи: " + text);
  }

  return res.json();
};

// Обновить данные задачи (только текстовые поля)
export const updateTask = async (id, data) => {
  const res = await fetch(`${API_URL}/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Ошибка при обновлении задачи");
  return res.json();
};

// Удалить задачу
export const deleteTask = async (id) => {
  const res = await fetch(`${API_URL}/tasks/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Ошибка при удалении задачи");
};

// Добавить или удалить файлы у задачи
export const updateTaskFiles = async (id, payload, method = "PUT") => {
  let url = `${API_URL}/tasks/${id}/files`;
  const options = { method };

  if (method === "PUT") {
    // payload — FormData с несколькими файлами
    options.body = payload;
  } else if (method === "DELETE") {
    // payload — имя файла
    url = `${API_URL}/tasks/${id}/files/${encodeURIComponent(payload)}`;
  }

  const res = await fetch(url, options);
  if (!res.ok) throw new Error("Ошибка при обновлении файлов");
  return res.status !== 204 ? res.json() : null;
};
