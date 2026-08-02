/**
 * Creator-flow signup language helpers.
 * Marathi is only for creating a profile for someone else (not Self).
 * Copy is contextual / plain — not literal English translation.
 */

export const CREATOR_SIGNUP_LANG_KEY = 'creatorSignupLang';

export function normalizeCreatorSignupLang(lang) {
  return lang === 'mr' ? 'mr' : 'en';
}

/** Self signup is always English. Language / profile-for screens may preview Marathi. */
export function effectiveCreatorSignupLang({
  profileFor,
  lang,
  onProfileForScreen = false,
  onLangScreen = false,
}) {
  const normalized = normalizeCreatorSignupLang(lang);
  if (onLangScreen || onProfileForScreen) return normalized;
  if (!profileFor || profileFor === 'Self') return 'en';
  return normalized;
}

export function joinDisplayName(firstName, lastName, fallback = '') {
  const joined = [firstName, lastName].map((part) => String(part || '').trim()).filter(Boolean).join(' ');
  return joined || fallback;
}

export function namePossessiveEn(fullName) {
  const name = String(fullName || '').trim();
  if (!name) return '';
  return /s$/i.test(name) ? `${name}'` : `${name}'s`;
}

/** Marathi polite name reference: "संजय वाणी यांचे" */
export function nameGenitiveMr(fullName) {
  const name = String(fullName || '').trim();
  if (!name) return '';
  return `${name} यांचे`;
}

export function nameLocativeMr(fullName) {
  const name = String(fullName || '').trim();
  if (!name) return '';
  return `${name} यांचा`;
}

export const PROFILE_FOR_INTENT = {
  en: {
    selfTitle: 'I’m creating my own profile',
    selfDescription: 'You’ll manage your profile and chat with matches.',
    otherTitle: 'I’m creating a profile for my son, daughter, or someone I know',
    otherDescription: 'Parents often choose this. You’ll enter your login first, then their profile details — we’ll guide you at each step.',
  },
  mr: {
    selfTitle: 'मी माझे स्वतःचे प्रोफाइल तयार करत आहे',
    selfDescription: 'प्रोफाइल तुम्हीच पाहाल आणि मॅचशी चॅट कराल. (ही निवड इंग्रजीतच पुढे जाते.)',
    otherTitle: 'मी मुलगा / मुलगी किंवा ओळखीच्या व्यक्तीसाठी प्रोफाइल तयार करत आहे',
    otherDescription: 'पालक ही निवड करतात. आधी तुमचे लॉगिन, मग त्यांची माहिती — प्रत्येक पायरीवर सोपे मार्गदर्शन मिळेल.',
  },
};

export const PROFILE_FOR_RELATION = {
  en: {
    Son: {
      title: 'My son',
      description: 'You (parent) create the account first. Then you’ll enter his details for the profile. He gets a login invite later.',
    },
    Daughter: {
      title: 'My daughter',
      description: 'You (parent) create the account first. Then you’ll enter her details for the profile. She gets a login invite later.',
    },
    Brother: {
      title: 'My brother',
      description: 'You create the account first. Then you’ll enter his details. He gets a login invite later.',
    },
    Sister: {
      title: 'My sister',
      description: 'You create the account first. Then you’ll enter her details. She gets a login invite later.',
    },
    Other: {
      title: 'Someone else',
      description: 'You create the account first. Then you’ll enter their details for a shared profile.',
    },
  },
  mr: {
    Son: {
      title: 'माझा मुलगा',
      description: 'आधी तुम्ही (आई/वडील) खाते तयार करा. मग मुलाची माहिती भरा. नंतर त्याला लॉगिनसाठी आमंत्रण मिळेल.',
    },
    Daughter: {
      title: 'माझी मुलगी',
      description: 'आधी तुम्ही (आई/वडील) खाते तयार करा. मग मुलीची माहिती भरा. नंतर तिला लॉगिनसाठी आमंत्रण मिळेल.',
    },
    Brother: {
      title: 'माझा भाऊ',
      description: 'आधी तुमचे खाते. मग भावाची माहिती. नंतर त्याला लॉगिन आमंत्रण मिळेल.',
    },
    Sister: {
      title: 'माझी बहीण',
      description: 'आधी तुमचे खाते. मग बहिणीची माहिती. नंतर तिला लॉगिन आमंत्रण मिळेल.',
    },
    Other: {
      title: 'इतर कोणी',
      description: 'आधी तुमचे खाते. मग त्या व्यक्तीची माहिती — एक सामायिक प्रोफाइल.',
    },
  },
};

