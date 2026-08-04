import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { getPorts, connectMachine as connectMachineAPI } from "../services/api";

export default function Analyzer() {
  const [ports, setPorts] = useState([]);
  const [selectedPort, setSelectedPort] = useState("");
  const [status, setStatus] = useState("Disconnected");
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    fetchPorts();
  }, []);

  const fetchPorts = async () => {
    try {
      const data = await getPorts();
      setPorts(data);
    } catch (err) {
      console.error("Error fetching ports:", err);
    }
  };

  const connectMachine = async () => {
    if (!selectedPort) return alert("Please select a port first");
    try {
      await connectMachineAPI({ path: selectedPort, baudRate: 9600 });
      setStatus("Connected");
      setLogs(prev => [`Connected to ${selectedPort}`, ...prev]);
    } catch (err) {
      alert("Connection failed: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-cover bg-center" style={{ backgroundImage: "url('/background.png')" }}>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-blue-900/80 backdrop-blur-xl rounded-2xl p-8 shadow-2xl mb-8 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Real Hardware Connection</h1>
            <p className="text-blue-200">Connect your laboratory analyzer via RS-232/USB</p>
          </div>
          <div className={`px-4 py-2 rounded-lg font-bold ${status === 'Connected' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
            {status}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Connection Panel */}
          <div className="bg-white/95 backdrop-blur-lg rounded-3xl p-8 shadow-2xl border border-white/40">
            <h3 className="text-xl font-bold mb-6">Device Configuration</h3>
            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase">Select COM Port</label>
                <select 
                  className="w-full mt-2 p-4 rounded-xl border border-gray-200"
                  value={selectedPort}
                  onChange={(e) => setSelectedPort(e.target.value)}
                >
                  <option value="">-- Choose Port --</option>
                  {ports.map((p, i) => (
                    <option key={i} value={p.path}>{p.path} ({p.friendlyName || 'Analyzer'})</option>
                  ))}
                </select>
              </div>
              
              <div className="flex gap-4">
                  <button onClick={fetchPorts} className="flex-1 bg-gray-100 py-4 rounded-xl font-bold hover:bg-gray-200">Scan Ports</button>
                  <button onClick={connectMachine} className="flex-1 bg-blue-600 text-white py-4 rounded-xl font-bold hover:bg-blue-700 shadow-lg">Connect Machine</button>
              </div>
            </div>
          </div>

          {/* Live Data Logs */}
          <div className="bg-black/90 rounded-3xl p-8 shadow-2xl text-green-500 font-mono text-sm overflow-hidden flex flex-col h-[400px]">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                LIVE HARDWARE STREAM
            </h3>
            <div className="flex-1 overflow-y-auto space-y-1">
                {logs.length === 0 ? <p className="opacity-50">Waiting for connection...</p> : 
                 logs.map((log, i) => <p key={i}><span className="text-gray-500">[{new Date().toLocaleTimeString()}]</span> {log}</p>)
                }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
