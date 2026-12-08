/**
 * Small polyfills for the pdf.js legacy build on older Safari (iOS 16.4+).
 * The legacy build already ships core-js for Map.getOrInsertComputed,
 * Promise.try, Iterator helpers, Uint8Array base64/hex and Math.sumPrecise,
 * but it still calls these directly. Loaded on the main thread and in the
 * pdf.js worker before pdf.js itself.
 */

type Resolvers<T> = { promise: Promise<T>; resolve: (v: T | PromiseLike<T>) => void; reject: (e?: unknown) => void };

const P = Promise as unknown as { withResolvers?: <T>() => Resolvers<T> };
if (typeof P.withResolvers !== "function") {
  // Safari < 17.4
  P.withResolvers = function withResolvers<T>(): Resolvers<T> {
    let resolve!: Resolvers<T>["resolve"];
    let reject!: Resolvers<T>["reject"];
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

const AB = ArrayBuffer.prototype as unknown as { transferToFixedLength?: (len?: number) => ArrayBuffer };
if (typeof AB.transferToFixedLength !== "function") {
  // Safari < 17.4. A copy is fine here: pdf.js never touches the old buffer again.
  AB.transferToFixedLength = function (this: ArrayBuffer, len = this.byteLength) {
    const out = new ArrayBuffer(len);
    new Uint8Array(out).set(new Uint8Array(this, 0, Math.min(len, this.byteLength)));
    return out;
  };
}

// Safari < 18: Response/Blob .bytes()
for (const C of [typeof Response !== "undefined" ? Response : null, typeof Blob !== "undefined" ? Blob : null]) {
  const proto = C?.prototype as { bytes?: () => Promise<Uint8Array>; arrayBuffer: () => Promise<ArrayBuffer> } | undefined;
  if (proto && typeof proto.bytes !== "function") {
    proto.bytes = function (this: { arrayBuffer: () => Promise<ArrayBuffer> }) {
      return this.arrayBuffer().then((b) => new Uint8Array(b));
    };
  }
}

export {};
