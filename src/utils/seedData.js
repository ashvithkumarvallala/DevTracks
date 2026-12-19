import { LEARNING_CATEGORIES } from './constants';

const today = new Date();
const daysAgo = (days) => {
  const d = new Date(today);
  d.setDate(d.getDate() - days);
  return d.toISOString();
};
const daysFromNow = (days) => {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

export const INITIAL_STATE = {
  profile: {
    name: 'Alex',
    role: 'Full-Stack & ML Learner',
    streak: 12,
    totalHours: 148,
  },
  preferences: {
    theme: 'light',
  },
  categories: LEARNING_CATEGORIES,
  topics: [
    // Python (5/7 completed = 71%)
    { id: 'py-1', categoryId: 'python', title: 'Python Syntax & Control Flow', completed: true, hours: 6, completedAt: daysAgo(18) },
    { id: 'py-2', categoryId: 'python', title: 'Functions, Closures & Decorators', completed: true, hours: 8, completedAt: daysAgo(12) },
    { id: 'py-3', categoryId: 'python', title: 'OOP & Magic Methods', completed: true, hours: 9, completedAt: daysAgo(9) },
    { id: 'py-4', categoryId: 'python', title: 'File Handling & Exceptions', completed: true, hours: 5, completedAt: daysAgo(6) },
    { id: 'py-5', categoryId: 'python', title: 'Asyncio & Concurrency Basics', completed: true, hours: 7, completedAt: daysAgo(1) },
    { id: 'py-6', categoryId: 'python', title: 'Unit Testing with pytest', completed: false, hours: 4, completedAt: null },
    { id: 'py-7', categoryId: 'python', title: 'FastAPI REST Services', completed: false, hours: 8, completedAt: null },

    // Web Development (6/7 completed = 86%)
    { id: 'web-1', categoryId: 'web-dev', title: 'Semantic HTML5 & Accessibility', completed: true, hours: 5, completedAt: daysAgo(24) },
    { id: 'web-2', categoryId: 'web-dev', title: 'Modern CSS Grid & Flexbox', completed: true, hours: 7, completedAt: daysAgo(20) },
    { id: 'web-3', categoryId: 'web-dev', title: 'JavaScript ES6+ & Promises', completed: true, hours: 10, completedAt: daysAgo(14) },
    { id: 'web-4', categoryId: 'web-dev', title: 'React Hooks & Context API', completed: true, hours: 12, completedAt: daysAgo(3) },
    { id: 'web-5', categoryId: 'web-dev', title: 'React Router & Protected Views', completed: true, hours: 6, completedAt: daysAgo(2) },
    { id: 'web-6', categoryId: 'web-dev', title: 'REST APIs & Fetch Caching', completed: true, hours: 8, completedAt: daysAgo(0) },
    { id: 'web-7', categoryId: 'web-dev', title: 'Performance & Code Splitting', completed: false, hours: 6, completedAt: null },

    // Java (2/5 completed = 40%)
    { id: 'jv-1', categoryId: 'java', title: 'Core Java & JVM Fundamentals', completed: true, hours: 8, completedAt: daysAgo(16) },
    { id: 'jv-2', categoryId: 'java', title: 'Collections Framework Deep Dive', completed: true, hours: 9, completedAt: daysAgo(7) },
    { id: 'jv-3', categoryId: 'java', title: 'Streams API & Lambdas', completed: false, hours: 7, completedAt: null },
    { id: 'jv-4', categoryId: 'java', title: 'Multithreading & Executors', completed: false, hours: 10, completedAt: null },
    { id: 'jv-5', categoryId: 'java', title: 'Spring Boot Starter API', completed: false, hours: 12, completedAt: null },

    // DSA (3/5 completed = 60%)
    { id: 'dsa-1', categoryId: 'dsa', title: 'Arrays, Strings & Two Pointers', completed: true, hours: 9, completedAt: daysAgo(11) },
    { id: 'dsa-2', categoryId: 'dsa', title: 'Linked Lists, Stacks & Queues', completed: true, hours: 8, completedAt: daysAgo(5) },
    { id: 'dsa-3', categoryId: 'dsa', title: 'Binary Trees & BFS/DFS', completed: true, hours: 10, completedAt: daysAgo(1) },
    { id: 'dsa-4', categoryId: 'dsa', title: 'Graphs & Shortest Path', completed: false, hours: 11, completedAt: null },
    { id: 'dsa-5', categoryId: 'dsa', title: 'Dynamic Programming Patterns', completed: false, hours: 14, completedAt: null },

    // Machine Learning (4/5 completed = 80%)
    { id: 'ml-1', categoryId: 'ml', title: 'NumPy & Pandas Data Wrangling', completed: true, hours: 8, completedAt: daysAgo(15) },
    { id: 'ml-2', categoryId: 'ml', title: 'Linear & Logistic Regression', completed: true, hours: 9, completedAt: daysAgo(10) },
    { id: 'ml-3', categoryId: 'ml', title: 'Decision Trees & Random Forests', completed: true, hours: 8, completedAt: daysAgo(4) },
    { id: 'ml-4', categoryId: 'ml', title: 'Model Evaluation & Cross-Validation', completed: true, hours: 6, completedAt: daysAgo(2) },
    { id: 'ml-5', categoryId: 'ml', title: 'Neural Networks with PyTorch', completed: false, hours: 12, completedAt: null },
  ],
  tasks: [
    {
      id: 'task-1',
      title: 'Solve 3 Sliding Window problems',
      category: 'DSA',
      priority: 'high',
      completed: false,
      createdAt: daysAgo(0),
    },
    {
      id: 'task-2',
      title: 'Finish React Router layout exercise',
      category: 'Web Dev',
      priority: 'high',
      completed: true,
      createdAt: daysAgo(0),
    },
    {
      id: 'task-3',
      title: 'Read PyTorch Autograd notes',
      category: 'ML',
      priority: 'medium',
      completed: false,
      createdAt: daysAgo(0),
    },
    {
      id: 'task-4',
      title: 'Write pytest fixtures for scraper',
      category: 'Python',
      priority: 'medium',
      completed: true,
      createdAt: daysAgo(0),
    },
    {
      id: 'task-5',
      title: 'Review Java Streams collect() examples',
      category: 'Java',
      priority: 'low',
      completed: false,
      createdAt: daysAgo(1),
    },
    {
      id: 'task-6',
      title: 'Refactor dashboard card CSS variables',
      category: 'Web Dev',
      priority: 'high',
      completed: true,
      createdAt: daysAgo(1),
    },
    {
      id: 'task-7',
      title: 'Implement BFS traversal in Python',
      category: 'DSA',
      priority: 'high',
      completed: true,
      createdAt: daysAgo(2),
    },
    {
      id: 'task-8',
      title: 'Document REST API error schema',
      category: 'Web Dev',
      priority: 'low',
      completed: false,
      createdAt: daysAgo(2),
    },
  ],
  goals: [
    {
      id: 'goal-1',
      title: 'Complete Graph Algorithms Module',
      timeframe: 'Weekly',
      target: 10,
      current: 6,
      unit: 'problems',
      dueDate: daysFromNow(2),
      dueTime: '08:00 pm',
    },
    {
      id: 'goal-2',
      title: 'Build FastAPI + React Mini App',
      timeframe: 'Monthly',
      target: 5,
      current: 3,
      unit: 'milestones',
      dueDate: daysFromNow(6),
      dueTime: '06:30 pm',
    },
    {
      id: 'goal-3',
      title: 'Train First PyTorch Classifier',
      timeframe: 'Monthly',
      target: 4,
      current: 1,
      unit: 'notebooks',
      dueDate: daysFromNow(11),
      dueTime: '02:00 pm',
    },
    {
      id: 'goal-4',
      title: 'Java Collections & Streams Sprint',
      timeframe: 'Weekly',
      target: 6,
      current: 4,
      unit: 'lessons',
      dueDate: daysFromNow(14),
      dueTime: '04:00 pm',
    },
  ],
  activity: {
    week: [
      { period: 'Mon', coding: 3.2, dsa: 1.5, web: 2.1, ml: 1.1 },
      { period: 'Tue', coding: 2.8, dsa: 2.0, web: 1.8, ml: 1.4 },
      { period: 'Wed', coding: 3.6, dsa: 1.8, web: 2.6, ml: 1.0 },
      { period: 'Thu', coding: 3.1, dsa: 2.4, web: 2.2, ml: 1.6 },
      { period: 'Fri', coding: 4.0, dsa: 1.9, web: 3.0, ml: 1.5 },
      { period: 'Sat', coding: 4.4, dsa: 2.8, web: 2.7, ml: 2.0 },
      { period: 'Sun', coding: 3.7, dsa: 2.2, web: 2.4, ml: 1.7 },
    ],
    month: [
      { period: 'Aug', coding: 34, dsa: 18, web: 26, ml: 12 },
      { period: 'W2', coding: 38, dsa: 22, web: 23, ml: 15 },
      { period: 'W3', coding: 32, dsa: 25, web: 28, ml: 18 },
      { period: 'Sep', coding: 36, dsa: 21, web: 24, ml: 11 },
      { period: 'W5', coding: 41, dsa: 17, web: 19, ml: 14 },
      { period: 'W6', coding: 44, dsa: 26, web: 22, ml: 16 },
      { period: 'Oct', coding: 39, dsa: 29, web: 31, ml: 19 },
      { period: 'W8', coding: 42, dsa: 24, web: 27, ml: 15 },
      { period: 'W9', coding: 37, dsa: 28, web: 25, ml: 13 },
      { period: 'Nov', coding: 46, dsa: 32, web: 36, ml: 14 },
    ],
    quarter: [
      { period: 'Jul', coding: 96, dsa: 48, web: 64, ml: 28 },
      { period: 'Aug', coding: 112, dsa: 62, web: 78, ml: 36 },
      { period: 'Sep', coding: 105, dsa: 58, web: 84, ml: 42 },
      { period: 'Oct', coding: 128, dsa: 74, web: 92, ml: 54 },
      { period: 'Nov', coding: 136, dsa: 86, web: 98, ml: 61 },
      { period: 'Dec', coding: 148, dsa: 94, web: 108, ml: 68 },
    ],
  },
};
