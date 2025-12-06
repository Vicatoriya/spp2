const express = require("express");
const { ApolloServer, gql } = require("apollo-server-express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const { SECRET_KEY } = require("./authMiddleware");
const users = require("./users"); 

let tasks = [];

const getUserFromToken = (token) => {
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET_KEY);
  } catch (e) {
    return null;
  }
};

const saveFiles = (files) => {
  const savedNames = [];
  if (!files || files.length === 0) return savedNames;
  
  const uploadDir = path.join(__dirname, "uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

  for (const file of files) {
    const filePath = path.join(uploadDir, file.name);
    // Декодируем base64 строку в буфер
    const buffer = Buffer.from(file.content, "base64");
    fs.writeFileSync(filePath, buffer);
    savedNames.push(file.name);
  }
  return savedNames;
};

const authenticated = (next) => (root, args, context, info) => {
  if (!context.user) {
    throw new Error("Не авторизован");
  }
  return next(root, args, context, info);
};

const typeDefs = gql`
  type User {
    id: ID!
    username: String!
  }

  type Task {
    id: ID!
    title: String!
    dueDate: String
    status: String!
    attachments: [String!]!
  }

  # Входной тип для загрузки файлов (имя + base64 контент)
  input FileInput {
    name: String!
    content: String! 
  }

  type AuthPayload {
    message: String!
    user: User
  }

  type Query {
    me: User
    getTasks(status: String): [Task!]!
    getTaskFiles(taskId: ID!): [String!]!
  }

  type Mutation {
    # Публичные методы
    register(username: String!, password: String!): AuthPayload!
    login(username: String!, password: String!): AuthPayload!
    logout: Boolean!
    
    # Защищенные методы (требуют авторизации)
    createTask(title: String!, status: String!, dueDate: String, files: [FileInput]): Task!
    updateTask(id: ID!, title: String, status: String, dueDate: String): Task!
    deleteTask(id: ID!): ID!
    
    addFilesToTask(taskId: ID!, files: [FileInput]!): Task!
    deleteFile(taskId: ID!, filename: String!): Task!
  }
`;

const resolvers = {
  Query: {
    me: authenticated((_, __, { user }) => {
      return { id: user.id, username: user.username };
    }),

    getTasks: authenticated((_, { status }, { user }) => {
      if (status && status !== "all") {
        return tasks.filter(t => t.status === status);
      }
      return tasks;
    }),

    getTaskFiles: authenticated((_, { taskId }) => {
      const task = tasks.find(t => t.id === taskId);
      if (!task) throw new Error("Задача не найдена");
      return task.attachments;
    })
  },

  Mutation: {
    register: async (_, { username, password }, { res }) => {
      if (!username || !password) throw new Error("Имя и пароль обязательны");
      if (users.find(u => u.username === username)) throw new Error("Пользователь уже существует");

      const passwordHash = await bcrypt.hash(password, 10);
      const newUser = { id: Date.now().toString(), username, passwordHash };
      users.push(newUser);

      const token = jwt.sign({ id: newUser.id, username: newUser.username }, SECRET_KEY, { expiresIn: "1h" });
      res.cookie("token", token, { httpOnly: true, secure: false, sameSite: "lax" });

      return { message: "Пользователь зарегистрирован", user: newUser };
    },

    login: async (_, { username, password }, { res }) => {
      const user = users.find(u => u.username === username);
      if (!user) throw new Error("Неверные учетные данные");

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) throw new Error("Неверные учетные данные");

      const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY, { expiresIn: "1h" });
      res.cookie("token", token, { httpOnly: true, secure: false, sameSite: "lax" });

      return { message: "Успешный вход", user };
    },

    logout: (_, __, { res }) => {
      res.clearCookie("token");
      return true;
    },

    createTask: authenticated((_, { title, status, dueDate, files }) => {
      const attachments = saveFiles(files);
      const newTask = { 
        id: Date.now().toString(), 
        title, 
        dueDate: dueDate || "", 
        status, 
        attachments 
      };
      tasks.push(newTask);
      return newTask;
    }),

    updateTask: authenticated((_, { id, ...updates }) => {
      const task = tasks.find(t => t.id === id);
      if (!task) throw new Error("Задача не найдена");
      Object.assign(task, updates);
      return task;
    }),

    deleteTask: authenticated((_, { id }) => {
      const index = tasks.findIndex(t => t.id === id);
      if (index === -1) throw new Error("Задача не найдена");

      // Удаление файлов с диска
      tasks[index].attachments.forEach(file => {
        const filePath = path.join(__dirname, "uploads", file);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      });

      const deleted = tasks.splice(index, 1)[0];
      return deleted.id;
    }),

    addFilesToTask: authenticated((_, { taskId, files }) => {
      const task = tasks.find(t => t.id === taskId);
      if (!task) throw new Error("Задача не найдена");

      const newAttachments = saveFiles(files);
      task.attachments = task.attachments.concat(newAttachments);
      return task;
    }),

    deleteFile: authenticated((_, { taskId, filename }) => {
      const task = tasks.find(t => t.id === taskId);
      if (!task) throw new Error("Задача не найдена");

      const fileIndex = task.attachments.indexOf(filename);
      if (fileIndex === -1) throw new Error("Файл не найден");

      const filePath = path.join(__dirname, "uploads", filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

      task.attachments.splice(fileIndex, 1);
      return task;
    })
  }
};

async function startServer() {
  const app = express();
  
  app.use(cookieParser());
  app.use(express.json({ limit: "50mb" })); 
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: ({ req, res }) => {
      const token = req.cookies.token;
      const user = getUserFromToken(token);
      return { req, res, user };
    },
  });

  await server.start();

  server.applyMiddleware({ 
    app, 
    cors: { origin: "http://localhost:5173", credentials: true },
    bodyParserConfig: false 
  });

  app.listen(3000, () => {
    console.log(`✅ Server running at http://localhost:3000${server.graphqlPath}`);
  });
}

startServer();