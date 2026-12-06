import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Language = 'en' | 'ro';

const translations = {
  en: {
    // Sidebar & General
    edition: 'Pro Desktop Edition',
    navFleet: 'My Vehicles',
    navAnalytics: 'Analytics & Stats',
    navSettings: 'Settings',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    offlineGuestMode: 'Offline Guest Mode',
    exitGuestMode: 'Exit Guest Mode',
    logOut: 'Log Out',
    yourCars: 'Your cars',
    analyticsTitle: 'Analytics & AI Diagnostics',
    save: 'Save',
    cancel: 'Cancel',
    add: 'Add',
    clear: 'Clear',
    send: 'Send',

    // Sign In
    signInSubtitle: 'Sign in to pick up where you left off.',
    emailPlaceholder: 'Email',
    passwordPlaceholder: 'Password',
    forgotPassword: 'Forgot Password?',
    signIn: 'Sign in',
    signingIn: 'Signing in...',
    continueWithGoogle: 'Continue with Google',
    continueWithoutAccount: 'Continue without account',
    noAccount: "Don't have an account?",
    signUp: 'Sign up',

    // Settings
    settingsTitle: 'Settings',
    sessionLabel: 'Session',
    signedInAs: 'Signed in as',
    offlineGuest: 'Offline Guest',
    offlineModeBadge: 'Offline Mode',
    firebaseSyncedBadge: 'Firebase Synced',
    appearanceSection: 'Appearance',
    darkModeDesc: 'Switch between light and dark theme',
    measurementUnits: 'Measurement Units',
    metricDesc: 'Metric (km, km/h, L/100km)',
    imperialDesc: 'Imperial (mi, mph, mpg)',
    metricLabel: 'Metric',
    imperialLabel: 'Imperial',
    regionalSection: 'Regional',
    languageLabel: 'Language',
    notificationsSection: 'Notifications',
    inspectionAlerts: 'Inspection Alerts',
    insuranceAlerts: 'Insurance Alerts',
    vignetteAlerts: 'Vignette Alerts',
    geminiSection: 'Gemini AI & Remote Config',
    statusLabel: 'Status',
    syncBtn: 'Sync',
    geminiPlaceholder: 'Optional local Gemini API key override...',
    applicationSection: 'Application',
    appLabel: 'App',
    firebaseProjectLabel: 'Firebase Project',

    // Car Fleet & Car Details
    searchCars: 'Search cars...',
    addCar: 'Add car',
    editCar: 'Edit Car',
    noCarsYet: 'No cars yet',
    noMatchingCars: 'No matching cars',
    tapAddCar: 'Tap Add car to get started.',
    trySearch: 'Try searching by make, model, plate, or fuel type.',
    loadingCars: 'Loading cars from Firestore...',
    guestFleetMsg: 'Running in Offline Guest Mode. Sign in with your Firebase account to sync your cars from the cloud.',
    syncing: 'Syncing...',
    technicalSheet: 'Technical Sheet',
    mileageHistory: 'Mileage History',
    inspection: 'Inspection',
    insurance: 'Insurance',
    vignette: 'Vignette',
    fuelConsumption: 'Fuel Consumption',
    serviceHistory: 'Service History',
    tireManagement: 'Tire Management',
    virtualMechanic: 'Virtual Mechanic',
    noTechSpecs: 'No technical specifications filled in yet.',
    noMileage: 'No mileage records yet.',
    noInspections: 'No inspection records yet.',
    noInsurances: 'No insurance policies yet.',
    noVignettes: 'No vignettes yet.',
    noFuelLogs: 'No fuel logs yet.',
    noServiceHistory: 'No service history yet.',
    noTireSets: 'No tire sets yet.',
    validUntil: 'Valid until',
    expired: 'Expired',
    active: 'Active',
    fullTank: 'Full tank',
    duration: 'Duration',

    // Mileage Chart
    latestMileage: 'Latest Mileage',
    trackedDistance: 'Tracked Distance',
    records: 'Records',

    // Add Subpage Entry
    addNewEntry: 'Add New Entry',
    dateLabel: 'Date',
    mileageKmLabel: 'Mileage (km)',
    durationLabel: 'Duration',
    unitLabel: 'Unit',
    providerLabel: 'Provider',
    countryLabel: 'Country',
    litersLabel: 'Liters',
    categoryLabel: 'Category',
    descriptionLabel: 'Description',
    seasonLabel: 'Season',
    brandLabel: 'Brand',
    currentlyMounted: 'Currently mounted',
    mileageRollbackError: 'Mileage cannot be lower than previous record',
    mileageFutureError: 'Mileage cannot be higher than a newer record',

    // Virtual Mechanic
    askMechanicPrompt: 'Ask your Virtual Mechanic anything about',
    askAboutPlaceholder: 'Ask about',
    quickPrompt1: 'What service is due next?',
    quickPrompt2: 'Recommended oil & filters?',
    quickPrompt3: 'Common issues for this engine?',

    // Import Photo / PDF
    importPhoto: 'Import Photo',
    importPdf: 'Import PDF',
    decodingDocument: 'Decoding document with Gemini AI...',
    decodedSuccess: 'Document decoded! Review the filled fields below and click Save.',
  },
  ro: {
    // Sidebar & General
    edition: 'Ediție Desktop Pro',
    navFleet: 'Vehiculele mele',
    navAnalytics: 'Analiză & Statistici',
    navSettings: 'Setări',
    lightMode: 'Mod Luminos',
    darkMode: 'Mod Întunecat',
    offlineGuestMode: 'Mod Vizitator Offline',
    exitGuestMode: 'Ieși din Mod Vizitator',
    logOut: 'Deconectare',
    yourCars: 'Mașinile tale',
    analyticsTitle: 'Analiză & Diagnosticare AI',
    save: 'Salvează',
    cancel: 'Anulează',
    add: 'Adaugă',
    clear: 'Șterge',
    send: 'Trimite',

    // Sign In
    signInSubtitle: 'Conectează-te pentru a continua de unde ai rămas.',
    emailPlaceholder: 'Email',
    passwordPlaceholder: 'Parolă',
    forgotPassword: 'Ai uitat parola?',
    signIn: 'Autentificare',
    signingIn: 'Se autentifică...',
    continueWithGoogle: 'Continuă cu Google',
    continueWithoutAccount: 'Continuă fără cont',
    noAccount: 'Nu ai un cont?',
    signUp: 'Înregistrează-te',

    // Settings
    settingsTitle: 'Setări',
    sessionLabel: 'Sesiune',
    signedInAs: 'Conectat ca',
    offlineGuest: 'Vizitator Offline',
    offlineModeBadge: 'Mod Offline',
    firebaseSyncedBadge: 'Sincronizat Firebase',
    appearanceSection: 'Aspect',
    darkModeDesc: 'Comută între tema luminoasă și cea întunecată',
    measurementUnits: 'Unități de măsură',
    metricDesc: 'Metric (km, km/h, L/100km)',
    imperialDesc: 'Imperial (mi, mph, mpg)',
    metricLabel: 'Metric',
    imperialLabel: 'Imperial',
    regionalSection: 'Regional',
    languageLabel: 'Limbă',
    notificationsSection: 'Notificări',
    inspectionAlerts: 'Alerte ITP',
    insuranceAlerts: 'Alerte Asigurare',
    vignetteAlerts: 'Alerte Rovinietă',
    geminiSection: 'Gemini AI & Remote Config',
    statusLabel: 'Stare',
    syncBtn: 'Sincronizează',
    geminiPlaceholder: 'Cheie locală Gemini API (opțional)...',
    applicationSection: 'Aplicație',
    appLabel: 'Aplicație',
    firebaseProjectLabel: 'Proiect Firebase',

    // Car Fleet & Car Details
    searchCars: 'Caută mașini...',
    addCar: 'Adaugă mașină',
    editCar: 'Editează mașina',
    noCarsYet: 'Nicio mașină încă',
    noMatchingCars: 'Nicio mașină găsită',
    tapAddCar: 'Apasă Adaugă mașină pentru a începe.',
    trySearch: 'Încearcă să cauți după marcă, model, număr sau combustibil.',
    loadingCars: 'Se încarcă mașinile din Firestore...',
    guestFleetMsg: 'Rulezi în Modul Vizitator Offline. Conectează-te cu contul tău Firebase pentru a sincroniza mașinile.',
    syncing: 'Se sincronizează...',
    technicalSheet: 'Fișă Tehnică',
    mileageHistory: 'Istoric Kilometraj',
    inspection: 'ITP / Inspecție',
    insurance: 'Asigurare',
    vignette: 'Rovinietă',
    fuelConsumption: 'Consum Combustibil',
    serviceHistory: 'Istoric Service',
    tireManagement: 'Anvelope',
    virtualMechanic: 'Mecanic Virtual',
    noTechSpecs: 'Nicio specificație tehnică completată încă.',
    noMileage: 'Nicio înregistrare de kilometraj încă.',
    noInspections: 'Nicio inspecție ITP încă.',
    noInsurances: 'Nicio poliță de asigurare încă.',
    noVignettes: 'Nicio rovinietă încă.',
    noFuelLogs: 'Nicio alimentare încă.',
    noServiceHistory: 'Nicio lucrare de service încă.',
    noTireSets: 'Niciun set de anvelope încă.',
    validUntil: 'Valabil până la',
    expired: 'Expirat',
    active: 'Activ',
    fullTank: 'Plin',
    duration: 'Durată',

    // Mileage Chart
    latestMileage: 'Ultimul Kilometraj',
    trackedDistance: 'Distanță Urmărită',
    records: 'Înregistrări',

    // Add Subpage Entry
    addNewEntry: 'Adaugă Înregistrare',
    dateLabel: 'Dată',
    mileageKmLabel: 'Kilometraj (km)',
    durationLabel: 'Durată',
    unitLabel: 'Unitate',
    providerLabel: 'Asigurător',
    countryLabel: 'Țară',
    litersLabel: 'Litri',
    categoryLabel: 'Categorie',
    descriptionLabel: 'Descriere',
    seasonLabel: 'Sezon',
    brandLabel: 'Marcă',
    currentlyMounted: 'Montate în prezent',
    mileageRollbackError: 'Kilometrajul nu poate fi mai mic decât o înregistrare anterioară',
    mileageFutureError: 'Kilometrajul nu poate fi mai mare decât o înregistrare mai nouă',

    // Virtual Mechanic
    askMechanicPrompt: 'Întreabă Mecanicul Virtual orice despre',
    askAboutPlaceholder: 'Întreabă despre',
    quickPrompt1: 'Ce revizie urmează?',
    quickPrompt2: 'Ulei și filtre recomandate?',
    quickPrompt3: 'Probleme comune la acest motor?',

    // Import Photo / PDF
    importPhoto: 'Importă Poză',
    importPdf: 'Importă PDF',
    decodingDocument: 'Se decodifică documentul cu Gemini AI...',
    decodedSuccess: 'Document decodificat! Verifică câmpurile completate și apasă Salvează.',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem('app_language');
    if (saved === 'en' || saved === 'ro') {
      return saved;
    }
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    window.localStorage.setItem('app_language', language);
  }, [language]);

  const t = (key: TranslationKey): string => translations[language][key];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
