import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { CalendarDays, LayoutDashboard, LogOut, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/ui';

const navClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`;

export default function DashboardLayout() {
  const { organization, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner />;
  // This only decides what to show. The real protection is on the server.
  if (!organization) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2">
          <Link to="/dashboard" className="mr-2 text-lg font-bold text-indigo-600">Eventora</Link>
          <nav className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
            <NavLink to="/dashboard" className={navClass}><LayoutDashboard className="size-4" />Dashboard</NavLink>
            <NavLink to="/events" end className={navClass}><CalendarDays className="size-4" />Events</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/events/new" className="btn btn-primary btn-sm"><Plus className="size-4" />New event</Link>
            {organization.logo?.url
              ? <img src={organization.logo.url} alt="" className="size-8 rounded-full border border-slate-200 object-cover" />
              : <span className="flex size-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">{organization.name[0]}</span>}
            <span className="hidden max-w-40 truncate text-sm font-medium md:block">{organization.name}</span>
            <button type="button" className="icon-btn" onClick={logout} aria-label="Log out" title="Log out"><LogOut className="size-4" /></button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
