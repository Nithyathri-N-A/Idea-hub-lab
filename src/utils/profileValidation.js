
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/**
 * Checks whether an optional URL is empty or a valid HTTP/HTTPS URL.
 */
export function isValidOptionalUrl(value) {
  const trimmed = String(value ?? '').trim();

  if (!trimmed) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);

    const validProtocol =
      parsed.protocol === 'http:' || parsed.protocol === 'https:';

    const validHost =
      parsed.hostname.includes('.') || parsed.hostname === 'localhost';

    return validProtocol && validHost;
  } catch {
    return false;
  }
}

/**
 * Checks whether a URL is safe to display as a clickable link.
 */
export function isClickableUrl(value) {
  return Boolean(
    value && value.trim() && isValidOptionalUrl(value)
  );
}

/**
 * Validates required student profile fields and social URLs.
 * Student ID is optional because it is not currently stored in Supabase.
 */
export function validateStudentProfile(formData) {
  const errors = {};

  const requiredFields = [
    ['fullName', 'Student name is required.'],
    ['city', 'City is required.'],
    ['college', 'College is required.'],
    ['branch', 'Branch is required.'],
    ['yearOfStudy', 'Year of Study is required.'],
    ['usn', 'USN is required.'],
  ];

  for (const [key, message] of requiredFields) {
    if (!String(formData[key] ?? '').trim()) {
      errors[key] = message;
    }
  }

  const linkFields = [
    [
      'linkedin',
      'Enter a valid LinkedIn URL starting with https:// or http://',
    ],
    [
      'github',
      'Enter a valid GitHub URL starting with https:// or http://',
    ],
    [
      'portfolio',
      'Enter a valid Portfolio URL starting with https:// or http://',
    ],
  ];

  for (const [key, message] of linkFields) {
    const urlValue = formData.links?.[key] ?? '';

    if (!isValidOptionalUrl(urlValue)) {
      errors[`links.${key}`] = message;
    }
  }

  return errors;
}

/**
 * Validates and reads a selected image file for preview.
 */
export function readImageFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }

    if (!file.type.startsWith('image/')) {
      reject(
        new Error('Please select a valid image file (PNG, JPG, WebP, or GIF).')
      );
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      reject(new Error('Image must be 2 MB or smaller.'));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));

    reader.onerror = () =>
      reject(new Error('Unable to read the selected image.'));

    reader.readAsDataURL(file);
  });
}
