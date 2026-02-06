import { create } from "zustand";

interface UIStore {
  selectedElementId: string | null;
  previewHtml: string | null;
  showJsonEditor: boolean;
  sidePanel: "properties" | "json";

  selectElement: (id: string | null) => void;
  setPreviewHtml: (html: string | null) => void;
  toggleJsonEditor: () => void;
  setSidePanel: (panel: "properties" | "json") => void;
}

export const useUIStore = create<UIStore>((set) => ({
  selectedElementId: null,
  previewHtml: null,
  showJsonEditor: false,
  sidePanel: "properties",

  selectElement: (id) => set({ selectedElementId: id }),
  setPreviewHtml: (html) => set({ previewHtml: html }),
  toggleJsonEditor: () => set((s) => ({ showJsonEditor: !s.showJsonEditor })),
  setSidePanel: (panel) => set({ sidePanel: panel }),
}));
