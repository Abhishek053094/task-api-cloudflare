/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

export default {
  async fetch(request: Request, env: any): Promise<Response> {
    const url = new URL(request.url);

    // Root
    if (request.method === "GET" && url.pathname === "/") {
      return new Response(
        JSON.stringify({ message: "Task API running" }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    // Health
    if (request.method === "GET" && url.pathname === "/health") {
      return new Response("OK", { status: 200 });
    }
//CREATE READ UPDATE DELETE CRUD OPERATION 
    // --------------------
    // CREATE TASK
    // POST /tasks
    // --------------------
    if (request.method === "POST" && url.pathname === "/tasks") {
      const body = await request.json();
      const { userId, title } = body;

      if (!userId || !title) {
        return new Response("Invalid data", { status: 400 });
      }

      const key = `tasks:${userId}`;
      const existing = await env.USER_PREFS.get(key);
      const tasks = existing ? JSON.parse(existing) : [];

      const newTask = {
        id: crypto.randomUUID(),
        title,
        done: false,
        createdAt: new Date().toISOString()
      };

      tasks.push(newTask);
      await env.USER_PREFS.put(key, JSON.stringify(tasks));

      return new Response(JSON.stringify(newTask), {
        headers: { "Content-Type": "application/json" }
      });
    }

    // --------------------
    // GET TASKS
    // --------------------
    if (request.method === "GET" && url.pathname.startsWith("/tasks/")) {
      const userId = url.pathname.split("/")[2];
      const key = `tasks:${userId}`;

      const data = await env.USER_PREFS.get(key);
      const tasks = data ? JSON.parse(data) : [];

      return new Response(JSON.stringify(tasks), {
        headers: { "Content-Type": "application/json" }
      });
    }
	
	// --------------------
// UPDATE TASK

// --------------------
if (request.method === "PUT" && url.pathname.startsWith("/tasks/")) {
  const parts = url.pathname.split("/");

  if (parts.length < 4) {
    return new Response("Invalid URL", { status: 400 });
  }

  const userId = parts[2];
  const taskId = parts[3];

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const key = `tasks:${userId}`;
  const raw = await env.USER_PREFS.get(key);
  const tasks = raw ? JSON.parse(raw) : [];

  let found = false;

  const updatedTasks = tasks.map((task: any) => {
    if (task.id === taskId) {
      found = true;
      return {
        ...task,
        title: body.title ?? task.title,
        done: body.done ?? task.done
      };
    }
    return task;
  });

  if (!found) {
    return new Response("Task not found", { status: 404 });
  }

  await env.USER_PREFS.put(key, JSON.stringify(updatedTasks));

  return new Response(
    JSON.stringify({ message: "Task updated" }),
    { headers: { "Content-Type": "application/json" } }
  );
}

	
    // --------------------
    // DELETE TASK
    // --------------------
    if (
      request.method === "DELETE" &&
      url.pathname.startsWith("/tasks/")
    ) {
      const parts = url.pathname.split("/");
      const userId = parts[2];
      const taskId = parts[3];

      if (!userId || !taskId) {
        return new Response("Invalid request", { status: 400 });
      }

      const key = `tasks:${userId}`;
      const data = await env.USER_PREFS.get(key);
      const tasks = data ? JSON.parse(data) : [];

      const updatedTasks = tasks.filter((t: any) => t.id !== taskId);
      await env.USER_PREFS.put(key, JSON.stringify(updatedTasks));

      return new Response(
        JSON.stringify({ message: "Task deleted" }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response("Not Found", { status: 404 });
  }
};
