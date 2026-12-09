const API = "https://jsonplaceholder.typicode.com";

const data = {
  users: [],
  posts: [],
  todos: []
};

let view = "users";
let page = 1;

const $ = (id) => document.getElementById(id);
const size = 7;
const customUserProfiles = [
  ["Mohan", "mohan@gmail.com", "Mohan Solutions", "+91 98765 ****"],
  ["Rinki", "rinki@gmail.com", "Rinki Technologies", "+91 98765 ****"],
  ["Pooja", "pooja@gmail.com", "Pooja Digital", "+91 98765 ****"],
  ["Kirti", "kirti@gmail.com", "Kirti Innovations", "+91 98765 ****"],
  ["Sachin", "sachin@gmail.com", "Sachin Systems", "+91 98765 ****"],
  ["Aarav", "aarav@gmail.com", "Aarav Enterprises", "+91 98765 ****"],
  ["Garima", "garima@gmail.com", "Garima Media", "+91 98765 ****"],
  ["Garvit", "garvit@gmail.com", "Garvit Solutions", "+91 98765 ****"],
  ["Shivani", "shivani@gmail.com", "Shivani Design", "+91 98765 ****"],
  ["Amrit", "amrit@gmail.com", "Amrit Services", "+91 98765 ****"]
];
const itPostTitles = [
  "Building a Secure REST API",
  "Introduction to Cloud Computing",
  "Top Cybersecurity Practices",
  "Getting Started with React",
  "Database Optimization Techniques",
  "Deploying Apps on AWS",
  "Understanding Artificial Intelligence",
  "Best Practices for JavaScript",
  "Creating a Responsive Web Design",
  "Introduction to DevOps",
  "API Integration with Fetch",
  "Working with SQL Databases",
  "Machine Learning Fundamentals",
  "Protecting Data with Encryption",
  "Modern Frontend Development",
  "Managing Git and GitHub",
  "Testing Web Applications",
  "Introduction to Node.js",
  "Serverless Application Basics",
  "Improving Software Performance"
];
const itTaskTitles = [
  "Review API security requirements",
  "Update database backup schedule",
  "Fix responsive layout issues",
  "Test authentication workflow",
  "Optimize database queries",
  "Deploy application to staging",
  "Review pull request changes",
  "Configure cloud server",
  "Add input validation",
  "Update dependency packages",
  "Create REST API documentation",
  "Monitor application logs",
  "Improve page loading speed",
  "Set up automated tests",
  "Fix cross-browser compatibility",
  "Implement password encryption",
  "Configure CI/CD pipeline",
  "Review cybersecurity vulnerabilities",
  "Create database migration",
  "Update system documentation"
];

function customizeUsers(users) {
  return customUserProfiles.map((profile, index) => {
    const [name, email, companyName, phone] = profile;
    const original = users[index] || {};

    return {
      ...original,
      id: original.id || index + 1,
      name,
      username: name.toLowerCase(),
      email,
      company: {
        ...original.company,
        name: companyName
      },
      phone
    };
  });
}

function customizePosts(posts) {
  return posts.map((post, index) => ({
    ...post,
    id: index + 1,
    userId: (index % customUserProfiles.length) + 1,
    title: itPostTitles[index % itPostTitles.length],
    body: "IT-focused dashboard content for software and technology users."
  }));
}

function customizeTodos(todos) {
  return todos.map((todo, index) => ({
    ...todo,
    id: index + 1,
    userId: (index % customUserProfiles.length) + 1,
    title: itTaskTitles[index % itTaskTitles.length]
  }));
}

function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(
    () => $("toast").classList.remove("show"),
    2200
  );
}

function endpoint(id, ok) {
  $(id).textContent = ok ? "Connected" : "Failed";
  $(id).style.color = ok ? "#35d4e3" : "#d71920";
}

async function get(path, id) {
  try {
    const response = await fetch(`${API}/${path}`);

    if (!response.ok) {
      throw Error(`HTTP ${response.status}`);
    }

    const json = await response.json();
    endpoint(id, true);
    return json;
  } catch (error) {
    endpoint(id, false);
    throw error;
  }
}

async function load() {
  if ($("refresh").disabled) {
    return;
  }

  $("refresh").disabled = true;
  $("refresh").textContent = "Loading...";
  $("apiStatus").textContent = "Connecting API";
  $("dot").classList.remove("online");
  $("tbody").innerHTML =
    '<tr><td colspan="4" class="loading">Loading data from API...</td></tr>';

  const results = await Promise.allSettled([
    get("users", "eu"),
    get("posts", "ep"),
    get("todos", "et")
  ]);

  ["users", "posts", "todos"].forEach((key, index) => {
    data[key] =
      results[index].status === "fulfilled"
        ? results[index].value
        : [];
  });

  data.users = customizeUsers(data.users);
  data.posts = customizePosts(data.posts);
  data.todos = customizeTodos(data.todos);

  $("usersTotal").textContent = data.users.length;
  $("postsTotal").textContent = data.posts.length;
  $("todosTotal").textContent = data.todos.length;
  $("doneTotal").textContent =
    data.todos.filter((todo) => todo.completed).length;
  $("userCount").textContent = data.users.length;

  const ok = results.filter(
    (result) => result.status === "fulfilled"
  ).length;

  $("apiStatus").textContent =
    ok === 3
      ? "API Connected"
      : ok
        ? "Partial connection"
        : "Connection failed";

  if (ok === 3) {
    $("dot").classList.add("online");
  }

  $("updated").textContent =
    "Updated " +
    new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });

  $("refresh").disabled = false;
  $("refresh").textContent = "↻ Refresh Data";
  page = 1;
  render();

  toast(
    ok === 3
      ? "API data loaded successfully"
      : "Some API endpoints failed. Try refreshing."
  );
}

