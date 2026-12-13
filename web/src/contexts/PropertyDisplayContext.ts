import { createContext } from "react";

/** Copy from the static catalog, never substituted into the Property object. */
export const PropertyDisplayContext = createContext<{
  name: string;
  label?: string;
  help?: string;
  sourceHelp?: string | null;
} | null>(null);
