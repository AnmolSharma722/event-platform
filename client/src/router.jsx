import { createBrowserRouter, Navigate } from 'react-router';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import NewEvent from './pages/NewEvent';
import ManageEvent from './pages/ManageEvent';
import EventEditor from './pages/EventEditor';
import Preview from './pages/Preview';
import PublicEvent from './pages/PublicEvent';
import Confirmation from './pages/Confirmation';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import NotFound from './pages/NotFound';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },

  // DashboardLayout redirects to /login when there is no session.
  {
    element: <DashboardLayout />,
    children: [
      { path: '/dashboard', element: <Dashboard /> },
      { path: '/events', element: <Events /> },
      { path: '/events/new', element: <NewEvent /> },
      { path: '/events/:eventId', element: <ManageEvent /> },
      { path: '/events/:eventId/edit/:step', element: <EventEditor /> },
    ],
  },
  { path: '/events/:eventId/preview', element: <Preview /> },

  // Public pages
  { path: '/event/:slug', element: <PublicEvent /> },
  { path: '/registration/:registrationId', element: <Confirmation /> },

  { path: '/admin/login', element: <AdminLogin /> },
  { path: '/admin', element: <AdminDashboard /> },
  { path: '*', element: <NotFound /> },
]);
