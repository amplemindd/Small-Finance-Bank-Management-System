"use client";

import { createContext, useContext } from "react";

export const HRSearchContext = createContext("");

export function useHRSearch() {
  return useContext(HRSearchContext);
}
