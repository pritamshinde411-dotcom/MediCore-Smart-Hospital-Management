'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.PORT || 3000);
const PYTHON_URL = 'http://127.0.0.1:5001';
const JAVA_URL = 'http://127.0.0.1:5002';
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

const seed = {
  patients: [
    { id: 'PT-1042', name: 'Ava Bennett', age: 34, gender: 'Female', phone: '+1 202 555 0142', department: 'Cardiology', bloodGroup: 'O+', joined: '2026-12-12' },
    { id: 'PT-1041', name: 'Noah Williams', age: 48, gender: 'Male', phone: '+1 202 555 0188', department: 'Neurology', bloodGroup: 'A+', joined: '2026-12-11' },
    { id: 'PT-1040', name: 'Mia Thompson', age: 27, gender: 'Female', phone: '+1 202 555 0130', department: 'Orthopedics', bloodGroup: 'B+', joined: '2026-12-11' },
    { id: 'PT-1039', name: 'Liam Anderson', age: 62, gender: 'Male', phone: '+1 202 555 0191', department: 'General Medicine', bloodGroup: 'AB+', joined: '2026-12-10' },
    { id: 'PT-1038', name: 'Sophia Martinez', age: 41, gender: 'Female', phone: '+1 202 555 0108', department: 'Dermatology', bloodGroup: 'O-', joined: '2026-12-09' },
    { id: 'PT-1037', name: 'Ethan Clark', age: 19, gender: 'Male', phone: '+1 202 555 0176', department: 'Pediatrics', bloodGroup: 'A-', joined: '2026-12-08' },
    { id: 'PT-1036', name: 'Isabella Moore', age: 55, gender: 'Female', phone: '+1 202 555 0121', department: 'Cardiology', bloodGroup: 'B-', joined: '2026-12-07' }
  ],
  appointments: [
    { id: 'AP-2081', patient: 'Ava Bennett', doctor: 'Dr. Olivia Parker', department: 'Cardiology', date: '2026-12-13', time: '09:30 AM', status: 'Confirmed', type: 'Follow-up' },
    { id: 'AP-2080', patient: 'Noah Williams', doctor: 'Dr. James Wilson', department: 'Neurology', date: '2026-12-13', time: '10:15 AM', status: 'Checked in', type: 'Consultation' },
    { id: 'AP-2079', patient: 'Mia Thompson', doctor: 'Dr. Ethan Brooks', department: 'Orthopedics', date: '2026-12-13', time: '11:00 AM', status: 'Pending', type: 'Consultation' },
    { id: 'AP-2078', patient: 'Liam Anderson', doctor: 'Dr. Olivia Parker', department: 'Cardiology', date: '2026-12-13', time: '11:45 AM', status: 'Confirmed', type: 'Review' },
    { id: 'AP-2077', patient: 'Sophia Martinez', doctor: 'Dr. Amelia Davis', department: 'Dermatology', date: '2026-12-14', time: '09:00 AM', status: 'Confirmed', type: 'Consultation' },
    { id: 'AP-2076', patient: 'Ethan Clark', doctor: 'Dr. Noah Smith', department: 'Pediatrics', date: '2026-12-14', time: '10:30 AM', status: 'Pending', type: 'Consultation' }
  ],
  doctors: [
    { id: 'DR-01', name: 'Dr. Olivia Parker', specialty: 'Cardiology', experience: '12 years', patients: 28, status: 'Available', initials: 'OP', color: 'mint' },
    { id: 'DR-02', name: 'Dr. James Wilson', specialty: 'Neurology', experience: '9 years', patients: 21, status: 'In consultation', initials: 'JW', color: 'blue' },
    { id: 'DR-03', name: 'Dr. Ethan Brooks', specialty: 'Orthopedics', experience: '15 years', patients: 19, status: 'Available', initials: 'EB', color: 'violet' },
    { id: 'DR-04', name: 'Dr. Amelia Davis', specialty: 'Dermatology', experience: '8 years', patients: 16, status: 'Off duty', initials: 'AD', color: 'rose' },
    { id: 'DR-05', name: 'Dr. Noah Smith', specialty: 'Pediatrics', experience: '11 years', patients: 24, status: 'Available', initials: 'NS', color: 'amber' }
  ],
  inventory: [
    { id: 'MD-301', name: 'Paracetamol 500mg', category: 'Pain relief', stock: 248, reorderLevel: 80, price: 4.5, expiry: '2027-08-30' },
    { id: 'MD-302', name: 'Amoxicillin 250mg', category: 'Antibiotic', stock: 42, reorderLevel: 60, price: 12, expiry: '2027-04-18' },
    { id: 'MD-303', name: 'Vitamin D3', category: 'Supplement', stock: 136, reorderLevel: 50, price: 8.75, expiry: '2027-10-12' },
    { id: 'MD-304', name: 'Cetirizine 10mg', category: 'Allergy', stock: 18, reorderLevel: 40, price: 5.25, expiry: '2027-02-25' },
    { id: 'MD-305', name: 'Antiseptic Solution', category: 'First aid', stock: 74, reorderLevel: 30, price: 16, expiry: '2027-06-05' }
  ],
  invoices: [
    { id: 'INV-5008', patient: 'Ava Bennett', service: 'Cardiology consultation', amount: 145, status: 'Paid', date: '2026-12-13' },
    { id: 'INV-5007', patient: 'Noah Williams', service: 'Neurology consultation', amount: 180, status: 'Pending', date: '2026-12-13' },
    { id: 'INV-5006', patient: 'Mia Thompson', service: 'X-ray and consultation', amount: 225, status: 'Paid', date: '2026-12-12' }
  ],
  activities: [
    { id: 'AC-1', title: 'New patient registered', detail: 'Ava Bennett · Patient ID PT-1042', time: '8 min ago', kind: 'patient' },
    { id: 'AC-2', title: 'Appointment checked in', detail: 'Noah Williams · Neurology', time: '22 min ago', kind: 'appointment' },
    { id: 'AC-3', title: 'Low stock alert', detail: 'Cetirizine 10mg · 18 units remaining', time: '45 min ago', kind: 'inventory' },
    { id: 'AC-4', title: 'Invoice payment received', detail: 'INV-5008 · $145.00', time: '1 hr ago', kind: 'billing' }
  ]
};

