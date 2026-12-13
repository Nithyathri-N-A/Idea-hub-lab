import { supabase } from './supabaseClient';

const BUCKET_NAME = 'profile_pictures';
const MAX_DIMENSION = 320;
const JPEG_QUALITY = 0.78;

/**
 * Compress and resize an image file in the browser before uploading.
 * Keeps file sizes around 20-40 KB to maximize Supabase Storage free tier.
 */
export function compressProfileImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read the selected image.'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
          } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Image compression failed.'));
              return;
            }
            resolve(blob);
          },
          'image/jpeg',
          JPEG_QUALITY
        );
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Compress and upload a profile picture to Supabase Storage (`profile_pictures`)
 * and persist the public URL in `public.users.avatar_url`.
 */
export async function uploadProfilePicture(userId, file) {
  if (!userId) {
    throw new Error('User ID is required to upload a profile picture.');
  }

  const compressedBlob = await compressProfileImage(file);
  const filePath = `user-${userId}/avatar.jpg`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, compressedBlob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(
      uploadError.message ||
        'Upload failed. Please verify the profile_pictures bucket exists in Supabase Storage.'
    );
  }

  const { data: urlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;

  const { error: dbError } = await supabase
    .from('users')
    .update({ avatar_url: publicUrl })
    .eq('id', userId);

  if (dbError) {
    throw new Error(dbError.message || 'Failed to save profile picture URL.');
  }

  return publicUrl;
}

/**
 * Remove the user's profile picture from Supabase Storage and `public.users`.
 */
export async function removeProfilePicture(userId) {
  if (!userId) return;

  const filePath = `user-${userId}/avatar.jpg`;
  await supabase.storage.from(BUCKET_NAME).remove([filePath]);

  const { error: dbError } = await supabase
    .from('users')
    .update({ avatar_url: null })
    .eq('id', userId);

  if (dbError) {
    throw new Error(dbError.message || 'Failed to remove profile picture.');
  }
}
