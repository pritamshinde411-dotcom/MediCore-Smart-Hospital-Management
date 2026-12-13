'use strict';
const state = { page: 'dashboard', data: null, search: '', services: { node: 'checking', python: 'checking', java: 'checking' } };
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const money = value => '$' + Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const initials = name => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const dateLabel = value => { const d = new Date(`${value}T12:00:00`); return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}
function toast(message, type = 'success') {
  const item = document.createElement('div'); item.className = `toast ${type === 'error' ? 'error' : ''}`; item.textContent = message;
  $('#toastRegion').append(item); setTimeout(() => item.remove(), 3600);
}
function fmtStatus(value) { return `status status-${String(value || '').toLowerCase().replace(/\s+/g, '-')}`; }
function titleFor(page) { return ({ dashboard: 'Dashboard', patients: 'Patients', appointments: 'Appointments', doctors: 'Doctors', pharmacy: 'Pharmacy', billing: 'Billing & Invoices', reports: 'Reports & Insights' })[page] || 'Dashboard'; }
function setPage(page) {
  state.page = page; state.search = '';
  $('#globalSearch').value = '';
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.page === page));
  $('#breadcrumbCurrent').textContent = titleFor(page);
  $('#sidebar').classList.remove('open'); $('.mobile-scrim')?.classList.remove('show');
  renderPage();
}
function pageHeader(eyebrow, title, description, action = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div><div class="heading-actions">${action}</div></div>`;
}
function iconTone(kind) { return ({ patient: 'tone-mint', appointment: 'tone-blue', inventory: 'tone-amber', billing: 'tone-violet' })[kind] || 'tone-mint'; }
function activityGlyph(kind) { return ({ patient: '♙', appointment: '▦', inventory: '▣', billing: '＄' })[kind] || '•'; }
function sparkline(color) { return `<svg class="stat-spark" viewBox="0 0 70 28" aria-hidden="true"><path d="M1 21 C10 20,11 8,20 13 S31 23,39 12 S51 8,57 13 S65 5,69 4" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/></svg>`; }
function dashboardChart() {
  const points = [47, 38, 44, 28, 34, 19, 26, 13, 20, 7, 12, 4];
  const coords = points.map((y, i) => `${36 + i * 55},${y + 18}`).join(' ');
  const area = `M ${coords.replaceAll(' ', ' L ')} L 641,194 L 36,194 Z`;
  return `<svg class="chart-svg" viewBox="0 0 680 215" preserveAspectRatio="none" role="img" aria-label="Illustrative monthly patient activity trend">
    <defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#51d5b3" stop-opacity=".23"/><stop offset="100%" stop-color="#51d5b3" stop-opacity="0"/></linearGradient></defs>
    ${[40,80,120,160,194].map(y => `<line class="chart-gridline" x1="35" x2="650" y1="${y}" y2="${y}"/>`).join('')}
    ${['0','20','40','60','80'].map((v,i)=>`<text class="chart-label" x="3" y="${198-i*40}">${v}</text>`).join('')}
    <path class="chart-area" d="${area}"/><polyline class="chart-line" points="${coords}"/><polyline class="chart-line2" points="36,155 91,143 146,150 201,130 256,137 311,111 366,126 421,103 476,112 531,86 586,92 641,77"/>
    ${['Jul','Aug','Sep','Oct','Nov','Dec'].map((m,i)=>`<text class="chart-label" x="${58+i*108}" y="211">${m}</text>`).join('')}
    <circle cx="641" cy="22" r="4" fill="#51d5b3" stroke="#142638" stroke-width="2"/>
  </svg>`;
}
function renderDashboard() {
  const d = state.data, s = d.stats;
  const appointments = d.appointments.slice(0, 5);
  const total = d.patients.length || 1;
  const deptCounts = d.patients.reduce((acc, p) => { acc[p.department] = (acc[p.department] || 0) + 1; return acc; }, {});
  const deptColors = ['#51d5b3', '#579ee4', '#9b8be5', '#edba71', '#df8b9a'];
  const deptRows = Object.entries(deptCounts).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const sum = deptRows.reduce((acc, item)=>acc+item[1],0) || 1;
  const gradientStops = deptRows.map((item,i)=>`${deptColors[i]} ${deptRows.slice(0,i).reduce((acc,x)=>acc+x[1],0)/sum*100}% ${deptRows.slice(0,i+1).reduce((acc,x)=>acc+x[1],0)/sum*100}%`).join(',');
  const activities = d.activities.slice(0,4);
  return `${pageHeader('OVERVIEW / 01','Good morning, Alex 👋','Here’s what’s happening across your hospital today.', '<button class="btn btn-quiet" data-action="refresh">↻ &nbsp;Refresh</button><button class="btn btn-primary" data-action="new-appointment">＋ &nbsp;New appointment</button>')}
    <div class="stats-grid">
      <div class="card stat-card"><div class="stat-top"><span>Total patients</span><span class="stat-icon tone-mint">♙</span></div><div class="stat-value">${s.patients.toLocaleString()}</div><div class="stat-bottom"><span class="delta">+8.2%</span><span>registered records</span></div>${sparkline('#51d5b3')}</div>
      <div class="card stat-card"><div class="stat-top"><span>Appointments today</span><span class="stat-icon tone-blue">▦</span></div><div class="stat-value">${s.appointmentsToday.toLocaleString()}</div><div class="stat-bottom"><span class="delta">+4.6%</span><span>vs. previous day</span></div>${sparkline('#579ee4')}</div>
      <div class="card stat-card"><div class="stat-top"><span>Available doctors</span><span class="stat-icon tone-violet">✚</span></div><div class="stat-value">${d.doctors.filter(x=>x.status==='Available').length}<small style="font-size:12px;color:#8198a6;font-weight:500"> / ${s.doctors}</small></div><div class="stat-bottom"><span class="delta">On schedule</span><span>doctor roster</span></div>${sparkline('#9b8be5')}</div>
      <div class="card stat-card"><div class="stat-top"><span>Inventory alerts</span><span class="stat-icon tone-amber">▣</span></div><div class="stat-value">${s.lowStock.toLocaleString()}</div><div class="stat-bottom"><span class="delta-warn">Needs attention</span><span>items at reorder level</span></div>${sparkline('#edba71')}</div>
    </div>
    <div class="dashboard-grid">
      <section class="card"><div class="card-head"><div><div class="card-title">Patient activity</div><div class="card-subtitle">Monthly overview · illustrative sample trend</div></div><select class="subtle-select" aria-label="Chart period"><option>Last 6 months</option><option>Last 12 months</option></select></div><div class="chart-wrap">${dashboardChart()}<div class="chart-legend"><span><i class="legend-dot" style="background:#51d5b3"></i>Patient visits</span><span><i class="legend-dot" style="background:#579ee4"></i>Appointments</span></div></div></section>
      <section class="card"><div class="card-head"><div><div class="card-title">Department overview</div><div class="card-subtitle">Patient records by department</div></div><span class="tag">${total} records</span></div><div class="donut-area"><div class="donut" style="background:conic-gradient(${gradientStops || '#51d5b3 0 100%'})"><div class="donut-center"><strong>${total}</strong><span>Patients</span></div></div><div class="legend-list">${deptRows.map((r,i)=>`<div class="legend-row"><span class="legend-name"><i class="legend-square" style="background:${deptColors[i]}"></i>${esc(r[0])}</span><b class="legend-value">${r[1]}</b></div>`).join('') || '<span class="muted-note">No department records yet.</span>'}</div></div></section>
    </div>
    <div class="bottom-grid">
      <section class="card"><div class="card-head"><div><div class="card-title">Upcoming appointments</div><div class="card-subtitle">Your next scheduled consultations</div></div><button class="btn btn-sm btn-quiet" data-page="appointments">View all ↗</button></div><div class="table-wrap"><table><thead><tr><th>Patient</th><th>Doctor</th><th>Time</th><th>Status</th></tr></thead><tbody>${appointments.map(a=>`<tr><td><div class="person-cell"><div class="person-avatar">${initials(a.patient)}</div><div><div class="person-name">${esc(a.patient)}</div><div class="person-meta">${esc(a.id)}</div></div></div></td><td>${esc(a.doctor)}</td><td>${esc(dateLabel(a.date))}, ${esc(a.time)}</td><td><span class="${fmtStatus(a.status)}">${esc(a.status)}</span></td></tr>`).join('') || '<tr><td colspan="4" class="empty-state">No appointments scheduled.</td></tr>'}</tbody></table></div></section>
      <section class="card"><div class="card-head"><div><div class="card-title">Recent activity</div><div class="card-subtitle">Latest updates from your workspace</div></div><span class="tag">Live feed</span></div><div class="activity-list">${activities.map(a=>`<div class="activity-item"><div class="activity-icon ${iconTone(a.kind)}">${activityGlyph(a.kind)}</div><div class="activity-copy"><strong>${esc(a.title)}</strong><span>${esc(a.detail)}</span></div><div class="activity-time">${esc(a.time)}</div></div>`).join('')}</div></section>
    </div>`;
}
function filterRows(items, fields) {
  const q = state.search.trim().toLowerCase();
  return !q ? items : items.filter(item => fields.some(field => String(item[field] || '').toLowerCase().includes(q)));
}
function renderPatients() {
  const patients = filterRows(state.data.patients, ['id','name','department','phone','bloodGroup']);
  return `${pageHeader('CARE / 02','Patient directory','Manage patient registration and quickly access profile information.','<button class="btn btn-primary" data-action="new-patient">＋ &nbsp;Add patient</button>')}
    <section class="card section-card"><div class="table-toolbar"><div><h3>All patients <span class="tag">${state.data.patients.length} records</span></h3><div class="card-subtitle">Fictional sample profiles for demonstration</div></div><input class="table-search" id="tableSearch" value="${esc(state.search)}" placeholder="Search patients..." /></div><div class="table-wrap"><table><thead><tr><th>Patient</th><th>Patient ID</th><th>Age / Gender</th><th>Department</th><th>Blood group</th><th>Registered</th></tr></thead><tbody>${patients.map(p=>`<tr><td><div class="person-cell"><div class="person-avatar">${initials(p.name)}</div><div><div class="person-name">${esc(p.name)}</div><div class="person-meta">${esc(p.phone)}</div></div></div></td><td>${esc(p.id)}</td><td>${esc(p.age)} yrs · ${esc(p.gender)}</td><td>${esc(p.department)}</td><td><span class="tag">${esc(p.bloodGroup)}</span></td><td>${esc(dateLabel(p.joined))}</td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">No matching patients found.</td></tr>'}</tbody></table></div></section>`;
}
function renderAppointments() {
  const rows = filterRows(state.data.appointments, ['id','patient','doctor','department','status']);
  return `${pageHeader('SCHEDULE / 03','Appointments','Coordinate consultations, check-ins and doctor schedules.','<button class="btn btn-primary" data-action="new-appointment">＋ &nbsp;New appointment</button>')}
    <section class="card section-card"><div class="table-toolbar"><div><h3>Appointment schedule <span class="tag">${state.data.appointments.length} bookings</span></h3><div class="card-subtitle">Update appointment status directly from the schedule.</div></div><input class="table-search" id="tableSearch" value="${esc(state.search)}" placeholder="Search schedule..." /></div><div class="table-wrap"><table><thead><tr><th>Booking</th><th>Patient</th><th>Doctor / Department</th><th>Date & time</th><th>Status</th><th>Update</th></tr></thead><tbody>${rows.map(a=>`<tr><td>${esc(a.id)}<div class="person-meta">${esc(a.type)}</div></td><td><div class="person-name">${esc(a.patient)}</div></td><td>${esc(a.doctor)}<div class="person-meta">${esc(a.department)}</div></td><td>${esc(dateLabel(a.date))}<div class="person-meta">${esc(a.time)}</div></td><td><span class="${fmtStatus(a.status)}">${esc(a.status)}</span></td><td><select class="subtle-select status-select" data-id="${esc(a.id)}"><option ${a.status==='Pending'?'selected':''}>Pending</option><option ${a.status==='Confirmed'?'selected':''}>Confirmed</option><option ${a.status==='Checked in'?'selected':''}>Checked in</option><option ${a.status==='Completed'?'selected':''}>Completed</option><option ${a.status==='Cancelled'?'selected':''}>Cancelled</option></select></td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">No matching appointments.</td></tr>'}</tbody></table></div></section>`;
}
function renderDoctors() {
  const doctors = filterRows(state.data.doctors, ['name','specialty','status']);
  return `${pageHeader('PEOPLE / 04','Doctor directory','Doctor roster, specialties and current availability.','<span class="tag">Staff workspace</span>')}
    <div class="doctor-grid">${doctors.map(d=>`<article class="card doctor-card"><div class="doctor-top"><div class="doctor-avatar ${esc(d.color)}">${esc(d.initials)}</div><div><div class="doctor-name">${esc(d.name)}</div><div class="doctor-specialty">${esc(d.specialty)}</div></div></div><div style="margin-top:14px"><span class="${fmtStatus(d.status)}">${esc(d.status)}</span></div><div class="doctor-info"><div>EXPERIENCE<strong>${esc(d.experience)}</strong></div><div style="text-align:right">TODAY'S PATIENTS<strong>${esc(d.patients)}</strong></div></div></article>`).join('') || '<div class="card empty-state">No matching doctors found.</div>'}</div>`;
}
function renderPharmacy() {
  const rows = filterRows(state.data.inventory, ['id','name','category']);
  return `${pageHeader('INVENTORY / 05','Pharmacy & inventory','Track medicine stock levels, reorder thresholds and expiry dates.','<button class="btn btn-primary" data-action="new-medicine">＋ &nbsp;Add medicine</button>')}
    <div class="stats-grid"><div class="card stat-card"><div class="stat-top"><span>Stock keeping units</span><span class="stat-icon tone-mint">▣</span></div><div class="stat-value">${state.data.inventory.length}</div><div class="stat-bottom">Items in inventory</div></div><div class="card stat-card"><div class="stat-top"><span>Low stock items</span><span class="stat-icon tone-amber">!</span></div><div class="stat-value">${state.data.inventory.filter(m=>m.stock<=m.reorderLevel).length}</div><div class="stat-bottom"><span class="delta-warn">Reorder recommended</span></div></div><div class="card stat-card"><div class="stat-top"><span>Total units</span><span class="stat-icon tone-blue">▤</span></div><div class="stat-value">${state.data.inventory.reduce((n,m)=>n+Number(m.stock),0).toLocaleString()}</div><div class="stat-bottom">Across all listed medicines</div></div><div class="card stat-card"><div class="stat-top"><span>Inventory valuation</span><span class="stat-icon tone-violet">＄</span></div><div class="stat-value">${money(state.data.inventory.reduce((n,m)=>n+m.stock*m.price,0))}</div><div class="stat-bottom">Illustrative stock value</div></div></div>
    <section class="card section-card"><div class="table-toolbar"><div><h3>Medicine catalogue</h3><div class="card-subtitle">Sample inventory · update stock through a new record</div></div><input class="table-search" id="tableSearch" value="${esc(state.search)}" placeholder="Search medicines..." /></div><div class="table-wrap"><table><thead><tr><th>Medicine</th><th>SKU</th><th>Category</th><th>Available units</th><th>Reorder level</th><th>Unit price</th><th>Expiry</th></tr></thead><tbody>${rows.map(m=>`<tr><td><div class="person-name">${esc(m.name)}</div></td><td>${esc(m.id)}</td><td>${esc(m.category)}</td><td><strong class="${m.stock<=m.reorderLevel?'inventory-alert':''}">${esc(m.stock)}</strong></td><td>${esc(m.reorderLevel)}</td><td>${money(m.price)}</td><td>${esc(dateLabel(m.expiry))}</td></tr>`).join('') || '<tr><td colspan="7" class="empty-state">No matching medicines found.</td></tr>'}</tbody></table></div></section>`;
}
function renderBilling() {
  const rows = filterRows(state.data.invoices, ['id','patient','service','status']);
  const total = state.data.invoices.reduce((n,i)=>n+Number(i.amount),0);
  const paid = state.data.invoices.filter(i=>i.status==='Paid').reduce((n,i)=>n+Number(i.amount),0);
  return `${pageHeader('FINANCE / 06','Billing & invoices','Generate itemized invoices using the Java billing service.','<button class="btn btn-primary" data-action="new-invoice">＋ &nbsp;Create invoice</button>')}
    <div class="stats-grid"><div class="card stat-card"><div class="stat-top"><span>Total invoiced</span><span class="stat-icon tone-blue">＄</span></div><div class="stat-value">${money(total)}</div><div class="stat-bottom">Recorded demo invoices</div></div><div class="card stat-card"><div class="stat-top"><span>Payments received</span><span class="stat-icon tone-mint">✓</span></div><div class="stat-value">${money(paid)}</div><div class="stat-bottom"><span class="delta">${state.data.invoices.filter(i=>i.status==='Paid').length} paid invoices</span></div></div><div class="card stat-card"><div class="stat-top"><span>Pending balance</span><span class="stat-icon tone-amber">◷</span></div><div class="stat-value">${money(total-paid)}</div><div class="stat-bottom">Awaiting payment</div></div><div class="card stat-card"><div class="stat-top"><span>Invoices issued</span><span class="stat-icon tone-violet">▤</span></div><div class="stat-value">${state.data.invoices.length}</div><div class="stat-bottom">All recorded invoices</div></div></div>
    <section class="card section-card"><div class="table-toolbar"><div><h3>Invoice register</h3><div class="card-subtitle">Payment status can be updated in the action column.</div></div><input class="table-search" id="tableSearch" value="${esc(state.search)}" placeholder="Search invoices..." /></div><div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Patient</th><th>Description</th><th>Issue date</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(i=>`<tr><td><strong>${esc(i.id)}</strong></td><td>${esc(i.patient)}</td><td>${esc(i.service)}</td><td>${esc(dateLabel(i.date))}</td><td><strong>${money(i.amount)}</strong></td><td><span class="${fmtStatus(i.status)}">${esc(i.status)}</span></td><td>${i.status==='Paid'?'<span class="muted-note">Settled</span>':`<button class="btn btn-sm" data-action="mark-paid" data-id="${esc(i.id)}">Mark paid</button>`}</td></tr>`).join('') || '<tr><td colspan="7" class="empty-state">No matching invoices.</td></tr>'}</tbody></table></div></section>`;
}
async function renderReports() {
  let report;
  try { report = await api('/api/reports'); }
  catch (error) { return `${pageHeader('ANALYTICS / 07','Reports & insights','A consolidated view of service activity and operations.','<button class="btn btn-quiet" data-action="refresh">↻ &nbsp;Retry</button>')}<div class="card empty-state">Python analytics service is unavailable. Keep the Python service window running, then select Retry.<br/><br/>${esc(error.message)}</div>`; }
  const max = Math.max(1, ...report.monthlyVisits.map(m=>m.patients));
  const departments = report.departmentDistribution || [];
  return `${pageHeader('ANALYTICS / 07','Reports & insights','Operational summaries generated by the Python analytics service.','<span class="tag">Python analytics · online</span>')}
    <div class="report-grid"><section class="card"><div class="card-head"><div><div class="card-title">Patient activity trend</div><div class="card-subtitle">Illustrative monthly sample series</div></div><span class="tag">6 months</span></div><div class="report-bars">${report.monthlyVisits.map(m=>`<div class="bar-col"><b>${m.patients}</b><div class="bar-track"><div class="bar-fill" style="height:${Math.max(5,m.patients/max*100)}%"></div></div><span>${esc(m.month)}</span></div>`).join('')}</div></section>
      <section class="card"><div class="card-head"><div><div class="card-title">Department distribution</div><div class="card-subtitle">Based on current patient records</div></div></div><div class="activity-list">${departments.map(d=>`<div class="service-row"><span>${esc(d.name)}</span><strong>${d.value} patients</strong></div>`).join('') || '<div class="empty-state">No department records.</div>'}</div></section>
      <section class="card"><div class="card-head"><div><div class="card-title">Financial snapshot</div><div class="card-subtitle">Calculated from invoice records</div></div></div><div class="report-metric"><span>Gross invoiced</span><strong>${money(report.financials.grossRevenue)}</strong><span>Paid: ${money(report.financials.paidRevenue)} · Pending: ${money(report.financials.pendingRevenue)}</span></div></section>
      <section class="card"><div class="card-head"><div><div class="card-title">Inventory watchlist</div><div class="card-subtitle">Items at or below reorder threshold</div></div><span class="tag">${report.inventoryAlerts.length} alerts</span></div><div class="activity-list">${report.inventoryAlerts.map(item=>`<div class="service-row"><span>${esc(item.name)}</span><strong class="inventory-alert">${item.stock} left</strong></div>`).join('') || '<div class="empty-state">No low-stock items at this time.</div>'}</div></section></div>
    <p class="muted-note" style="margin-top:12px">${esc(report.note)} Forecasting is not enabled; the monthly series is illustrative UI sample data.</p>`;
}
async function renderPage() {
  if (!state.data) return;
  const host = $('#mainContent'); host.innerHTML = '<div class="loading-state"><div class="loader"></div><span>Loading workspace...</span></div>';
  let html = '';
  if (state.page === 'dashboard') html = renderDashboard();
  if (state.page === 'patients') html = renderPatients();
  if (state.page === 'appointments') html = renderAppointments();
  if (state.page === 'doctors') html = renderDoctors();
  if (state.page === 'pharmacy') html = renderPharmacy();
  if (state.page === 'billing') html = renderBilling();
  if (state.page === 'reports') html = await renderReports();
  if (state.page !== 'reports') host.innerHTML = html;
  else host.innerHTML = html;
  $('#patientNavCount').textContent = String(state.data.patients.length).padStart(2,'0');
}
async function refreshData(keepMessage = false) {
  try { state.data = await api('/api/bootstrap'); state.services = state.data.services; await renderPage(); updateServices(); if (keepMessage) toast('Workspace data refreshed.'); }
  catch (error) { $('#mainContent').innerHTML = `<div class="card empty-state">Unable to connect to MediCore Node server.<br/><br/>${esc(error.message)}<br/><br/><button class="btn btn-primary" data-action="refresh">Retry connection</button></div>`; }
}
function updateServices() {
  const services = state.data?.services || {};
  const footer = $('.app-footer span:last-child');
  if (footer) footer.innerHTML = `<i class="live-dot"></i> Services: Node ${services.node || '—'} · Python ${services.python || 'offline'} · Java ${services.java || 'offline'} <b>·</b> Sample data only`;
}
function openModal(title, eyebrow, body) {
  $('#modalTitle').textContent = title; $('#modalEyebrow').textContent = eyebrow; $('#modalBody').innerHTML = body; $('#modalBackdrop').hidden = false;
  setTimeout(() => $('#modalBody input, #modalBody select')?.focus(), 40);
}
function closeModal() { $('#modalBackdrop').hidden = true; $('#modalBody').innerHTML = ''; }
function field(label, name, type = 'text', required = true, extra = '') {
  return `<div class="field"><label for="${name}">${label}${required?' *':''}</label><input id="${name}" name="${name}" type="${type}" ${required?'required':''} ${extra}/></div>`;
}
function selectField(label, name, options, required = true) {
  return `<div class="field"><label for="${name}">${label}${required?' *':''}</label><select id="${name}" name="${name}" ${required?'required':''}>${options.map((o,i)=>`<option value="${esc(o)}" ${i===0?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
}
function showPatientModal() {
  openModal('Register a patient','PATIENT DIRECTORY · NEW RECORD',`<form id="patientForm"><div class="modal-grid">${field('Full name','name')}${field('Age','age','number',true,'min="1" max="120"')}${selectField('Gender','gender',['Female','Male','Other','Prefer not to say'])}${selectField('Department','department',['Cardiology','Neurology','Orthopedics','General Medicine','Dermatology','Pediatrics'])}${field('Phone number','phone','tel')}${selectField('Blood group','bloodGroup',['O+','O-','A+','A-','B+','B-','AB+','AB-'])}</div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save patient</button></div></form>`);
  $('#patientForm').addEventListener('submit', async e => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget)); try { await api('/api/patients',{method:'POST',body:JSON.stringify(body)}); closeModal(); await refreshData(); setPage('patients'); toast('Patient registered successfully.'); } catch(err) { toast(err.message,'error'); } });
}
function showAppointmentModal() {
  const patients = state.data.patients.map(p=>p.name);
  const doctors = state.data.doctors.map(d=>d.name);
  const patientOpts = patients.length ? patients : ['No patient records'];
  openModal('Schedule an appointment','APPOINTMENT DESK · NEW BOOKING',`<form id="appointmentForm"><div class="modal-grid">${selectField('Patient','patient',patientOpts)}${selectField('Doctor','doctor',doctors)}${selectField('Department','department',['Cardiology','Neurology','Orthopedics','General Medicine','Dermatology','Pediatrics'])}${selectField('Appointment type','type',['Consultation','Follow-up','Review','Diagnostic'])}${field('Date','date','date',true,`min="${new Date().toISOString().slice(0,10)}"`)}${field('Time','time','time')}</div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Create appointment</button></div></form>`);
  $('#appointmentForm').addEventListener('submit', async e => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget)); try { await api('/api/appointments',{method:'POST',body:JSON.stringify(body)}); closeModal(); await refreshData(); setPage('appointments'); toast('Appointment created successfully.'); } catch(err) { toast(err.message,'error'); } });
}
function showMedicineModal() {
  openModal('Add medicine to inventory','PHARMACY · STOCK RECORD',`<form id="medicineForm"><div class="modal-grid">${field('Medicine name','name')}${field('Category','category')}${field('Available units','stock','number',true,'min="0"')}${field('Reorder level','reorderLevel','number',true,'min="0"')}${field('Unit price ($)','price','number',true,'min="0" step="0.01"')}${field('Expiry date','expiry','date',false)}</div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save medicine</button></div></form>`);
  $('#medicineForm').addEventListener('submit', async e => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget)); try { await api('/api/inventory',{method:'POST',body:JSON.stringify(body)}); closeModal(); await refreshData(); setPage('pharmacy'); toast('Medicine added to inventory.'); } catch(err) { toast(err.message,'error'); } });
}
function showInvoiceModal() {
  const patients = state.data.patients.map(p=>p.name);
  openModal('Create an invoice','BILLING DESK · JAVA CALCULATION SERVICE',`<form id="invoiceForm"><div class="modal-grid">${selectField('Patient','patient',patients.length?patients:['No patient records'])}<div class="field"><label for="service">Service description *</label><input id="service" name="service" required placeholder="e.g. Consultation and lab tests" /></div>${field('Consultation ($)','consultation','number',true,'min="0" step="0.01" value="100"')}${field('Lab charges ($)','lab','number',true,'min="0" step="0.01" value="0"')}${field('Medicines ($)','medicines','number',true,'min="0" step="0.01" value="0"')}${field('Discount (%)','discountPercent','number',true,'min="0" max="100" step="0.5" value="0"')}${field('Tax (%)','taxPercent','number',true,'min="0" max="30" step="0.5" value="0"')}</div><div class="muted-note" style="margin-top:12px">The Java service calculates subtotal, discount, tax and total before saving the invoice.</div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Calculate & save invoice</button></div></form>`);
  $('#invoiceForm').addEventListener('submit', async e => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget)); try { const result = await api('/api/invoices',{method:'POST',body:JSON.stringify(body)}); closeModal(); await refreshData(); setPage('billing'); toast(`Invoice ${result.invoice.id} created · ${money(result.invoice.amount)}`); } catch(err) { toast(err.message,'error'); } });
}