fs.mkdirSync(DATA_DIR, { recursive: true });
let db;
try { db = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')); }
catch { db = structuredClone(seed); saveDb(); }
function saveDb() { fs.writeFileSync(STORE_FILE, JSON.stringify(db, null, 2)); }
function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 1_000_000) reject(new Error('Request too large')); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('Invalid JSON body')); } });
    req.on('error', reject);
  });
}
async function serviceJson(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
    if (!response.ok) throw new Error(`Service returned ${response.status}`);
    return await response.json();
  } finally { clearTimeout(timer); }
}
function nextId(prefix, list) {
  const max = list.reduce((n, item) => Math.max(n, Number((item.id || '').split('-').pop()) || 0), 0);
  return `${prefix}-${max + 1}`;
}
function activity(title, detail, kind) {
  db.activities.unshift({ id: `AC-${Date.now()}`, title, detail, time: 'Just now', kind });
  db.activities = db.activities.slice(0, 12);
}
function dashboardStats() {
  const today = new Date().toISOString().slice(0, 10);
  const todayAppointments = db.appointments.filter(a => a.date === today).length;
  const lowStock = db.inventory.filter(m => m.stock <= m.reorderLevel).length;
  const revenue = db.invoices.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  return { patients: db.patients.length, appointmentsToday: todayAppointments || db.appointments.filter(a => a.date === '2026-12-13').length, doctors: db.doctors.length, lowStock, revenue, bedCapacity: 120, bedsOccupied: 86, occupancy: 72 };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      const [python, java] = await Promise.allSettled([serviceJson(`${PYTHON_URL}/health`), serviceJson(`${JAVA_URL}/health`)]);
      return json(res, 200, { node: 'online', python: python.status === 'fulfilled' ? 'online' : 'offline', java: java.status === 'fulfilled' ? 'online' : 'offline' });
    }
    if (req.method === 'GET' && pathname === '/api/bootstrap') {
      const [python, java] = await Promise.allSettled([serviceJson(`${PYTHON_URL}/health`), serviceJson(`${JAVA_URL}/health`)]);
      return json(res, 200, { ...db, stats: dashboardStats(), services: { node: 'online', python: python.status === 'fulfilled' ? 'online' : 'offline', java: java.status === 'fulfilled' ? 'online' : 'offline' } });
    }
    if (req.method === 'GET' && pathname === '/api/reports') {
      const report = await serviceJson(`${PYTHON_URL}/analytics`, { method: 'POST', body: JSON.stringify({ patients: db.patients, appointments: db.appointments, inventory: db.inventory, invoices: db.invoices }) });
      return json(res, 200, report);
    }
    if (req.method === 'POST' && pathname === '/api/patients') {
      const body = await readBody(req);
      if (!body.name || !body.department || !body.phone || !Number(body.age)) return json(res, 400, { error: 'Please provide name, age, phone and department.' });
      const patient = { id: nextId('PT', db.patients), name: String(body.name).trim(), age: Number(body.age), gender: body.gender || 'Not specified', phone: String(body.phone).trim(), department: body.department, bloodGroup: body.bloodGroup || '—', joined: new Date().toISOString().slice(0, 10) };
      db.patients.unshift(patient); activity('New patient registered', `${patient.name} · ${patient.id}`, 'patient'); saveDb();
      return json(res, 201, { patient });
    }
    if (req.method === 'POST' && pathname === '/api/appointments') {
      const body = await readBody(req);
      if (!body.patient || !body.doctor || !body.date || !body.time) return json(res, 400, { error: 'Patient, doctor, date and time are required.' });
      const appointment = { id: nextId('AP', db.appointments), patient: body.patient, doctor: body.doctor, department: body.department || 'General Medicine', date: body.date, time: body.time, status: 'Pending', type: body.type || 'Consultation' };
      db.appointments.unshift(appointment); activity('Appointment scheduled', `${appointment.patient} · ${appointment.doctor}`, 'appointment'); saveDb();
      return json(res, 201, { appointment });
    }
    const statusMatch = pathname.match(/^\/api\/appointments\/([^/]+)\/status$/);
    if (req.method === 'PATCH' && statusMatch) {
      const body = await readBody(req); const appointment = db.appointments.find(a => a.id === statusMatch[1]);
      if (!appointment) return json(res, 404, { error: 'Appointment not found.' });
      if (!['Pending', 'Confirmed', 'Checked in', 'Completed', 'Cancelled'].includes(body.status)) return json(res, 400, { error: 'Invalid appointment status.' });
      appointment.status = body.status; activity('Appointment updated', `${appointment.patient} · ${body.status}`, 'appointment'); saveDb();
      return json(res, 200, { appointment });
    }
    if (req.method === 'POST' && pathname === '/api/inventory') {
      const body = await readBody(req);
      if (!body.name || body.stock == null || body.price == null) return json(res, 400, { error: 'Medicine name, stock and price are required.' });
      const medicine = { id: nextId('MD', db.inventory), name: String(body.name).trim(), category: body.category || 'General', stock: Math.max(0, Number(body.stock)), reorderLevel: Math.max(0, Number(body.reorderLevel || 20)), price: Math.max(0, Number(body.price)), expiry: body.expiry || 'Not set' };
      db.inventory.unshift(medicine); activity('Medicine added to inventory', `${medicine.name} · ${medicine.stock} units`, 'inventory'); saveDb();
      return json(res, 201, { medicine });
    }
    if (req.method === 'POST' && pathname === '/api/invoices') {
      const body = await readBody(req);
      if (!body.patient || !body.service) return json(res, 400, { error: 'Patient and service are required.' });
      const quote = await serviceJson(`${JAVA_URL}/calculate-invoice`, { method: 'POST', body: JSON.stringify({ consultation: Number(body.consultation || 0), lab: Number(body.lab || 0), medicines: Number(body.medicines || 0), discountPercent: Number(body.discountPercent || 0), taxPercent: Number(body.taxPercent || 0) }) });
      const invoice = { id: nextId('INV', db.invoices), patient: body.patient, service: body.service, amount: quote.total, status: 'Pending', date: new Date().toISOString().slice(0, 10), breakdown: quote };
      db.invoices.unshift(invoice); activity('Invoice generated', `${invoice.id} · $${invoice.amount.toFixed(2)}`, 'billing'); saveDb();
      return json(res, 201, { invoice, quote });
    }
    if (req.method === 'PATCH' && pathname.startsWith('/api/invoices/')) {
      const id = pathname.split('/').pop(); const body = await readBody(req); const invoice = db.invoices.find(i => i.id === id);
      if (!invoice) return json(res, 404, { error: 'Invoice not found.' });
      invoice.status = body.status === 'Paid' ? 'Paid' : 'Pending'; saveDb();
      activity('Invoice status updated', `${invoice.id} · ${invoice.status}`, 'billing');
      return json(res, 200, { invoice });
    }

    if (req.method === 'GET' && pathname.startsWith('/api/')) return json(res, 404, { error: 'API route not found.' });
    const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const filePath = path.resolve(PUBLIC_DIR, requested);
    if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== path.join(PUBLIC_DIR, 'index.html')) return json(res, 403, { error: 'Forbidden' });
    fs.readFile(filePath, (error, content) => {
      if (error) return json(res, 404, { error: 'File not found.' });
      const ext = path.extname(filePath).toLowerCase();
      const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(content);
    });
  } catch (error) {
    const message = error.name === 'AbortError' ? 'A local service did not respond. Check that the Python and Java service windows are running.' : error.message;
    json(res, 503, { error: message });
  }
});
server.listen(PORT, '127.0.0.1', () => console.log(`\nMediCore dashboard running at http://127.0.0.1:${PORT}\nPress Ctrl+C to stop this service.\n`));
