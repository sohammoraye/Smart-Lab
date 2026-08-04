import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { generateReport, verifyReport, getPatients, getResults } from "../services/api";

const ReportPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const report = location.state;

  const [verified, setVerified] = useState(false);
  const [patientDetails, setPatientDetails] = useState(null);
  const [patientResults, setPatientResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReportData = async () => {
      if (!report) return;
      setLoading(true);
      try {
        const [patients, results] = await Promise.all([getPatients(), getResults()]);
        
        // Find patient info
        const patient = patients.find(p => p.id === report.patient_id);
        if (patient) {
          setPatientDetails(patient);
        } else {
          // Fallback if not found
          setPatientDetails({
            name: report.patient_name,
            phone: report.phone,
            email: report.email,
            age: "-",
            gender: "-",
            doctor: "Self / General Practitioner"
          });
        }

        // Filter results for this patient
        const filteredResults = results.filter(r => r.patient_id === report.patient_id);
        setPatientResults(filteredResults);
      } catch (err) {
        console.error("Failed to load report data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadReportData();
  }, [report]);

  const handleVerify = async () => {
    try {
      const findingsText = patientResults.length > 0
        ? patientResults.map(r => `${r.test_name}: ${r.result_value} ${r.unit || ""} (Ref: ${r.reference_range || "Normal"})`).join('; ')
        : `Result value: ${report.result_value} ${report.unit || ""}. Reference range: ${report.reference_range || "Normal"}.`;

      const result = await generateReport({
        patientId: report.patient_id,
        reportType: report.test_name,
        findings: findingsText,
        doctorNotes: "Clinically correlate.",
      });

      if (result && result.id) {
        await verifyReport(result.id);
      }

      setVerified(true);
    } catch (err) {
      console.error("Verification failed:", err);
      alert("Verification failed: " + err.message);
    }
  };

  if (!report) {
    return <div className="p-10 text-center">No Report Found</div>;
  }

  // Share via WhatsApp
  const handleWhatsAppShare = () => {
    const message = `
Medical Lab Report
Report ID: ${report.id}
Patient: ${patientDetails?.name || report.patient_name}
Test: ${report.test_name}
Results: ${patientResults.map(r => `${r.test_name}: ${r.result_value} ${r.unit || ""}`).join(", ")}
Status: ${report.status}
Date: ${report.date}
    `;
    window.open(`https://wa.me/91${report.phone || patientDetails?.phone}?text=${encodeURIComponent(message)}`);
  };

  // Share via Email
  const handleEmailShare = () => {
    const subject = "Your Medical Lab Report";
    const body = `
Report ID: ${report.id}
Patient: ${patientDetails?.name || report.patient_name}
Test: ${report.test_name}
Results: ${patientResults.map(r => `${r.test_name}: ${r.result_value} ${r.unit || ""}`).join("\n")}
Status: ${report.status}
Date: ${report.date}
    `;
    window.location.href = `mailto:${report.email || patientDetails?.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-5xl mx-auto bg-white shadow-2xl rounded-3xl border border-slate-200 overflow-hidden report-print">
        <div className="px-8 py-10 bg-white">
          <div className="flex flex-col gap-6">
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-cyan-600 via-sky-500 to-violet-600 text-white shadow-2xl">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.22),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.18),transparent_30%)]"></div>
              <div className="relative px-8 py-10">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-3xl font-black tracking-[0.4em]">AS</p>
                    <p className="text-2xl font-bold uppercase tracking-[0.2em]">Diagnostics</p>
                    <p className="mt-2 text-sm uppercase tracking-[0.24em] text-sky-100">CMC External Quality Assurance Scheme</p>
                    <p className="text-xs uppercase text-sky-200">(Under aegis of ACBI)</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm uppercase tracking-[0.2em] text-sky-100">Certified Company</p>
                    <p className="text-lg font-semibold">ISO 9001:2015</p>
                    <p className="mt-2 text-xs text-sky-200">ISO Certified Laboratory</p>
                  </div>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="p-10 text-center text-slate-600 font-semibold">Loading report data...</div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 text-sm text-slate-700 border-b pb-6">
                  <div className="space-y-3">
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Name</span>
                      <span className="font-semibold text-slate-800">{patientDetails?.name || report.patient_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Age</span>
                      <span className="font-semibold text-slate-800">{patientDetails?.age ?? '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Sex</span>
                      <span className="font-semibold text-slate-800">{patientDetails?.gender || report.gender || '-'}</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Ref By</span>
                      <span className="font-semibold text-slate-800">{patientDetails?.doctor || report.ref_by || 'Self'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Date</span>
                      <span className="font-semibold text-slate-800">{new Date(report.date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Patient ID</span>
                      <span className="font-semibold text-slate-800">{report.patient_id || report.id}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                    <h2 className="text-xl font-bold uppercase tracking-[0.2em] text-slate-700">Haemogram</h2>
                    <span className="text-sm text-slate-500">Normal Range</span>
                  </div>

                  <div className="overflow-x-auto rounded-3xl border border-slate-200">
                    <table className="min-w-full text-sm text-slate-700">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.18em] text-slate-600">Parameter</th>
                          <th className="px-4 py-3 text-center font-semibold uppercase tracking-[0.18em] text-slate-600">Value</th>
                          <th className="px-4 py-3 text-center font-semibold uppercase tracking-[0.18em] text-slate-600">Unit</th>
                          <th className="px-4 py-3 text-center font-semibold uppercase tracking-[0.18em] text-slate-600">Reference Range</th>
                        </tr>
                      </thead>
                      <tbody>
                        {patientResults.length > 0 ? (
                          patientResults.map((r, index) => (
                            <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                              <td className="px-4 py-3 border-t border-slate-200">{r.test_name}</td>
                              <td className="px-4 py-3 border-t border-slate-200 text-center font-semibold text-slate-800">{r.result_value}</td>
                              <td className="px-4 py-3 border-t border-slate-200 text-center text-slate-600">{r.unit || '-'}</td>
                              <td className="px-4 py-3 border-t border-slate-200 text-center text-slate-600 italic">{r.reference_range || 'Normal'}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="4" className="px-4 py-6 text-center text-slate-500">No detailed haemogram results available for this report.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid gap-4 mt-8 md:grid-cols-2 text-slate-700">
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500 mb-2">Smear Examination</p>
                    <p className="font-semibold text-slate-800">{report.smear_examination || 'Within normal limits'}</p>
                  </div>
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500 mb-2">Remarks</p>
                    <p className="text-slate-700">{report.status || 'Report generated successfully. Please correlate clinically.'}</p>
                  </div>
                </div>
              </>
            )}

            <div className="mt-8 rounded-3xl border border-slate-200 bg-emerald-50 p-5 text-right text-slate-700">
              {verified ? (
                <>
                  <p className="font-semibold text-emerald-800">✔ Verified by Lab Technician</p>
                  <img
                    src="/digital-sign.png"
                    alt="Digital Signature"
                    className="mx-auto mt-4 h-24 w-40 object-contain"
                  />
                  <p className="text-sm italic mt-2">Digital Signature</p>
                </>
              ) : (
                <>
                  <div className="mx-auto mt-4 h-16 w-48 border-b border-slate-500"></div>
                  <p className="text-sm font-semibold mt-3">Lab Technician Signature</p>
                </>
              )}
            </div>

            <div className="mt-8 flex flex-wrap gap-3 no-print">
              <button
                onClick={handleVerify}
                disabled={verified || loading}
                className="px-5 py-3 bg-slate-800 text-white rounded-2xl shadow hover:bg-slate-900 disabled:opacity-50"
              >
                {verified ? 'Report Verified' : 'Verify Report'}
              </button>

              <button
                onClick={handleWhatsAppShare}
                className="px-5 py-3 bg-emerald-600 text-white rounded-2xl shadow hover:bg-emerald-700"
              >
                Share via WhatsApp
              </button>

              <button
                onClick={handleEmailShare}
                className="px-5 py-3 bg-violet-600 text-white rounded-2xl shadow hover:bg-violet-700"
              >
                Share via Email
              </button>

              <button
                onClick={() => window.print()}
                className="px-5 py-3 bg-slate-700 text-white rounded-2xl shadow hover:bg-slate-800"
              >
                Print
              </button>

              <button
                onClick={() => navigate(-1)}
                className="px-5 py-3 bg-red-600 text-white rounded-2xl shadow hover:bg-red-700"
              >
                Back
              </button>
            </div>

            <div className="mt-10 border-t border-slate-200 pt-6 text-sm text-slate-500 space-y-1">
              <p className="font-semibold text-slate-700">Old Dr. S.M. Patil Hospital, Near Mohite Petrol Pump, Ajara Road, Gadhinglaj.</p>
              <p>Contact: +91-87218 682 219</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportPage;