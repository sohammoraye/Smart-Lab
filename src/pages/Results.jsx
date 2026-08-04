import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { getResults } from "../services/api";

const Results = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadResults = async () => {
      setLoading(true);
      try {
        const rows = await getResults();
        setResults(rows);
      } catch (err) {
        console.error("Unable to fetch results", err);
      } finally {
        setLoading(false);
      }
    };
    loadResults();
  }, []);

  const filteredResults = results.filter((r) =>
    r.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.id?.toString().toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-cover bg-center" style={{ backgroundImage: "url('/background.png')" }}>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white/90 backdrop-blur-lg rounded-2xl p-8 shadow-xl mb-8 border border-white/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Centralized Test Results</h1>
            <p className="text-gray-600">Real-time data feed from integrated analyzers</p>
          </div>
          <div className="relative">
            <input 
              type="text" 
              placeholder="Search by ID or Patient..." 
              className="pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none w-full md:w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-2xl overflow-hidden border border-white/40">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-blue-600/10 text-blue-900">
                  <th className="p-4 font-bold">Sample ID</th>
                  <th className="p-4 font-bold">Patient Name</th>
                  <th className="p-4 font-bold">Test Type</th>
                  <th className="p-4 font-bold">Result Value</th>
                  <th className="p-4 font-bold">Reference Range</th>
                  <th className="p-4 font-bold">Machine</th>
                  <th className="p-4 font-bold">Status</th>
                  <th className="p-4 font-bold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredResults.map((r, i) => (
                  <tr key={i} className="hover:bg-blue-50/50 transition-colors">
                    <td className="p-4 font-semibold text-blue-700">{r.id}</td>
                    <td className="p-4 font-medium text-gray-800">{r.patient_name}</td>
                    <td className="p-4 text-gray-600">{r.test_name}</td>
                    <td className="p-4">
                        <span className={`font-bold ${r.status !== 'Normal' ? 'text-red-600' : 'text-gray-800'}`}>
                            {r.result_value} {r.unit}
                        </span>
                    </td>
                    <td className="p-4 text-gray-400 text-sm italic">{r.reference_range}</td>
                    <td className="p-4 text-gray-600">{r.machine_name}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                        r.status === 'Normal' ? 'bg-green-100 text-green-700' : 
                        r.status === 'High' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="p-4 text-gray-500 text-sm">{r.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Results;
