'use client';
import { useState } from 'react';

export default function SignIn() {
  const [email, setEmail] = useState('admin@vidhura.local');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch('/api/auth/sign-in', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ email, password }) });
    setLoading(false);
    if (res.ok) window.location.href = '/dashboard';
    else setError((await res.json()).message || 'Invalid credentials');
  }

  return (
    <div className="max-w-md mx-auto mt-10 card">
      <h1 className="text-xl font-semibold">Welcome back</h1>
      <p className="muted mb-4">Sign in to your account</p>
      <form onSubmit={onSubmit} className="grid gap-3">
        <div>
          <label className="text-sm">Email</label>
          <input className="border rounded-lg px-3 py-2 w-full" value={email} onChange={e=>setEmail(e.target.value)} />
        </div>
        <div>
          <label className="text-sm">Password</label>
          <input className="border rounded-lg px-3 py-2 w-full" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        </div>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button className="bg-indigo-600 text-white rounded-lg px-4 py-2" disabled={loading}>{loading?'Signing in…':'Sign in'}</button>
      </form>
      <p className="text-xs text-gray-600 mt-3">Admin: admin@vidhura.local / admin123 • Client: client@sunrise.local / client123 • Staff: staff@sunrise.local / staff123</p>
    </div>
  );
}