export const PROFILE_FOR_SCREEN = {
  en: {
    stepLabel: 'Account · getting started',
    titleEyebrow: 'Account',
    intentTitle: 'Who are you creating this profile for?',
    intentSubtitle: 'Yourself, or your son, daughter, or someone you know.',
    relationTitle: 'Who are you creating this profile for?',
    relationSubtitle: 'You will create the account with YOUR email and WhatsApp. Next we’ll ask for your son’s or daughter’s details for the matrimony profile. They get their own login later.',
    otherRelationLabel: 'Your relation to the candidate',
    otherRelationPlaceholder: 'e.g. Cousin, Neighbour, Friend',
    skipLabel: 'Have an account? Sign in',
    continueLabel: 'Continue',
    langEn: 'English',
    langMr: 'मराठी',
    langHint: 'Language for this signup',
  },
  mr: {
    stepLabel: 'खाते · सुरुवात',
    titleEyebrow: 'खाते',
    intentTitle: 'हे प्रोफाइल कोणासाठी आहे?',
    intentSubtitle: 'तुमच्यासाठी, की मुलगा / मुलगी / ओळखीच्या व्यक्तीसाठी.',
    relationTitle: 'तुम्ही कोणासाठी प्रोफाइल तयार करत आहात?',
    relationSubtitle: 'आधी तुमचा ईमेल आणि WhatsApp वापरून खाते तयार होईल. नंतर मुलगा/मुलगी यांची माहिती विचारू. त्यांना नंतर स्वतःचे लॉगिन मिळेल.',
    otherRelationLabel: 'त्या व्यक्तीशी तुमचे नाते',
    otherRelationPlaceholder: 'उदा. चुलत भाऊ, शेजारी, मित्र',
    skipLabel: 'आधीच खाते आहे? साइन इन',
    continueLabel: 'पुढे जा',
    langEn: 'English',
    langMr: 'मराठी',
    langHint: 'या नोंदणीसाठी भाषा',
  },
};

/** First signup screen — pick English or Marathi before profile-for. */
export const SIGNUP_LANG_SCREEN = {
  en: {
    stepLabel: 'Account · getting started',
    titleEyebrow: 'Account',
    title: 'Choose your app language',
    subtitle: 'Your app will be displayed in this language.',
    skipLabel: 'Have an account? Sign in',
    continueLabel: 'Continue',
    options: [
      { value: 'en', glyph: 'E', label: 'English' },
      { value: 'mr', glyph: 'म', label: 'मराठी' },
    ],
  },
  mr: {
    stepLabel: 'खाते · सुरुवात',
    titleEyebrow: 'खाते',
    title: 'Choose your app language',
    subtitle: 'अ‍ॅप या भाषेत दिसेल.',
    skipLabel: 'आधीच खाते आहे? साइन इन',
    continueLabel: 'पुढे जा',
    options: [
      { value: 'en', glyph: 'E', label: 'English' },
      { value: 'mr', glyph: 'म', label: 'मराठी' },
    ],
  },
};

export const RELATION_QUICK = {
  en: {
    label: 'I am the',
    Father: 'Father',
    Mother: 'Mother',
    Brother: 'Brother',
    Sister: 'Sister',
  },
  mr: {
    label: 'मी आहे',
    Father: 'वडील',
    Mother: 'आई',
    Brother: 'भाऊ',
    Sister: 'बहीण',
  },
};

