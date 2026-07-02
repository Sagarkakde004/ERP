import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { attendanceApi } from "../../api/attendanceApi";
import { staffApi } from "../../api/staffApi";
import Modal from "../../components/ui/Modal";
import Spinner from "../../components/ui/Spinner";
import { today } from "../../utils/format";
import clsx from "clsx";

function AttendanceDetailModal({ open, onClose, staff, date }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    status: "present",
    inTime: "09:00",
    outTime: "18:00",
    notes: "",
  });
  const mut = useMutation({
    mutationFn: (data) => attendanceApi.mark(data),
    onSuccess: () => {
      toast.success("Attendance saved");
      qc.invalidateQueries({ queryKey: ["daily-att"] });
      onClose();
    },
  });
  if (!staff) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Attendance – ${staff.name}`}
      size="sm"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={() => mut.mutate({ staffId: staff.id, date, ...form })}
            disabled={mut.isPending}
          >
            {mut.isPending && <Spinner size="sm" />} Save
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="form-label">Status</label>
          <select
            className="form-input"
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="halfday">Half Day</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="form-label">In Time</label>
            <input
              type="time"
              className="form-input"
              value={form.inTime}
              onChange={(e) =>
                setForm((f) => ({ ...f, inTime: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="form-label">Out Time</label>
            <input
              type="time"
              className="form-input"
              value={form.outTime}
              onChange={(e) =>
                setForm((f) => ({ ...f, outTime: e.target.value }))
              }
            />
          </div>
        </div>
        <div>
          <label className="form-label">Notes</label>
          <textarea
            className="form-input h-16 resize-none"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </div>
      </div>
    </Modal>
  );
}

export default function AttendancePage() {
  const qc = useQueryClient();
  const [attDate, setAttDate] = useState(today());
  const [detailTarget, setDetailTarget] = useState(null);

  const { data: dailyData, isLoading: dailyLoading } = useQuery({
    queryKey: ["daily-att", attDate],
    queryFn: () => attendanceApi.getDaily(attDate),
  });

  const monthYear = (() => {
    const d = new Date(attDate + "T00:00:00");
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  })();

  const { data: monthlyData, isLoading: monthlyLoading } = useQuery({
    queryKey: ["monthly-att", monthYear.year, monthYear.month],
    queryFn: () => attendanceApi.getMonthly(monthYear.year, monthYear.month),
  });

  const markMut = useMutation({
    mutationFn: attendanceApi.mark,
    onSuccess: () => {
      toast.success("Marked");
      qc.invalidateQueries({ queryKey: ["daily-att"] });
    },
  });

  const bulkMut = useMutation({
    mutationFn: () =>
      attendanceApi.bulkPresent({
        date: attDate,
        status: "present",
        staffIds: [],
      }),
    onSuccess: (data) => {
      toast.success(`${data.markedCount} staff marked present`);
      qc.invalidateQueries({ queryKey: ["daily-att"] });
    },
  });

  const { data: activeStaff = [] } = useQuery({
    queryKey: ["staff-active"],
    queryFn: staffApi.getActive,
  });

  const records = dailyData?.records || [];
  const getRecord = (staffId) => records.find((r) => r.staffId === staffId);

  const markStatus = (staffId, status) => {
    markMut.mutate({
      staffId,
      date: attDate,
      status,
      inTime: "09:00",
      outTime: "18:00",
    });
  };

  const statusBtnCls = {
    present: "bg-green-100 text-green-700 border-green-300 hover:bg-green-200",
    absent: "bg-red-100  text-red-700  border-red-300  hover:bg-red-200",
    halfday: "bg-amber-100 text-amber-700 border-amber-300 hover:bg-amber-200",
  };

  const dateLabel = new Date(attDate + "T00:00:00").toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );

  return (
    <div className="space-y-6">
      {/* Date picker + summary */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <label className="font-semibold text-sm text-slate-700">
            Select Date:
          </label>
          <input
            type="date"
            value={attDate}
            onChange={(e) => setAttDate(e.target.value)}
            className="form-input w-auto"
          />
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <span className="status-confirmed">
            Present: {dailyData?.present || 0}
          </span>
          <span className="status-cancelled">
            Absent: {dailyData?.absent || 0}
          </span>
          <span className="status-halfday">
            Half-Day: {dailyData?.halfday || 0}
          </span>
          <span className="badge badge-gray">
            Not Marked: {dailyData?.notMarked || 0}
          </span>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => bulkMut.mutate()}
            disabled={bulkMut.isPending}
          >
            {bulkMut.isPending ? <Spinner size="sm" /> : null} Mark All Present
          </button>
        </div>
      </div>

      {/* Daily attendance table */}
      <div className="card">
        <div className="card-header">
          <h2>Attendance – {dateLabel}</h2>
        </div>
        <div className="overflow-x-auto">
          {dailyLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "#",
                    "Staff Name",
                    "Role",
                    "Department",
                    "Status",
                    "In Time",
                    "Out Time",
                    "Notes",
                    "Action",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wide border-b border-slate-200 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activeStaff.map((s, i) => {
                  const rec = getRecord(s.id);
                  return (
                    <tr
                      key={s.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-3 py-3 text-slate-400">{i + 1}</td>
                      <td className="px-3 py-3 font-semibold text-slate-800">
                        {s.name}
                      </td>
                      <td className="px-3 py-3 text-slate-500">{s.role}</td>
                      <td className="px-3 py-3 text-slate-500">
                        {s.department}
                      </td>
                      <td className="px-3 py-3">
                        {rec ? (
                          <span className={`status-${rec.status}`}>
                            {rec.status}
                          </span>
                        ) : (
                          <span className="badge badge-gray">Not Marked</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-500">
                        {rec?.inTime || "—"}
                      </td>
                      <td className="px-3 py-3 text-slate-500">
                        {rec?.outTime || "—"}
                      </td>
                      <td className="px-3 py-3 text-slate-500 max-w-[100px] truncate">
                        {rec?.notes || "—"}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          {["present", "absent", "halfday"].map((st) => (
                            <button
                              key={st}
                              onClick={() => markStatus(s.id, st)}
                              disabled={markMut.isPending}
                              title={st.charAt(0).toUpperCase() + st.slice(1)}
                              className={clsx(
                                "w-7 h-7 rounded border text-xs font-bold transition-all",
                                rec?.status === st
                                  ? statusBtnCls[st] + " ring-2 ring-offset-1"
                                  : "bg-white border-slate-200 hover:bg-slate-50",
                                statusBtnCls[st],
                              )}
                            >
                              {st === "present"
                                ? "P"
                                : st === "absent"
                                  ? "A"
                                  : "H"}
                            </button>
                          ))}
                          <button
                            className="btn btn-outline btn-sm ml-1"
                            onClick={() => setDetailTarget(s)}
                          >
                            Detail
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Monthly Summary */}
      <div className="card">
        <div className="card-header">
          <h2>
            Monthly Summary –{" "}
            {monthlyData?.monthName || `${monthYear.month}/${monthYear.year}`}
          </h2>
        </div>
        <div className="overflow-x-auto">
          {monthlyLoading ? (
            <div className="flex justify-center py-10">
              <Spinner size="lg" />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "Staff",
                    "Present",
                    "Absent",
                    "Half Day",
                    "Total Days",
                    "Attendance %",
                    "Est. Salary",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wide border-b border-slate-200 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(monthlyData?.staffReports || []).map((r) => {
                  const pct = r.percentage || 0;
                  const barColor =
                    pct >= 80
                      ? "bg-green-500"
                      : pct >= 60
                        ? "bg-amber-500"
                        : "bg-red-500";
                  return (
                    <tr
                      key={r.staffId}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-3 py-3 font-semibold text-slate-800">
                        {r.staffName}
                      </td>
                      <td className="px-3 py-3 font-semibold text-green-600">
                        {r.present}
                      </td>
                      <td className="px-3 py-3 font-semibold text-red-600">
                        {r.absent}
                      </td>
                      <td className="px-3 py-3 font-semibold text-amber-600">
                        {r.halfday}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {r.totalDays}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200 rounded-full w-24">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700">
                            {pct}%
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-700">
                        ₹{Number(r.estimatedSalary).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {detailTarget && (
        <AttendanceDetailModal
          open={true}
          onClose={() => setDetailTarget(null)}
          staff={detailTarget}
          date={attDate}
        />
      )}
    </div>
  );
}
