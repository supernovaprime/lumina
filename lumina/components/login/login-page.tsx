"use client"

import { useEffect, useState, type FormEvent } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react"

import { LuminaSvg } from "@/components/lumina-svg"
import { useRouteLoading } from "@/components/route-loading"
import { ThemeToggle } from "@/components/theme-toggle"
import { toast } from "@/components/toast"
import { ApiError, login, registerCustomer } from "@/lib/api"
import { saveSession } from "@/lib/auth"

type AuthTab = "login" | "signup"

function GoogleMark() {
  return (
    <svg className="auth-provider-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
    </svg>
  )
}

function AppleMark() {
  return (
    <svg className="auth-provider-mark auth-provider-mark-apple" viewBox="0 0 170 170" aria-hidden="true">
      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.04-7.67-7.81-11.96-14.31-7.85-11.93-13.91-25.04-18.17-39.34-4.26-14.3-6.39-27.42-6.39-39.34 0-14.54 3.59-26.68 10.77-36.42 7.18-9.74 16.29-14.7 27.34-14.9 4.35 0 9.28 1.15 14.79 3.44 5.51 2.29 9.38 3.48 11.61 3.57 2.02 0 6.03-1.29 12.03-3.86 6-2.58 11.27-3.71 15.8-3.41 12.28.62 21.84 5.07 28.67 13.36-10.77 6.53-16.03 15.61-15.79 27.24.24 9.17 3.73 16.89 10.48 23.16 6.75 6.27 14.65 9.77 23.71 10.5-2.02 6.1-4.43 12.06-7.22 17.89zm-31.54-106.12c.11 3.48-1.03 7.07-3.42 10.77-2.39 3.7-5.69 6.84-9.9 9.42-3.26 2.07-6.79 3.35-10.59 3.84-.11-1.3-.11-2.28 0-2.93.33-4.13 1.74-8.1 4.24-11.91 2.5-3.8 5.76-6.73 9.78-8.79 3.37-1.85 6.7-2.84 9.89-2.98.07.86.07 1.72 0 2.58z" />
    </svg>
  )
}

