import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../../api/client';
import AuthShell from '../../components/AuthShell';
import { Alert, Button, Field } from '../../components/ui';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await api.post('/admin/login', form);
      navigate('/admin');
    } catch (error) {
      setMessage(error.message);
      setLoading(false);
    }
  };

  const bind = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), required: true });

  return (
    <AuthShell title="Platform admin" subtitle="For the platform owner only">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email"><input type="email" autoComplete="email" {...bind('email')} /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" {...bind('password')} /></Field>
        <Alert>{message}</Alert>
        <Button type="submit" loading={loading} className="w-full">Log in</Button>
      </form>
    </AuthShell>
  );
}
