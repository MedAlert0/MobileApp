// Starts the dev server and opens a QR code that opens the web version in the phone's browser (no Expo Go needed).
// The QR is shown as an image, not in the terminal: phones misread the terminal block-character version.
// shortcut: uses Expo CLI's internal IP helper and its `toqr` dependency so it matches what `expo start` uses; if an SDK upgrade moves them, add `toqr` to devDependencies.
const { spawn, exec } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { toQR } = require('toqr');
const { getIpAddressAsync } = require('@expo/cli/build/src/utils/ip');

// Not 8081: Expo Go on Android grabs http links on Expo's default port, so phones with Expo Go open those instead of the browser.
const PORT = 8090;

function qrSvg(text) {
    const m = toQR(text); // 1 = dark module
    const n = Math.sqrt(m.length) | 0;
    const q = 4; // quiet zone scanners need
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y * n + x] === 1) d += `M${x + q} ${y + q}h1v1h-1z`;
    const s = n + 2 * q;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="600" height="600" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}"/></svg>`;
}

(async () => {
    const url = `http://${process.env.REACT_NATIVE_PACKAGER_HOSTNAME || (await getIpAddressAsync())}:${PORT}`;
    const file = path.join(os.tmpdir(), 'medalert-demo-qr.svg');
    fs.writeFileSync(file, qrSvg(url));
    const opener = process.platform === 'win32' ? 'start ""' : process.platform === 'darwin' ? 'open' : 'xdg-open';
    exec(`${opener} "${file}"`);

    console.log(`QR code opened in your browser (${file})`);
    console.log(`It points to ${url} - phone must be on the same Wi-Fi as this PC.\n`);

    // EXPO_NO_QR_CODE hides Expo's own (Expo Go) QR so nobody scans the wrong one.
    spawn(`npx expo start --port ${PORT}`, {
        stdio: 'inherit',
        shell: true,
        env: { ...process.env, EXPO_NO_QR_CODE: '1' },
    }).on('exit', (code) => process.exit(code ?? 0));
})();
