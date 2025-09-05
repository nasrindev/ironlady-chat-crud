const API_BASE = "http://localhost:4000/api";

export async function chat(message) {
  const resp = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ message })
  });
  return resp.json();
}

export async function fetchCourses() {
  const r = await fetch(`${API_BASE}/courses`);
  return r.json();
}
export async function createCourse(payload) {
  const r = await fetch(`${API_BASE}/courses`, {
    method: "POST",
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  });
  return r.json();
}
export async function updateCourse(id, payload) {
  const r = await fetch(`${API_BASE}/courses/${id}`, {
    method: "PUT",
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  });
  return r.json();
}
export async function deleteCourse(id) {
  const r = await fetch(`${API_BASE}/courses/${id}`, { method: "DELETE" });
  return r.json();
}
