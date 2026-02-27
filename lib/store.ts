"use client";

import { create } from "zustand";

type Notebook = {
  _id: string;
  title: string;
  description?: string;
};

type User = {
  _id?: string;
  id?: string;
  name: string;
  email: string;
};

type AppState = {
  user: User | null;
  notebooks: Notebook[];
  currentNotebookId: string | null;
  setUser: (user: User | null) => void;
  setNotebooks: (notebooks: Notebook[]) => void;
  setCurrentNotebookId: (id: string | null) => void;
};

export const useAppStore = create<AppState>((set) => ({
  user: null,
  notebooks: [],
  currentNotebookId: null,
  setUser: (user) => set({ user }),
  setNotebooks: (notebooks) => set({ notebooks }),
  setCurrentNotebookId: (currentNotebookId) => set({ currentNotebookId })
}));
