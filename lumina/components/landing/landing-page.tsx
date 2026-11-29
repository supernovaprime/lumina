"use client"

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"

import { LuminaSvg } from "@/components/lumina-svg"
import { ThemeToggle } from "@/components/theme-toggle"
import { dicebearAvatarUrl } from "@/lib/utils"

type IconName =
  | "arrow" | "play" | "check" | "sparkle" | "droplet" | "chart"
  | "calendar" | "building" | "users" | "card" | "shield" | "bolt"
  | "menu" | "close" | "star" | "globe"

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    play: <path d="m9 7 8 5-8 5Z" fill="currentColor" />,
    check: <path d="m5 12 4 4L19 6" />,
    sparkle: <><path d="m12 3 1.2 4.3L17 9l-3.8 1.7L12 15l-1.2-4.3L7 9l3.8-1.7Z" /><path d="m19 15 .6 2.4L22 18l-2.4.6L19 21l-.6-2.4L16 18l2.4-.6Z" /></>,
    droplet: <path d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z" />,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20V7" /></>,
    calendar: <><path d="M7 3v3M17 3v3M4 9h16" /><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 13h2M14 13h2M8 17h2" /></>,
    building: <><path d="M4 21V5l8-3 8 3v16M8 9h2M14 9h2M8 13h2M14 13h2M9 21v-4h6v4" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M16 4a4 4 0 0 1 0 7.5M22 21v-2a4 4 0 0 0-3-3.7" /></>,
    card: <><rect x="2" y="5" width="20" height="14" rx="3" /><path d="M2 10h20M6 15h4" /></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>,
    bolt: <path d="m13 2-8 12h7l-1 8 8-13h-7Z" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    star: <path d="m12 2 3 6 7 .9-5 4.8 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-4.8L9 8Z" />,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

const subscribeReducedMotion = () => () => {}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const getServerReducedMotion = () => false

function CountUp({ target, suffix = "", decimals = 0, delay = 0 }: { target: number; suffix?: string; decimals?: number; delay?: number }) {
  const ref = useRef<HTMLElement | null>(null)
  const [value, setValue] = useState(0)
  const [counting, setCounting] = useState(false)
  const prefersReducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion)

  useEffect(() => {
    const node = ref.current
    if (!node || prefersReducedMotion) return

    let frame = 0

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return

        observer.disconnect()
        const startedAt = performance.now() + delay
        const duration = 1800
        setCounting(true)

        const step = (now: number) => {
          const progress = Math.max(0, Math.min((now - startedAt) / duration, 1))
          const eased = 1 - Math.pow(1 - progress, 3)
          setValue(target * eased)

          if (progress < 1) {
            frame = requestAnimationFrame(step)
          } else {
            setValue(target)
            setCounting(false)
          }
        }

        frame = requestAnimationFrame(step)
      },
      { threshold: 0.4 },
    )

    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [delay, prefersReducedMotion, target])

  const displayValue = prefersReducedMotion ? target : value
  const formatted = displayValue.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return (
    <strong ref={ref} className={`count-up ${counting ? "is-counting" : ""}`}>
      {formatted}{suffix ? <em>{suffix}</em> : null}
    </strong>
  )
}

function Brand() {
  return (
    <a href="#" className="brand">
      <span className="brand-cube"><LuminaSvg compact /></span>
      <strong>Lu<span>mina</span></strong>
    </a>
  )
}

function HeaderBrand() {
  return (
    <a href="#" className="brand header-brand" aria-label="Lumina home">
      <LuminaSvg />
    </a>
  )
}

const heroImages = [
  { src: "/images/hero-car-wash.jpg", alt: "Black car covered in soap foam" },
  { src: "/images/hero-car-wash-station.jpg", alt: "Car inside an automated wash station" },
  { src: "/images/hero-car-wash-front.jpg", alt: "Front view of a luxury car in a wash bay" },
]

