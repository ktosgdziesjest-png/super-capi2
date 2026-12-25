import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export type BluetoothRole = 'host' | 'guest';
export type BluetoothControl = 'left' | 'right' | 'down' | 'jump' | 'action';

export interface BluetoothPeer {
  name: string;
  address: string;
}

interface BluetoothConnectionEvent {
  connected: boolean;
  role?: BluetoothRole;
  peerName?: string;
}

interface BluetoothMessageEvent {
  data: string;
}

interface BluetoothCoopPlugin {
  requestHostPermissions(): Promise<void>;
  requestScanPermissions(): Promise<void>;
  requestConnectPermissions(): Promise<void>;
  isAvailable(): Promise<{ supported: boolean; enabled: boolean }>;
  startHosting(): Promise<void>;
  startDiscovery(): Promise<{ devices: BluetoothPeer[] }>;
  stopDiscovery(): Promise<void>;
  connect(options: { address: string }): Promise<void>;
  send(options: { data: string }): Promise<void>;
  disconnect(): Promise<void>;
  addListener(eventName: 'connection', listener: (event: BluetoothConnectionEvent) => void): Promise<PluginListenerHandle>;
  addListener(eventName: 'message', listener: (event: BluetoothMessageEvent) => void): Promise<PluginListenerHandle>;
  addListener(eventName: 'deviceFound', listener: (device: BluetoothPeer) => void): Promise<PluginListenerHandle>;
  addListener(eventName: 'discovery', listener: (event: { scanning: boolean }) => void): Promise<PluginListenerHandle>;
  addListener(eventName: 'connectionError', listener: (event: { message: string }) => void): Promise<PluginListenerHandle>;
}

export const BluetoothCoop = registerPlugin<BluetoothCoopPlugin>('BluetoothCoop');

export function isAndroidApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

