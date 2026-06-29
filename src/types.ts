export type ConnectionType = 'Wi-Fi 2.4GHz' | 'Wi-Fi 5GHz' | 'Ethernet';

export type DeviceType = 'laptop' | 'smartphone' | 'tv' | 'console' | 'desktop' | 'smart_home' | 'router';

export interface Device {
  id: string;
  name: string;
  ip: string;
  mac: string;
  type: DeviceType;
  connectionType: ConnectionType;
  dataUsage: number; // in GB
  status: 'active' | 'blocked' | 'offline';
  downloadSpeed: number; // Mbps
  uploadSpeed: number; // Mbps
  ipHistory: string[];
  macType: 'hardware' | 'randomized';
}

export interface DnsLog {
  id: string;
  deviceId: string;
  deviceName: string;
  domain: string;
  timestamp: string;
  status: 'allowed' | 'blocked';
  category: string;
}
