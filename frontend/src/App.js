import React, { useEffect, useState } from "react";
import * as api from "./Api";

export default function App(){
  // Chatbot state
  const [msg, setMsg] = useState("");
  const [chatLog, setChatLog] = useState([]);

  // Courses
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState({ title:"", description:"", duration:"", mode:"", mentors:"", certification:"" });
  const [editingId, setEditingId] = useState(null);

  useEffect(()=>{ loadCourses() }, []);

  async function loadCourses(){
    const data = await api.fetchCourses();
    setCourses(data);
  }

  async function submitChat(e){
    e && e.preventDefault();
    if (!msg.trim()) return;
    setChatLog(log=>[...log, {role:"user", text: msg}]);
    setMsg("");
    const res = await api.chat(msg);
    setChatLog(log=>[...log, {role:"assistant", text: res.answer || "No reply"}]);
  }

  async function submitCourse(e){
    e && e.preventDefault();
    if (!form.title.trim()) return alert("Title required");
    if (editingId){
      await api.updateCourse(editingId, form);
      setEditingId(null);
    } else {
      await api.createCourse(form);
    }
    setForm({ title:"", description:"", duration:"", mode:"", mentors:"", certification:"" });
    loadCourses();
  }

  async function editCourse(c){
    setEditingId(c.id);
    setForm({ title:c.title, description:c.description, duration:c.duration, mode:c.mode, mentors:c.mentors, certification:c.certification });
    window.scrollTo(0,0);
  }

  async function removeCourse(id){
    if (!window.confirm("Delete course?")) return;
    await api.deleteCourse(id);
    loadCourses();
  }

  return (
    <div className="container">
      <h1>Iron Lady — Demo</h1>

      <section className="panel">
        <h2>Task 1: Chatbot (FAQ)</h2>
        <form onSubmit={submitChat}>
          <input value={msg} onChange={e=>setMsg(e.target.value)} placeholder="Ask about the program (e.g., duration, mode, certificate)"/>
          <button type="submit">Ask</button>
        </form>
        <div className="chatbox">
          {chatLog.map((c, i)=>(
            <div key={i} className={c.role==="user" ? "user-msg":"assistant-msg"}>
              <b>{c.role}:</b> {c.text}
            </div>
          ))}
        </div>
        <p className="hint">FAQ knowledge base + optional AI fallback (if backend has OPENAI_API_KEY)</p>
      </section>

      <section className="panel">
        <h2>Task 2: Course Management (CRUD)</h2>
        <form onSubmit={submitCourse} className="course-form">
          <input placeholder="Title" value={form.title} onChange={e=>setForm({...form, title:e.target.value})}/>
          <input placeholder="Duration" value={form.duration} onChange={e=>setForm({...form, duration:e.target.value})}/>
          <input placeholder="Mode (online/onsite)" value={form.mode} onChange={e=>setForm({...form, mode:e.target.value})}/>
          <input placeholder="Mentors (comma separated)" value={form.mentors} onChange={e=>setForm({...form, mentors:e.target.value})}/>
          <input placeholder="Certification" value={form.certification} onChange={e=>setForm({...form, certification:e.target.value})}/>
          <textarea placeholder="Description" value={form.description} onChange={e=>setForm({...form, description:e.target.value})}></textarea>
          <div style={{display:"flex", gap:8}}>
            <button type="submit">{editingId ? "Update course" : "Create course"}</button>
            {editingId && <button type="button" onClick={()=>{ setEditingId(null); setForm({ title:"", description:"", duration:"", mode:"", mentors:"", certification:"" }) }}>Cancel</button>}
          </div>
        </form>

        <h3>Courses</h3>
        <div className="course-list">
          {courses.length===0 ? <p>No courses yet.</p> : courses.map(c => (
            <div key={c.id} className="course">
              <h4>{c.title} <small>({c.mode} • {c.duration})</small></h4>
              <p>{c.description}</p>
              <p><b>Mentors:</b> {c.mentors} • <b>Certification:</b> {c.certification}</p>
              <div className="course-actions">
                <button onClick={()=>editCourse(c)}>Edit</button>
                <button onClick={()=>removeCourse(c.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
