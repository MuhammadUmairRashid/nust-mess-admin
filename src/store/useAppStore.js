import { create } from 'zustand'
import { getAppSettings } from '../lib/db'

const defaultSettings = {
  cutoff_hour: 22,
  cutoff_minute: 0,
  is_ramadan_mode: false,
}

export const useAppStore = create((set, get) => ({
  settings: defaultSettings,
  settingsId: null,
  loading: true,
  error: null,

  fetchSettings: async () => {
    set({ loading: true, error: null })
    try {
      const row = await getAppSettings()
      if (row) {
        set({
          settings: {
            cutoff_hour: row.cutoff_hour ?? defaultSettings.cutoff_hour,
            cutoff_minute: row.cutoff_minute ?? defaultSettings.cutoff_minute,
            is_ramadan_mode: Boolean(row.is_ramadan_mode),
          },
          settingsId: row.id,
          loading: false,
        })
      } else {
        set({ settings: defaultSettings, settingsId: null, loading: false })
      }
    } catch (e) {
      set({ error: e.message, loading: false })
    }
  },

  setRamadanMode: (v) =>
    set({
      settings: { ...get().settings, is_ramadan_mode: v },
    }),
}))
