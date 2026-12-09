export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <p className="mb-4 text-center text-2xl font-bold text-indigo-600">Eventora</p>
        <div className="card">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mb-5 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
