import { create } from "zustand";
import type { LayoutJSON, ReportElement, Position, Report } from "../api/client.js";
import { reports as reportsApi } from "../api/client.js";

interface ReportStore {
  report: Report | null;
  layout: LayoutJSON;
  isDirty: boolean;

  // Load
  loadReport: (id: string) => Promise<void>;
  newReport: () => void;

  // Element operations
  addElement: (element: ReportElement) => void;
  updateElement: (id: string, changes: Partial<ReportElement>) => void;
  removeElement: (id: string) => void;
  moveElement: (id: string, position: Pick<Position, "x" | "y">) => void;
  resizeElement: (id: string, size: Pick<Position, "w" | "h">) => void;

  // Layout operations
  setLayout: (layout: LayoutJSON) => void;
  updatePageSettings: (page: Partial<LayoutJSON["page"]>) => void;
  updateGridSettings: (grid: Partial<LayoutJSON["grid"]>) => void;

  // Persistence
  save: (name: string, description?: string) => Promise<void>;
}

const defaultLayout: LayoutJSON = {
  page: { size: "A4", orientation: "landscape", margin: 10 },
  grid: { columns: 24, rowHeight: 30 },
  elements: [],
};

export const useReportStore = create<ReportStore>((set, get) => ({
  report: null,
  layout: { ...defaultLayout },
  isDirty: false,

  loadReport: async (id: string) => {
    const report = await reportsApi.get(id);
    set({ report, layout: report.layout, isDirty: false });
  },

  newReport: () => {
    set({ report: null, layout: { ...defaultLayout, elements: [] }, isDirty: false });
  },

  addElement: (element) => {
    set((state) => ({
      layout: { ...state.layout, elements: [...state.layout.elements, element] },
      isDirty: true,
    }));
  },

  updateElement: (id, changes) => {
    set((state) => ({
      layout: {
        ...state.layout,
        elements: state.layout.elements.map((el) =>
          el.id === id ? { ...el, ...changes } as ReportElement : el
        ),
      },
      isDirty: true,
    }));
  },

  removeElement: (id) => {
    set((state) => ({
      layout: {
        ...state.layout,
        elements: state.layout.elements.filter((el) => el.id !== id),
      },
      isDirty: true,
    }));
  },

  moveElement: (id, position) => {
    set((state) => ({
      layout: {
        ...state.layout,
        elements: state.layout.elements.map((el) =>
          el.id === id ? { ...el, position: { ...el.position, ...position } } : el
        ),
      },
      isDirty: true,
    }));
  },

  resizeElement: (id, size) => {
    set((state) => ({
      layout: {
        ...state.layout,
        elements: state.layout.elements.map((el) =>
          el.id === id ? { ...el, position: { ...el.position, ...size } } : el
        ),
      },
      isDirty: true,
    }));
  },

  setLayout: (layout) => {
    set({ layout, isDirty: true });
  },

  updatePageSettings: (page) => {
    set((state) => ({
      layout: { ...state.layout, page: { ...state.layout.page, ...page } },
      isDirty: true,
    }));
  },

  updateGridSettings: (grid) => {
    set((state) => ({
      layout: { ...state.layout, grid: { ...state.layout.grid, ...grid } },
      isDirty: true,
    }));
  },

  save: async (name, description) => {
    const { report, layout } = get();
    if (report) {
      const updated = await reportsApi.update(report.id, { layout });
      set({ report: { ...report, ...updated }, isDirty: false });
    } else {
      const created = await reportsApi.create({
        name,
        description,
        layout,
        parameters: {},
      });
      const full = await reportsApi.get(created.id);
      set({ report: full, isDirty: false });
    }
  },
}));
