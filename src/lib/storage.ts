import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import crypto from 'crypto';

const UPLOAD_DIR = path.join(process.cwd(), 'storage', 'uploads');

// Ensure upload directory exists
if (!fsSync.existsSync(UPLOAD_DIR)) {
  fsSync.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export interface StorageProvider {
  save(buffer: Buffer, ext: string): Promise<string>;
  get(storageKey: string): Promise<Buffer | null>;
  delete(storageKey: string): Promise<boolean>;
}

export class LocalStorageProvider implements StorageProvider {
  async save(buffer: Buffer, ext: string): Promise<string> {
    const randomName = `${crypto.randomUUID()}${ext}`;
    const filePath = path.join(UPLOAD_DIR, randomName);
    await fs.writeFile(filePath, buffer);
    return randomName;
  }

  async get(storageKey: string): Promise<Buffer | null> {
    try {
      const cleanKey = path.basename(storageKey);
      const filePath = path.join(UPLOAD_DIR, cleanKey);
      return await fs.readFile(filePath);
    } catch {
      return null;
    }
  }

  async delete(storageKey: string): Promise<boolean> {
    try {
      const cleanKey = path.basename(storageKey);
      const filePath = path.join(UPLOAD_DIR, cleanKey);
      if (fsSync.existsSync(filePath)) {
        await fs.unlink(filePath);
      }
      return true;
    } catch {
      return false;
    }
  }
}

export const storage = new LocalStorageProvider();
