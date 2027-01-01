// SPDX-License-Identifier: MIT
// Only the runtime contracts used by the motion playback integration tests.
declare module 'gltf-validator' {
  export interface ValidationReport {
    issues: { numErrors: number; numWarnings: number; messages: { severity: number; message: string }[] }
  }
  export function version(): string
  export function validateBytes(
    bytes: Uint8Array,
    options?: { maxIssues?: number; uri?: string },
  ): Promise<ValidationReport>
  const validator: { validateBytes: typeof validateBytes }
  export default validator
}
