import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [register, setRegister] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  if (token)
    return (
      <Navigate to={role === "agent" ? "/agent" : "/my-parcels"} replace />
    );
  const change = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      if (register) {
        if (!form.name.trim() || !form.phone.trim())
          throw new Error("Please enter your name and phone number.");
        await api("/auth/register", {
          method: "POST",
          body: {
            ...form,
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
          },
        });
        setRegister(false);
        setForm({ ...form, password: "" });
        setNotice("Account created. Sign in to book your first parcel.");
      } else {
        const data = await api("/auth/login", {
          method: "POST",
          body: { email: form.email.trim(), password: form.password },
        });
        if (!data.token || !data.customer)
          throw new Error("The server returned an incomplete login response.");
        login(data);
        navigate(
          (data.role || data.customer.role) === "agent"
            ? "/agent"
            : "/my-parcels",
          { replace: true },
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className={`login-layout${motionPaused ? " motion-paused" : ""}`}>
      <section className="login-story">
        <p className="eyebrow">THE WORLD IS CLOSER THAN YOU THINK</p>
        <h1>
          Send something.
          <br />
          <em>Start a story.</em>
        </h1>
        <p className="story-copy">
          From your doorstep to their next chapter. Book, manage and follow
          every delivery in one simple place.
        </p>
        <div className="dispatch-scene" aria-hidden="true">
          <span className="scene-caption">SWIFTPARCEL / THE NEXT MILE</span>
          <div className="orbital-ring orbit-one" />
          <div className="orbital-ring orbit-two" />
          <span className="scene-star star-one">+</span>
          <span className="scene-star star-two">+</span>
          <div className="route-illustration">
            <div className="route-point">
              ◉<small>YOUR ORIGIN</small>
            </div>
            <div className="route-line" />
            <div className="box-art">
              <svg viewBox="0 0 100 100" width="84" height="84" fill="none">
                <path d="M50 9 88 30 50 52 12 30Z" fill="var(--parcel-top)" />
                <path
                  d="M12 30 50 52 50 94 12 72Z"
                  fill="var(--parcel-front)"
                />
                <path d="M50 52 88 30 88 72 50 94Z" fill="var(--parcel-side)" />
                <path
                  d="m34 18 38 22v18l-12 7V47L22 25Z"
                  fill="var(--surface)"
                />
                <path
                  d="m23 56 15 9m-15-1 10 6"
                  stroke="var(--surface)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="route-line" />
            <div className="route-point">
              ◎<small>THEIR DOORSTEP</small>
            </div>
          </div>
        </div>
        <button
          className="motion-toggle"
          type="button"
          aria-pressed={motionPaused}
          onClick={() => setMotionPaused(!motionPaused)}
        >
          {motionPaused ? "Play animation" : "Pause animation"}
        </button>
        <div className="story-features">
          <div>
            <b>01</b>
            <span>Book in minutes</span>
          </div>
          <div>
            <b>02</b>
            <span>Track with ease</span>
          </div>
          <div>
            <b>03</b>
            <span>Deliver with care</span>
          </div>
        </div>
      </section>
      <section className="auth-card">
        <p className="eyebrow">WELCOME TO SWIFTPARCEL</p>
        <h2>{register ? "Create your account" : "Good to see you again"}</h2>
        <p className="muted">
          {register
            ? "A simpler way to send starts here."
            : "Sign in to keep your deliveries moving."}
        </p>
        <div className="auth-tabs">
          <button
            className={!register ? "selected" : ""}
            disabled={loading}
            onClick={() => {
              setRegister(false);
              setError("");
              setNotice("");
            }}
          >
            Sign in
          </button>
          <button
            className={register ? "selected" : ""}
            disabled={loading}
            onClick={() => {
              setRegister(true);
              setError("");
              setNotice("");
            }}
          >
            Create account
          </button>
        </div>
        {error && (
          <p role="alert" className="alert error">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="alert success">
            {notice}
          </p>
        )}
        <form onSubmit={submit}>
          <fieldset disabled={loading}>
            {register && (
              <label>
                Full name
                <input
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={change}
                  placeholder="Your full name"
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={change}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                minLength={register ? 8 : undefined}
                required
                value={form.password}
                onChange={change}
                placeholder={
                  register ? "At least 8 characters" : "Enter your password"
                }
              />
            </label>
            {register && (
              <label>
                Phone number
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  maxLength={20}
                  value={form.phone}
                  onChange={change}
                  placeholder="Your phone number"
                />
              </label>
            )}
            <button className="primary full" type="submit" aria-busy={loading}>
              {loading && <span className="spinner" aria-hidden="true" />}
              {loading
                ? "Please wait…"
                : register
                  ? "Create account →"
                  : "Sign in →"}
            </button>
          </fieldset>
        </form>
        <p className="auth-foot">One account. Every delivery, in view.</p>
      </section>
    </main>
  );
}
