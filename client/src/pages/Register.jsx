import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/AuthShell';
import { Alert, Button, Field } from '../components/ui';
import { isEmail, isPhone } from '../utils/validation';

export default function Register() {
  const { organization, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', description: '' });
  const [logo, setLogo] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (organization) return <Navigate to="/dashboard" replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const found = {};
    if (!form.name.trim()) found.name = 'Organization name is required';
    if (!isEmail(form.email)) found.email = 'Enter a valid email address';
    if (!isPhone(form.phone)) found.phone = 'Enter a valid phone number';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      found.password = 'At least 8 characters with a letter and a number';
    }
    if (logo && logo.size > 5 * 1024 * 1024) found.logo = 'Logo must be 5 MB or smaller';
    return found;
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    // multipart/form-data because of the logo file
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    if (logo) data.append('logo', logo);

    setLoading(true);
    setMessage('');
    try {
      await register(data);
    } catch (error) {
      setErrors(error.fields || {});
      setMessage(error.message);
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create your organization" subtitle="Start publishing event pages in minutes">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Organization name" required error={errors.name} className="sm:col-span-2">
          <input name="name" value={form.name} onChange={update} />
        </Field>
        <Field label="Email" required error={errors.email}>
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
        </Field>
        <Field label="Phone" required error={errors.phone}>
          <input name="phone" type="tel" value={form.phone} onChange={update} />
        </Field>
        <Field label="Password" required error={errors.password} className="sm:col-span-2" hint="At least 8 characters with a letter and a number">
          <input name="password" type="password" autoComplete="new-password" value={form.password} onChange={update} />
        </Field>
        <Field label="Logo" error={errors.logo} className="sm:col-span-2">
          <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => setLogo(e.target.files[0] || null)} />
        </Field>
        <Field label="Description" error={errors.description} className="sm:col-span-2">
          <textarea name="description" rows={3} maxLength={1000} value={form.description} onChange={update} />
        </Field>
        <div className="space-y-3 sm:col-span-2">
          <Alert>{message}</Alert>
          <Button type="submit" loading={loading} className="w-full">Create account</Button>
        </div>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Already registered? <Link to="/login" className="font-medium text-indigo-600">Log in</Link>
      </p>
    </AuthShell>
  );
}