function esc(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character]
  );
}

function render() {
  const heads = {
    users:
      "<tr><th>USER</th><th>EMAIL</th><th>COMPANY</th><th>PHONE</th></tr>",
    posts:
      "<tr><th>POST TITLE</th><th>USER ID</th><th>POST ID</th><th>STATUS</th></tr>",
    todos:
      "<tr><th>TASK</th><th>USER ID</th><th>TASK ID</th><th>STATUS</th></tr>"
  };

  $("thead").innerHTML = heads[view];

  $("tableTitle").textContent = {
    users: "Users Directory",
    posts: "Latest Posts",
    todos: "Task Manager"
  }[view];

  $("filter").style.display =
    view === "todos" ? "block" : "none";

  const query = $("search").value.toLowerCase();
  const filter = $("filter").value;

  const rows = data[view].filter((item) => {
    const searchableText =
      view === "users"
        ? `${item.name} ${item.username} ${item.email} ${item.company.name}`
        : view === "posts"
          ? `${item.title} ${item.body} ${item.userId}`
          : `${item.title} ${item.userId}`;

    const matchesSearch =
      searchableText.toLowerCase().includes(query);

    const matchesFilter =
      view !== "todos" ||
      filter === "all" ||
      (filter === "completed" && item.completed) ||
      (filter === "pending" && !item.completed);

    return matchesSearch && matchesFilter;
  });

  const pages = Math.max(1, Math.ceil(rows.length / size));
  page = Math.min(page, pages);

  const shown = rows.slice(
    (page - 1) * size,
    page * size
  );

  $("tbody").innerHTML =
    shown.length
      ? shown
          .map((item) => {
            if (view === "users") {
              const initials = item.name
                .split(" ")
                .slice(0, 2)
                .map((word) => word[0])
                .join("");

              return `
                <tr>
                  <td>
                    <div class="user">
                      <span class="avatar">${esc(initials)}</span>
                      <div>
                        <b>${esc(item.name)}</b>
                        <small>@${esc(item.username)}</small>
                      </div>
                    </div>
                  </td>
                  <td>${esc(item.email)}</td>
                  <td>${esc(item.company.name)}</td>
                  <td>${esc(item.phone)}</td>
                </tr>
              `;
            }

            if (view === "posts") {
              return `
                <tr>
                  <td>${esc(item.title.slice(0, 55))}</td>
                  <td>#${item.userId}</td>
                  <td>#${item.id}</td>
                  <td><span class="pill">Published</span></td>
                </tr>
              `;
            }

            return `
              <tr>
                <td>${esc(item.title.slice(0, 58))}</td>
                <td>#${item.userId}</td>
                <td>#${item.id}</td>
                <td>
                  <span class="pill ${item.completed ? "" : "pending"}">
                    ${item.completed ? "Completed" : "Pending"}
                  </span>
                </td>
              </tr>
            `;
          })
          .join("")
      : `
          <tr>
            <td colspan="4" class="loading">
              No matching records found, or API data is unavailable.
            </td>
          </tr>
        `;

  $("count").textContent =
    rows.length
      ? `Showing ${(page - 1) * size + 1}–${Math.min(
          page * size,
          rows.length
        )} of ${rows.length} records`
      : "0 records";

  $("page").textContent = `${page} / ${pages}`;
  $("prev").disabled = page <= 1;
  $("next").disabled = page >= pages;
}

document.querySelectorAll(".nav").forEach((button) => {
  button.addEventListener("click", () => {
    view = button.dataset.view;
    page = 1;

    document.querySelectorAll(".nav").forEach((nav) => {
      nav.classList.toggle("active", nav === button);
    });

    $("title").textContent = {
      users: "Users Directory",
      posts: "Posts Management",
      todos: "Task Manager"
    }[view];

    $("crumb").textContent = view.toUpperCase();
    $("search").value = "";
    $("filter").value = "all";
    render();
    $("sidebar").classList.remove("open");
  });
});

$("search").addEventListener("input", () => {
  page = 1;
  render();
});

$("filter").addEventListener("change", () => {
  page = 1;
  render();
});

$("prev").addEventListener("click", () => {
  page--;
  render();
});

$("next").addEventListener("click", () => {
  page++;
  render();
});

$("refresh").addEventListener("click", load);

$("menu").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

$("date").textContent =
  new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });

load();