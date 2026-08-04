import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { useNavigate } from "react-router-dom";
import { addPatient, getPatients, addResult, getResults } from "../services/api";

const Patient = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    patientName: "",
    age: "",
    gender: "",
    doctor: "",
    testType: "",
    machine: "",
    phone: "",
    email: "",
  });

  const [patients, setPatients] = useState([]);
  const [machineStatusMap, setMachineStatusMap] = useState({});
  const [machineConnectedMap, setMachineConnectedMap] = useState({});
  const [testResults, setTestResults] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [isSimulating, setIsSimulating] = useState({});

  const testToMachineMap = {
    "Complete Blood Count (CBC)": ["Hematology Analyzer"],
    "Blood Sugar (Fasting/PP)": ["Biochemistry Analyzer"],
    "Lipid Profile": ["Biochemistry Analyzer"],
    "Thyroid Profile (T3, T4, TSH)": ["Immunology Analyzer", "Biochemistry Analyzer"],
    "Liver Function Test (LFT)": ["Biochemistry Analyzer"],
    "Kidney Function Test (KFT)": ["Biochemistry Analyzer"],
    "HbA1c": ["Hematology Analyzer"],
    "Vitamin B12": ["Immunology Analyzer"],
    "Vitamin D3": ["Immunology Analyzer"],
    "Urine Routine": ["Urine Analyzer"],
    "Malaria Test": ["PCR Machine"],
    "Dengue Test": ["ELISA Reader"],
    "Widal Test": ["ELISA Reader"],
    "COVID-19 Test": ["PCR Machine"],
  };

  const allowedMachines = formData.testType ? testToMachineMap[formData.testType] : [];

  useEffect(() => {
    if (allowedMachines.length === 1) {
      setFormData((prev) => ({ ...prev, machine: allowedMachines[0] }));
    }
  }, [allowedMachines]);

  useEffect(() => {
    const connectedMachines = [
      "Hematology Analyzer",
      "Biochemistry Analyzer",
      "PCR Machine",
      "Urine Analyzer",
      "Immunology Analyzer",
      "ELISA Reader",
    ];
    const map = {};
    Object.values(testToMachineMap)
      .flat()
      .forEach((machine) => {
        map[machine] = connectedMachines.includes(machine);
      });
    setMachineConnectedMap(map);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [patientRows, resultRows] = await Promise.all([getPatients(), getResults()]);
        setPatients(patientRows);
        setTestResults(resultRows);
      } catch (err) {
        console.error("Failed to load data", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "testType") {
      setFormData({ ...formData, testType: value, machine: "" });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await addPatient(formData);
      setMessage(`Patient ${response.id} registered successfully`);
      setFormData({
        patientName: "",
        age: "",
        gender: "",
        doctor: "",
        testType: "",
        machine: "",
        phone: "",
        email: "",
      });
      const updatedPatients = await getPatients();
      setPatients(updatedPatients);
      if (formData.machine && !machineStatusMap[formData.machine]) {
        setMachineStatusMap((prev) => ({ ...prev, [formData.machine]: "Stopped" }));
      }
    } catch (err) {
      setMessage(err.message);
    }
  };

  const fetchResults = async () => {
    try {
      const resultRows = await getResults();
      setTestResults(resultRows);
    } catch (err) {
      console.error("Failed to load results", err);
    }
  };

  const getSimulatedResultsForTest = (testType, patientId, machineName) => {
    const randomBetween = (min, max, decimals = 1) => {
      const val = Math.random() * (max - min) + min;
      return parseFloat(val.toFixed(decimals));
    };

    const getStatus = (val, min, max) => {
      if (val < min) return "Low";
      if (val > max) return "High";
      return "Normal";
    };

    switch (testType) {
      case "Complete Blood Count (CBC)": {
        const hb = randomBetween(11.0, 17.0, 1);
        const rbc = randomBetween(3.8, 5.8, 2);
        const wbc = Math.round(randomBetween(3500, 11500, 0));
        const plt = Math.round(randomBetween(140000, 460000, 0));
        return [
          { patientId, testName: "Hemoglobin (Hb)", resultValue: hb.toString(), unit: "g/dL", referenceRange: "12.0 - 16.0", machineName, status: getStatus(hb, 12.0, 16.0) },
          { patientId, testName: "RBC Count", resultValue: rbc.toString(), unit: "M/µL", referenceRange: "4.0 - 5.5", machineName, status: getStatus(rbc, 4.0, 5.5) },
          { patientId, testName: "WBC Count", resultValue: wbc.toString(), unit: "/µL", referenceRange: "4000 - 11000", machineName, status: getStatus(wbc, 4000, 11000) },
          { patientId, testName: "Platelet Count", resultValue: plt.toString(), unit: "/µL", referenceRange: "150000 - 450000", machineName, status: getStatus(plt, 150000, 450000) }
        ];
      }
      case "Blood Sugar (Fasting/PP)": {
        const fasting = Math.round(randomBetween(65, 125, 0));
        return [
          { patientId, testName: "Fasting Blood Sugar", resultValue: fasting.toString(), unit: "mg/dL", referenceRange: "70 - 100", machineName, status: getStatus(fasting, 70, 100) }
        ];
      }
      case "Lipid Profile": {
        const chol = Math.round(randomBetween(130, 240, 0));
        const tg = Math.round(randomBetween(80, 220, 0));
        const hdl = Math.round(randomBetween(30, 75, 0));
        const ldl = Math.round(randomBetween(60, 140, 0));
        return [
          { patientId, testName: "Total Cholesterol", resultValue: chol.toString(), unit: "mg/dL", referenceRange: "< 200", machineName, status: chol > 200 ? "High" : "Normal" },
          { patientId, testName: "Triglycerides", resultValue: tg.toString(), unit: "mg/dL", referenceRange: "< 150", machineName, status: tg > 150 ? "High" : "Normal" },
          { patientId, testName: "HDL Cholesterol", resultValue: hdl.toString(), unit: "mg/dL", referenceRange: "> 40", machineName, status: hdl < 40 ? "Low" : "Normal" },
          { patientId, testName: "LDL Cholesterol", resultValue: ldl.toString(), unit: "mg/dL", referenceRange: "< 100", machineName, status: ldl > 100 ? "High" : "Normal" }
        ];
      }
      case "Thyroid Profile (T3, T4, TSH)": {
        const t3 = randomBetween(0.6, 2.4, 2);
        const t4 = randomBetween(4.0, 16.0, 1);
        const tsh = randomBetween(0.3, 6.0, 2);
        return [
          { patientId, testName: "Total T3", resultValue: t3.toString(), unit: "ng/mL", referenceRange: "0.8 - 2.0", machineName, status: getStatus(t3, 0.8, 2.0) },
          { patientId, testName: "Total T4", resultValue: t4.toString(), unit: "µg/dL", referenceRange: "5.1 - 14.1", machineName, status: getStatus(t4, 5.1, 14.1) },
          { patientId, testName: "TSH", resultValue: tsh.toString(), unit: "µIU/mL", referenceRange: "0.5 - 5.0", machineName, status: getStatus(tsh, 0.5, 5.0) }
        ];
      }
      case "Liver Function Test (LFT)": {
        const bili = randomBetween(0.1, 1.8, 2);
        const sgot = Math.round(randomBetween(3, 55, 0));
        const sgpt = Math.round(randomBetween(3, 50, 0));
        const alp = Math.round(randomBetween(25, 145, 0));
        return [
          { patientId, testName: "Total Bilirubin", resultValue: bili.toString(), unit: "mg/dL", referenceRange: "0.2 - 1.2", machineName, status: getStatus(bili, 0.2, 1.2) },
          { patientId, testName: "SGOT (AST)", resultValue: sgot.toString(), unit: "U/L", referenceRange: "5 - 40", machineName, status: getStatus(sgot, 5, 40) },
          { patientId, testName: "SGPT (ALT)", resultValue: sgpt.toString(), unit: "U/L", referenceRange: "5 - 35", machineName, status: getStatus(sgpt, 5, 35) },
          { patientId, testName: "Alkaline Phosphatase (ALP)", resultValue: alp.toString(), unit: "U/L", referenceRange: "30 - 120", machineName, status: getStatus(alp, 30, 120) }
        ];
      }
      case "Kidney Function Test (KFT)": {
        const creat = randomBetween(0.4, 1.6, 2);
        const bun = Math.round(randomBetween(5, 26, 0));
        const uric = randomBetween(3.0, 8.5, 1);
        return [
          { patientId, testName: "Serum Creatinine", resultValue: creat.toString(), unit: "mg/dL", referenceRange: "0.6 - 1.2", machineName, status: getStatus(creat, 0.6, 1.2) },
          { patientId, testName: "Blood Urea Nitrogen (BUN)", resultValue: bun.toString(), unit: "mg/dL", referenceRange: "7 - 20", machineName, status: getStatus(bun, 7, 20) },
          { patientId, testName: "Uric Acid", resultValue: uric.toString(), unit: "mg/dL", referenceRange: "3.5 - 7.2", machineName, status: getStatus(uric, 3.5, 7.2) }
        ];
      }
      case "HbA1c": {
        const hba1c = randomBetween(3.8, 8.5, 1);
        return [
          { patientId, testName: "HbA1c", resultValue: hba1c.toString(), unit: "%", referenceRange: "4.0 - 5.6", machineName, status: getStatus(hba1c, 4.0, 5.6) }
        ];
      }
      case "Vitamin B12": {
        const b12 = Math.round(randomBetween(150, 1050, 0));
        return [
          { patientId, testName: "Vitamin B12", resultValue: b12.toString(), unit: "pg/mL", referenceRange: "200 - 900", machineName, status: getStatus(b12, 200, 900) }
        ];
      }
      case "Vitamin D3": {
        const d3 = Math.round(randomBetween(15, 85, 0));
        return [
          { patientId, testName: "Vitamin D3", resultValue: d3.toString(), unit: "ng/mL", referenceRange: "30 - 100", machineName, status: getStatus(d3, 30, 100) }
        ];
      }
      case "Urine Routine": {
        const ph = randomBetween(4.5, 8.5, 1);
        return [
          { patientId, testName: "Urine Glucose", resultValue: "Nil", unit: "", referenceRange: "Nil", machineName, status: "Normal" },
          { patientId, testName: "Urine Protein", resultValue: "Nil", unit: "", referenceRange: "Nil", machineName, status: "Normal" },
          { patientId, testName: "Urine pH", resultValue: ph.toString(), unit: "", referenceRange: "5.0 - 8.0", machineName, status: getStatus(ph, 5.0, 8.0) }
        ];
      }
      case "Malaria Test": {
        return [
          { patientId, testName: "Malaria Parasite", resultValue: "Negative", unit: "", referenceRange: "Negative", machineName, status: "Normal" }
        ];
      }
      case "Dengue Test": {
        return [
          { patientId, testName: "Dengue NS1 Antigen", resultValue: "Negative", unit: "", referenceRange: "Negative", machineName, status: "Normal" }
        ];
      }
      case "Widal Test": {
        return [
          { patientId, testName: "Salmonella Typhi O", resultValue: "Negative (<1:80)", unit: "", referenceRange: "Negative (< 1:80)", machineName, status: "Normal" }
        ];
      }
      case "COVID-19 Test": {
        return [
          { patientId, testName: "SARS-CoV-2 RNA", resultValue: "Negative", unit: "", referenceRange: "Negative", machineName, status: "Normal" }
        ];
      }
      default: {
        return [
          { patientId, testName: testType, resultValue: "Normal", unit: "", referenceRange: "Normal", machineName, status: "Normal" }
        ];
      }
    }
  };

  const toggleMachine = async (patient, status) => {
    const { machine, id: patientId, test_type: testType, name: patientName } = patient;
    if (!machineConnectedMap[machine]) {
      alert(`${machine} is not connected!`);
      return;
    }

    if (!window.confirm(`Are you sure you want to ${status} ${machine} for patient ${patientName}?`)) return;

    setMachineStatusMap((prev) => ({ ...prev, [machine]: status }));

    if (status === "Running") {
      setIsSimulating((prev) => ({ ...prev, [patientId]: true }));
      setTimeout(async () => {
        try {
          const resultsToCreate = getSimulatedResultsForTest(testType, patientId, machine);
          for (const resData of resultsToCreate) {
            await addResult(resData);
          }
          setMachineStatusMap((prev) => ({ ...prev, [machine]: "Stopped" }));
          setIsSimulating((prev) => ({ ...prev, [patientId]: false }));
          const [updatedPatients, updatedResults] = await Promise.all([getPatients(), getResults()]);
          setPatients(updatedPatients);
          setTestResults(updatedResults);
          alert(`Test run completed successfully for ${patientName}! Realistic results generated from the ${machine}.`);
        } catch (err) {
          console.error("Simulation failed:", err);
          setIsSimulating((prev) => ({ ...prev, [patientId]: false }));
          setMachineStatusMap((prev) => ({ ...prev, [machine]: "Stopped" }));
        }
      }, 3000);
    } else {
      setIsSimulating((prev) => ({ ...prev, [patientId]: false }));
      const [updatedPatients, updatedResults] = await Promise.all([getPatients(), getResults()]);
      setPatients(updatedPatients);
      setTestResults(updatedResults);
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center"
      style={{ backgroundImage: "url('/background.png')" }}
    >
      <Navbar />
      <div className="max-w-7xl mx-auto p-6">
        <h1 className="text-4xl font-bold text-skyblue mb-6 drop-shadow">
          Patient Registration & Lab Control
        </h1>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* FORM */}
          <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-6">
            <h2 className="text-xl font-bold mb-4 text-blue-700">Add New Patient</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                name="patientName"
                placeholder="Patient Name"
                value={formData.patientName}
                onChange={handleChange}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  name="age"
                  placeholder="Age"
                  value={formData.age}
                  onChange={handleChange}
                  className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Gender</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <input
                type="tel"
                name="phone"
                placeholder="Phone Number"
                value={formData.phone}
                onChange={handleChange}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                required
                maxLength={10}
                pattern="\d{10}"
                title="Phone number must be 10 digits"
              />
                 <input
                type="email"
                name="email"
                placeholder="Patient Email"
                value={formData.email}
                onChange={handleChange}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
              <input
                type="text"
                name="doctor"
                placeholder="Referring Doctor Name"
                value={formData.doctor}
                onChange={handleChange}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <select
                name="testType"
                value={formData.testType}
                onChange={handleChange}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select Test</option>
                {Object.keys(testToMachineMap).map((test, idx) => (
                  <option key={idx} value={test}>
                    {test}
                  </option>
                ))}
              </select>
              <select
                name="machine"
                value={formData.machine}
                onChange={handleChange}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                required
                disabled={!formData.testType}
              >
                <option value="">Select Machine</option>
                {allowedMachines.map((m, idx) => (
                  <option key={idx} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              {!machineConnectedMap[formData.machine] && formData.machine && (
                <p className="text-red-600 font-semibold mt-2">
                  Warning: {formData.machine} is NOT connected! Connect it before starting.
                </p>
              )}
              
              <button className="w-full bg-gradient-to-r from-blue-600 to-teal-500 text-white py-3 rounded-lg font-semibold hover:scale-105 transition">
                Register Patient
              </button>
            </form>
          </div>

          {/* PATIENT TABLE */}
          <div className="lg:col-span-2 bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-6">
            <h2 className="text-2xl font-bold mb-4 text-blue-700">
              Patient Records & Machine Control
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-lg">
                <thead>
                  <tr className="bg-blue-600 text-white text-left">
                    <th className="p-4">ID</th>
                    <th className="p-4">Name</th>
                    <th className="p-4">Test</th>
                    <th className="p-4">Machine</th>
                    <th className="p-4">Phone</th>
                    <th className="p-4">Machine Status</th>
                    <th className="p-4">Start / Stop</th>
                    <th className="p-4">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.length === 0 && (
                    <tr>
                      <td colSpan="8" className="text-center p-6 text-gray-500">
                        No patients registered
                      </td>
                    </tr>
                  )}
                  {patients.map((p) => (
                    <tr
                      key={p.id}
                      className={`border-b transition ${
                        machineStatusMap[p.machine] === "Running" ? "bg-green-50" : "hover:bg-blue-50"
                      }`}
                    >
                      <td className="p-4 font-semibold">{p.id}</td>
                      <td className="p-4">{p.name}</td>
                      <td className="p-4">{p.test_type}</td>
                      <td className="p-4">{p.machine}</td>
                      <td className="p-4">{p.phone}</td>
                      <td className="p-4">
                        {!machineConnectedMap[p.machine] ? (
                          <span className="px-2 py-1 bg-red-200 text-red-800 font-semibold rounded">
                            Not Connected
                          </span>
                        ) : (
                          <span
                            className={`px-3 py-1 rounded-full font-semibold ${
                              machineStatusMap[p.machine] === "Running"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {machineStatusMap[p.machine] || "Stopped"}
                          </span>
                        )}
                      </td>
                      <td className="p-4 flex gap-2">
                        <button
                          type="button"
                          disabled={machineStatusMap[p.machine] === "Running" || isSimulating[p.id] || !machineConnectedMap[p.machine]}
                          className="px-3 py-1 bg-green-600 text-white rounded-lg disabled:opacity-50 min-w-[75px]"
                          onClick={() => toggleMachine(p, "Running")}
                        >
                          {isSimulating[p.id] ? "Running..." : "Start"}
                        </button>
                        <button
                          type="button"
                          disabled={machineStatusMap[p.machine] === "Stopped" && !isSimulating[p.id]}
                          className="px-3 py-1 bg-red-600 text-white rounded-lg disabled:opacity-50"
                          onClick={() => toggleMachine(p, "Stopped")}
                        >
                          Stop
                        </button>
                      </td>
                      <td className="p-4">{p.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* TEST RESULTS SECTION */}
          <div className="lg:col-span-3 bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-6 mt-6">
            <h2 className="text-2xl font-bold mb-4 text-blue-700">Test Results</h2>
            {testResults.length === 0 ? (
              <p className="text-gray-500 text-center p-6">No results yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-lg">
                  <thead>
                    <tr className="bg-blue-600 text-white text-left">
                      <th className="p-4">ID</th>
                      <th className="p-4">Patient Name</th>
                      <th className="p-4">Test</th>
                      <th className="p-4">Machine</th>
                      <th className="p-4">Result</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Action</th> {/* New column */}
                    </tr>
                  </thead>
                  <tbody>
                    {testResults.map((r) => (
                      <tr key={r.id} className="border-b hover:bg-blue-50 transition">
                        <td className="p-4 font-semibold">{r.id}</td>
                        <td className="p-4">{r.patient_name}</td>
                        <td className="p-4">{r.test_name}</td>
                        <td className="p-4">{r.machine_name}</td>
                        <td className="p-4">{r.result_value}</td>
                        <td className="p-4">
                          <span
                            className={`px-3 py-1 rounded-full font-semibold ${
                              r.status === "Completed"
                                ? "bg-green-100 text-green-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="p-4">{r.date}</td>
                        <td className="p-4">
                          <button
                            className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:scale-105 transition"
                            onClick={() => setSelectedReport(r)}
                          >
                            View Report
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

                {/* REPORT SECTION */}
                {selectedReport && (
                <div className="lg:col-span-3 bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-6 mt-6">
              <h2 className="text-2xl font-bold mb-4 text-blue-700">Test Report</h2>
              <div className="space-y-2">
                <p><strong>Report ID:</strong> {selectedReport.id}</p>
                <p><strong>Patient Name:</strong> {selectedReport.patient_name}</p>
                <p><strong>Test Type:</strong> {selectedReport.test_name}</p>
                <p><strong>Machine:</strong> {selectedReport.machine_name}</p>
                <p><strong>Result:</strong> {selectedReport.result_value}</p>
                <p><strong>Status:</strong> {selectedReport.status}</p>
                <p><strong>Date:</strong> {new Date(selectedReport.date).toLocaleString()}</p>
              </div>
              <div className="mt-6 flex gap-4">
 <button
  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:scale-105 transition"
  onClick={() => navigate("/report", { state: selectedReport })}
>
  Generate Report
</button>

  <button
    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:scale-105 transition"
    onClick={() => setSelectedReport(null)}
  >
    Close Report
  </button>
</div>
            </div>
              )}

        </div>
      </div>
    </div>
  );
};

export default Patient;