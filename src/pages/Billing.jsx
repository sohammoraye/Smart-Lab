import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { getBilling, createInvoice, getPatients } from "../services/api";

const Billing = () => {
  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [items, setItems] = useState("");
  const [amount, setAmount] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const rows = await getBilling();
      setInvoices(rows);
    } catch (err) {
      console.error("Unable to load billing data", err);
      setError("Unable to load billing data");
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const rows = await getPatients();
      setPatients(rows);
    } catch (err) {
      console.error("Unable to load patients", err);
    }
  };

  useEffect(() => {
    loadInvoices();
    loadPatients();
  }, []);

  const handleGenerateInvoice = async () => {
    if (!selectedPatient || !items || !amount) {
      setError("Please select a patient and enter invoice details.");
      return;
    }

    setError("");
    try {
      await createInvoice({
        patientId: selectedPatient,
        items,
        amount: parseFloat(amount),
      });
      setStatusMessage("Invoice created successfully.");
      setSelectedPatient("");
      setItems("");
      setAmount("");
      loadInvoices();
    } catch (err) {
      console.error("Unable to create invoice", err);
      setError(err.message || "Unable to create invoice");
    }
  };

  return (
    <div className="min-h-screen bg-cover bg-center" style={{ backgroundImage: "url('/background.png')" }}>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white/90 backdrop-blur-lg rounded-2xl p-8 shadow-xl mb-8 border border-white/40 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Billing & Accounting</h1>
            <p className="text-gray-600">Automated patient invoicing and Tally integration</p>
          </div>
          <button className="bg-green-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-green-700 shadow-lg shadow-green-100 transition">
            <span>📊</span> Export to Tally
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-100 border border-red-200 p-4 text-red-700">
            {error}
          </div>
        )}

        {statusMessage && (
          <div className="mb-6 rounded-lg bg-green-100 border border-green-200 p-4 text-green-700">
            {statusMessage}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white/90 backdrop-blur-lg rounded-2xl shadow-2xl p-6 border border-white/40">
            <h2 className="text-xl font-bold mb-6 text-gray-800">Billing History</h2>
            {loading ? (
              <p className="text-center text-gray-500">Loading invoices...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
                      <th className="pb-4">Invoice ID</th>
                      <th className="pb-4">Patient</th>
                      <th className="pb-4">Tests</th>
                      <th className="pb-4">Amount</th>
                      <th className="pb-4">Status</th>
                      <th className="pb-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {invoices.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-gray-500">
                          No invoices found.
                        </td>
                      </tr>
                    ) : (
                      invoices.map((bill, i) => (
                        <tr key={i} className="hover:bg-blue-50/30 transition-colors">
                          <td className="py-4 font-bold text-blue-600">{bill.id}</td>
                          <td className="py-4 text-gray-800 font-medium">{bill.patient_name || 'Unknown'}</td>
                          <td className="py-4 text-sm text-gray-500 italic">{bill.items}</td>
                          <td className="py-4 font-bold text-gray-800">₹{bill.amount}</td>
                          <td className="py-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              bill.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              {bill.status}
                            </span>
                          </td>
                          <td className="py-4 text-sm text-gray-400">{new Date(bill.date).toLocaleDateString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-2xl p-6 border border-white/40 h-fit sticky top-24">
            <h2 className="text-xl font-bold mb-6 text-gray-800">Quick Generate Invoice</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Patient</label>
                <select
                  value={selectedPatient}
                  onChange={(e) => setSelectedPatient(e.target.value)}
                  className="w-full mt-1 px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select patient</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name} ({patient.id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Tests / Items</label>
                <input
                  type="text"
                  value={items}
                  onChange={(e) => setItems(e.target.value)}
                  placeholder="e.g. CBC, Lipid Profile"
                  className="w-full mt-1 px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Amount</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Total invoice amount"
                  className="w-full mt-1 px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold hover:bg-blue-700 shadow-xl shadow-blue-100 transition"
                onClick={handleGenerateInvoice}
              >
                Create Invoice
              </button>
              <p className="text-center text-[10px] text-gray-400 italic">
                Generated invoices sync to the lab accounting ledger immediately.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Billing;