const heroPhrases = [
  "business momentum.",
  "customer loyalty.",
  "revenue growth.",
  "repeat bookings.",
]

function TypewriterText() {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState("")
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const phrase = heroPhrases[index]

    if (!deleting && text === phrase) {
      const timeout = window.setTimeout(() => setDeleting(true), 1200)
      return () => window.clearTimeout(timeout)
    }

    if (deleting && text === "") {
      const timeout = window.setTimeout(() => {
        setIndex((current) => (current + 1) % heroPhrases.length)
        setDeleting(false)
      }, 140)
      return () => window.clearTimeout(timeout)
    }

    const timeout = window.setTimeout(() => {
      setText((current) => deleting
        ? phrase.slice(0, current.length - 1)
        : phrase.slice(0, current.length + 1))
    }, deleting ? 24 : 45)
    return () => window.clearTimeout(timeout)
  }, [text, deleting, index])

  return (
    <em className="typewriter" aria-label={heroPhrases[index]}>
      <span key={index} className="typewriter-text" aria-hidden="true">{text}</span>
      <span className="typewriter-caret" aria-hidden="true" />
    </em>
  )
}

const testimonials = [
  {
    quote: "Lumina gave us the visibility to scale from 3 sites to 18 without adding operations overhead. We now see every booking, team, and location in one calm dashboard, and our managers stopped chasing spreadsheets every Friday.",
    name: "Maya Chen",
    service: "Full Ceramic Detailing",
    date: "Oct 14, 2026",
    location: "Austin, TX",
  },
  {
    quote: "The platform paid for itself in the first week. Our rebooking rate jumped 34% almost immediately, and the loyalty prompts quietly bring customers back without our team lifting a finger.",
    name: "Daniel Brooks",
    service: "Premium Wash Club",
    date: "Sep 28, 2026",
    location: "Denver, CO",
  },
  {
    quote: "Finally, software that feels as premium as the service we deliver to our customers. Setup was effortless, the design is beautifully restrained, and support answered every question in minutes.",
    name: "Leila Morgan",
    service: "Express Detailing",
    date: "Sep 09, 2026",
    location: "Miami, FL",
  },
]

const capabilities: { icon: IconName; title: string; text: string }[] = [
  { icon: "calendar", title: "Bookings that feel effortless", text: "Beautiful online scheduling, smart capacity, and frictionless checkout." },
  { icon: "users", title: "Customers who keep coming back", text: "Profiles, preferences, memberships, and retention in one place." },
  { icon: "card", title: "Payments without the paperwork", text: "Fast, secure payments with real-time reconciliation built in." },
  { icon: "shield", title: "Enterprise-grade by default", text: "Bank-level security, granular roles, and 99.99% platform uptime." },
]

const footerGroups = [
  { title: "Product", links: ["Platform", "Bookings", "Customers", "Analytics", "Payments"] },
  { title: "Company", links: ["About", "Case studies", "Careers", "Partners", "Contact"] },
  { title: "Resources", links: ["Help center", "API docs", "Blog", "Community", "Status"] },
  { title: "Legal", links: ["Privacy", "Terms", "Security", "Cookies", "DPA"] },
]

