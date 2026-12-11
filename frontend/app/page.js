"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  GraduationCap, BookOpen, ClipboardCheck, Award, UserPlus, BookMarked,
  BadgeCheck, ArrowRight, ArrowUpRight, Plus, Menu, X, Check, Layers,
  Code2, BarChart3, LogIn, Rocket, Target, TrendingUp, Clock,
} from "lucide-react";

/* Palette : ardoise #4a6b8a (hover #3d5a73) | fond #f0f2f5 | bordure #e4e6eb
   texte #1c1e21 | doux #65676b | léger #eef3f8 | accent chaud #c98a2b */

const features = [
  {
    Icon: Layers,
    title: "Formations structurées",
    description: "Explorez des formations organisées en modules et leçons pour apprendre progressivement.",
  },
  {
    Icon: ClipboardCheck,
    title: "Évaluations interactives",
    description: "Testez vos connaissances avec des quiz et suivez vos résultats après chaque évaluation.",
  },
  {
    Icon: Award,
    title: "Certifications",
    description: "Validez vos acquis et obtenez un certificat à la fin de votre parcours.",
    warm: true,
  },
];

const steps = [
  { Icon: UserPlus, title: "Créez votre compte", description: "Inscrivez-vous gratuitement et accédez à votre espace personnel." },
  { Icon: BookMarked, title: "Apprenez à votre rythme", description: "Suivez les formations, consultez les leçons et progressez." },
  { Icon: BadgeCheck, title: "Validez vos compétences", description: "Passez les évaluations et obtenez vos certifications." },
];

const faqs = [
  { question: "Comment accéder aux formations ?", answer: "Créez un compte apprenant, connectez-vous et consultez les formations disponibles depuis votre tableau de bord." },
  { question: "Puis-je suivre une formation à mon rythme ?", answer: "Oui ! Vous pouvez consulter les leçons progressivement et retrouver votre avancement dans votre espace apprenant." },
  { question: "Comment obtenir un certificat ?", answer: "Terminez les leçons de votre formation, réussissez l'évaluation finale et accédez à votre certificat." },
  { question: "Qui peut créer des formations ?", answer: "Les formateurs autorisés peuvent créer des formations, organiser les modules et préparer les évaluations." },
];

const navLinks = [
  { href: "#accueil", label: "Accueil" },
  { href: "#fonctionnalites", label: "Fonctionnalités" },
  { href: "#comment", label: "Comment ça marche" },
  { href: "#faq", label: "FAQ" },
];

/* Apparition douce au scroll (classes modifiées via le DOM : aucun setState dans l'effet) */
const HIDDEN = ["opacity-0", "translate-y-6"];
const SHOWN = ["opacity-100", "translate-y-0"];

function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => { el.classList.remove(...HIDDEN); el.classList.add(...SHOWN); };
    if (typeof IntersectionObserver === "undefined") { show(); return; }
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { show(); obs.disconnect(); } },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`translate-y-6 opacity-0 transition-all duration-700 ease-out ${className}`}
    >
      {children}
    </div>
  );
}

