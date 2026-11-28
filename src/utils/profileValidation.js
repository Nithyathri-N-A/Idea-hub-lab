const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/**
 * Checks whether a URL string is empty (allowed for optional links) or a valid http/https URL.
 */
export function isValidOptionalUrl(value) {
  const trimmed = value.trim();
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
 * Checks whether a non-empty URL string is safe and valid to render as a clickable link.
 */
export function isClickableUrl(value) {
  return Boolean(value && value.trim() && isValidOptionalUrl(value));
}

/**
 * Validates all required fields and professional URL formats for the Edit Profile form.
 * Returns an object mapping field keys to error messages (empty if valid).
 */
export function validateStudentProfile(formData) {
  const errors = {};

  const requiredFields = [
    ['fullName', 'Student name is required.'],
    ['studentId', 'Student ID is required.'],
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
    ['linkedin', 'Enter a valid LinkedIn URL starting with https:// or http://'],
    ['github', 'Enter a valid GitHub URL starting with https:// or http://'],
    ['portfolio', 'Enter a valid Portfolio URL starting with https:// or http://'],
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
 * Validates and reads a selected image file into a base64 Data URL for preview/state storage.
 */
export function readImageFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }

    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or GIF).'));
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      reject(new Error('Image must be 2 MB or smaller.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read the selected image.'));
    reader.readAsDataURL(file);
  });
}