function ReviewCard({ item, featured = false }: { item: typeof testimonials[number]; featured?: boolean }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <article className={`story-card ${featured ? "featured" : ""}`}>
      <div className="quote-mark">“</div>
      <div className="review-heading">
        <div className="story-stars" aria-label="5 out of 5 stars">
          {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={10} />)}
        </div>
        <span className="review-badge"><Icon name="check" size={9} /> Verified Customer</span>
      </div>
      <span className="review-service">{item.service}</span>
      <blockquote className={expanded ? "expanded" : ""}>{item.quote}</blockquote>
      <button type="button" className="review-read-more" aria-expanded={expanded} onClick={() => setExpanded((current) => !current)}>
        {expanded ? "Read less" : "Read more"}
      </button>
      <div className="story-person">
        <span className="review-avatar">
          <Image src={dicebearAvatarUrl(item.name)} alt="" width={34} height={34} unoptimized />
        </span>
        <div><b>{item.name}</b><small>{item.date} · {item.location}</small></div>
      </div>
    </article>
  )
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [yearly, setYearly] = useState(true)
  const [experienceVisible, setExperienceVisible] = useState(false)
  const [activeCapability, setActiveCapability] = useState(0)
  const [capabilityPaused, setCapabilityPaused] = useState(false)
  const [phoneCycle, setPhoneCycle] = useState(0)
  const prefersReducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion)
  const experienceRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const node = experienceRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setExperienceVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.28 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!experienceVisible || capabilityPaused) return

    const interval = window.setInterval(() => {
      setActiveCapability((current) => (current + 1) % capabilities.length)
    }, 2200)

    return () => window.clearInterval(interval)
  }, [experienceVisible, capabilityPaused])

  useEffect(() => {
    if (!experienceVisible || prefersReducedMotion) return

    const interval = window.setInterval(() => {
      setPhoneCycle((current) => current + 1)
    }, 6200)

    return () => window.clearInterval(interval)
  }, [experienceVisible, prefersReducedMotion])

  return (
    <div className="landing">
      <div className="noise" />
      <div className="ambient a-one" />
      <div className="ambient a-two" />
      <div className="ambient a-three" />

      <nav className="top-nav">
        <HeaderBrand />
        <div className={`nav-links ${menuOpen ? "open" : ""}`}>
          <div className="nav-status"><i /> 1,284 businesses online</div>
          <div className="mobile-nav-actions">
            <ThemeToggle className="theme-toggle nav-theme btn-gradient-outline" />
            <Link className="sign-in btn-gradient-outline" href="/login">Sign in</Link>
            <Link className="nav-cta btn-gradient" href="/login#signup">Start free</Link>
          </div>
        </div>
        <div className="nav-actions">
          <ThemeToggle className="theme-toggle nav-theme btn-gradient-outline" />
          <Link className="sign-in btn-gradient-outline" href="/login">Sign in</Link>
          <Link className="nav-cta btn-gradient" href="/login#signup">Get started <Icon name="arrow" size={14} /></Link>
        </div>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">
          <Icon name={menuOpen ? "close" : "menu"} />
        </button>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-grid" />
          <span className="particle p1" />
          <span className="particle p2" />
          <span className="particle p3" />
          <div className="hero-copy">
            <div className="eyebrow">
              <i><Icon name="sparkle" size={12} /></i>
              The operating system for modern car wash businesses
              <span>New</span>
            </div>
            <h1>Turn every wash into<br /><TypewriterText /></h1>
            <p>One beautifully powerful platform to run bookings, grow revenue, manage locations, and create customers who always come back.</p>
            <div className="hero-actions">
              <button className="primary-cta btn-gradient">Start building free <Icon name="arrow" size={17} /></button>
              <button className="watch-button"><span><Icon name="play" size={14} /></span> Watch the film <small>2:14</small></button>
            </div>
            <div className="hero-proof">
              <div className="face-stack"><span>MC</span><span>DB</span><span>LM</span><span>+2k</span></div>
              <div>
                <div className="stars">{[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={11} />)} <b>4.9</b></div>
                <small>Loved by 2,000+ car care businesses</small>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-carousel-track">
              {[...heroImages, ...heroImages].map((image, index) => (
                <div className="hero-carousel-item" key={`${image.src}-${index}`} aria-hidden={index >= heroImages.length}>
                  <Image
                    src={image.src}
                    alt={index < heroImages.length ? image.alt : ""}
                    fill
                    priority={index === 0}
                    sizes="(max-width: 780px) 100vw, 48vw"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="hero-scroll"><span>Explore the platform</span><i /></div>
        </section>

        <section className="logos" id="results">
          <p>POWERING THE WORLD’S MOST AMBITIOUS CAR CARE BRANDS</p>
          <div className="logos-marquee">
            <div className="logos-track">
              <div className="logos-group">
                <span><b>◆</b> LUMA</span><span><b>◈</b> VELOCITY</span><span><b>✦</b> PRISM</span>
                <span><b>●</b> DRIFT</span><span><b>◒</b> AQUAONE</span><span><b>✣</b> GLEAM</span>
              </div>
              <div className="logos-group" aria-hidden="true">
                <span><b>◆</b> LUMA</span><span><b>◈</b> VELOCITY</span><span><b>✦</b> PRISM</span>
                <span><b>●</b> DRIFT</span><span><b>◒</b> AQUAONE</span><span><b>✣</b> GLEAM</span>
              </div>
            </div>
          </div>
        </section>

        <section className="manifesto" id="platform">
          <div className="section-tag"><span>01</span> BUILT TO PERFORM</div>
          <div className="manifesto-layout">
            <h2>Your business moves fast.<br /><em>Your software should move faster.</em></h2>
            <div>
              <p>CarWash unifies every moving part of your business into one commanding view—without the complexity, clutter, or compromise.</p>
              <a href="#">Discover the platform <Icon name="arrow" size={14} /></a>
            </div>
          </div>
          <div className="feature-bento">
            <article className="bento-card bento-large">
              <div className="card-glow" />
              <div className="feature-icon blue"><Icon name="chart" size={22} /></div>
              <span className="feature-label">LIVE INTELLIGENCE</span>
              <h3>See the signal.<br />Skip the noise.</h3>
              <p>Revenue, customers, bookings, and business health—beautifully clear and always live.</p>
              <div className="intelligence-visual">
                <Image src="/svgs/Competitive%20intelligence-pana.svg" alt="" width={230} height={230} unoptimized />
              </div>
            </article>

            <article className="bento-card bookings-feature">
              <div className="card-glow" />
              <div className="feature-icon violet"><Icon name="calendar" size={22} /></div>
              <span className="feature-label">SMART BOOKING</span>
              <h3>Fill every bay,<br />effortlessly.</h3>
              <p>An elegant booking flow your customers will love and your team will never outgrow.</p>
              <div className="phone-visual">
                <div className="phone-notch" />
                <div className="phone-head"><small>Good morning</small><strong>Book a premium wash</strong></div>
                <div className="service-pill active"><i /><div><b>Signature detail</b><span>75 min · from $149</span></div><em><Icon name="check" size={11} /></em></div>
                <div className="service-pill"><i /><div><b>Express wash</b><span>25 min · from $49</span></div></div>
                <div className="time-row"><span>10:30</span><span className="active">11:15</span><span>12:00</span></div>
                <button>Reserve now</button>
              </div>
            </article>

            <article className="bento-card network-feature">
              <div className="card-glow" />
              <div className="feature-icon cyan"><Icon name="building" size={22} /></div>
              <span className="feature-label">MULTI-LOCATION</span>
              <h3>One view.<br />Every location.</h3>
              <p>Control your entire network from one beautifully simple command center.</p>
              <div className="network-visual" aria-hidden="true">
                <span className="network-sweep" />
                <span className="network-link network-link-a" />
                <span className="network-link network-link-b" />
                <span className="network-link network-link-c" />
                <span className="network-link network-link-d" />
                <span className="network-node network-node-a" />
                <span className="network-node network-node-b" />
                <span className="network-node network-node-c" />
                <span className="network-node network-node-d" />
                <span className="network-hub" />
              </div>
            </article>

            <article className="bento-card automation-feature">
              <div className="card-glow" />
              <div className="feature-icon pink"><Icon name="bolt" size={22} /></div>
              <span className="feature-label">AUTOMATIONS</span>
              <h3>Growth that runs itself.</h3>
              <p>Turn one-time visitors into loyal regulars with intelligent,<br /> perfectly timed campaigns.</p>
              <div className="flow-visual">
                <Image src="/svgs/Growth%20curve-amico.svg" alt="" width={190} height={190} unoptimized />
              </div>
            </article>
          </div>
        </section>

        <section ref={experienceRef} className={`experience ${experienceVisible ? "is-visible" : ""}`} id="solutions">
          <div className="experience-light" />
          <div className="section-tag"><span>02</span> THE COMPLETE PLATFORM</div>
          <div className="experience-grid">
            <div className="experience-copy">
              <h2>Everything you need.<br /><em>Nothing you don’t.</em></h2>
              <p>From first booking to your fiftieth location, CarWash gives your team the tools to move with confidence.</p>
              <div
                className="capability-list"
                onMouseEnter={() => setCapabilityPaused(true)}
                onMouseLeave={() => setCapabilityPaused(false)}
              >
                {capabilities.map((capability, index) => (
                  <button
                    className={index === activeCapability ? "active" : ""}
                    key={capability.title}
                    onClick={() => setActiveCapability(index)}
                    onFocus={() => setCapabilityPaused(true)}
                    onBlur={() => setCapabilityPaused(false)}
                  >
                    <span><Icon name={capability.icon} size={19} /></span>
                    <div><b>{capability.title}</b><small>{capability.text}</small></div>
                    <Icon name="arrow" size={14} />
                  </button>
                ))}
              </div>
            </div>
            <div className="phone-stage" key={phoneCycle}>
              <div className="stage-ring r1" />
              <div className="stage-ring r2" />
              <div className="stage-card back-card"><div /><div /><div /></div>
              <div className="mobile-product">
                <div className="mobile-notch" />
                <div className="mobile-status"><span>9:41</span><i /></div>
                <div className="mobile-logo"><span className="brand-cube"><LuminaSvg compact /></span><b>CarWash</b><i /></div>
                <small>Welcome back, Jordan</small>
                <h3>Ready for that<br />fresh-car feeling?</h3>
                <div className="wash-image">
                  <div className="wash-car"><span /><span /></div>
                  <div><b>Signature Wash</b><small>Exterior · Interior · Finish</small></div>
                  <em>$89</em>
                </div>
                <p>Select your location</p>
                <div className="location-select"><i /><div><b>CarWash Downtown</b><small>2.4 miles · Open until 8 PM</small></div><Icon name="arrow" size={13} /></div>
                <button>Book your wash <Icon name="arrow" size={14} /></button>
              </div>
              <div className="stage-bubble sb-one"><Icon name="check" size={14} /><div><b>Booking confirmed</b><small>Today at 11:15 AM</small></div></div>
              <div className="stage-bubble sb-two"><Icon name="star" size={14} /><div><b>+ 250 points</b><small>Loyalty reward</small></div></div>
            </div>
          </div>
        </section>

        <section className="metrics">
          <div><CountUp target={2000} suffix="+" delay={0} /><span>businesses growing with us</span></div><i />
          <div><CountUp target={24} suffix="M+" delay={120} /><span>washes powered every year</span></div><i />
          <div><CountUp target={34} suffix="%" delay={240} /><span>average lift in repeat visits</span></div><i />
          <div><CountUp target={99.99} suffix="%" decimals={2} delay={360} /><span>platform uptime</span></div>
        </section>

        <section className="stories">
          <div className="section-tag"><span>03</span> CUSTOMER STORIES</div>
          <div className="stories-head"><h2>Built for businesses<br /><em>going places.</em></h2><a href="#">Meet our customers <Icon name="arrow" size={14} /></a></div>
          <div className="story-grid">
            {testimonials.map((item, index) => (
              <ReviewCard key={item.name} item={item} featured={index === 1} />
            ))}
          </div>
        </section>

        <section className="pricing" id="pricing">
          <div className="section-tag centered"><span>04</span> SIMPLE PRICING</div>
          <h2>Start simple. <em>Scale without limits.</em></h2>
          <p>Everything you need to build a better car wash business. No hidden fees. No long-term contracts.</p>
          <div className="billing-toggle">
            <button className={!yearly ? "active" : ""} onClick={() => setYearly(false)}>Monthly</button>
            <button className={yearly ? "active" : ""} onClick={() => setYearly(true)}>Yearly <span>Save 20%</span></button>
          </div>
          <div className="price-grid">
            <article>
              <span className="plan-icon"><Icon name="droplet" size={19} /></span>
              <h3>Start</h3>
              <p>For independent operators ready to level up.</p>
               <strong><span className="price-currency">GHC</span>{yearly ? "79" : "99"}<small>/month</small></strong>
              <button>Start free trial <Icon name="arrow" size={14} /></button>
              <div className="price-features">{["1 business location", "Unlimited bookings", "Customer management", "Core analytics"].map((x) => <span key={x}><Icon name="check" size={13} />{x}</span>)}</div>
            </article>
            <article className="popular">
              <div className="popular-label">MOST POPULAR</div>
              <span className="plan-icon"><Icon name="sparkle" size={19} /></span>
              <h3>Scale</h3>
              <p>For growing brands with multiple locations.</p>
               <strong><span className="price-currency">GHC</span>{yearly ? "199" : "249"}<small>/month</small></strong>
              <button>Start free trial <Icon name="arrow" size={14} /></button>
              <div className="price-features">{["Up to 10 locations", "Advanced automations", "Memberships & loyalty", "Priority support"].map((x) => <span key={x}><Icon name="check" size={13} />{x}</span>)}</div>
            </article>
            <article>
              <span className="plan-icon"><Icon name="building" size={19} /></span>
              <h3>Enterprise</h3>
              <p>For ambitious networks built to dominate.</p>
              <strong>Custom</strong>
              <button>Talk to sales <Icon name="arrow" size={14} /></button>
              <div className="price-features">{["Unlimited locations", "Custom workflows", "Dedicated success team", "Enterprise security"].map((x) => <span key={x}><Icon name="check" size={13} />{x}</span>)}</div>
            </article>
          </div>
        </section>

        <section className="final-cta">
          <div className="cta-grid" />
          <div className="cta-orb"><div className="brand-cube"><LuminaSvg compact /></div><span /><span /><span /></div>
          <p>YOUR NEXT CHAPTER STARTS HERE</p>
          <h2>Build the car wash business<br /><em>everyone remembers.</em></h2>
          <div>
            <button className="primary-cta btn-gradient">Start your free trial <Icon name="arrow" size={17} /></button>
            <button className="secondary-cta btn-gradient-outline">Talk to our team</button>
          </div>
          <small>14 days free · No credit card · Set up in minutes</small>
        </section>
      </main>

      <footer id="resources">
        <div className="footer-top">
          <div className="footer-brand">
            <Brand />
            <h2>Built for the people who keep every bay moving.</h2>
            <p>The operating system for modern car wash businesses.</p>
            <div className="footer-socials">
              <a href="#" aria-label="Lumina on LinkedIn">in</a>
              <a href="#" aria-label="Lumina on X">𝕏</a>
              <a href="#" aria-label="Lumina on Instagram">◎</a>
            </div>
          </div>
          {footerGroups.map((group) => (
            <nav className="footer-col" key={group.title} aria-label={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.links.map((link) => <li key={link}><a href="#">{link}</a></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© 2026 Lumina, Inc. All rights reserved.</span>
          <span className="footer-status"><i aria-hidden="true" /> 1,284 businesses online</span>
          <button
            type="button"
            className="footer-to-top"
            onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" })}
          >
            Back to top <Icon name="arrow" size={13} />
          </button>
        </div>
      </footer>
    </div>
  )
}
