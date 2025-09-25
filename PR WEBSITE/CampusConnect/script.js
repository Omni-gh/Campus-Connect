// script.js — Campus Connect (updated full version with save fix)

// ====== DATA HANDLING ======
async function loadData() {
  let data = JSON.parse(localStorage.getItem('campus-data'));
  if (data) return data;
  const res = await fetch('data/clubs.json');
  return await res.json();
}
function saveData(data) {
  localStorage.setItem('campus-data', JSON.stringify(data));
}

// ====== HELPERS ======
function escapeHtml(str) {
  return str ? str.replace(/[&<>"']/g, m =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]) ) : '';
}
function colorForKey(key) {
  const colors = ["#2563eb","#16a34a","#db2777","#f59e0b","#9333ea","#06b6d4","#dc2626"];
  let hash=0; for(let i=0;i<key.length;i++) hash = key.charCodeAt(i)+((hash<<5)-hash);
  return colors[Math.abs(hash)%colors.length];
}

// ====== CARDS ======
function createCard(item, type) {
  const card = document.createElement('div');
  card.className = 'card';
  const color = colorForKey(item.id || item.name);

  card.innerHTML = `
    ${item.image ? `<img src="${item.image}" alt="${escapeHtml(item.name)} logo" style="max-width:80px; border-radius:8px; margin-bottom:8px;">` : ''}
    <h3 style="color:${color}">${escapeHtml(item.name)}</h3>
    <p>${escapeHtml(item.description || '')}</p>
    <div class="card-actions">
      <button class="btn small view-btn" data-id="${item.id}" data-type="${type}">View</button>
    </div>
  `;
  return card;
}

function renderOfficers(officers) {
  if (!officers || officers.length === 0) return '<p class="muted">No officers listed.</p>';
  return `<ul style="list-style:none;padding:0;margin:0">
    ${officers.map(o => `
      <li style="margin-bottom:8px;display:flex;align-items:center;gap:8px">
        ${o.photo ? `<img src="${o.photo}" alt="${escapeHtml(o.name)}" style="width:40px;height:40px;border-radius:50%;object-fit:cover">` : ''}
        <div><strong>${escapeHtml(o.role)}</strong><br>${escapeHtml(o.name)}</div>
      </li>
    `).join('')}
  </ul>`;
}

// ====== CALENDAR ======
function renderCalendar(events,color){
  let initialDate = (events && events.length>0) ? new Date(events[0].date) : new Date();
  let state = { year: initialDate.getFullYear(), month: initialDate.getMonth() };

  function drawCalendar() {
    const { year, month } = state;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month+1, 0).getDate();

    const evMap = {};
    (events||[]).forEach(ev=>{
      if(!ev.date) return;
      const d=new Date(ev.date);
      if(d.getFullYear()===year && d.getMonth()===month){
        if (!evMap[d.getDate()]) evMap[d.getDate()] = [];
        evMap[d.getDate()].push(ev);
      }
    });

    let html=`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <button class="btn mini prev-month">&lt;</button>
        <h3 style="margin:0">${new Date(year, month).toLocaleString('default',{month:'long',year:'numeric'})}</h3>
        <button class="btn mini next-month">&gt;</button>
      </div>
      <table style="width:100%;border-collapse:collapse;text-align:center">
        <thead><tr>
          <th>Sun</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th>
        </tr></thead><tbody><tr>`;

    let day=1;
    for(let i=0;i<firstDay;i++) html+="<td></td>";

    for(let i=firstDay;i<7;i++){
      html+=renderDayCell(day, evMap[day], color);
      day++;
    }
    html+="</tr>";

    while(day<=daysInMonth){
      html+="<tr>";
      for(let i=0;i<7;i++){
        if(day>daysInMonth){ html+="<td></td>"; continue; }
        html+=renderDayCell(day, evMap[day], color);
        day++;
      }
      html+="</tr>";
    }

    html+="</tbody></table>";
    return html;
  }

  const wrapper=document.createElement('div');
  function update(){
    wrapper.innerHTML=drawCalendar();
    wrapper.querySelector('.prev-month').onclick=()=>{
      state.month--; if(state.month<0){ state.month=11; state.year--; } update();
    };
    wrapper.querySelector('.next-month').onclick=()=>{
      state.month++; if(state.month>11){ state.month=0; state.year++; } update();
    };
  }
  update();
  return wrapper.outerHTML;
}
function renderDayCell(day, events, color){
  if (!events) return `<td class="cal-cell" style="padding:6px">${day}</td>`;
  return `
    <td class="cal-cell" style="padding:6px;background:${color};color:#fff;border-radius:6px"
        title="${events.map(ev=>`${escapeHtml(ev.title)}: ${escapeHtml(ev.description||'')}`).join(' | ')}">
      ${day}<br>
      ${events.map(ev=>`<small>${escapeHtml(ev.title)}</small>`).join('<br>')}
    </td>`;
}

// ====== MODAL ======
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');
if (modalClose) modalClose.onclick = ()=> modal.classList.remove('show');

function showDetail(item) {
  const color = colorForKey(item.id || item.name);
  const overviewTab = `
    ${item.image ? `<img src="${item.image}" alt="${escapeHtml(item.name)} logo" style="max-width:120px; border-radius:8px; margin-bottom:12px;">` : ''}
    <h2 style="color:${color}">${escapeHtml(item.name)}</h2>
    <p>${escapeHtml(item.description || '')}</p>
  `;
  const officersTab = renderOfficers(item.officers);
  const calendarTab = renderCalendar(item.events,color);

  modalBody.innerHTML = `
    <div class="tabs">
      <button class="btn mini tab-btn active" data-tab="overview">Overview</button>
      <button class="btn mini tab-btn" data-tab="officers">Officers</button>
      <button class="btn mini tab-btn" data-tab="calendar">Calendar</button>
    </div>
    <div id="tab-overview" class="tab-content">${overviewTab}</div>
    <div id="tab-officers" class="tab-content" style="display:none">${officersTab}</div>
    <div id="tab-calendar" class="tab-content" style="display:none">${calendarTab}</div>
  `;

  modal.classList.add('show');

  modalBody.querySelectorAll('.tab-btn').forEach(btn=>{
    btn.onclick=()=>{
      modalBody.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      modalBody.querySelectorAll('.tab-content').forEach(c=>c.style.display='none');
      modalBody.querySelector('#tab-'+btn.dataset.tab).style.display='block';
    };
  });
}

// ====== CLUB / ORG LIST RENDERING ======
function renderClubList(clubs) {
  const clubsList = document.getElementById('clubs-list');
  if (!clubsList) return;
  clubsList.innerHTML = '';
  (clubs||[]).forEach(c => clubsList.appendChild(createCard(c,'club')));
}

function renderOrgList(orgs) {
  const orgsList = document.getElementById('orgs-list');
  if (!orgsList) return;
  orgsList.innerHTML = '';
  (orgs||[]).forEach(o => orgsList.appendChild(createCard(o,'organization')));
}

// ====== PAGE INIT ======
(async function(){
  const data = await loadData();

  // Stats
  const statClubs = document.getElementById('stat-clubs');
  const statOrgs = document.getElementById('stat-orgs');
  if (statClubs) statClubs.textContent = (data.clubs||[]).length;
  if (statOrgs) statOrgs.textContent = (data.organizations||[]).length;

  // Render club & org lists
  renderClubList(data.clubs);
  renderOrgList(data.organizations);

  // Featured clubs on index (first 2)
  const homeClubs = document.getElementById('clubs-list');
  if (homeClubs && data.clubs) {
    homeClubs.innerHTML = '';
    data.clubs.slice(0,2).forEach(c => homeClubs.appendChild(createCard(c,'club')));
  }

  // View buttons
  document.body.addEventListener('click', e => {
    if (e.target.classList.contains('view-btn')) {
      const id = e.target.dataset.id;
      const type = e.target.dataset.type;
      const list = type==='club'? data.clubs : data.organizations;
      const item = list.find(i=>i.id===id);
      if (item) showDetail(item);
    }
  });

  // ===== ADMIN PAGE =====
  const loginBtn = document.getElementById('admin-login-btn');
  if (loginBtn) {
    loginBtn.onclick = ()=>{
      const pass = document.getElementById('admin-pass').value;
      if (pass==='admin123'){
        document.getElementById('admin-login').style.display='none';
        document.getElementById('admin-panel').style.display='block';
        renderAdmin(data,'clubs');
      } else alert('Wrong password!');
    };
  }

  function renderAdmin(data,tab){
    const container = document.getElementById('admin-content');
    container.innerHTML='';
    const list = data[tab]||[];

    // Add new entry
    const addBtn = document.createElement('button');
    addBtn.textContent = "+ Add New Entry";
    addBtn.className = 'btn small';
    addBtn.onclick = () => {
      const type = prompt("Add as: Type 'club' or 'organization'");
      if (!type || !['club','organization'].includes(type.toLowerCase())) {
        alert("Invalid type. Please type 'club' or 'organization'.");
        return;
      }
      const arr = type.toLowerCase()==='club' ? data.clubs : data.organizations;
      arr.push({
        id: Math.random().toString(36).substr(2,9),
        name: "New " + (type==='club' ? 'Club' : 'Organization'),
        description:"",
        image:"",
        officers:[],
        events:[]
      });
      saveData(data);
      renderAdmin(data,tab);
    };
    container.appendChild(addBtn);

    // Existing entries
    list.forEach((item,idx)=>{
      const entry = document.createElement('div');
      entry.className='admin-entry';
      entry.setAttribute("data-type", tab.slice(0,-1)); // club/organization
      entry.innerHTML=`
        <details open>
          <summary>${escapeHtml(item.name)}</summary>
          <label>Name:<input value="${escapeHtml(item.name)}" data-field="name" data-id="${item.id}"></label>
          <label>Description:<textarea data-field="description">${escapeHtml(item.description||'')}</textarea></label>
          <label>Image URL:<input value="${escapeHtml(item.image||'')}" data-field="image"></label>
          <div class="officers"><h4>Officers</h4></div>
          <button class="btn mini add-officer">+ Add Officer</button>
          <div class="events"><h4>Events</h4></div>
          <button class="btn mini add-event">+ Add Event</button>
          <div style="margin-top:10px">
            <button class="btn mini danger delete-entry">🗑 Delete</button>
          </div>
        </details>
      `;

      // Officers
      const offDiv=entry.querySelector('.officers');
      (item.officers||[]).forEach((o,oi)=>{
        const row=document.createElement('div');
        row.style.marginBottom="6px";
        row.innerHTML=`
          <input placeholder="Role" value="${escapeHtml(o.role)}">
          <input placeholder="Name" value="${escapeHtml(o.name)}">
          <input placeholder="Photo URL" value="${escapeHtml(o.photo||'')}">
          <button class="btn mini danger delete-officer">🗑</button>
        `;
        row.querySelector('.delete-officer').onclick=()=>{
          item.officers.splice(oi,1);
          saveData(data);
          renderAdmin(data,tab);
        };
        offDiv.appendChild(row);
      });

      // Events
      const evDiv=entry.querySelector('.events');
      (item.events||[]).forEach((ev,ei)=>{
        const row=document.createElement('div');
        row.style.marginBottom="6px";
        row.innerHTML=`
          <input type="date" value="${escapeHtml(ev.date)}">
          <input placeholder="Title" value="${escapeHtml(ev.title)}">
          <input placeholder="Description" value="${escapeHtml(ev.description||'')}">
          <button class="btn mini danger delete-event">🗑</button>
        `;
        row.querySelector('.delete-event').onclick=()=>{
          item.events.splice(ei,1);
          saveData(data);
          renderAdmin(data,tab);
        };
        evDiv.appendChild(row);
      });

      // Add officer button
      entry.querySelector('.add-officer').onclick=()=>{
        const row=document.createElement('div');
        row.innerHTML=`
          <input placeholder="Role">
          <input placeholder="Name">
          <input placeholder="Photo URL">
        `;
        offDiv.appendChild(row);
      };
      // Add event button
      entry.querySelector('.add-event').onclick=()=>{
        const row=document.createElement('div');
        row.innerHTML=`
          <input type="date">
          <input placeholder="Title">
          <input placeholder="Description">
        `;
        evDiv.appendChild(row);
      };
      // Delete entry
      entry.querySelector('.delete-entry').onclick=()=>{
        if(confirm(`Delete "${item.name}"? This cannot be undone.`)){
          list.splice(idx,1);
          saveData(data);
          renderAdmin(data,tab);
        }
      };
      container.appendChild(entry);
    });

    // Tabs toggle
    document.querySelectorAll('[data-tab]').forEach(b=>{
      b.onclick=()=>{
        document.querySelectorAll('[data-tab]').forEach(x=>x.classList.remove('active'));
        b.classList.add('active');
        renderAdmin(data,b.dataset.tab);
      };
    });

    updatePreview(data);
  }

  function updatePreview(data){
    const prev=document.getElementById('json-preview');
    if(prev) prev.textContent=JSON.stringify(data,null,2);
  }

  // ===== SAVE BUTTON FIXED =====
  const saveBtn=document.getElementById('save-data');
  if(saveBtn) saveBtn.onclick=()=>{
    // === Clubs ===
    document.querySelectorAll('#admin-content .admin-entry[data-type="club"]').forEach(entry=>{
      const id = entry.querySelector('[data-field="name"]').dataset.id || Math.random().toString(36).substr(2,9);
      const obj = {
        id,
        name: entry.querySelector('[data-field="name"]').value,
        description: entry.querySelector('[data-field="description"]').value,
        image: entry.querySelector('[data-field="image"]').value,
        officers: [],
        events: []
      };
      entry.querySelectorAll('.officers div').forEach(row=>{
        const inputs=row.querySelectorAll('input');
        obj.officers.push({role:inputs[0].value,name:inputs[1].value,photo:inputs[2].value});
      });
      entry.querySelectorAll('.events div').forEach(row=>{
        const inputs=row.querySelectorAll('input');
        obj.events.push({date:inputs[0].value,title:inputs[1].value,description:inputs[2].value});
      });

      const existingIdx = data.clubs.findIndex(c=>c.id===obj.id);
      if(existingIdx>=0) data.clubs[existingIdx]=obj;
      else data.clubs.push(obj);
    });

    // === Organizations ===
    document.querySelectorAll('#admin-content .admin-entry[data-type="organization"]').forEach(entry=>{
      const id = entry.querySelector('[data-field="name"]').dataset.id || Math.random().toString(36).substr(2,9);
      const obj = {
        id,
        name: entry.querySelector('[data-field="name"]').value,
        description: entry.querySelector('[data-field="description"]').value,
        image: entry.querySelector('[data-field="image"]').value,
        officers: [],
        events: []
      };
      entry.querySelectorAll('.officers div').forEach(row=>{
        const inputs=row.querySelectorAll('input');
        obj.officers.push({role:inputs[0].value,name:inputs[1].value,photo:inputs[2].value});
      });
      entry.querySelectorAll('.events div').forEach(row=>{
        const inputs=row.querySelectorAll('input');
        obj.events.push({date:inputs[0].value,title:inputs[1].value,description:inputs[2].value});
      });

      const existingIdx = data.organizations.findIndex(o=>o.id===obj.id);
      if(existingIdx>=0) data.organizations[existingIdx]=obj;
      else data.organizations.push(obj);
    });

    saveData(data);
    updatePreview(data);

    renderClubList(data.clubs);
    renderOrgList(data.organizations);

    alert('Saved! Clubs and Organizations updated.');
  };

})();

// Auto-refresh across tabs/pages
window.addEventListener('storage', (e)=>{
  if(e.key==='campus-data'){
    console.log("Data updated. Reloading...");
    window.location.reload();
  }
});
