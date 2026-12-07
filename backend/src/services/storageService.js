import crypto from 'node:crypto';
import path from 'node:path';
import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/apiResponse.js';

const EXTENSION_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

export async function uploadImageToBucket({ bucket, folder = 'uploads', file }) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new AppError(503, 'SUPABASE_NOT_CONFIGURED', 'Supabase storage is not configured');
  }

  const ext = EXTENSION_BY_MIME[file.mimetype] || path.extname(file.originalname) || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const storagePath = folder ? `${folder}/${safeName}` : safeName;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadError) {
    throw new AppError(500, 'STORAGE_UPLOAD_FAILED', uploadError.message);
  }

  const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(storagePath);

  return {
    storagePath,
    publicUrl: publicData?.publicUrl || '',
  };
}

export async function removeFromBucket(bucket, storagePath) {
  if (!storagePath) return;
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  await supabase.storage.from(bucket).remove([storagePath]);
}

export async function getSignedUrl(bucket, storagePath, expiresInSeconds = 3600) {
  const supabase = getSupabaseAdmin();
  if (!supabase || !storagePath) return null;
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error) return null;
  return data?.signedUrl || null;
}
