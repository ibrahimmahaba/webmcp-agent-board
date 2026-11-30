import type { WebMCPOptions, WebMCPToolResponse } from 'use-webmcp-tool';
import { z } from 'zod';
import { addExecution } from '../store/uiStore';
import { ApplicationError, errorMessage } from '../utils/errors';

export type ToolOptions = WebMCPOptions<unknown, WebMCPToolResponse>;
export type Navigate = (path: string) => void;
export interface Success {
  success: true;
  message: string;
  data: unknown;
}

export function success(message: string, data: unknown): Success {
  return { success: true, message, data };
}

interface Definition<Args> {
  name: string;
  description: string;
  inputSchema: object;
  input: z.ZodType<Args>;
  annotations: WebMCP.ToolAnnotations;
  run: (input: Args) => Success;
}

// Keep runtime validation and the execution log at the browser boundary.
export function defineTool<Args>({ input, run, ...metadata }: Definition<Args>): ToolOptions {
  return {
    ...metadata,
    execute(args, options) {
      const timestamp = new Date().toISOString();
      const start = performance.now();
      let result: ReturnType<typeof success> | { success: false; message: string; code: string };
      try {
        options?.signal?.throwIfAborted();
        result = run(input.parse(args === undefined ? {} : args));
      } catch (error) {
        result = {
          success: false,
          message: errorMessage(error),
          code:
            error instanceof ApplicationError
              ? error.code
              : error instanceof z.ZodError
                ? 'INVALID_INPUT'
                : options?.signal?.aborted
                  ? 'ABORTED'
                  : 'INTERNAL_ERROR',
        };
      }
      const text = JSON.stringify(result);
      addExecution({
        timestamp,
        toolName: metadata.name,
        input: args ?? {},
        durationMs: performance.now() - start,
        result,
      });
      return { content: [{ type: 'text', text }], ...(result.success ? {} : { isError: true }) };
    },
  };
}
