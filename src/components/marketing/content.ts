// All landing-page copy, one object per language. The German text is a first draft written for this
// page and needs a native reader's check before launch (legal wording in particular).
// `de` is typed as `Content`, so a missing or extra key fails the build.

export const LOCALES = ["en", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

const en = {
  meta: {
    title: "Schultask: compliance training your team actually finishes",
    description:
      "The learning platform for small and mid-sized companies. Assign courses in minutes, see who is on track, and keep every record in the EU.",
  },
  nav: {
    links: [
      { href: "#product", label: "Product" },
      { href: "#security", label: "Security" },
      { href: "#pricing", label: "Pricing" },
      { href: "#faq", label: "FAQ" },
    ],
    signIn: "Sign in",
    dashboard: "Dashboard",
    bookDemo: "Book a demo",
    menu: "Menu",
  },
  hero: {
    chip: "Hosted in Germany",
    title: "Compliance training your team actually finishes",
    body: "Schultask is the learning platform for small and mid-sized companies. Assign courses in minutes, see who is on track without chasing anyone, and keep every record in the EU.",
    primary: "Book a demo",
    secondary: "See how it works",
    note: "Free pilot for one team",
    chatAlt: "A chat in which the AI course author turns a short brief into a draft course with four modules and a final quiz",
    shotAlt: "The Schultask learner dashboard: a course to continue, the weekly goal, and courses assigned to you",
    mock: {
      eyebrow: "CONTINUE LEARNING",
      title: "Data protection basics",
      next: "Next up · Lesson 3 · 8 min",
      resume: "Resume course",
    },
  },
  trust: {
    title: "BUILT FOR TEAMS OF 20 TO 500",
    items: ["Hosted in Germany", "No ad tracking"],
  },
  how: {
    eyebrow: "HOW IT WORKS",
    title: "Assign on Monday. Have proof by Friday.",
    sub: "No consultants and no rollout project.",
    steps: [
      { title: "Assign", body: "Pick a course and a team, set a due date. Reminders go out on their own." },
      {
        title: "Learn",
        body: "People open one link and see their next step. Video and quizzes run inside the lesson.",
      },
      {
        title: "Prove",
        body: "Every certificate has a public check link. Completion reports and the certificate register export as CSV or Excel.",
      },
    ],
  },
  showcase: [
    {
      chip: "FOR ADMINS",
      title: "See who is on track, at a glance",
      body: "One dashboard for completion, overdue assignments and the courses that need attention.",
      bullets: ["Completion by team and by course", "Overdue list with one-click reminders", "Export to CSV or Excel for audits"],
      alt: "The Schultask admin dashboard: team completion, overdue assignments and learning activity",
    },
    {
      chip: "FOR LEARNERS",
      title: "One place, one next step",
      body: "Learners open Schultask and see exactly what to do next. They resume where they stopped.",
      bullets: ["Quizzes and video run inside the lesson", "Works on phone and desktop", "Certificate the moment they pass"],
      alt: "A Schultask course page: modules, lessons and progress for one course",
    },
  ],
  chores: {
    eyebrow: "THE PLATFORM",
    title: "Four chores you stop doing by hand",
    items: [
      {
        title: "Course catalog",
        body: "License ready-made courses in German for data protection, safety and more, and add them to your library.",
      },
      {
        title: "Your own courses",
        body: "Build courses in the editor with text, video, quizzes and files.",
      },
      {
        title: "AI course drafts",
        body: "Turn a policy document into a draft course with lessons and a quiz. It stays a draft until you publish it.",
      },
      {
        title: "Certificates that verify",
        body: "Every certificate has a public link, so an auditor or a customer can check it is real.",
      },
    ],
    alt: "The Schultask course catalog: a featured course and a grid of ready-made courses to license",
  },
  security: {
    eyebrow: "DATA PROTECTION",
    title: "Where the data lives and what we keep",
    browser: { title: "Learner’s browser", sub: "Phone or laptop" },
    euLabel: "INSIDE THE EU · GERMANY",
    app: { title: "Schultask app", sub: "German data centre" },
    db: { title: "Database", sub: "Same data centre" },
    statements: [
      {
        title: "Stored in Germany",
        body: "Learner data is stored on servers in German data centres.",
      },
      { title: "What we keep", body: "Name, work email, teams, course progress, answers, scores, notes, certificates and activity records." },
    ],
  },
  pricing: {
    chip: "PRICING",
    title: "Simple pricing, billed by invoice",
    sub: "Priced to the size of your team. Start with a free pilot for one team.",
    plans: [
      {
        name: "Starter",
        for: "For teams of 20 to 50",
        price: "Get a quote",
        unit: "priced to your team size",
        cta: "Start free pilot",
        features: ["Course catalog", "Certificates", "Email support"],
      },
      {
        name: "Team",
        for: "For teams of 50 to 250",
        price: "Get a quote",
        unit: "priced to your team size",
        cta: "Book a demo",
        features: ["Everything in Starter", "Analytics and exports", "AI course drafts", "Teams and reminders"],
      },
      {
        name: "Business",
        for: "For 250 learners and more",
        price: "Get a quote",
        unit: "tailored to your size",
        cta: "Talk to us",
        features: ["Everything in Team", "Guided onboarding", "Data processing agreement review", "Priority support"],
      },
    ],
    note: "Billed yearly by invoice. The pilot is free for 60 days.",
  },
  faq: {
    chip: "FAQ",
    title: "Questions we hear a lot",
    items: [
      {
        q: "Where is our data stored?",
        a: "On servers in Germany.",
      },
      {
        q: "How long does setup take?",
        a: "You can assign your first course in minutes. We start with a 30-minute demo, then a free 60-day pilot for one team.",
      },
      { q: "Do learners need to install anything?", a: "No. Learners open Schultask in the browser, on phone or desktop." },
    ],
  },
  cta: {
    title: "See Schultask in action",
    body: "A 30-minute demo, then a free 60-day pilot for one team. No card, no commitment.",
    form: {
      name: "Your name",
      email: "Work email",
      company: "Company",
      teamSize: "Team size",
      teamSizePlaceholder: "Select",
      teamSizes: [
        { value: "20-50", label: "20 to 50 people" },
        { value: "50-250", label: "50 to 250 people" },
        { value: "250+", label: "More than 250 people" },
      ],
      message: "Anything we should know? (optional)",
      submit: "Request a demo",
      sending: "Sending…",
      consent: "We use your details only to answer your request.",
      successTitle: "Thank you, we got it",
      successBody: "We will write to you within one working day. A confirmation is on its way to your inbox.",
      error: "We could not send your request. Please try again in a moment.",
      rateLimited: "Too many requests from your network. Please try again later.",
    },
  },
  footer: {
    tagline: "Learning for small and mid-sized teams. Hosted in Germany.",
    hosted: "Data hosted in Germany",
    columns: [
      {
        title: "Product",
        items: [
          { label: "Features", href: "#platform" },
          { label: "Pricing", href: "#pricing" },
          { label: "Security", href: "#security" },
          { label: "Course catalog", href: "#platform" },
        ],
      },
      {
        title: "Company",
        items: [{ label: "About" }, { label: "Contact" }, { label: "Careers" }, { label: "Press" }],
      },
      { title: "Legal", items: [{ label: "Legal notice" }, { label: "Privacy policy" }, { label: "Terms" }] },
    ],
    copyright: "© 2026 Schultask. All rights reserved.",
    languageLabel: "Language",
  },
  backToTop: "Back to top",
};

export type Content = typeof en;

const de: Content = {
  meta: {
    title: "Schultask: Compliance-Schulungen, die Ihr Team wirklich abschließt",
    description:
      "Die Lernplattform für kleine und mittlere Unternehmen. Kurse in Minuten zuweisen, sehen wer im Plan ist und alle Nachweise in der EU speichern.",
  },
  nav: {
    links: [
      { href: "#product", label: "Produkt" },
      { href: "#security", label: "Sicherheit" },
      { href: "#pricing", label: "Preise" },
      { href: "#faq", label: "FAQ" },
    ],
    signIn: "Anmelden",
    dashboard: "Dashboard",
    bookDemo: "Demo buchen",
    menu: "Menü",
  },
  hero: {
    chip: "Gehostet in Deutschland",
    title: "Compliance-Schulungen, die Ihr Team wirklich abschließt",
    body: "Schultask ist die Lernplattform für kleine und mittlere Unternehmen. Weisen Sie Kurse in Minuten zu, sehen Sie auf einen Blick, wer im Plan ist, und behalten Sie jeden Nachweis in der EU.",
    primary: "Demo buchen",
    secondary: "So funktioniert es",
    note: "Kostenloser Pilot für ein Team",
    chatAlt:
      "Ein Chat, in dem die KI aus einer kurzen Beschreibung einen Kursentwurf mit vier Modulen und einem Abschlussquiz erstellt (Oberfläche auf Englisch)",
    shotAlt:
      "Das Schultask-Dashboard für Lernende: ein Kurs zum Weitermachen, das Wochenziel und zugewiesene Kurse (Oberfläche auf Englisch)",
    mock: {
      eyebrow: "WEITERLERNEN",
      title: "Grundlagen des Datenschutzes",
      next: "Als Nächstes · Lektion 3 · 8 Min.",
      resume: "Kurs fortsetzen",
    },
  },
  trust: {
    title: "FÜR TEAMS VON 20 BIS 500",
    items: ["Gehostet in Deutschland", "Kein Werbe-Tracking"],
  },
  how: {
    eyebrow: "SO FUNKTIONIERT ES",
    title: "Montag zuweisen. Freitag den Nachweis haben.",
    sub: "Keine Berater und kein Einführungsprojekt.",
    steps: [
      {
        title: "Zuweisen",
        body: "Wählen Sie einen Kurs und ein Team, legen Sie eine Frist fest. Erinnerungen gehen von selbst raus.",
      },
      {
        title: "Lernen",
        body: "Alle öffnen einen Link und sehen ihren nächsten Schritt. Video und Quiz laufen direkt in der Lektion.",
      },
      {
        title: "Nachweisen",
        body: "Jedes Zertifikat hat einen öffentlichen Prüflink. Abschlussberichte und das Zertifikatsregister lassen sich als CSV oder Excel exportieren.",
      },
    ],
  },
  showcase: [
    {
      chip: "FÜR ADMINS",
      title: "Sehen Sie auf einen Blick, wer im Plan ist",
      body: "Ein Dashboard für Abschlussquoten, überfällige Zuweisungen und Kurse, die Aufmerksamkeit brauchen.",
      bullets: [
        "Abschluss nach Team und nach Kurs",
        "Liste überfälliger Kurse mit Erinnerung per Klick",
        "Export als CSV oder Excel für Prüfungen",
      ],
      alt: "Das Schultask-Admin-Dashboard: Abschluss im Team, überfällige Zuweisungen und Lernaktivität (Oberfläche auf Englisch)",
    },
    {
      chip: "FÜR LERNENDE",
      title: "Ein Ort, ein nächster Schritt",
      body: "Lernende öffnen Schultask und sehen genau, was als Nächstes dran ist. Sie machen da weiter, wo sie aufgehört haben.",
      bullets: [
        "Quiz und Video laufen direkt in der Lektion",
        "Funktioniert auf Handy und Desktop",
        "Zertifikat sofort nach dem Bestehen",
      ],
      alt: "Eine Schultask-Kursseite: Module, Lektionen und Fortschritt eines Kurses (Oberfläche auf Englisch)",
    },
  ],
  chores: {
    eyebrow: "DIE PLATTFORM",
    title: "Vier Aufgaben, die Sie nicht mehr von Hand erledigen",
    items: [
      {
        title: "Kurskatalog",
        body: "Lizenzieren Sie fertige deutschsprachige Kurse zu Datenschutz, Sicherheit und mehr und fügen Sie sie Ihrer Bibliothek hinzu.",
      },
      {
        title: "Eigene Kurse",
        body: "Erstellen Sie Kurse im Editor mit Text, Video, Quiz und Dateien.",
      },
      {
        title: "KI-Kursentwürfe",
        body: "Machen Sie aus einem Richtliniendokument einen Kursentwurf mit Lektionen und Quiz. Er bleibt ein Entwurf, bis Sie ihn veröffentlichen.",
      },
      {
        title: "Prüfbare Zertifikate",
        body: "Jedes Zertifikat hat einen öffentlichen Link, damit Prüfer oder Kunden die Echtheit selbst kontrollieren können.",
      },
    ],
    alt: "Der Schultask-Kurskatalog: ein hervorgehobener Kurs und ein Raster fertiger Kurse zum Lizenzieren (Oberfläche auf Englisch)",
  },
  security: {
    eyebrow: "DATENSCHUTZ",
    title: "Wo die Daten liegen und was wir speichern",
    browser: { title: "Browser der Lernenden", sub: "Handy oder Laptop" },
    euLabel: "INNERHALB DER EU · DEUTSCHLAND",
    app: { title: "Schultask-App", sub: "Deutsches Rechenzentrum" },
    db: { title: "Datenbank", sub: "Gleiches Rechenzentrum" },
    statements: [
      {
        title: "Gespeichert in Deutschland",
        body: "Lerndaten sind auf Servern in deutschen Rechenzentren gespeichert.",
      },
      {
        title: "Was wir speichern",
        body: "Name, Arbeits-E-Mail, Teams, Kursfortschritt, Antworten, Ergebnisse, Notizen, Zertifikate und Aktivitätsdaten.",
      },
    ],
  },
  pricing: {
    chip: "PREISE",
    title: "Einfache Preise, Abrechnung per Rechnung",
    sub: "Der Preis richtet sich nach der Größe Ihres Teams. Starten Sie mit einem kostenlosen Pilot für ein Team.",
    plans: [
      {
        name: "Starter",
        for: "Für Teams von 20 bis 50",
        price: "Angebot anfragen",
        unit: "passend zur Teamgröße",
        cta: "Kostenlosen Pilot starten",
        features: ["Kurskatalog", "Zertifikate", "Support per E-Mail"],
      },
      {
        name: "Team",
        for: "Für Teams von 50 bis 250",
        price: "Angebot anfragen",
        unit: "passend zur Teamgröße",
        cta: "Demo buchen",
        features: ["Alles aus Starter", "Auswertungen und Exporte", "KI-Kursentwürfe", "Teams und Erinnerungen"],
      },
      {
        name: "Business",
        for: "Ab 250 Lernenden",
        price: "Angebot anfragen",
        unit: "passend zu Ihrer Größe",
        cta: "Sprechen Sie uns an",
        features: ["Alles aus Team", "Begleitetes Onboarding", "Prüfung des Auftragsverarbeitungsvertrags", "Priorisierter Support"],
      },
    ],
    note: "Jährliche Abrechnung per Rechnung. Der Pilot ist 60 Tage kostenlos.",
  },
  faq: {
    chip: "FAQ",
    title: "Fragen, die wir oft hören",
    items: [
      {
        q: "Wo werden unsere Daten gespeichert?",
        a: "Auf Servern in Deutschland.",
      },
      {
        q: "Wie lange dauert die Einrichtung?",
        a: "Ihren ersten Kurs weisen Sie in Minuten zu. Wir starten mit einer 30-minütigen Demo und danach einem kostenlosen 60-Tage-Pilot für ein Team.",
      },
      {
        q: "Müssen Lernende etwas installieren?",
        a: "Nein. Lernende öffnen Schultask im Browser, auf dem Handy oder am Desktop.",
      },
    ],
  },
  cta: {
    title: "Schultask im Einsatz erleben",
    body: "Eine 30-minütige Demo, dann ein kostenloser 60-Tage-Pilot für ein Team. Keine Karte, keine Verpflichtung.",
    form: {
      name: "Ihr Name",
      email: "Geschäftliche E-Mail",
      company: "Unternehmen",
      teamSize: "Teamgröße",
      teamSizePlaceholder: "Bitte wählen",
      teamSizes: [
        { value: "20-50", label: "20 bis 50 Personen" },
        { value: "50-250", label: "50 bis 250 Personen" },
        { value: "250+", label: "Mehr als 250 Personen" },
      ],
      message: "Gibt es etwas, das wir wissen sollten? (optional)",
      submit: "Demo anfragen",
      sending: "Wird gesendet…",
      consent: "Wir verwenden Ihre Angaben nur, um Ihre Anfrage zu beantworten.",
      successTitle: "Vielen Dank, wir haben Ihre Anfrage",
      successBody: "Wir melden uns innerhalb eines Werktags. Eine Bestätigung ist unterwegs in Ihr Postfach.",
      error: "Wir konnten Ihre Anfrage nicht senden. Bitte versuchen Sie es gleich noch einmal.",
      rateLimited: "Zu viele Anfragen aus Ihrem Netzwerk. Bitte versuchen Sie es später erneut.",
    },
  },
  footer: {
    tagline: "Lernen für kleine und mittlere Teams. Gehostet in Deutschland.",
    hosted: "Daten gehostet in Deutschland",
    columns: [
      {
        title: "Produkt",
        items: [
          { label: "Funktionen", href: "#platform" },
          { label: "Preise", href: "#pricing" },
          { label: "Sicherheit", href: "#security" },
          { label: "Kurskatalog", href: "#platform" },
        ],
      },
      {
        title: "Unternehmen",
        items: [{ label: "Über uns" }, { label: "Kontakt" }, { label: "Karriere" }, { label: "Presse" }],
      },
      { title: "Rechtliches", items: [{ label: "Impressum" }, { label: "Datenschutz" }, { label: "AGB" }] },
    ],
    copyright: "© 2026 Schultask. Alle Rechte vorbehalten.",
    languageLabel: "Sprache",
  },
  backToTop: "Nach oben",
};

export const CONTENT: Record<Locale, Content> = { en, de };
