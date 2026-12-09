// Just the node:test / node:assert members deck.test.ts uses, so tests type-check without @types/node.
declare module 'node:test' {
  export default function test(name: string, fn: () => void | Promise<void>): void;
  export default function test(name: string, options: { skip?: boolean }, fn: () => void | Promise<void>): void;
}

declare module 'node:assert/strict' {
  interface Assert {
    (value: unknown, message?: string): void;
    ok(value: unknown, message?: string): void;
    equal(actual: unknown, expected: unknown, message?: string): void;
    deepEqual(actual: unknown, expected: unknown, message?: string): void;
    match(value: string, pattern: RegExp, message?: string): void;
  }
  const assert: Assert;
  export default assert;
}
