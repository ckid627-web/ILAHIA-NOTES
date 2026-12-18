import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { env, useSupabaseStorage } from '../config/env.js';

/**
 * PDF Storage Adapter
 * ---------------------------------------------------------
 * - Production / Supabase mode: stores PDFs in a PRIVATE Supabase Storage bucket.
 *   Access is always verified by the Express backend before streaming bytes.
 * - Local fallback mode: stores PDFs in STORAGE_DIR (excluded from Git) when
 *   SUPABASE_URL is not configured yet.
 */

const supabase = useSupabaseStorage
  ? createClient(env.supabase.url, env.supabase.serviceRoleKey, {
      auth: { persistSession: false },
    })
  : null;

function validateStorageKey(storageKey) {
  const safeName = path.basename(String(storageKey || ''));
  if (!safeName || safeName !== storageKey || !/^[a-f0-9-]+\.pdf$/i.test(safeName)) {
    throw new Error('Invalid storage key.');
  }
  return safeName;
}

function resolveLocalPath(storageKey) {
  const safeName = validateStorageKey(storageKey);
  const fullPath = path.resolve(env.storage.dir, safeName);
  const rootWithSep = env.storage.dir.endsWith(path.sep)
    ? env.storage.dir
    : env.storage.dir + path.sep;

  if (!fullPath.startsWith(rootWithSep)) {
    throw new Error('Path traversal attempt blocked.');
  }
  return fullPath;
}

export async function ensureStorageDir() {
  if (!useSupabaseStorage) {
    await fsp.mkdir(env.storage.dir, { recursive: true });
  }
}

export async function savePdfBuffer(buffer) {
  const storageKey = `${crypto.randomUUID()}.pdf`;

  if (useSupabaseStorage) {
    const { error } = await supabase.storage
      .from(env.supabase.bucket)
      .upload(storageKey, buffer, {
        contentType: 'application/pdf',
        upsert: false,
      });
    if (error) {
      throw new Error(`Storage upload failed: ${error.message}`);
    }
    return storageKey;
  }

  await ensureStorageDir();
  const targetPath = resolveLocalPath(storageKey);
  await fsp.writeFile(targetPath, buffer, { mode: 0o600 });
  return storageKey;
}

export async function deletePdf(storageKey) {
  const safeKey = validateStorageKey(storageKey);

  if (useSupabaseStorage) {
    const { error } = await supabase.storage.from(env.supabase.bucket).remove([safeKey]);
    if (error) {
      console.error('[STORAGE DELETE WARNING]', error.message);
    }
    return;
  }

  try {
    const targetPath = resolveLocalPath(safeKey);
    await fsp.unlink(targetPath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

export async function openPdfBufferOrStream(storageKey) {
  const safeKey = validateStorageKey(storageKey);

  if (useSupabaseStorage) {
    const { data, error } = await supabase.storage.from(env.supabase.bucket).download(safeKey);
    if (error || !data) {
      const notFound = new Error('Stored PDF file is currently unavailable.');
      notFound.code = 'ENOENT';
      throw notFound;
    }
    return { type: 'buffer', data: Buffer.from(await data.arrayBuffer()) };
  }

  const targetPath = resolveLocalPath(safeKey);
  await fsp.access(targetPath, fs.constants.R_OK);
  return { type: 'stream', data: fs.createReadStream(targetPath) };
}