export const COMMON_UI = {
  en: {
    continue: 'Continue',
    you: 'You',
    profile: 'Profile',
    firstName: 'First name',
    lastName: 'Last name',
    yourFirstName: 'Your first name',
    yourLastName: 'Your last name',
    email: 'Email address',
    whatsapp: 'WhatsApp number',
    password: 'Password',
    confirmPassword: 'Confirm password',
    passwordPlaceholder: 'Create a strong password',
    confirmPlaceholder: 'Re-enter password',
    yourEmail: 'Your email address',
    yourWhatsapp: 'Your WhatsApp number',
    englishInputNote: 'Enter names and details in English — not in Marathi.',
  },
  mr: {
    continue: 'पुढे जा',
    you: 'तुम्ही',
    profile: 'प्रोफाइल',
    firstName: 'नाव',
    lastName: 'आडनाव',
    yourFirstName: 'तुमचे नाव',
    yourLastName: 'तुमचे आडनाव',
    email: 'ईमेल',
    whatsapp: 'WhatsApp क्रमांक',
    password: 'पासवर्ड',
    confirmPassword: 'पासवर्ड पुन्हा लिहा',
    passwordPlaceholder: 'मजबूत पासवर्ड तयार करा',
    confirmPlaceholder: 'पासवर्ड पुन्हा टाका',
    yourEmail: 'तुमचा ईमेल',
    yourWhatsapp: 'तुमचा WhatsApp क्रमांक',
    englishInputNote: 'नाव आणि माहिती इंग्रजीतच लिहा — मराठीत लिहू नका.',
  },
};

/** Plain relation noun used in sentences (your son / मुलगा). */
export function childPlain(profileFor, profileForOther, lang = 'en') {
  if (lang === 'mr') {
    if (profileFor === 'Son') return 'मुलगा';
    if (profileFor === 'Daughter') return 'मुलगी';
    if (profileFor === 'Brother') return 'भाऊ';
    if (profileFor === 'Sister') return 'बहीण';
    const other = String(profileForOther || '').trim();
    return other || 'उमेदवार';
  }
  if (profileFor === 'Self') return 'you';
  if (profileFor === 'Other') return (profileForOther || 'the candidate').trim();
  return `your ${String(profileFor || '').toLowerCase()}`;
}

export function childWhose(profileFor, profileForOther, lang = 'en') {
  if (lang === 'mr') {
    if (profileFor === 'Son') return 'मुलाचे';
    if (profileFor === 'Daughter') return 'मुलीचे';
    if (profileFor === 'Brother') return 'भावाचे';
    if (profileFor === 'Sister') return 'बहिणीचे';
    const other = String(profileForOther || '').trim();
    return other ? `${other} यांचे` : 'उमेदवाराचे';
  }
  const who = childPlain(profileFor, profileForOther, 'en');
  if (who === 'you') return 'your';
  return who.endsWith('s') ? `${who}'` : `${who}'s`;
}

export function yourNameLabel(creatorRelation, lang = 'en') {
  const relation = String(creatorRelation || '').trim();
  if (lang === 'mr') {
    if (relation === 'Father') return 'तुमचे नाव (वडील)';
    if (relation === 'Mother') return 'तुमचे नाव (आई)';
    if (relation === 'Brother') return 'तुमचे नाव (भाऊ)';
    if (relation === 'Sister') return 'तुमचे नाव (बहीण)';
    if (relation === 'Guardian') return 'तुमचे नाव (गार्डियन)';
    if (relation) return `तुमचे नाव (${relation})`;
    return 'तुमचे नाव';
  }
  if (relation === 'Father') return 'Your name (father)';
  if (relation === 'Mother') return 'Your name (mother)';
  if (relation === 'Brother') return 'Your name (brother)';
  if (relation === 'Sister') return 'Your name (sister)';
  if (relation === 'Guardian') return 'Your name (guardian)';
  if (relation && relation !== 'Other' && relation !== 'Friend') {
    return `Your name (${relation.toLowerCase()})`;
  }
  return 'Your name';
}

