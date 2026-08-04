import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';
import { connectDB, hashPassword, User, Patient, Result, Reagent, Report, Invoice, AuditLog } from './database.js';

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' },
});

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

const emitUpdate = (event, payload) => {
  io.emit(event, payload);
};

let activePort = null;
let parser = null;

const logAudit = async (event, subject, actor, details) => {
  await AuditLog.create({
    event,
    subject,
    actor,
    timestamp: new Date().toISOString(),
    details: details || '',
  });
};

app.get('/api/ports', async (req, res) => {
  try {
    const ports = await SerialPort.list();
    res.json(ports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/connect', async (req, res) => {
  const { path, baudRate = 9600 } = req.body;

  if (!path) {
    return res.status(400).json({ error: 'Serial port path is required.' });
  }

  if (activePort && activePort.isOpen) {
    activePort.close();
  }

  try {
    activePort = new SerialPort({ path, baudRate, autoOpen: false });
    parser = activePort.pipe(new ReadlineParser({ delimiter: '\r' }));

    parser.on('data', (data) => {
      console.log('Raw Data from Machine:', data);
      handleAnalyzerData(data);
    });

    activePort.on('error', (err) => {
      console.error('Serial Error:', err.message);
      emitUpdate('machine-error', { error: err.message });
    });

    activePort.open((openErr) => {
      if (openErr) {
        return res.status(500).json({ error: openErr.message });
      }
      console.log(`Connected to machine on ${path}`);
      emitUpdate('machine-connected', { path });
      res.json({ message: `Connected to ${path}` });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const handleAnalyzerData = async (data) => {
  if (!data) return;
  const parts = data.split('|').map((part) => part.trim());
  if (parts.length < 3) return;

  const [key, testName, resultValue, unit = '', referenceRange = '', machineName = 'Connected Machine'] = parts;
  const patientId = key.startsWith('P') ? key : null;
  const status = resultValue && resultValue.toLowerCase().includes('error') ? 'error' : 'completed';

  if (!patientId) {
    return;
  }

  try {
    const result = await Result.create({
      patient_id: patientId,
      test_name: testName,
      result_value: resultValue,
      unit,
      reference_range: referenceRange,
      machine_name: machineName,
      status,
      date: new Date().toISOString(),
      raw_data: data,
    });

    const patient = await Patient.findOneAndUpdate(
      { id: patientId },
      { status: status === 'completed' ? 'completed' : 'pending' },
      { new: true }
    );

    emitUpdate('result-created', {
      id: result._id,
      patient_id: patientId,
      test_name: testName,
      result_value: resultValue,
      status,
      date: result.date,
    });

    if (patient) {
      emitUpdate('patient-updated', {
        id: patientId,
        status: patient.status,
      });
    }

    await logAudit('analyzer_data', `Patient ${patientId}`, 'system', `Parsed result for ${testName}`);
  } catch (err) {
    console.error('Analyzer data save error:', err.message);
  }
};

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const passwordHash = hashPassword(password);
    const normalizedUsername = username?.toLowerCase?.().trim();
    const user = await User.findOne({
      username: new RegExp(`^${normalizedUsername}$`, 'i'),
      password_hash: passwordHash,
    }).select('id username name role');
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, name, role = 'technician' } = req.body;
    const normalizedUsername = username?.toLowerCase?.().trim();
    const normalizedName = name?.trim?.();

    if (!normalizedUsername || !password || !normalizedName) {
      return res.status(400).json({ error: 'Username, password, and name are required.' });
    }

    const existing = await User.findOne({ username: normalizedUsername });
    if (existing) return res.status(409).json({ error: 'Username already exists' });

    const passwordHash = hashPassword(password);
    const userId = `U${Date.now()}`;

    await User.create({
      id: userId,
      username: normalizedUsername,
      password_hash: passwordHash,
      name: normalizedName,
      role,
      created_at: new Date().toISOString(),
    });

    await logAudit('user_registered', normalizedUsername, role, `New user ${normalizedUsername} registered as ${role}`);
    res.json({ id: userId, username: normalizedUsername, name: normalizedName, role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/patients/add', async (req, res) => {
  try {
    const p = req.body;
    const patientId = `P${Date.now()}`;
    await Patient.create({
      id: patientId,
      name: p.patientName,
      age: p.age,
      gender: p.gender,
      phone: p.phone,
      email: p.email,
      doctor: p.doctor,
      test_type: p.testType,
      machine: p.machine,
      date: new Date().toISOString(),
      status: 'pending',
    });

    await logAudit('patient_registered', patientId, p.doctor || 'unknown', `Patient ${p.patientName} registered for ${p.testType}`);
    res.json({ id: patientId, message: 'Patient registered successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/patients/all', async (req, res) => {
  try {
    const patients = await Patient.find().sort({ date: -1 });
    res.json(patients);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/patients/dashboard', async (req, res) => {
  try {
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    const [todayPatients, pendingTests, completedTests, revenueResult] = await Promise.all([
      Patient.countDocuments({ date: { $gte: todayMidnight.toISOString() } }),
      Patient.countDocuments({ status: 'pending' }),
      Patient.countDocuments({ status: 'completed' }),
      Invoice.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    const revenue = (revenueResult[0]?.total || 0).toFixed(2);
    res.json({
      todayPatients,
      pendingTests,
      completedTests,
      revenue: `₹${revenue}`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dashboard-stats', async (req, res) => {
  try {
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    const [todayPatients, pendingTests, completedTests, revenueResult] = await Promise.all([
      Patient.countDocuments({ date: { $gte: todayMidnight.toISOString() } }),
      Patient.countDocuments({ status: 'pending' }),
      Patient.countDocuments({ status: 'completed' }),
      Invoice.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    const revenue = (revenueResult[0]?.total || 0).toFixed(2);
    res.json({
      todayPatients,
      pendingTests,
      completedTests,
      revenue: `₹${revenue}`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/results/add', async (req, res) => {
  try {
    const { patientId, testName, resultValue, unit, referenceRange, machineName, status } = req.body;
    const now = new Date().toISOString();
    const result = await Result.create({
      patient_id: patientId,
      test_name: testName,
      result_value: resultValue,
      unit: unit || '',
      reference_range: referenceRange || '',
      machine_name: machineName || '',
      status: status || 'completed',
      date: now,
      raw_data: 'manual-entry',
    });

    await Patient.findOneAndUpdate({ id: patientId }, { status: 'completed' });
    await logAudit('result_added', patientId, 'technician', `${testName} result recorded`);
    emitUpdate('result-created', result);
    res.json({ id: result._id, message: 'Result recorded successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/recent-tests', async (req, res) => {
  try {
    const rows = await Patient.find().sort({ date: -1 }).limit(10);
    const mapped = rows.map((row) => ({
      id: row.id,
      patient: row.name,
      test: row.test_type,
      time: new Date(row.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: row.status || 'pending',
    }));
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/results', async (req, res) => {
  try {
    const rows = await Result.aggregate([
      { $sort: { date: -1 } },
      {
        $lookup: {
          from: 'patients',
          localField: 'patient_id',
          foreignField: 'id',
          as: 'patient',
        },
      },
      { $unwind: { path: '$patient', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          patient_id: 1,
          test_name: 1,
          result_value: 1,
          unit: 1,
          reference_range: 1,
          machine_name: 1,
          status: 1,
          date: 1,
          raw_data: 1,
          patient_name: '$patient.name',
          phone: '$patient.phone',
          email: '$patient.email',
        },
      },
    ]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reagents', async (req, res) => {
  try {
    const reagents = await Reagent.find().sort({ stock: 1 });
    res.json(reagents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reagents/update', async (req, res) => {
  try {
    const { id, stock } = req.body;
    await Reagent.findByIdAndUpdate(id, { stock });
    res.json({ message: 'Reagent stock updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reports', async (req, res) => {
  try {
    const rows = await Report.aggregate([
      { $sort: { generated_at: -1 } },
      {
        $lookup: {
          from: 'patients',
          localField: 'patient_id',
          foreignField: 'id',
          as: 'patient',
        },
      },
      { $unwind: { path: '$patient', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          id: 1,
          patient_id: 1,
          report_type: 1,
          status: 1,
          generated_at: 1,
          verified_at: 1,
          distributed_at: 1,
          findings: 1,
          doctor_notes: 1,
          patient_name: '$patient.name',
        },
      },
    ]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reports/generate', async (req, res) => {
  try {
    const { patientId, reportType, findings, doctorNotes } = req.body;
    const reportId = `REP-${Date.now()}`;
    const now = new Date().toISOString();
    await Report.create({
      id: reportId,
      patient_id: patientId,
      report_type: reportType,
      status: 'Generated',
      generated_at: now,
      findings,
      doctor_notes: doctorNotes,
    });
    res.json({ id: reportId, message: 'Report generated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reports/verify', async (req, res) => {
  try {
    const { id } = req.body;
    await Report.findOneAndUpdate({ id }, { status: 'Verified', verified_at: new Date().toISOString() });
    await logAudit('report_verified', id, 'technician', 'Report verified by user');
    res.json({ message: 'Report verified' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reports/distribute', async (req, res) => {
  try {
    const { id } = req.body;
    await Report.findOneAndUpdate({ id }, { status: 'Distributed', distributed_at: new Date().toISOString() });
    await logAudit('report_distributed', id, 'technician', 'Report distributed to patient');
    res.json({ message: 'Report distributed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const rows = await AuditLog.find().sort({ timestamp: -1 }).limit(50);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/billing', async (req, res) => {
  try {
    const rows = await Invoice.aggregate([
      { $sort: { date: -1 } },
      {
        $lookup: {
          from: 'patients',
          localField: 'patient_id',
          foreignField: 'id',
          as: 'patient',
        },
      },
      { $unwind: { path: '$patient', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          id: 1,
          patient_id: 1,
          amount: 1,
          status: 1,
          date: 1,
          items: 1,
          patient_name: '$patient.name',
        },
      },
    ]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/billing/create', async (req, res) => {
  try {
    const { patientId, amount, items } = req.body;
    const invoiceId = `INV-${Date.now()}`;
    const now = new Date().toISOString();
    await Invoice.create({
      id: invoiceId,
      patient_id: patientId,
      amount,
      status: 'Pending',
      date: now,
      items,
    });
    res.json({ id: invoiceId, message: 'Invoice created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api', (req, res) => {
  res.json({ status: 'ok', message: 'Smart Lab API is available' });
});

app.all('/api/*', (req, res) => {
  res.status(404).json({ error: 'API route not found', path: req.path });
});

const PORT = process.env.PORT || 5000;

await connectDB();

httpServer.listen(PORT, () => {
  console.log(`LIS Middleware running on http://localhost:${PORT}`);
});

httpServer.on('error', (err) => {
  console.error('Server failed to start:', err.message);
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Close the other server or set PORT to a different port.`);
  }
  process.exit(1);
});
