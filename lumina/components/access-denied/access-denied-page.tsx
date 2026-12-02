"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, LockKeyhole, Mail, ShieldCheck } from "lucide-react"

import { LuminaSvg } from "@/components/lumina-svg"
import { ThemeToggle } from "@/components/theme-toggle"

export default function AccessDeniedPage({ email }: { email: string }) {
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    mainRef.current?.focus()
  }, [])

  return (
    <div className="denied-shell">
      <a className="auth-skip" href="#denied-main">Skip to details</a>

      <div className="denied-atmosphere" aria-hidden="true">
        <i className="denied-orb denied-orb-a" />
        <i className="denied-orb denied-orb-b" />
        <i className="denied-grid" />
      </div>

      <header className="denied-header">
        <Link className="auth-back" href="/">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to site
        </Link>

        <div className="denied-brand" translate="no">
          <span className="denied-brand-mark btn-gradient-outline"><LuminaSvg compact /></span>
          <span>LUMINA</span>
        </div>

        <ThemeToggle className="auth-theme-toggle btn-gradient-outline" />
      </header>

      <main className="denied-main" id="denied-main" ref={mainRef} tabIndex={-1}>
        <section className="denied-card" aria-labelledby="denied-title" aria-describedby="denied-description">
          <div className="denied-visual" aria-hidden="true">
            <span className="denied-ring denied-ring-a" />
            <span className="denied-ring denied-ring-b" />
            <span className="denied-seal btn-gradient"><LockKeyhole size={44} strokeWidth={1.6} /></span>
            <span className="denied-code">403</span>
          </div>

          <div className="denied-content">
            <p className="denied-kicker"><span /> Account access</p>
            <h1 id="denied-title">Access is paused.</h1>
            <p className="denied-lede" id="denied-description">
              This account has been deactivated by an administrator. Sign-in is unavailable until access is restored.
            </p>

            {email ? (
              <div className="denied-account">
                <Mail size={17} aria-hidden="true" />
                <span>Attempted with</span>
                <strong>{email}</strong>
              </div>
            ) : null}

            <div className="denied-next">
              <h2>What to do next</h2>
              <ol>
                <li>
                  <span aria-hidden="true">1</span>
                  <p><strong>Check the account</strong> Confirm this is the email linked to your Lumina account.</p>
                </li>
                <li>
                  <span aria-hidden="true">2</span>
                  <p><strong>Contact an administrator</strong> Ask them to reactivate access if this was unexpected.</p>
                </li>
                <li>
                  <span aria-hidden="true">3</span>
                  <p><strong>Sign in again</strong> Your existing password works as soon as the account is active.</p>
                </li>
              </ol>
            </div>

            <div className="denied-actions">
              <Link className="primary-button btn-gradient" href="/login">
                <ArrowLeft size={17} aria-hidden="true" />
                Back to sign in
              </Link>
              <Link className="secondary-button btn-gradient-outline" href="/">
                Return home
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <p className="denied-note">
              <ShieldCheck size={15} aria-hidden="true" />
              Your credentials were not changed. Reactivating the account restores the same sign-in details.
            </p>
          </div>
        </section>
      </main>

      <footer className="denied-footer">
        <p>© 2026 Lumina Automotive Atelier.</p>
        <span><i aria-hidden="true" /> Access status: deactivated</span>
      </footer>
    </div>
  )
}