export default function LoginPage() {
  const { navigate, startLoading, stopLoading } = useRouteLoading()
  const [tab, setTab] = useState<AuthTab>("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [phone, setPhone] = useState("")
  const [signupPassword, setSignupPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showSignupPassword, setShowSignupPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const syncTab = () => {
      setTab(window.location.hash === "#signup" ? "signup" : "login")
    }

    syncTab()
    window.addEventListener("hashchange", syncTab)
    return () => window.removeEventListener("hashchange", syncTab)
  }, [])

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (submitting) return

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      toast.error("Missing sign-in details", {
        description: "Enter your email address and password to continue.",
      })
      return
    }

    setSubmitting(true)
    startLoading()
    const loadingToast = toast.info("Signing you in…", { duration: 0 })

    try {
      const result = await login({ email: trimmedEmail, password })

      saveSession(
        {
          accessToken: result.accessToken,
          user: result.user,
          customer: result.customer,
          business: result.business,
        },
        remember
      )

      toast.dismiss(loadingToast)
      toast.success("Signed in successfully", {
        description: "Redirecting you to your dashboard.",
      })
      navigate(result.user.role === "ADMIN" ? "/admin" : "/")
    } catch (error) {
      toast.dismiss(loadingToast)
      stopLoading()
      if (
        error instanceof ApiError
        && (error.code === "ACCOUNT_DEACTIVATED" || (error.status === 403 && /deactivat/i.test(error.message)))
      ) {
        navigate(`/access-denied?email=${encodeURIComponent(trimmedEmail)}`)
        return
      }
      const message = error instanceof ApiError
        ? error.message
        : "Something went wrong while signing you in. Please try again."
      toast.error("Sign in failed", { description: message })
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignupSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (submitting) return

    const trimmedEmail = email.trim()
    const trimmedFirstName = firstName.trim()
    const trimmedLastName = lastName.trim()

    if (!trimmedFirstName || !trimmedLastName || !trimmedEmail || !signupPassword || !confirmPassword) {
      toast.error("Missing account details", {
        description: "Complete every required field to create your account.",
      })
      return
    }

    if (signupPassword.length < 8) {
      toast.error("Password is too short", {
        description: "Use at least 8 characters for your password.",
      })
      return
    }

    if (signupPassword !== confirmPassword) {
      toast.error("Passwords don’t match", {
        description: "Re-enter both passwords and try again.",
      })
      return
    }

    setSubmitting(true)
    const loadingToast = toast.info("Creating your account…", { duration: 0 })

    try {
      await registerCustomer({
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
        email: trimmedEmail,
        password: signupPassword,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      })

      toast.dismiss(loadingToast)
      toast.success("Account created", {
        description: "Verify your email address, then sign in to continue.",
      })
      setTab("login")
      setPassword("")
      setSignupPassword("")
      setConfirmPassword("")
    } catch (error) {
      toast.dismiss(loadingToast)
      const message = error instanceof ApiError
        ? error.message
        : "Something went wrong while creating your account. Please try again."
      toast.error("Sign up failed", { description: message })
    } finally {
      setSubmitting(false)
    }
  }

  const switchTab = (next: AuthTab) => {
    if (submitting) return
    setTab(next)
    setShowPassword(false)
    setShowSignupPassword(false)
  }

  return (
    <div className="auth-shell">
      <a className="auth-skip" href="#login-main">Skip to sign in</a>

      <div className="auth-atmosphere" aria-hidden="true">
        <i className="auth-orb auth-orb-a" />
        <i className="auth-orb auth-orb-b" />
        <i className="auth-orb auth-orb-c" />
      </div>

      <header className="auth-header">
        <Link className="auth-back" href="/">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to site
        </Link>

        <div className="auth-header-brand" translate="no">
          <span className="auth-header-mark btn-gradient-outline"><LuminaSvg compact /></span>
          <span className="auth-header-name">LUMINA</span>
        </div>

        <ThemeToggle className="auth-theme-toggle btn-gradient-outline" />
      </header>

      <main className="auth-main" id="login-main" tabIndex={-1}>
        <div className="auth-panel">
          <section className="auth-showcase" aria-labelledby="auth-showcase-title">
            <Image
              className="auth-showcase-image"
              src="/images/login-hero-car-wash.jpg"
              alt="A luxury car being washed by hand in a modern wash bay"
              fill
              priority
              sizes="(max-width: 900px) 100vw, 55vw"
            />
            <div className="auth-showcase-overlay" aria-hidden="true" />

            <div className="auth-showcase-content">
              <div className="auth-showcase-brand" translate="no">
                <span className="auth-showcase-mark"><LuminaSvg compact /></span>
                <span><strong>LUMINA</strong></span>
              </div>

              <div className="auth-showcase-copy">
                <p className="auth-showcase-title" id="auth-showcase-title">Cleaner. Brighter. Happier.</p>
                <p className="auth-showcase-lede">Your complete car care partner. Find, book, and manage car washes near you, anytime.</p>

                <ul className="auth-features">
                  <li><Check size={15} aria-hidden="true" /> Discover nearby car washes</li>
                  <li><Check size={15} aria-hidden="true" /> Book your preferred slot</li>
                  <li><Check size={15} aria-hidden="true" /> Enjoy a spotless ride</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="auth-form-side">
            <div className="auth-tabs" role="tablist" aria-label="Account access">
              <button
                className={`auth-tab ${tab === "login" ? "is-active" : ""}`}
                type="button"
                role="tab"
                id="auth-tab-login"
                aria-controls="auth-panel-login"
                aria-selected={tab === "login"}
                onClick={() => switchTab("login")}
              >
                Login
              </button>
              <button
                className={`auth-tab ${tab === "signup" ? "is-active" : ""}`}
                type="button"
                role="tab"
                id="auth-tab-signup"
                aria-controls="auth-panel-signup"
                aria-selected={tab === "signup"}
                onClick={() => switchTab("signup")}
              >
                Sign Up
              </button>
            </div>

            {tab === "login" ? (
              <div role="tabpanel" id="auth-panel-login" aria-labelledby="auth-tab-login">
                <div className="auth-form-heading">
                  <h1>Welcome back</h1>
                  <p>Sign in to access your dashboard.</p>
                </div>

                <form className="auth-form" onSubmit={handleLoginSubmit}>
                  <div className="auth-field">
                    <label htmlFor="auth-email">Email address</label>
                    <div className="auth-input-shell">
                      <Mail size={18} aria-hidden="true" />
                      <input
                        className="auth-input"
                        id="auth-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        spellCheck={false}
                        placeholder="name@example.com"
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                      />
                    </div>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-password">Password</label>
                    <div className="auth-input-shell">
                      <Lock size={18} aria-hidden="true" />
                      <input
                        className="auth-input"
                        id="auth-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        spellCheck={false}
                        placeholder="Enter your password…"
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                      />
                      <button
                        className="auth-password-toggle"
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((current) => !current)}
                      >
                        {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                      </button>
                    </div>
                  </div>

                  <div className="auth-utilities">
                    <label className="auth-remember" htmlFor="auth-remember">
                      <input
                        id="auth-remember"
                        name="remember"
                        type="checkbox"
                        checked={remember}
                        onChange={(event) => setRemember(event.target.checked)}
                      />
                      <span className="auth-checkbox" aria-hidden="true"><Check size={12} /></span>
                      Remember me
                    </label>
                    <button type="button" className="auth-text-link" onClick={() => toast.warn("Password reset isn’t connected yet", { description: "Connect an email provider to enable reset links." })}>
                      Forgot password?
                    </button>
                  </div>

                  <button className="auth-submit btn-gradient" type="submit" disabled={submitting}>
                    {submitting ? "Signing in…" : "Sign in"}
                    {!submitting ? <ArrowRight size={18} aria-hidden="true" /> : null}
                  </button>
                </form>

                <div className="auth-divider"><span>or continue with</span></div>

                <div className="auth-providers">
                  <button type="button" onClick={() => toast.warn("Google sign-in isn’t connected yet", { description: "Connect a Google provider to enable this option." })}>
                    <GoogleMark />
                    Google
                  </button>
                  <button type="button" onClick={() => toast.warn("Apple sign-in isn’t connected yet", { description: "Connect an Apple provider to enable this option." })}>
                    <AppleMark />
                    Apple
                  </button>
                </div>

                <p className="auth-create">
                  Don’t have an account?
                  <button type="button" className="auth-text-link" onClick={() => switchTab("signup")}>Create one</button>
                </p>
              </div>
            ) : (
              <div role="tabpanel" id="auth-panel-signup" aria-labelledby="auth-tab-signup">
                <div className="auth-form-heading">
                  <h1>Create an account</h1>
                  <p>Set up your customer account to start booking washes.</p>
                </div>

                <form className="auth-form" onSubmit={handleSignupSubmit}>
                  <div className="auth-name-grid">
                    <div className="auth-field">
                      <label htmlFor="auth-first-name">First name</label>
                      <div className="auth-input-shell">
                        <UserRound size={18} aria-hidden="true" />
                        <input
                          className="auth-input"
                          id="auth-first-name"
                          name="firstName"
                          type="text"
                          autoComplete="given-name"
                          placeholder="Adwoa"
                          required
                          value={firstName}
                          onChange={(event) => setFirstName(event.target.value)}
                        />
                      </div>
                    </div>

                    <div className="auth-field">
                      <label htmlFor="auth-last-name">Last name</label>
                      <div className="auth-input-shell">
                        <UserRound size={18} aria-hidden="true" />
                        <input
                          className="auth-input"
                          id="auth-last-name"
                          name="lastName"
                          type="text"
                          autoComplete="family-name"
                          placeholder="Amoah"
                          required
                          value={lastName}
                          onChange={(event) => setLastName(event.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-signup-email">Email address</label>
                    <div className="auth-input-shell">
                      <Mail size={18} aria-hidden="true" />
                      <input
                        className="auth-input"
                        id="auth-signup-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        spellCheck={false}
                        placeholder="name@example.com"
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                      />
                    </div>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-phone">Phone number <span>(optional)</span></label>
                    <div className="auth-input-shell">
                      <Phone size={18} aria-hidden="true" />
                      <input
                        className="auth-input"
                        id="auth-phone"
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="+233 24 000 0000"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                      />
                    </div>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-signup-password">Password</label>
                    <div className="auth-input-shell">
                      <Lock size={18} aria-hidden="true" />
                      <input
                        className="auth-input"
                        id="auth-signup-password"
                        name="password"
                        type={showSignupPassword ? "text" : "password"}
                        autoComplete="new-password"
                        spellCheck={false}
                        placeholder="At least 8 characters"
                        required
                        minLength={8}
                        value={signupPassword}
                        onChange={(event) => setSignupPassword(event.target.value)}
                      />
                      <button
                        className="auth-password-toggle"
                        type="button"
                        aria-label={showSignupPassword ? "Hide password" : "Show password"}
                        aria-pressed={showSignupPassword}
                        onClick={() => setShowSignupPassword((current) => !current)}
                      >
                        {showSignupPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                      </button>
                    </div>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-confirm-password">Confirm password</label>
                    <div className="auth-input-shell">
                      <Lock size={18} aria-hidden="true" />
                      <input
                        className="auth-input"
                        id="auth-confirm-password"
                        name="confirmPassword"
                        type={showSignupPassword ? "text" : "password"}
                        autoComplete="new-password"
                        spellCheck={false}
                        placeholder="Re-enter your password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                      />
                    </div>
                  </div>

                  <button className="auth-submit btn-gradient" type="submit" disabled={submitting}>
                    {submitting ? "Creating account…" : "Create account"}
                    {!submitting ? <ArrowRight size={18} aria-hidden="true" /> : null}
                  </button>
                </form>

                <p className="auth-create">
                  Already have an account?
                  <button type="button" className="auth-text-link" onClick={() => switchTab("login")}>Sign in</button>
                </p>
              </div>
            )}

            <div className="auth-trust">
              <ShieldCheck size={16} aria-hidden="true" />
              Your security. Our priority.
            </div>
          </section>
        </div>
      </main>

      <footer className="auth-footer">
        <p>© 2026 Lumina Automotive Atelier.</p>
        <nav aria-label="Legal">
          <button type="button" onClick={() => toast.info("Privacy policy", { description: "This legal page is not connected yet." })}>Privacy policy</button>
          <button type="button" onClick={() => toast.info("Terms of service", { description: "This legal page is not connected yet." })}>Terms of service</button>
          <button type="button" onClick={() => toast.info("Security audits", { description: "Audit reports are not connected yet." })}>Security audits</button>
        </nav>
      </footer>

    </div>
  )
}
