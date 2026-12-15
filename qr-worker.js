// Decodes QR frames off the main thread (used where the browser has no
// native BarcodeDetector, e.g. iPhone Safari).
importScripts("vendor/jsQR.js");

self.onmessage = (e) => {
  const { id, width, height, buffer } = e.data;
  let text = null;
  try {
    const data = new Uint8ClampedArray(buffer);
    const code = self.jsQR(data, width, height, {
      inversionAttempts: "dontInvert",
    });
    if (code && code.data) text = code.data;
  } catch (err) {
    text = null;
  }
  self.postMessage({ id, text });
};
