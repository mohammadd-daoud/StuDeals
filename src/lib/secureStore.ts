import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * A persistent key/value store implementing the interface expected by
 * supabase-js's `auth.storage`.
 *
 * On native we use Expo SecureStore (hardware-backed / encrypted). SecureStore
 * caps individual values at ~2KB on Android, but a Supabase session (JWT +
 * refresh token + user metadata) can be larger, so values are transparently
 * split into chunks. On web (where SecureStore is unavailable) we fall back to
 * `localStorage`.
 */
export interface PersistentStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

const CHUNK_SIZE = 1800;
const META_SUFFIX = '.__chunks';

function chunkKey(key: string, index: number): string {
  return `${key}.${index}`;
}

const webStorage: PersistentStorage = {
  async getItem(key) {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  },
  async setItem(key, value) {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  },
  async removeItem(key) {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(key);
  },
};

const nativeStorage: PersistentStorage = {
  async getItem(key) {
    const meta = await SecureStore.getItemAsync(`${key}${META_SUFFIX}`);
    if (meta === null) {
      // Either a small single value or absent.
      return SecureStore.getItemAsync(key);
    }
    const count = Number.parseInt(meta, 10);
    if (!Number.isFinite(count) || count <= 0) return null;

    const parts: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const part = await SecureStore.getItemAsync(chunkKey(key, i));
      if (part === null) return null; // corrupted/partial write
      parts.push(part);
    }
    return parts.join('');
  },

  async setItem(key, value) {
    await this.removeItem(key);

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value);
      return;
    }

    const count = Math.ceil(value.length / CHUNK_SIZE);
    for (let i = 0; i < count; i += 1) {
      const slice = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      await SecureStore.setItemAsync(chunkKey(key, i), slice);
    }
    await SecureStore.setItemAsync(`${key}${META_SUFFIX}`, String(count));
  },

  async removeItem(key) {
    const meta = await SecureStore.getItemAsync(`${key}${META_SUFFIX}`);
    if (meta !== null) {
      const count = Number.parseInt(meta, 10);
      if (Number.isFinite(count)) {
        for (let i = 0; i < count; i += 1) {
          await SecureStore.deleteItemAsync(chunkKey(key, i));
        }
      }
      await SecureStore.deleteItemAsync(`${key}${META_SUFFIX}`);
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export const secureStorage: PersistentStorage = Platform.OS === 'web' ? webStorage : nativeStorage;
