// Sends Wi-Fi details to a pill box in setup mode over Bluetooth.
// Contract with the firmware (Dispenser main.cpp, "Wi-Fi setup over Bluetooth"): write
// {"ssid","pass"} to WIFI_CHAR, then watch STATUS_CHAR: connecting -> ok | failed.
import { PermissionsAndroid, Platform } from 'react-native';
import { BleManager, Device } from 'react-native-ble-plx';

const SERVICE = '4d454400-0001-4c1e-9e5a-6d6564616c72';
const WIFI_CHAR = '4d454400-0002-4c1e-9e5a-6d6564616c72';
const STATUS_CHAR = '4d454400-0003-4c1e-9e5a-6d6564616c72';
const SCAN_MS = 10000;
const STATUS_MS = 25000; // box tries for 15 s, plus margin

// What is happening right now, so the screen can say it
export type WifiStep = 'searching' | 'connecting' | 'sending' | 'boxConnecting';

// Made on first use, not when this file loads: in the browser there is no Bluetooth
// module, and creating it at load time crashed every page of the web version.
let manager: BleManager | null = null;
const ble = () => (manager ??= new BleManager());

// ble-plx moves values as base64. TextEncoder keeps non-ASCII network names intact.
const toBase64 = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));

async function askPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true; // iOS asks by itself on first use
  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
  ]);
  return Object.values(result).every((r) => r === PermissionsAndroid.RESULTS.GRANTED);
}

function findBox(): Promise<Device> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ble().stopDeviceScan(); reject(new Error('No pill box in setup mode found.')); }, SCAN_MS);
    ble().startDeviceScan([SERVICE], null, (error, device) => {
      if (error) { clearTimeout(timer); ble().stopDeviceScan(); reject(error); return; }
      if (device) { clearTimeout(timer); ble().stopDeviceScan(); resolve(device); }
    });
  });
}

// Resolves with "ok" or "failed", the box's last word on this attempt.
function sendWifi(device: Device, ssid: string, pass: string, onStatus: (s: string) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { sub.remove(); reject(new Error('The pill box did not answer.')); }, STATUS_MS);
    const sub = device.monitorCharacteristicForService(SERVICE, STATUS_CHAR, (error, c) => {
      if (error) { clearTimeout(timer); sub.remove(); reject(error); return; }
      const status = c?.value ? atob(c.value) : '';
      onStatus(status);
      if (status === 'ok' || status === 'failed') { clearTimeout(timer); sub.remove(); resolve(status); }
    });
    device
      .writeCharacteristicWithResponseForService(SERVICE, WIFI_CHAR, toBase64(JSON.stringify({ ssid, pass })))
      .catch((e) => { clearTimeout(timer); sub.remove(); reject(e); });
  });
}

// The whole flow: find the box, connect, send the details, wait for its answer.
// true = the box is on the new Wi-Fi (it restarts by itself), false = it couldn't connect.
// Throws when something else went wrong (no permission, no box found, Bluetooth dropped).
export async function sendWifiToBox(ssid: string, pass: string, onStep: (step: WifiStep) => void): Promise<boolean> {
  if (Platform.OS === 'web') throw new Error('Wi-Fi setup needs the MedAlert app on your phone, it does not work in the browser.');
  if (!(await askPermissions())) throw new Error('Bluetooth permission is needed to reach the pill box.');

  let device: Device | null = null;
  try {
    onStep('searching');
    device = await findBox();
    onStep('connecting');
    // Bigger MTU so the JSON fits one write (Android; iOS negotiates by itself).
    device = await device.connect({ requestMTU: 185 });
    await device.discoverAllServicesAndCharacteristics();
    onStep('sending');
    const result = await sendWifi(device, ssid, pass, (s) => { if (s === 'connecting') onStep('boxConnecting'); });
    return result === 'ok';
  } finally {
    // The box restarts after "ok", so this may already be closed.
    await device?.cancelConnection().catch(() => {});
  }
}

// Leaving the screen mid-search: stop looking for the box
export function stopSearching() {
  manager?.stopDeviceScan(); // nothing to stop if Bluetooth was never used
}
