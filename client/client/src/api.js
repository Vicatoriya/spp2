const API_URL = "http://localhost:3000/graphql";

const triggerLogout = () => {
  window.dispatchEvent(new Event("auth:logout"));
};


const graphqlRequest = async (query, variables = {}) => {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ query, variables }),
    });

    const json = await res.json();

    if (json.errors) {
      const errorMsg = json.errors[0].message;

      if (errorMsg === "Не авторизован" || errorMsg === "Unauthorized") {
        triggerLogout(); 
        throw new Error("Unauthorized");
      }

      throw new Error(errorMsg);
    }

    return json.data;
  } catch (error) {
    console.error("GraphQL Request Error:", error);
    throw error;
  }
};

export const login = async (username, password) => {
  const query = `
    mutation Login($username: String!, $password: String!) {
      login(username: $username, password: $password) {
        message
        user { id username }
      }
    }
  `;
  const data = await graphqlRequest(query, { username, password });
  return data.login;
};

export const register = async (username, password) => {
  const query = `
    mutation Register($username: String!, $password: String!) {
      register(username: $username, password: $password) {
        message
        user { id username }
      }
    }
  `;
  const data = await graphqlRequest(query, { username, password });
  return data.register;
};

export const logout = async () => {
  const query = `
    mutation Logout {
      logout
    }
  `;
  const data = await graphqlRequest(query);
  return data.logout;
};

export const fetchTasks = async (status = "all") => {
  const query = `
    query GetTasks($status: String) {
      getTasks(status: $status) {
        id
        title
        status
        dueDate
        attachments
      }
    }
  `;
  const data = await graphqlRequest(query, { status });
  return data.getTasks;
};

export const createTask = async (taskData) => {
  const query = `
    mutation CreateTask($title: String!, $status: String!, $dueDate: String, $files: [FileInput]) {
      createTask(title: $title, status: $status, dueDate: $dueDate, files: $files) {
        id
        title
        status
        dueDate
        attachments
      }
    }
  `;
  const data = await graphqlRequest(query, taskData);
  return data.createTask;
};

export const updateTask = async (id, updates) => {
  const query = `
    mutation UpdateTask($id: ID!, $title: String, $status: String, $dueDate: String) {
      updateTask(id: $id, title: $title, status: $status, dueDate: $dueDate) {
        id
        title
        status
        dueDate
        attachments
      }
    }
  `;
  const data = await graphqlRequest(query, { id, ...updates });
  return data.updateTask;
};

export const deleteTask = async (id) => {
  const query = `
    mutation DeleteTask($id: ID!) {
      deleteTask(id: $id)
    }
  `;
  const data = await graphqlRequest(query, { id });
  return data.deleteTask;
};

export const fetchTaskFiles = async (taskId) => {
  const query = `
    query GetFiles($taskId: ID!) {
      getTaskFiles(taskId: $taskId)
    }
  `;
  const data = await graphqlRequest(query, { taskId });
  return data.getTaskFiles;
};

export const addTaskFiles = async (taskId, files) => {
  const query = `
    mutation AddFiles($taskId: ID!, $files: [FileInput]!) {
      addFilesToTask(taskId: $taskId, files: $files) {
        attachments
      }
    }
  `;
  const data = await graphqlRequest(query, { taskId, files });
  return data.addFilesToTask.attachments;
};

export const deleteTaskFile = async (taskId, filename) => {
  const query = `
    mutation DeleteFile($taskId: ID!, $filename: String!) {
      deleteFile(taskId: $taskId, filename: $filename) {
        attachments
      }
    }
  `;
  const data = await graphqlRequest(query, { taskId, filename });
  return data.deleteFile.attachments;
};