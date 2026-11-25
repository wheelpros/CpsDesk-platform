import { createContext, useContext } from "react";
import type { Builder } from "./use-builder";

export const BuilderContext = createContext<Builder | null>(null);

export function useBuilderContext(): Builder {
  const builder = useContext(BuilderContext);
  if (!builder) throw new Error("useBuilderContext outside BuilderContext");
  return builder;
}
