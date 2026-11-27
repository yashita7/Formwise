import Link from "next/link";
import { AudioLines, BookOpenText, ClipboardCheck, Mic, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/Brand";
import { LandingPreview } from "@/components/LandingPreview";
import { TrustNotice } from "@/components/TrustNotice";

const steps = [
  { title: "Speak", icon: Mic, body: "Say your details in Hindi or Hinglish, the way you’d say them to a friend." },
  { title: "Understand", icon: BookOpenText, body: "See what each field means, with an example and the documents you may need." },
  { title: "Review", icon: ClipboardCheck, body: "Check every answer in one place and edit anything before you’re done." },
];

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="shell header-inner">
          <Brand />
          <nav aria-label="Main navigation">
            <a className="nav-link" href="#how-it-works">How it works</a>
            <Link className="button button-outline" href="/fill">Try the demo</Link>
          </nav>
        </div>
      </header>
      <main id="main">
        <section className="shell hero">
          <div className="hero-copy">
            <div className="badge hero-badge"><AudioLines size={16} aria-hidden="true" /> Hindi &amp; Hinglish</div>
            <h1 lang="hi-Latn">Bolo, form <em>bhar jaayega.</em></h1>
            <p>Speak in Hindi or Hinglish. Watch your form fill itself, with every field explained.</p>
            <Link className="button button-primary hero-cta" href="/fill">Try the demo</Link>
          </div>
          <LandingPreview />
        </section>
        <section className="how-section" id="how-it-works" aria-labelledby="how-title">
          <div className="shell">
            <h2 id="how-title">How it works</h2>
            <div className="steps">
              {steps.map(({ title, icon: Icon, body }) => (
                <article key={title} className="step-card">
                  <span className="icon-tile"><Icon size={22} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="shell trust-section" aria-labelledby="trust-title">
          <div className="trust-card">
            <span className="icon-tile"><ShieldCheck size={26} aria-hidden="true" /></span>
            <div>
              <h2 id="trust-title">You’re in control</h2>
              <TrustNotice />
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <Brand />
          <p>Practice with a sample scholarship form.</p>
          <Link className="nav-link" href="/fill">Open the demo</Link>
        </div>
      </footer>
    </>
  );
}
