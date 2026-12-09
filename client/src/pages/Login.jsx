import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/AuthShell';
import { Alert, Button, Field } from '../components/ui';
import { isEmail } from '../utils/validation';

export default function Login() {
  const { organization, login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (organization) return <Navigate to={location.state?.from || '/dashboard'} replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!isEmail(form.email)) found.email = 'Enter a valid email address';
    if (!form.password) found.password = 'Password is required';
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    setMessage('');
    try {
      await login(form);
    } catch (error) {
      setMessage(error.message);
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Log in" subtitle="Manage your events and registrations">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email" error={errors.email}>
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
        </Field>
        <Field label="Password" error={errors.password}>
          <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={update} />
        </Field>
        <Alert>{message}</Alert>
        <Button type="submit" loading={loading} className="w-full">Log in</Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        New here? <Link to="/register" className="font-medium text-indigo-600">Create an organization</Link>
      </p>
    </AuthShell>
  );
}
