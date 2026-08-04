const API = "http://127.0.0.1:5000/api";

const handleResponse = async (response) => {
  if (!response.ok) {
    const text = await response.text();
    let errorMessage = response.statusText || 'API Error';
    try {
      const error = JSON.parse(text || '{}');
      errorMessage = error.error || error.message || errorMessage;
    } catch {
      if (text) errorMessage = text;
    }
    throw new Error(errorMessage || `HTTP ${response.status}`);
  }
  return response.json();
};

export const loginUser = async (data) => {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const registerUser = async (data) => {
  const res = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const addPatient = async (data) => {
  const res = await fetch(`${API}/patients/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const getPatients = async () => {
  const res = await fetch(`${API}/patients/all`);
  return handleResponse(res);
};

export const getDashboard = async () => {
  const res = await fetch(`${API}/patients/dashboard`);
  return handleResponse(res);
};

export const getDashboardStats = async () => {
  const res = await fetch(`${API}/dashboard-stats`);
  return handleResponse(res);
};

export const getRecentTests = async () => {
  const res = await fetch(`${API}/recent-tests`);
  return handleResponse(res);
};

export const getResults = async () => {
  const res = await fetch(`${API}/results`);
  return handleResponse(res);
};

export const addResult = async (data) => {
  const res = await fetch(`${API}/results/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const getReagents = async () => {
  const res = await fetch(`${API}/reagents`);
  return handleResponse(res);
};

export const updateReagent = async (data) => {
  const res = await fetch(`${API}/reagents/update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const getReports = async () => {
  const res = await fetch(`${API}/reports`);
  return handleResponse(res);
};

export const verifyReport = async (id) => {
  const res = await fetch(`${API}/reports/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  return handleResponse(res);
};

export const distributeReport = async (id) => {
  const res = await fetch(`${API}/reports/distribute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  return handleResponse(res);
};

export const getHistory = async () => {
  const res = await fetch(`${API}/history`);
  return handleResponse(res);
};

export const getBilling = async () => {
  const res = await fetch(`${API}/billing`);
  return handleResponse(res);
};

export const createInvoice = async (data) => {
  const res = await fetch(`${API}/billing/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const generateReport = async (data) => {
  const res = await fetch(`${API}/reports/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const getPorts = async () => {
  const res = await fetch(`${API}/ports`);
  return handleResponse(res);
};

export const connectMachine = async (data) => {
  const res = await fetch(`${API}/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(res);
};
