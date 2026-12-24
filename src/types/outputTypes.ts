import { ExtractFunctionCallsResult } from "./ExtractFunctionCallsResult";

export type MatchClientPattern = {
  client: string;
  pattern: ExtractFunctionCallsResult[];
  detectPattern: ExtractFunctionCallsResult[][];
}

export type PatternCount = {
  pattern: ExtractFunctionCallsResult[][];
  count: number;
}

export interface JsonRow {
  failureclient: string;
  detectPatterns: string[][];
}

export type DetectionOutput = {
  patterns: PatternCount[];
  totalClients: number;
  detectedClients: string[];
}