/* Position du scroll lue comme source externe (useSyncExternalStore) */
function subscribeScroll(callback) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}
const lireScroll = () => window.scrollY > 8;
const lireScrollServeur = () => false;

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(0);
  const scrolled = useSyncExternalStore(subscribeScroll, lireScroll, lireScrollServeur);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f0f2f5] text-[#1c1e21]">
      {/* ===== NAV ===== */}
      <nav className={`sticky top-0 z-50 border-b border-[#e4e6eb] bg-white/95 backdrop-blur transition-shadow duration-300 ${scrolled ? "shadow-md" : "shadow-none"}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
          <Link href="/" className="group flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4a6b8a] text-white transition duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
              <GraduationCap size={22} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold leading-tight tracking-tight text-[#1c1e21]">
                Learning<span className="text-[#4a6b8a]"> Pro</span>
              </p>
              <p className="text-[10px] font-semibold tracking-wide text-[#65676b]">Apprendre · Progresser · Réussir</p>
            </div>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-[#65676b] transition hover:bg-[#f0f2f5] hover:text-[#4a6b8a]">
                {l.label}
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <Link href="/connexion" className="inline-flex items-center gap-2 rounded-lg border border-[#e4e6eb] bg-white px-4 py-2.5 text-sm font-semibold text-[#1c1e21] transition hover:bg-[#f0f2f5]">
              <LogIn size={16} /> Se connecter
            </Link>
            <Link href="/inscription" className="group inline-flex items-center gap-2 rounded-lg border border-[#4a6b8a] bg-[#4a6b8a] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#3d5a73] hover:bg-[#3d5a73]">
              Créer un compte <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
            </Link>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#1c1e21] transition hover:bg-[#f0f2f5] md:hidden"
            aria-label="Ouvrir le menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <div className={`grid border-t border-[#e4e6eb] bg-white transition-all duration-300 md:hidden ${menuOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] border-transparent opacity-0"}`}>
          <div className="overflow-hidden">
            <div className="flex flex-col gap-1 px-4 py-4">
              {navLinks.map((l) => (
                <a key={l.href} onClick={() => setMenuOpen(false)} href={l.href} className="rounded-lg px-3 py-3 text-sm font-semibold hover:bg-[#f0f2f5]">{l.label}</a>
              ))}
              <Link href="/connexion" className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg border border-[#e4e6eb] py-3 text-sm font-semibold"><LogIn size={16} /> Se connecter</Link>
              <Link href="/inscription" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4a6b8a] py-3 text-sm font-semibold text-white">Créer un compte <ArrowRight size={16} /></Link>
            </div>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section id="accueil" className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#4a6b8a]/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:px-10 lg:py-20">
          <div>
            <Reveal>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#dbe6f0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4a6b8a] shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4a6b8a] opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4a6b8a]" />
                </span>
                Votre avenir commence ici
              </div>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="text-4xl font-black leading-[1.1] tracking-tight text-[#1c1e21] sm:text-5xl lg:text-6xl">
                Apprenez.
                <span className="block text-[#4a6b8a]">Progressez.</span>
                <span className="block">Réussissez.</span>
              </h1>
            </Reveal>

            <Reveal delay={160}>
              <p className="mt-6 max-w-xl text-base leading-7 text-[#65676b] sm:text-lg sm:leading-8">
                Développez vos compétences grâce à une plateforme de formation en ligne conçue pour apprendre efficacement, évaluer vos acquis et valoriser vos connaissances.
              </p>
            </Reveal>

            <Reveal delay={240}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/inscription" className="group inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#4a6b8a] bg-[#4a6b8a] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#3d5a73] hover:bg-[#3d5a73] hover:shadow-lg sm:w-auto">
                  Commencer gratuitement <ArrowRight size={16} className="transition group-hover:translate-x-1" />
                </Link>
                <Link href="/connexion" className="group inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#e4e6eb] bg-white px-7 py-3.5 text-sm font-semibold text-[#1c1e21] transition hover:-translate-y-0.5 hover:bg-[#f0f2f5] sm:w-auto">
                  Se connecter <ArrowUpRight size={16} className="text-[#65676b] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </Reveal>

            <Reveal delay={320}>
              <div className="mt-8 flex flex-col gap-2 text-sm font-medium text-[#65676b] sm:flex-row sm:flex-wrap sm:gap-6">
                {["Apprentissage flexible", "Suivi de progression", "Certifications"].map((t) => (
                  <span key={t} className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#eef3f8] text-[#4a6b8a]"><Check size={12} strokeWidth={3} /></span>
                    {t}
                  </span>
                ))}
              </div>
            </Reveal>
          </div>

          {/* Carte aperçu */}
          <Reveal delay={200} className="relative mx-auto w-full max-w-xl">
            <div className="relative rounded-2xl border border-[#e4e6eb] bg-white p-4 shadow-lg transition duration-500 hover:-translate-y-1 hover:shadow-xl sm:p-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#e4e6eb] pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#65676b]">Espace apprenant</p>
                  <h2 className="mt-0.5 truncate text-lg font-extrabold">Mon apprentissage</h2>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef3f8] text-[#4a6b8a]"><GraduationCap size={22} /></div>
              </div>

              <div className="mt-4 rounded-xl bg-[#4a6b8a] p-5 text-white">
                <p className="text-xs font-medium text-white/75">Continuez votre parcours</p>
                <h3 className="mt-1.5 text-xl font-extrabold">Chaque leçon compte</h3>
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                    <span>Progression</span><span>68%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/20">
                    <div className="h-full w-[68%] origin-left animate-[growBar_1.6s_ease-out_both] rounded-full bg-white" />
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Votre parcours</h3>
                  <span className="rounded-full bg-[#eef3f8] px-3 py-1 text-xs font-semibold text-[#4a6b8a]">Exemple</span>
                </div>
                {[
                  { Icon: Code2, title: "Développement Web", detail: "Formation en ligne" },
                  { Icon: BarChart3, title: "Évaluation", detail: "Testez vos connaissances" },
                  { Icon: Award, title: "Certification", detail: "Valorisez vos acquis", warm: true },
                ].map((item) => (
                  <div key={item.title} className="group mb-2.5 flex items-center gap-3 rounded-xl border border-[#e4e6eb] bg-white p-3 transition duration-300 hover:border-[#4a6b8a] hover:bg-[#f7f9fb]">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${item.warm ? "bg-[#fbf3e4] text-[#c98a2b]" : "bg-[#eef3f8] text-[#4a6b8a]"}`}><item.Icon size={20} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{item.title}</p>
                      <p className="text-xs text-[#65676b]">{item.detail}</p>
                    </div>
                    <ArrowRight size={16} className="shrink-0 text-[#b0b3b8] transition group-hover:translate-x-1 group-hover:text-[#4a6b8a]" />
                  </div>
                ))}
              </div>
            </div>

            <div className="absolute -bottom-6 -left-6 hidden animate-[floatY_5s_ease-in-out_infinite] rounded-xl border border-[#e4e6eb] bg-white p-3.5 shadow-lg lg:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#fbf3e4] text-[#c98a2b]"><Target size={20} /></div>
                <div>
                  <p className="text-xs text-[#65676b]">Votre objectif</p>
                  <p className="text-sm font-extrabold">Obtenir un certificat</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===== FONCTIONNALITES ===== */}
      <section id="fonctionnalites" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
        <Reveal className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#dbe6f0] bg-[#eef3f8] px-3 py-1 text-xs font-semibold text-[#4a6b8a]">Une plateforme complète</span>
          <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">Tout pour réussir votre apprentissage</h2>
          <p className="mt-4 text-sm leading-7 text-[#65676b] sm:text-base">Des outils adaptés à chaque étape de votre parcours de formation.</p>
        </Reveal>

        <div className="grid gap-5 md:grid-cols-3">
          {features.map((item, i) => (
            <Reveal key={item.title} delay={i * 120}>
              <div className="group h-full rounded-2xl border border-[#e4e6eb] bg-white p-6 transition duration-300 hover:-translate-y-1.5 hover:border-[#4a6b8a] hover:shadow-lg sm:p-8">
                <div className={`flex h-14 w-14 items-center justify-center rounded-xl transition duration-300 group-hover:scale-110 ${item.warm ? "bg-[#fbf3e4] text-[#c98a2b]" : "bg-[#eef3f8] text-[#4a6b8a]"}`}>
                  <item.Icon size={26} />
                </div>
                <h3 className="mt-6 text-lg font-extrabold">{item.title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#65676b]">{item.description}</p>
                <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#4a6b8a] transition-all group-hover:gap-3">
                  Découvrir <ArrowRight size={15} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===== COMMENT ===== */}
      <section id="comment" className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <Reveal className="mb-10 text-center sm:mb-14">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#dbe6f0] bg-[#eef3f8] px-3 py-1 text-xs font-semibold text-[#4a6b8a]">Simple et efficace</span>
            <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">Votre réussite en trois étapes</h2>
          </Reveal>

          <div className="relative grid gap-5 md:grid-cols-3">
            <div className="pointer-events-none absolute left-[16%] right-[16%] top-[52px] hidden border-t-2 border-dashed border-[#dbe6f0] md:block" />
            {steps.map((step, i) => (
              <Reveal key={step.title} delay={i * 140}>
                <div className="group relative h-full rounded-2xl border border-[#e4e6eb] bg-[#f0f2f5] p-6 transition duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-lg sm:p-8">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#4a6b8a] text-white transition duration-300 group-hover:scale-110">
                      <step.Icon size={22} />
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dbe6f0] bg-white text-sm font-bold text-[#4a6b8a]">{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-lg font-extrabold">{step.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-[#65676b]">{step.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="px-4 py-14 sm:px-6 sm:py-20">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl bg-[#3d5a73] px-5 py-12 text-center shadow-xl sm:px-8 sm:py-16 md:px-16">
            <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute -bottom-40 -left-20 h-80 w-80 rounded-full border border-white/10" />
            <div className="relative">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-white/10 text-white"><Rocket size={26} /></div>
              <h2 className="mx-auto mt-5 max-w-3xl text-2xl font-black text-white sm:text-3xl md:text-4xl">Prêt à développer votre potentiel ?</h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
                Commencez votre parcours dès aujourd&apos;hui et faites de chaque apprentissage une nouvelle opportunité.
              </p>
              <Link href="/inscription" className="group mt-8 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-7 py-3.5 text-sm font-semibold text-[#3d5a73] transition hover:-translate-y-0.5 hover:bg-[#f0f2f5] hover:shadow-lg sm:w-auto">
                Rejoindre la plateforme <ArrowRight size={16} className="transition group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ===== FAQ ===== */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-14 sm:px-6 sm:pb-20">
        <Reveal className="mb-8 text-center sm:mb-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#dbe6f0] bg-[#eef3f8] px-3 py-1 text-xs font-semibold text-[#4a6b8a]">Besoin d&apos;aide ?</span>
          <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">Questions fréquentes</h2>
        </Reveal>

        <div className="space-y-3">
          {faqs.map((faq, index) => {
            const open = activeFaq === index;
            return (
              <Reveal key={faq.question} delay={index * 80}>
                <div className={`overflow-hidden rounded-xl border bg-white transition ${open ? "border-[#4a6b8a] shadow-md" : "border-[#e4e6eb] hover:border-[#4a6b8a]"}`}>
                  <button
                    onClick={() => setActiveFaq(open ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 p-4 text-left text-sm font-bold sm:p-5 sm:text-base"
                    aria-expanded={open}
                  >
                    {faq.question}
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition duration-300 ${open ? "rotate-45 bg-[#4a6b8a] text-white" : "bg-[#eef3f8] text-[#4a6b8a]"}`}>
                      <Plus size={16} />
                    </span>
                  </button>
                  <div className={`grid transition-all duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <div className="overflow-hidden">
                      <p className="px-4 pb-5 text-sm leading-7 text-[#65676b] sm:px-5 sm:text-base">{faq.answer}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="bg-[#1c1e21] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-2 lg:grid-cols-4 lg:px-10">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4a6b8a]"><GraduationCap size={20} /></div>
              <h2 className="text-xl font-black">Learning<span className="text-[#8fb0cc]"> Pro</span></h2>
            </div>
            <p className="mt-5 max-w-md text-sm leading-7 text-[#b0b3b8]">
              Une plateforme dédiée à l&apos;apprentissage, au développement des compétences et à la réussite professionnelle.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Navigation</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-[#b0b3b8]">
              {navLinks.map((l) => (<a key={l.href} href={l.href} className="transition hover:text-white">{l.label}</a>))}
            </div>
          </div>

          <div>
            <h3 className="font-bold">Votre espace</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-[#b0b3b8]">
              <Link href="/connexion" className="transition hover:text-white">Se connecter</Link>
              <Link href="/inscription" className="transition hover:text-white">Créer un compte</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-6 text-center text-xs leading-5 text-[#b0b3b8]">
          © 2026 Learning Pro. Tous droits réservés.
          <span className="mx-2 text-[#8fb0cc]">|</span>
          Conçu pour apprendre et réussir.
        </div>
      </footer>

      <style jsx global>{`
        html { scroll-behavior: smooth; }

        @keyframes growBar {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }

        @keyframes floatY {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>
    </main>
  );
}