import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { UserConfession } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getStoredConfessions = (): UserConfession[] => {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem("confessions");
  return stored ? JSON.parse(stored) : [];
};

export const saveConfession = (confession: UserConfession) => {
  const confessions = getStoredConfessions();
  confessions.push(confession);
  localStorage.setItem("confessions", JSON.stringify(confessions));
};

export const deleteConfession = (confessionId: string) => {
  const confessions = getStoredConfessions();
  const updatedConfessions = confessions.filter((c) => c.id !== confessionId);
  localStorage.setItem("confessions", JSON.stringify(updatedConfessions));
};

export const updateConfession = (confessionId: string, updatedText: string) => {
  const confessions = getStoredConfessions();
  const updatedConfessions = confessions.map((c) =>
    c.id === confessionId ? { ...c, text: updatedText } : c
  );
  localStorage.setItem("confessions", JSON.stringify(updatedConfessions));
};
