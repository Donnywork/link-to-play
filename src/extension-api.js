// Firefox and Chromium expose the promise-based extension APIs under these names.
export const extensionApi = globalThis.browser ?? globalThis.chrome;
