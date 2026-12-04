/* ============================================================
   NOTES & ITINERARY — Trip Tracker
   Bergantung pada: data, save(), getTrip(), toast()
   ============================================================ */

let notesTab = "notes";
let editingNoteIndex = -1;
let editingItiIndex = -1;

/* ---------- Helper ---------- */
function ensureNotes(t){
  if(!t.notes) t.notes = [];
  if(!t.itinerary) t.itinerary = [];
  return t;
}

/* ---------- Toggle panel ---------- */
function toggleNotesPanel(){
  const panel = document.getElementById("notesPanel");
  if(!panel) return;
  const isHidden = panel.style.display === "none" || !panel.style.display;
  panel.style.display = isHidden ? "block" : "none";
  if(isHidden){
    const t = getTrip();
    if(t){ ensureNotes(t); renderNotes(); }
  }
}

function tukarNotesTab(tab){
  notesTab = tab;
  editingNoteIndex = -1;
  editingItiIndex = -1;
  document.querySelectorAll(".notes-tab").forEach(b=>{
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  renderNotes();
}

/* ---------- Render ---------- */
function renderNotes(){
  const t = getTrip();
  if(!t) return;
  ensureNotes(t);

  const body = document.getElementById("notesBody");
  if(!body) return;
  body.innerHTML = "";

  if(notesTab === "notes") renderNotesList(t, body);
  else renderItineraryList(t, body);
}

/* ---------- NOTES ---------- */
function renderNotesList(t, body){
  if(t.notes.length === 0){
    body.innerHTML = `<div class="notes-empty">Belum ada nota. Tambah di bawah 👇</div>`;
  }else{
    t.notes.forEach((n, idx)=>{
      const div = document.createElement("div");
      div.className = "note-item";

      if(editingNoteIndex === idx){
        div.innerHTML = `
          <div class="note-check ${n.done?'done':''}" onclick="toggleNoteDone(${idx})">${n.done?'✓':''}</div>
          <input class="note-edit-input" id="noteEditInput" value="${escapeAttr(n.text)}" onkeydown="if(event.key==='Enter')saveNoteEdit(${idx});if(event.key==='Escape')cancelNoteEdit()">
          <div class="note-actions">
            <button class="note-edit" onclick="saveNoteEdit(${idx})" title="Save">💾</button>
            <button class="note-del" onclick="cancelNoteEdit()" title="Cancel">✖️</button>
          </div>
        `;
        body.appendChild(div);
        setTimeout(()=>{
          const inp = document.getElementById("noteEditInput");
          if(inp){ inp.focus(); inp.select(); }
        }, 30);
      }else{
        div.innerHTML = `
          <div class="note-check ${n.done?'done':''}" onclick="toggleNoteDone(${idx})">${n.done?'✓':''}</div>
          <div class="note-text ${n.done?'done':''}">${escapeHtml(n.text)}</div>
          <div class="note-actions">
            <button class="note-edit" onclick="startNoteEdit(${idx})" title="Edit">✏️</button>
            <button class="note-del" onclick="deleteNote(${idx})" title="Delete">🗑️</button>
          </div>
        `;
        body.appendChild(div);
      }
    });
  }

  const add = document.createElement("div");
  add.className = "note-add";
  add.innerHTML = `
    <input id="noteInput" placeholder="Tulis nota / checklist..." autocomplete="off" onkeydown="if(event.key==='Enter')addNote()">
    <button onclick="addNote()">➕</button>
  `;
  body.appendChild(add);
}

function addNote(){
  const t = getTrip(); if(!t) return;
  const input = document.getElementById("noteInput");
  const text = (input?.value||"").trim();
  if(!text) return;
  ensureNotes(t);
  t.notes.push({id:"n_"+Date.now(), text, done:false});
  input.value = "";
  save();
  renderNotes();
}

function toggleNoteDone(idx){
  const t = getTrip(); if(!t) return;
  ensureNotes(t);
  const n = t.notes[idx];
  if(!n) return;
  n.done = !n.done;
  save();
  renderNotes();
}

function deleteNote(idx){
  const t = getTrip(); if(!t) return;
  ensureNotes(t);
  t.notes.splice(idx,1);
  if(editingNoteIndex === idx) editingNoteIndex = -1;
  save();
  renderNotes();
}

function startNoteEdit(idx){
  editingNoteIndex = idx;
  renderNotes();
}
function cancelNoteEdit(){
  editingNoteIndex = -1;
  renderNotes();
}
function saveNoteEdit(idx){
  const t = getTrip(); if(!t) return;
  const inp = document.getElementById("noteEditInput");
  const text = (inp?.value||"").trim();
  if(!text){ if(typeof toast==="function") toast("Nota tidak boleh kosong"); return; }
  ensureNotes(t);
  if(t.notes[idx]) t.notes[idx].text = text;
  editingNoteIndex = -1;
  save();
  renderNotes();
}

/* ---------- ITINERARY ---------- */
function renderItineraryList(t, body){
  if(t.itinerary.length === 0){
    body.innerHTML = `<div class="notes-empty">Belum ada itinerary. Tambah di bawah 👇</div>`;
  }else{
    t.itinerary.forEach((it, idx)=>{
      const div = document.createElement("div");
      div.className = "iti-item";
      div.setAttribute("draggable","true");
      div.dataset.idx = idx;
      div.addEventListener("dragstart", e=>{
        div.classList.add("dragging");
        e.dataTransfer.setData("text/plain", idx);
      });
      div.addEventListener("dragend", ()=>div.classList.remove("dragging"));
      div.addEventListener("dragover", e=>{
        e.preventDefault();
        div.classList.add("drag-over");
      });
      div.addEventListener("dragleave", ()=>div.classList.remove("drag-over"));
      div.addEventListener("drop", e=>{
        e.preventDefault();
        div.classList.remove("drag-over");
        const from = parseInt(e.dataTransfer.getData("text/plain"));
        moveItinerary(from, idx);
      });

      if(editingItiIndex === idx){
        div.innerHTML = `
          <input class="iti-time" id="itiEditTime" value="${escapeAttr(it.time||"")}" style="min-width:70px;border:2px solid var(--ios-blue,#0A84FF);border-radius:8px;padding:4px 6px;font-size:.72rem;font-weight:800;color:var(--ios-blue,#0A84FF);background:rgba(10,132,255,.08);">
          <div class="iti-detail">
            <input id="itiEditDay" value="${escapeAttr(it.day||"")}" placeholder="Hari" style="width:100%;border:2px solid var(--ios-blue,#0A84FF);border-radius:8px;padding:4px 8px;font-size:.72rem;margin-bottom:4px;background:var(--card,#fff);">
            <input id="itiEditActivity" value="${escapeAttr(it.activity||"")}" placeholder="Aktiviti" style="width:100%;border:2px solid var(--ios-blue,#0A84FF);border-radius:8px;padding:6px 8px;font-size:.86rem;background:var(--card,#fff);" onkeydown="if(event.key==='Enter')saveItiEdit(${idx});if(event.key==='Escape')cancelItiEdit()">
          </div>
          <div class="iti-actions">
            <button class="note-edit" onclick="saveItiEdit(${idx})" title="Save">💾</button>
            <button class="note-del" onclick="cancelItiEdit()" title="Cancel">✖️</button>
          </div>
        `;
        body.appendChild(div);
        setTimeout(()=>{
          const inp = document.getElementById("itiEditActivity");
          if(inp){ inp.focus(); inp.select(); }
        },30);
      }else{
        div.innerHTML = `
          <div class="iti-time">${escapeHtml(it.time||"-")}</div>
          <div class="iti-detail">
            <div class="iti-day">${escapeHtml(it.day||"")}</div>
            <div class="iti-activity">${escapeHtml(it.activity||"")}</div>
          </div>
          <div class="iti-actions">
            <button class="iti-move" onclick="moveItinerary(${idx},${idx-1})" ${idx===0?"disabled":""} title="Naik">▲</button>
            <button class="iti-move" onclick="moveItinerary(${idx},${idx+1})" ${idx===t.itinerary.length-1?"disabled":""} title="Turun">▼</button>
            <button class="note-edit" onclick="startItiEdit(${idx})" title="Edit">✏️</button>
            <button class="note-del" onclick="deleteItinerary(${idx})" title="Delete">🗑️</button>
          </div>
        `;
        body.appendChild(div);
      }
    });
  }

  const add = document.createElement("div");
  add.className = "note-add";
  add.innerHTML = `
    <input id="itiDay" placeholder="Hari" style="max-width:80px;" autocomplete="off">
    <input id="itiTime" placeholder="Masa" style="max-width:90px;" autocomplete="off">
    <input id="itiActivity" placeholder="Aktiviti" autocomplete="off" onkeydown="if(event.key==='Enter')addItinerary()">
    <button onclick="addItinerary()">➕</button>
  `;
  body.appendChild(add);
}

function addItinerary(){
  const t = getTrip(); if(!t) return;
  const day = (document.getElementById("itiDay")?.value||"").trim();
  const time = (document.getElementById("itiTime")?.value||"").trim();
  const activity = (document.getElementById("itiActivity")?.value||"").trim();
  if(!activity){ if(typeof toast==="function") toast("Isi aktiviti dahulu"); return; }
  ensureNotes(t);
  t.itinerary.push({id:"i_"+Date.now(), day, time, activity});
  save();
  renderNotes();
}

function deleteItinerary(idx){
  const t = getTrip(); if(!t) return;
  ensureNotes(t);
  t.itinerary.splice(idx,1);
  if(editingItiIndex === idx) editingItiIndex = -1;
  save();
  renderNotes();
}

function moveItinerary(from, to){
  const t = getTrip(); if(!t) return;
  ensureNotes(t);
  if(to<0 || to>=t.itinerary.length || from===to) return;
  const [item] = t.itinerary.splice(from,1);
  t.itinerary.splice(to,0,item);
  save();
  renderNotes();
}

function startItiEdit(idx){
  editingItiIndex = idx;
  renderNotes();
}
function cancelItiEdit(){
  editingItiIndex = -1;
  renderNotes();
}
function saveItiEdit(idx){
  const t = getTrip(); if(!t) return;
  const day = (document.getElementById("itiEditDay")?.value||"").trim();
  const time = (document.getElementById("itiEditTime")?.value||"").trim();
  const activity = (document.getElementById("itiEditActivity")?.value||"").trim();
  if(!activity){ if(typeof toast==="function") toast("Aktiviti tidak boleh kosong"); return; }
  ensureNotes(t);
  if(t.itinerary[idx]){
    t.itinerary[idx].day = day;
    t.itinerary[idx].time = time;
    t.itinerary[idx].activity = activity;
  }
  editingItiIndex = -1;
  save();
  renderNotes();
}

/* ---------- QUICK LOCATION (last-minute) ---------- */
function quickLocationChange(newLocation){
  const t = getTrip(); if(!t) return;
  t.nama = newLocation;
  save();
  if(typeof renderTrip === "function") renderTrip();
  if(typeof renderLanding === "function") renderLanding();
  if(typeof toast === "function") toast("📍 Lokasi dikemas kini: " + newLocation);
}

/* ---------- Escape HTML ---------- */
function escapeHtml(s){
  return String(s||"").replace(/[&<>"']/g, c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}
function escapeAttr(s){
  return String(s||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/'/g,"&#39;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

/* ---------- Init ---------- */
function initNotes(){
  const t = getTrip();
  if(t){ ensureNotes(t); renderNotes(); }
}