export function theirNameLabel(profileFor, profileForOther, lang = 'en') {
  if (lang === 'mr') {
    if (profileFor === 'Son') return 'मुलाचे नाव';
    if (profileFor === 'Daughter') return 'मुलीचे नाव';
    if (profileFor === 'Brother') return 'भावाचे नाव';
    if (profileFor === 'Sister') return 'बहिणीचे नाव';
    const other = String(profileForOther || '').trim();
    return other ? `${other} यांचे नाव` : 'उमेदवाराचे नाव';
  }
  if (profileFor === 'Son') return "Son's name";
  if (profileFor === 'Daughter') return "Daughter's name";
  if (profileFor === 'Brother') return "Brother's name";
  if (profileFor === 'Sister') return "Sister's name";
  const other = String(profileForOther || '').trim();
  return other ? `${other}'s name` : "Candidate's name";
}

/** Contextual field validation messages for creator Marathi signup. */
export function creatorFieldErrorsMr(profileFor, profileForOther) {
  const whose = childWhose(profileFor, profileForOther, 'mr');
  const who = childPlain(profileFor, profileForOther, 'mr');
  return {
    relation: 'तुम्ही कोण आहात ते निवडा (वडील / आई / …).',
    yourFirst: 'तुमचे नाव लिहा.',
    yourLast: 'तुमचे आडनाव लिहा.',
    theirFirst: `${whose} नाव लिहा.`,
    theirLast: `${whose} आडनाव लिहा.`,
    yourEmail: 'तुमचा ईमेल लिहा.',
    yourEmailInvalid: 'योग्य ईमेल लिहा.',
    yourWhatsapp: 'तुमचा WhatsApp क्रमांक लिहा.',
    yourWhatsappInvalid: 'योग्य WhatsApp क्रमांक लिहा.',
    theirEmail: `${whose} ईमेल लिहा.`,
    theirEmailInvalid: `${who} साठी योग्य ईमेल लिहा.`,
    theirWhatsapp: `${whose} WhatsApp क्रमांक लिहा.`,
    theirWhatsappInvalid: `${who} साठी योग्य WhatsApp क्रमांक लिहा.`,
    emailSame: `तुमचा आणि ${whose} ईमेल वेगळा असावा.`,
    whatsappSame: `तुमचा आणि ${whose} WhatsApp वेगळा असावा.`,
    emailOtp: 'ईमेलवर आलेला कोड टाका.',
    whatsappOtp: 'WhatsApp वर आलेला कोड टाका.',
    theirEmailOtp: `${whose} ईमेलवर आलेला कोड टाका.`,
    theirWhatsappOtp: `${whose} WhatsApp वर आलेला कोड टाका.`,
    verifyBeforePassword: 'पासवर्ड ठेवण्यापूर्वी ईमेल आणि WhatsApp कोड तपासा.',
    password: 'पासवर्ड लिहा.',
    passwordWeak: 'पासवर्डमध्ये किमान ६ अक्षरे, १ अंक आणि १ खास चिन्ह असावे.',
    confirmPassword: 'पासवर्ड पुन्हा लिहा.',
    passwordMismatch: 'दोन्ही पासवर्ड जुळत नाहीत.',
    gender: `${whose} लिंग निवडा.`,
    dob: `${whose} जन्मदिनांक लिहा.`,
    dobMin: (minAge) => `किमान वय ${minAge} वर्षे असावे.`,
    height: `${whose} उंची निवडा.`,
    maritalStatus: `${whose} वैवाहिक स्थिती निवडा.`,
    education: `${whose} किमान एक शिक्षण पात्रता जोडा.`,
    employment: `${whose} रोजगार प्रकार निवडा.`,
    currentCity: `${who} सध्या कुठे राहतात ते शहर निवडा.`,
  };
}
