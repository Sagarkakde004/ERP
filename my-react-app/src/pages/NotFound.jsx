import { useNavigate } from "react-router-dom";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f0f4f8]">
      <div className="text-center max-w-md px-4">
        <div className="text-8xl font-extrabold text-[#1a3c5e] mb-4">404</div>
        <div className="text-2xl font-bold text-slate-700 mb-2">
          Page Not Found
        </div>
        <p className="text-slate-500 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <button
          className="btn btn-primary btn-lg"
          onClick={() => navigate("/dashboard")}
        >
          ← Back to Dashboard
        </button>
      </div>
    </div>
  );
}