$('#navList').addEventListener('click', e => { const item = e.target.closest('[data-page]'); if (item) setPage(item.dataset.page); });
$('#mainContent').addEventListener('click', e => {
  const page = e.target.closest('[data-page]'); if (page) { setPage(page.dataset.page); return; }
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  if (action === 'new-patient') showPatientModal();
  if (action === 'new-appointment') showAppointmentModal();
  if (action === 'new-medicine') showMedicineModal();
  if (action === 'new-invoice') showInvoiceModal();
  if (action === 'close-modal') closeModal();
  if (action === 'refresh') refreshData(true);
  if (action === 'mark-paid') {
    const id = e.target.closest('[data-id]').dataset.id;
    api(`/api/invoices/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify({status:'Paid'})}).then(async()=>{await refreshData();setPage('billing');toast(`${id} marked as paid.`)}).catch(err=>toast(err.message,'error'));
  }
});
$('#mainContent').addEventListener('change', e => {
  if (e.target.matches('.status-select')) {
    const id = e.target.dataset.id, status = e.target.value;
    api(`/api/appointments/${encodeURIComponent(id)}/status`,{method:'PATCH',body:JSON.stringify({status})}).then(async()=>{await refreshData();setPage('appointments');toast('Appointment status updated.')}).catch(err=>toast(err.message,'error'));
  }
});
$('#mainContent').addEventListener('input', e => {
  if (e.target.id === 'tableSearch') { const position = e.target.selectionStart; state.search = e.target.value; const value = e.target.value; renderPage().then(()=>{const input=$('#tableSearch');if(input){input.focus();input.setSelectionRange(position,position);}}); }
});
$('#globalSearch').addEventListener('keydown', e => { if(e.key==='Enter'){const query=e.target.value;setPage('patients');state.search=query;renderPage();} });
$('#notificationBtn').addEventListener('click',()=>toast(`${state.data?.stats.lowStock || 0} pharmacy item(s) need a stock review.`));
$('#modalClose').addEventListener('click',closeModal);
$('#modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop')closeModal();});
$('#menuToggle').addEventListener('click',()=>{$('#sidebar').classList.add('open');document.querySelector('.mobile-scrim')?.classList.add('show');});
$('#closeSidebar').addEventListener('click',()=>{$('#sidebar').classList.remove('open');document.querySelector('.mobile-scrim')?.classList.remove('show');});
const scrim = document.createElement('div'); scrim.className='mobile-scrim'; scrim.addEventListener('click',()=>{$('#sidebar').classList.remove('open');scrim.classList.remove('show');}); document.body.append(scrim);
$('#topDate').textContent = new Date().toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
refreshData();
