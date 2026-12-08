import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [register, setRegister] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  if (token) return <Navigate to={['agent', 'admin'].includes(role) ? '/agent' : '/my-parcels'} replace />;
  const change = event => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault(); setError(''); setNotice(''); setLoading(true);
    try {
      if (register) {
        if (!form.name.trim() || !form.phone.trim()) throw new Error('Please enter your name and phone number.');
        await api('/auth/register', { method: 'POST', body: { ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() } });
        setRegister(false); setForm({ ...form, password: '' });
        setNotice('Account created. Sign in to book your first parcel.');
      } else {
        const data = await api('/auth/login', { method: 'POST', body: { email: form.email.trim(), password: form.password } });
        if (!data.token || !data.customer) throw new Error('The server returned an incomplete login response.');
        login(data); navigate(['agent', 'admin'].includes(data.role || data.customer.role) ? '/agent' : '/my-parcels', { replace: true });
      }
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }
  return <main className={`login-layout${motionPaused ? ' motion-paused' : ''}`}>
    <section className="login-story">
      <img className="courier-hero-image" src="/images/swiftparcel-courier.png" alt="Courier carrying a parcel beside a delivery van at a logistics hub" width="1536" height="1024" fetchPriority="high" />
      <div className="hero-content">
        <p className="eyebrow">PERSONAL COURIER. SIMPLIFIED.</p>
        <h1 className="motion-headline"><span><span>Every parcel.</span></span><span><span>A promise</span></span><span><em>delivered.</em></span></h1>
        <p className="story-copy">From the first mile to the final doorstep. Book your next delivery and follow its journey with SwiftParcel.</p>
        <div className="hero-services"><span>Standard delivery</span><span>Express delivery</span><span>Parcel tracking</span></div>
        <button className="motion-toggle" type="button" aria-pressed={motionPaused} onClick={() => setMotionPaused(!motionPaused)}>{motionPaused ? 'Play animation' : 'Pause animation'}</button>
      </div>
    </section>
    <section className="auth-card">
      <p className="eyebrow">WELCOME TO SWIFTPARCEL</p>
      <h2>{register ? 'Create your account' : 'Good to see you again'}</h2>
      <p className="muted">{register ? 'A simpler way to send starts here.' : 'Sign in to keep your deliveries moving.'}</p>
      <div className="auth-tabs"><button className={!register ? 'selected' : ''} disabled={loading} onClick={() => { setRegister(false); setError(''); setNotice(''); }}>Sign in</button><button className={register ? 'selected' : ''} disabled={loading} onClick={() => { setRegister(true); setError(''); setNotice(''); }}>Create account</button></div>
      {error && <p role="alert" className="alert error">{error}</p>}
      {notice && <p role="status" className="alert success">{notice}</p>}
      <form onSubmit={submit}><fieldset disabled={loading}>
        {register && <label>Full name<input name="name" autoComplete="name" required maxLength={100} value={form.name} onChange={change} placeholder="Your full name" /></label>}
        <label>Email address<input name="email" type="email" autoComplete="email" required value={form.email} onChange={change} placeholder="you@example.com" /></label>
        <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} required value={form.password} onChange={change} placeholder={register ? 'At least 8 characters' : 'Enter your password'} /></label>
        {register && <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={20} value={form.phone} onChange={change} placeholder="Your phone number" /></label>}
        <button className="primary full" type="submit" aria-busy={loading}>{loading && <span className="spinner" aria-hidden="true" />}{loading ? 'Please wait…' : register ? 'Create account →' : 'Sign in →'}</button>
      </fieldset></form>
      <p className="auth-foot">One account. Every delivery, in view.</p>
    </section>
    <section className="journey-showcase" aria-label="An illustration of the delivery journey">
      <div className="journey-copy"><p className="eyebrow">FROM YOUR HANDS. TO THEIR DOOR.</p><h2>A little box.<br /><em>A whole journey.</em></h2><p>Book it. Follow it. Send something that matters.</p><span className="journey-caption">DELIVERY JOURNEY · ILLUSTRATION</span></div>
      <div className="journey-stage" aria-hidden="true">
        <div className="journey-orbit orbit-a" /><div className="journey-orbit orbit-b" />
        <div className="parcel-pedestal"><div className="parcel-3d"><span className="parcel-face face-front"><i /></span><span className="parcel-face face-back" /><span className="parcel-face face-right" /><span className="parcel-face face-left" /><span className="parcel-face face-top" /><span className="parcel-face face-bottom" /></div></div>
        <div className="journey-road"><div className="journey-progress" /></div>
        <div className="journey-vehicle"><svg viewBox="0 0 80 48" width="66" height="40" fill="none"><path d="M3 6h44v30H3zM47 17h17l12 13v6H47z" fill="currentColor"/><path d="M52 21h10l7 8H52z" fill="var(--hero-text)"/><path d="M10 14h23M10 20h17" stroke="var(--hero-text)" strokeWidth="3"/><circle cx="18" cy="37" r="7" fill="var(--nav)"/><circle cx="63" cy="37" r="7" fill="var(--nav)"/><circle cx="18" cy="37" r="3" fill="var(--hero-text)"/><circle cx="63" cy="37" r="3" fill="var(--hero-text)"/></svg></div>
        <div className="journey-stops"><span><i />BOOKED</span><span><i />ON THE MOVE</span><span><i />DELIVERED</span></div>
      </div>
    </section>
    <section className="delivery-benefits" aria-label="How SwiftParcel works">
      <div className="benefit-intro"><p className="eyebrow">BUILT AROUND YOUR DELIVERY</p><h2>Big on care. <br />Simple to use.</h2></div>
      <article><span className="benefit-number">01</span><h3>Book with confidence</h3><p>Choose your hub, destination and service. See an estimated charge before you book.</p></article>
      <article><span className="benefit-number">02</span><h3>Keep every parcel in view</h3><p>Your tracking ID and shipment status, together in one easy-to-use dashboard.</p></article>
      <article><span className="benefit-number">03</span><h3>Your pace. Your choice.</h3><p>Pick standard or express delivery to suit your next shipment.</p></article>
    </section>
  </main>;
}
