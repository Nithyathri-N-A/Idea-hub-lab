export const INITIAL_FORM_DATA = {
  fullName: '',
  email: '',
  phone: '',
  department: '',
  expertise: '',
  qualification: '',
  experience: '',
  designation: '',
  organization: '',
  linkedinUrl: '',
  githubUrl: '',
  portfolioUrl: '',
};

export const DEPARTMENT_OPTIONS = [
  'Computer Science & Engineering',
  'Information Technology',
  'Artificial Intelligence & Data Science',
  'Electronics & Communication Engineering',
  'Electrical & Electronics Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Biotechnology & Life Sciences',
  'Design & Architecture',
  'Management & Entrepreneurship',
  'Industry / External Expert',
  'Other',
];

export const EXPERTISE_OPTIONS = [
  'Artificial Intelligence & Machine Learning',
  'Web & Mobile App Development',
  'Cloud Computing & DevOps',
  'Cybersecurity & Networking',
  'Data Science & Analytics',
  'IoT & Embedded Systems',
  'Robotics & Automation',
  'UI/UX & Product Design',
  'Hardware & Rapid Prototyping',
  'Entrepreneurship & Startup Strategy',
  'FinTech & Blockchain',
  'Sustainability & CleanTech',
  'Other',
];

export const QUALIFICATION_OPTIONS = [
  'Ph.D. / Doctorate',
  'M.Tech / M.E.',
  'M.S. / M.Sc.',
  'MBA / PGDM',
  'B.Tech / B.E.',
  'B.Sc. / B.C.A.',
  'Diploma / Professional Certification',
  'Other',
];

export const EXPERIENCE_OPTIONS = [
  '0 - 2 years',
  '3 - 5 years',
  '6 - 10 years',
  '11 - 15 years',
  '15+ years',
];

const REQUIRED_TEXT_LABELS = {
  fullName: 'Full Name',
  designation: 'Designation',
  organization: 'Organization',
};

const REQUIRED_SELECT_LABELS = {
  department: 'Department',
  expertise: 'Field of Expertise',
  qualification: 'Qualification',
  experience: 'Years of Experience',
};

const URL_FIELD_LABELS = {
  linkedinUrl: 'LinkedIn Profile URL',
  githubUrl: 'GitHub Profile URL',
  portfolioUrl: 'Portfolio URL',
};

/**
 * Validates standard email syntax.
 */
export function isValidEmail(value) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(value.trim());
}

/**
 * Validates phone numbers with 10 to 15 digits and optional leading '+' or formatting symbols.
 */
export function isValidPhone(value) {
  const trimmed = value.trim();
  if (!/^\+?[\d\s\-().]+$/.test(trimmed)) {
    return false;
  }
  // Ensure '+' appears only at the start if present
  if (trimmed.indexOf('+', 1) !== -1) {
    return false;
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Validates optional HTTP/HTTPS URLs with a valid domain.
 */
export function isValidHttpUrl(value) {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const hostnameParts = parsed.hostname.split('.');
    if (hostnameParts.length < 2) {
      return false;
    }
    const tld = hostnameParts[hostnameParts.length - 1];
    return /^[a-zA-Z0-9-]{2,}$/.test(tld) && hostnameParts.every(Boolean);
  } catch {
    return false;
  }
}

/**
 * Validates a single mentor registration field and returns an error string or empty string.
 */
export function validateField(name, value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';

  if (REQUIRED_TEXT_LABELS[name]) {
    if (!trimmed) {
      return `${REQUIRED_TEXT_LABELS[name]} is required.`;
    }
    if (trimmed.length < 2) {
      return `${REQUIRED_TEXT_LABELS[name]} must be at least 2 characters.`;
    }
    return '';
  }

  if (REQUIRED_SELECT_LABELS[name]) {
    if (!trimmed) {
      return `Please select a ${REQUIRED_SELECT_LABELS[name].toLowerCase()}.`;
    }
    return '';
  }

  if (name === 'email') {
    if (!trimmed) {
      return 'Email is required.';
    }
    if (!isValidEmail(trimmed)) {
      return 'Please enter a valid email address (e.g., name@example.com).';
    }
    return '';
  }

  if (name === 'phone') {
    if (!trimmed) {
      return 'Phone Number is required.';
    }
    if (!isValidPhone(trimmed)) {
      return 'Please enter a valid phone number (10–15 digits).';
    }
    return '';
  }

  if (URL_FIELD_LABELS[name]) {
    if (!trimmed) {
      return '';
    }
    if (!isValidHttpUrl(trimmed)) {
      return `Please enter a valid ${URL_FIELD_LABELS[name]} starting with http:// or https://.`;
    }
    return '';
  }

  return '';
}

/**
 * Validates all fields in the mentor registration form.
 */
export function validateForm(formData) {
  const errors = {};
  for (const field of Object.keys(INITIAL_FORM_DATA)) {
    const error = validateField(field, formData[field]);
    if (error) {
      errors[field] = error;
    }
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
