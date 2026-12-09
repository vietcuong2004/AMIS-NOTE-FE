import { useEffect, useState } from 'react';
import { memoryStorage } from '@/services/storage/memoryStorage';

export type CompanySaveMode = 'manual' | 'auto';

export interface SaveSettings {
  companySaveMode: CompanySaveMode;
}

export const SAVE_SETTINGS_STORAGE_KEY = 'amis_note_save_settings';

export const DEFAULT_SAVE_SETTINGS: SaveSettings = {
  companySaveMode: 'manual',
};

const listeners = new Set<() => void>();

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

const normalizeSaveSettings = (raw: unknown): SaveSettings => {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SAVE_SETTINGS };
  const record = raw as Partial<SaveSettings>;
  return {
    companySaveMode: record.companySaveMode === 'auto' ? 'auto' : 'manual',
  };
};

export const getSaveSettings = (): SaveSettings => {
  try {
    const raw = memoryStorage.getItem(SAVE_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE_SETTINGS };
    return normalizeSaveSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SAVE_SETTINGS };
  }
};

export const updateSaveSettings = (patch: Partial<SaveSettings>): SaveSettings => {
  const next = normalizeSaveSettings({ ...getSaveSettings(), ...patch });
  memoryStorage.setItem(SAVE_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  notifyListeners();
  return next;
};

export const resetSaveSettings = (): SaveSettings => {
  const next = { ...DEFAULT_SAVE_SETTINGS };
  memoryStorage.setItem(SAVE_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  notifyListeners();
  return next;
};

export const subscribeSaveSettings = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSaveSettings = (): SaveSettings => {
  const [settings, setSettings] = useState<SaveSettings>(() => getSaveSettings());

  useEffect(() => {
    setSettings(getSaveSettings());
    return subscribeSaveSettings(() => {
      setSettings(getSaveSettings());
    });
  }, []);

  return settings;
};
