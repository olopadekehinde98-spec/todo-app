"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Todo = {
  id: string;
  title: string;
  completed: boolean;
  user_id: string;
  created_at?: string;
};

type AuthMode = "login" | "signup";

export default function Home() {
  const [task, setTask] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);

  const [userId, setUserId] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authLoading, setAuthLoading] = useState(false);
  const [message, setMessage] = useState("");

  const fetchTodos = async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .eq("user_id", currentUserId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching todos:", error.message);
      setLoading(false);
      return;
    }

    setTodos(data || []);
    setLoading(false);
  };

  const checkUser = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      setUserId(session.user.id);
      fetchTodos(session.user.id);
    } else {
      setUserId(null);
      setTodos([]);
      setLoading(false);
    }
  };

  useEffect(() => {
    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUserId(session.user.id);
        fetchTodos(session.user.id);
      } else {
        setUserId(null);
        setTodos([]);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleAuth = async () => {
    setMessage("");
    setAuthLoading(true);

    if (!email.trim() || !password.trim()) {
      setMessage("Email and password are required.");
      setAuthLoading(false);
      return;
    }

    if (authMode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        setMessage(error.message);
        setAuthLoading(false);
        return;
      }

      setMessage("Signup successful. You can now log in.");
      setAuthLoading(false);
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setAuthLoading(false);
      return;
    }

    setMessage("Login successful.");
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setMessage("Logged out.");
  };

  const addTodo = async () => {
    const trimmedTask = task.trim();

    if (!trimmedTask || !userId) return;

    const newTodo = {
      id: crypto.randomUUID(),
      title: trimmedTask,
      completed: false,
      user_id: userId,
    };

    const { error } = await supabase.from("todos").insert([newTodo]);

    if (error) {
      console.error("Error adding todo:", error.message);
      return;
    }

    setTask("");
    fetchTodos(userId);
  };

  const toggleTodo = async (id: string, completed: boolean) => {
    if (!userId) return;

    const { error } = await supabase
      .from("todos")
      .update({ completed: !completed })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      console.error("Error updating todo:", error.message);
      return;
    }

    fetchTodos(userId);
  };

  const deleteTodo = async (id: string) => {
    if (!userId) return;

    const { error } = await supabase
      .from("todos")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      console.error("Error deleting todo:", error.message);
      return;
    }

    fetchTodos(userId);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      addTodo();
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-100 px-4 py-10">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-lg">
          <p className="text-center text-gray-500">Loading...</p>
        </div>
      </main>
    );
  }

  if (!userId) {
    return (
      <main className="min-h-screen bg-gray-100 px-4 py-10">
        <div className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-lg">
          <h1 className="mb-6 text-center text-3xl font-bold text-gray-800">
            Todo App Auth
          </h1>

          <div className="mb-4 flex rounded-xl bg-gray-100 p-1">
            <button
              onClick={() => setAuthMode("login")}
              className={`flex-1 rounded-xl px-4 py-2 font-medium ${
                authMode === "login"
                  ? "bg-blue-600 text-white"
                  : "text-gray-700"
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setAuthMode("signup")}
              className={`flex-1 rounded-xl px-4 py-2 font-medium ${
                authMode === "signup"
                  ? "bg-blue-600 text-white"
                  : "text-gray-700"
              }`}
            >
              Sign Up
            </button>
          </div>

          <div className="space-y-4">
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-800 outline-none focus:border-blue-500"
            />

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-800 outline-none focus:border-blue-500"
            />

            <button
              onClick={handleAuth}
              disabled={authLoading}
              className="w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                ? "Login"
                : "Create Account"}
            </button>

            {message && (
              <p className="text-center text-sm text-gray-600">{message}</p>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10">
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-lg">
        <div className="mb-6 flex items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-gray-800">Todo List App</h1>
          <button
            onClick={handleLogout}
            className="rounded-xl bg-gray-800 px-4 py-2 font-medium text-white transition hover:bg-black"
          >
            Logout
          </button>
        </div>

        <div className="mb-6 flex gap-3">
          <input
            type="text"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter a task..."
            className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-gray-800 outline-none focus:border-blue-500"
          />
          <button
            onClick={addTodo}
            className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            Add
          </button>
        </div>

        {todos.length === 0 ? (
          <p className="text-center text-gray-500">No tasks yet.</p>
        ) : (
          <ul className="space-y-3">
            {todos.map((todo) => (
              <li
                key={todo.id}
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 p-4"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={todo.completed}
                    onChange={() => toggleTodo(todo.id, todo.completed)}
                    className="h-5 w-5 cursor-pointer"
                  />
                  <span
                    className={`text-lg ${
                      todo.completed
                        ? "text-gray-400 line-through"
                        : "text-gray-800"
                    }`}
                  >
                    {todo.title}
                  </span>
                </div>

                <button
                  onClick={() => deleteTodo(todo.id)}
                  className="rounded-lg bg-red-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-600"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}