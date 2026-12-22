require('dotenv').config();
const PORT = process.env.PORT || 3000;
const express = require('express');
const app = express();

app.use(express.json());

let todos = [
  { id: 1, task: 'Learn Node.js', completed: false },
  { id: 2, task: 'Build CRUD API', completed: false },
];

// GET - Retrieve all todos
app.get('/todos', (req, res) => {
  res.status(200).json(todos);
});

// POST - Create a new todo
app.post('/todos', (req, res) => {
  const newTodo = req.body;
  todos.push(newTodo);
  res.status(201).json(newTodo);
});

// PATCH - Update a todo
app.patch('/todos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const todo = todos.find((t) => t.id === id);

  if (!todo) {
    return res.status(404).json({
      error: 'Todo not found',
    });
  }

  Object.assign(todo, req.body);
  res.status(200).json(todo);
});

// DELETE - Delete a todo
app.delete('/todos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const initialLength = todos.length;

  todos = todos.filter((t) => t.id !== id);

  if (todos.length === initialLength) {
    return res.status(404).json({
      error: 'Todo not found',
    });
  }

  res.status(204).send();
});

app.listen(PORT, () => console.log(`Server on port ${PORT}`));
