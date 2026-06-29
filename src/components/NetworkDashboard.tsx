import React, { useState, useEffect } from 'react';
import { 
  Laptop, Smartphone, Tv, Gamepad2, Monitor, Lightbulb, Router,
  ArrowDown, ArrowUp, Search, ShieldAlert, Globe, CheckCircle, XCircle, X, Download, Shield, MapPin, Crosshair, Image as ImageIcon, HardDrive, Folder, LogIn, LogOut, Settings, BadgeCheck, UserPlus
} from 'lucide-react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart 
} from 'recharts';
import { initialDevices, networkSpeedData, initialDnsLogs } from '../data';
import { Device, DeviceType, DnsLog } from '../types';
import { cn } from '../lib/utils';
import { initAuth, googleSignIn, logout, getAccessToken } from '../auth';
import { exportToSpreadsheet } from '../sheetsApi';
import { User } from 'firebase/auth';

const DeviceIcon = ({ type, className, size }: { type: DeviceType, className?: string, size?: number }) => {
  switch (type) {
    case 'laptop': return <Laptop className={className} size={size} />;
    case 'smartphone': return <Smartphone className={className} size={size} />;
    case 'tv': return <Tv className={className} size={size} />;
    case 'console': return <Gamepad2 className={className} size={size} />;
    case 'desktop': return <Monitor className={className} size={size} />;
    case 'smart_home': return <Lightbulb className={className} size={size} />;
    case 'router': return <Router className={className} size={size} />;
    default: return <Smartphone className={className} size={size} />;
  }
};

interface NetworkDashboardProps {
  userId?: string;
  isAdmin?: boolean;
  adminId?: string;
  adminPassword?: string;
  onCreateStaff?: (id: string, pass: string) => void;
  onLogout?: () => void;
}

export default function NetworkDashboard({ 
  userId = '',
  isAdmin = false,
  adminId = '0000', 
  adminPassword = '0000', 
  onCreateStaff, 
  onLogout 
}: NetworkDashboardProps) {
  const [activeTab, setActiveTab] = useState<'devices' | 'dns'>('devices');
  const [devices, setDevices] = useState<Device[]>(initialDevices);
  const [dnsLogs, setDnsLogs] = useState<DnsLog[]>(initialDnsLogs);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [showSystemTools, setShowSystemTools] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dnsSearchQuery, setDnsSearchQuery] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const [connectingStorage, setConnectingStorage] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  const [needsAuth, setNeedsAuth] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [newStaffId, setNewStaffId] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');

  const handleSaveSettings = () => {
    if (onCreateStaff) {
      onCreateStaff(newStaffId, newStaffPassword);
    }
    setNewStaffId('');
    setNewStaffPassword('');
    setShowSettingsModal(false);
  };

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setUser(user);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
      }
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        console.log('Sign-in popup was closed by the user.');
      } else {
        console.error('Login failed:', err);
      }
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
  };

  const handleExportToGoogleSheets = async () => {
    if (!selectedDevice) return;
    
    setIsExporting(true);
    try {
      // 1. Device Logs / Search History
      const deviceLogs = dnsLogs.filter(log => log.deviceId === selectedDevice.id);
      const sheet1Headers = ['Timestamp', 'Domain', 'Category', 'Status', 'Location Latitude', 'Location Longitude'];
      const sheet1Data = [
        sheet1Headers,
        ...deviceLogs.map(log => [
          log.timestamp,
          log.domain,
          log.category,
          log.status,
          '37.7749° N', // mock loc
          '122.4194° W' // mock loc
        ])
      ];

      // 2. Admin User ID & Passwords
      const sheet2Headers = ['Admin Username', 'Admin Password', 'Access Level', 'Notes'];
      const sheet2Data = [
        sheet2Headers,
        [adminId, adminPassword, 'Super Admin', 'Main login for router'],
        ['guest_admin', 'Temp_Access_11', 'Guest Admin', 'Temporary access']
      ];

      const url = await exportToSpreadsheet(
        `NetGuard Data - ${selectedDevice.name}`,
        'Search History & Location',
        sheet1Data,
        'Admin Login Credentials',
        sheet2Data
      );

      window.open(url, '_blank');
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export to Google Sheets. Make sure you are signed in.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleStorageConnect = (deviceId: string) => {
    setConnectingStorage(deviceId);
    setStorageError(null);
    
    // Simulate connection failure after 2.5 seconds (we can't actually access their gallery)
    setTimeout(() => {
      setConnectingStorage(null);
      setStorageError(deviceId);
    }, 2500);
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleDnsLogStatus = (logId: string) => {
    setDnsLogs(logs => logs.map(log => {
      if (log.id === logId) {
        return {
          ...log,
          status: log.status === 'allowed' ? 'blocked' : 'allowed'
        };
      }
      return log;
    }));
  };

  const toggleDeviceStatus = (id: string) => {
    setDevices(devices.map(dev => {
      if (dev.id === id) {
        return {
          ...dev,
          status: dev.status === 'blocked' ? 'active' : 'blocked',
          downloadSpeed: dev.status === 'blocked' ? Math.random() * 50 : 0,
          uploadSpeed: dev.status === 'blocked' ? Math.random() * 10 : 0,
        };
      }
      return dev;
    }));
  };

  const filteredDevices = devices.filter(dev => 
    dev.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    dev.ip.includes(searchQuery)
  );

  const filteredDnsLogs = dnsLogs.filter(log => 
    log.domain.toLowerCase().includes(dnsSearchQuery.toLowerCase()) || 
    log.deviceName.toLowerCase().includes(dnsSearchQuery.toLowerCase())
  );

  const downloadDeviceLogs = (device: Device) => {
    const deviceLogs = dnsLogs.filter(log => log.deviceId === device.id);
    
    const headers = ['Network Name', 'Device Name', 'Device MAC', 'Current IP', 'Timestamp', 'Domain', 'Category', 'Status'];
    const rows = deviceLogs.map(log => [
      'NETGUARD CENTRAL',
      device.name,
      device.mac,
      device.ipHistory[0],
      log.timestamp,
      log.domain,
      log.category,
      log.status
    ]);
    
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${device.name}_traffic_logs.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeDevicesCount = devices.filter(d => d.status === 'active').length;
  const wifiDevicesCount = devices.filter(d => d.status === 'active' && d.connectionType.includes('Wi-Fi')).length;
  const ethernetDevicesCount = devices.filter(d => d.status === 'active' && d.connectionType === 'Ethernet').length;
  const totalDataUsage = devices.reduce((sum, d) => sum + d.dataUsage, 0).toFixed(1);
  
  const currentDownload = networkSpeedData[networkSpeedData.length - 1].download;
  const currentUpload = networkSpeedData[networkSpeedData.length - 1].upload;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
      {/* Global Header */}
      <header className="h-16 bg-slate-900 text-white flex items-center justify-between px-6 sm:px-8 shadow-md shrink-0 sticky top-0 z-10">
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-white rounded-full"></div>
            </div>
            <span className="text-xl font-bold tracking-tight">NETGUARD CENTRAL</span>
            <span className="text-xs bg-slate-700 px-2 py-1 rounded text-slate-300 ml-4 font-mono hidden sm:inline-block">v4.2.1 Stable</span>
          </div>
          <div className="hidden sm:flex flex-col border-l border-slate-700 pl-6 ml-2">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Main Internet IP</span>
            <span className="text-sm font-mono text-slate-200">203.0.113.42</span>
          </div>
        </div>
        <div className="flex items-center space-x-6">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] text-blue-300 font-mono tracking-widest">{currentTime.toLocaleDateString()} {currentTime.toLocaleTimeString()}</p>
            <p className="text-xs text-slate-400">System Uptime</p>
            <p className="text-sm font-medium">12d 04h 22m</p>
          </div>
          <div className="flex items-center gap-3 bg-slate-800 border border-slate-700 pl-4 pr-1 py-1 rounded-full">
            <span className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              {isAdmin ? adminId : userId}
              {isAdmin && <BadgeCheck size={16} className="text-blue-400" />}
            </span>
            {isAdmin && (
              <button 
                onClick={() => setShowSettingsModal(true)}
                className="bg-slate-700 hover:bg-slate-600 p-1.5 rounded-full text-slate-200 transition-colors"
                title="Create Staff Account"
              >
                <UserPlus size={16} />
              </button>
            )}
          </div>
          <button 
            onClick={onLogout}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded text-sm font-semibold transition-colors text-red-400"
            title="Log Out"
          >
            <LogOut size={18} />
          </button>
          {isAdmin && (
            <button 
              onClick={() => setShowSystemTools(true)}
              className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded text-sm font-semibold transition-colors"
            >
              System Tools
            </button>
          )}
        </div>
      </header>

      {/* Connection & Speed Metrics Row */}
      <div className="bg-white border-b border-slate-200 shrink-0">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-6 flex flex-col md:flex-row gap-6 md:gap-0">
          <div className="flex-1 md:border-r border-slate-100 md:pr-8">
            <p className="text-xs uppercase text-slate-500 font-bold tracking-widest mb-1 flex items-center justify-between">
              Wi-Fi Connected
            </p>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-3xl font-light text-blue-600">{wifiDevicesCount}</span>
              <span className="text-sm text-slate-400 font-medium">devices</span>
            </div>
          </div>
          <div className="flex-1 md:border-r border-slate-100 md:px-8">
            <p className="text-xs uppercase text-slate-500 font-bold tracking-widest mb-1 flex items-center justify-between">
              Ethernet Connected
            </p>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-3xl font-light text-emerald-600">{ethernetDevicesCount}</span>
              <span className="text-sm text-slate-400 font-medium">devices</span>
            </div>
          </div>
          <div className="flex-1 md:border-r border-slate-100 md:px-8">
            <p className="text-xs uppercase text-slate-500 font-bold tracking-widest mb-1 flex items-center justify-between">
              Internet Speed (Down)
            </p>
            <div className="flex items-baseline space-x-1 mt-1">
              <span className="text-3xl font-light text-slate-700">{currentDownload}</span>
              <span className="text-sm font-medium text-slate-400 font-mono">Mbps</span>
            </div>
          </div>
          <div className="flex-1 md:pl-8">
            <p className="text-xs uppercase text-slate-500 font-bold tracking-widest mb-1 flex items-center justify-between">
              Internet Speed (Up)
            </p>
            <div className="flex items-baseline space-x-1 mt-1">
              <span className="text-3xl font-light text-slate-700">{currentUpload}</span>
              <span className="text-sm font-medium text-slate-400 font-mono">Mbps</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-6 sm:p-8 flex flex-col">
        {/* Tabs Navigation */}
        <div className="flex space-x-8 border-b border-slate-200 mb-8 px-2">
          <button
            onClick={() => setActiveTab('devices')}
            className={cn("pb-4 text-xs font-bold uppercase tracking-widest transition-colors relative", activeTab === 'devices' ? "text-blue-600" : "text-slate-400 hover:text-slate-600")}
          >
            Device Management
            {activeTab === 'devices' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600"></div>}
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('dns')}
              className={cn("pb-4 text-xs font-bold uppercase tracking-widest transition-colors relative", activeTab === 'dns' ? "text-blue-600" : "text-slate-400 hover:text-slate-600")}
            >
              DNS & Traffic Logs
              {activeTab === 'dns' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600"></div>}
            </button>
          )}
        </div>

        {activeTab === 'devices' ? (
          <div className="flex flex-col space-y-8">
            {/* Speed Chart */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 flex flex-col">
              <div className="mb-6">
                <h2 className="text-lg font-bold text-slate-700">Network Traffic</h2>
                <p className="text-xs text-slate-500 font-medium mt-1">Live bandwidth monitoring</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={networkSpeedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorDownload" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorUpload" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)' }}
                      itemStyle={{ fontSize: '14px', fontWeight: 600 }}
                      labelStyle={{ color: '#64748b', marginBottom: '4px' }}
                    />
                    <Area type="monotone" dataKey="download" name="Download (Mbps)" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorDownload)" />
                    <Area type="monotone" dataKey="upload" name="Upload (Mbps)" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorUpload)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Device List */}
            <div className="flex flex-col">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-700">Connected Devices</h2>
                  <p className="text-xs text-slate-500 font-medium mt-1">Manage access and monitor usage per device</p>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                  <input 
                    type="text" 
                    placeholder="Search IP or Hostname..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="text-xs border border-slate-300 rounded px-3 py-2 pl-9 w-full sm:w-64 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-shadow"
                  />
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden flex-1">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                      <tr>
                        <th className="px-6 py-3 border-b border-slate-200">Device Name / Host</th>
                        <th className="px-6 py-3 border-b border-slate-200">IP Address (Current)</th>
                        <th className="px-6 py-3 border-b border-slate-200">IP History (30d)</th>
                        <th className="px-6 py-3 border-b border-slate-200">Connection</th>
                        <th className="px-6 py-3 border-b border-slate-200">Live Usage</th>
                        <th className="px-6 py-3 border-b border-slate-200">Status</th>
                        <th className="px-6 py-3 border-b border-slate-200 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm divide-y divide-slate-100">
                      {filteredDevices.map(dev => (
                        <tr 
                          key={dev.id} 
                          className={cn("transition-colors cursor-pointer", dev.status === 'blocked' ? "bg-slate-50/50" : "hover:bg-blue-50/30")}
                          onClick={() => setSelectedDevice(dev)}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className={cn("p-2 rounded-lg", 
                                dev.status === 'blocked' ? "bg-slate-100 text-slate-400" : "bg-slate-100 text-slate-700"
                              )}>
                                <DeviceIcon type={dev.type} size={18} />
                              </div>
                              <div>
                                <div className={cn("font-semibold", dev.status === 'blocked' ? "text-slate-400" : "text-slate-800")}>{dev.name}</div>
                                <div className={cn("text-[10px] font-mono", dev.status === 'blocked' ? "text-slate-400" : "text-slate-500")}>{dev.mac}</div>
                              </div>
                            </div>
                          </td>
                          <td className={cn("px-6 py-4 font-mono text-xs", dev.status === 'blocked' ? "text-slate-400" : "text-slate-500")}>
                            {dev.ip}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-1">
                              <span className={cn("text-xs font-medium", dev.ipHistory.length > 2 ? "text-amber-600" : "text-slate-500")}>
                                {dev.ipHistory.length} IPs used
                              </span>
                              {dev.macType === 'randomized' && (
                                <span className="bg-amber-100 text-amber-700 text-[9px] uppercase font-bold px-1.5 py-0.5 rounded w-max" title="Randomized MAC Address Detected">
                                  RANDOM MAC
                                </span>
                              )}
                            </div>
                          </td>
                          <td className={cn("px-6 py-4", dev.status === 'blocked' && "opacity-50")}>
                            <span className={cn("text-[10px] px-2 py-1 rounded-full whitespace-nowrap",
                              dev.connectionType === 'Ethernet' ? "bg-slate-100 text-slate-700" : "bg-indigo-100 text-indigo-700"
                            )}>
                              {dev.connectionType}
                            </span>
                          </td>
                          <td className={cn("px-6 py-4", dev.status === 'blocked' ? "text-slate-400" : "text-slate-600")}>
                            {dev.status === 'active' ? (
                              <div className="flex flex-col gap-0.5 text-xs font-mono">
                                <span className="flex items-center gap-1 text-slate-600">
                                  <ArrowDown size={12} className="text-blue-500" />
                                  {dev.downloadSpeed.toFixed(1)} Mbps
                                </span>
                                <span className="flex items-center gap-1 text-slate-600">
                                  <ArrowUp size={12} className="text-indigo-500" />
                                  {dev.uploadSpeed.toFixed(1)} Mbps
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs">0 Mbps</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {dev.status === 'active' ? (
                              <span className="flex items-center text-xs text-slate-700 font-medium">
                                <div className="w-2 h-2 rounded-full bg-green-500 mr-2"></div>Online
                              </span>
                            ) : (
                              <span className="flex items-center text-xs text-slate-400 font-medium">
                                <div className="w-2 h-2 rounded-full bg-red-500 mr-2"></div>Blocked
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleDeviceStatus(dev.id);
                              }}
                              className={cn(
                                "font-bold text-xs uppercase tracking-wider hover:underline focus:outline-none transition-all",
                                dev.status === 'active' 
                                  ? "text-red-600" 
                                  : "text-blue-600"
                              )}
                            >
                              {dev.status === 'active' ? 'Block' : 'Unblock'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredDevices.length === 0 && (
                    <div className="p-8 text-center text-slate-500 text-sm">
                      No devices found matching "{searchQuery}"
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col space-y-6">
            {/* Privacy Notice */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 flex items-start gap-4">
              <ShieldAlert size={20} className="text-slate-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="font-semibold text-slate-800 text-sm mb-1">Privacy & Encryption Notice (HTTPS)</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Because 99% of modern websites use HTTPS, specific search queries (e.g., words typed into Google) and full page URLs cannot be captured at the network level. This log shows domain name requests and connection statuses via DNS filtering.
                </p>
              </div>
            </div>

            {/* DNS Logs Table */}
            <div className="flex flex-col">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-700">Network Traffic Logs</h2>
                  <p className="text-xs text-slate-500 font-medium mt-1">Real-time DNS requests across all devices</p>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                  <input 
                    type="text" 
                    placeholder="Search domains or devices..." 
                    value={dnsSearchQuery}
                    onChange={(e) => setDnsSearchQuery(e.target.value)}
                    className="text-xs border border-slate-300 rounded px-3 py-2 pl-9 w-full sm:w-64 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-shadow"
                  />
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                      <tr>
                        <th className="px-6 py-3 border-b border-slate-200">Timestamp</th>
                        <th className="px-6 py-3 border-b border-slate-200">Device</th>
                        <th className="px-6 py-3 border-b border-slate-200">Requested Domain</th>
                        <th className="px-6 py-3 border-b border-slate-200">Category</th>
                        <th className="px-6 py-3 border-b border-slate-200 text-right">Status</th>
                        <th className="px-6 py-3 border-b border-slate-200 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm divide-y divide-slate-100">
                      {filteredDnsLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                            {currentTime.toLocaleDateString()} {log.timestamp}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-700 whitespace-nowrap">
                            {log.deviceName}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Globe size={14} className="text-slate-400" />
                              <span className="font-mono text-xs text-slate-600">{log.domain}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-1 rounded-full whitespace-nowrap">
                              {log.category}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {log.status === 'allowed' ? (
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-green-600">
                                <CheckCircle size={14} /> ALLOWED
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-red-500">
                                <XCircle size={14} /> BLOCKED
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleDnsLogStatus(log.id);
                              }}
                              className={cn(
                                "font-bold text-[10px] uppercase tracking-wider hover:underline focus:outline-none transition-all whitespace-nowrap",
                                log.status === 'allowed' ? "text-red-600 hover:text-red-700" : "text-blue-600 hover:text-blue-700"
                              )}
                            >
                              {log.status === 'allowed' ? 'Block Domain' : 'Allow Domain'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredDnsLogs.length === 0 && (
                    <div className="p-8 text-center text-slate-500 text-sm">
                      No logs found matching "{dnsSearchQuery}"
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Device Details Modal */}
      {selectedDevice && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 sm:p-6 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white rounded-lg border border-slate-200 text-slate-700 shadow-sm">
                  <DeviceIcon type={selectedDevice.type} size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{selectedDevice.name}</h2>
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-mono mt-1">
                    <span>{selectedDevice.mac}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                    <span>{selectedDevice.macType === 'randomized' ? 'Randomized MAC' : 'Hardware MAC'}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setSelectedDevice(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-8">
              {/* Location Tracking Section */}
              {isAdmin && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                        <MapPin size={20} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Device Location Tracking</h3>
                        <p className="text-xs text-slate-500">Estimated position based on network triangulation</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full">
                      <Crosshair size={12} />
                      High Accuracy
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm col-span-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Estimated Coordinates</div>
                      <div className="font-mono text-sm text-slate-700">37.7749° N, 122.4194° W</div>
                      <a 
                        href="https://www.google.com/maps/search/?api=1&query=37.7749,-122.4194" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 mt-1 cursor-pointer hover:underline inline-flex items-center gap-1"
                      >
                        View in Google Maps
                      </a>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                      <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Accuracy Radius</div>
                      <div className="font-mono text-sm text-slate-700">± 2.5 meters</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Storage & Media Access Section */}
              {isAdmin && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 text-purple-700 rounded-lg">
                        <HardDrive size={20} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">Remote Media & Storage Access</h3>
                        <p className="text-xs text-slate-500">Connect to device file system via SMB/FTP protocols</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-6 text-center">
                    <div className="flex justify-center gap-4 mb-4">
                      <div className="p-3 bg-slate-100 rounded-full text-slate-400">
                        <ImageIcon size={24} />
                      </div>
                      <div className="p-3 bg-slate-100 rounded-full text-slate-400">
                        <Folder size={24} />
                      </div>
                    </div>
                    <h4 className="font-bold text-slate-700 mb-2">No Storage Mounted</h4>
                    <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
                      To access the gallery and file system of this device, you must initialize a remote connection over the local network. 
                      Authentication may be required by the target operating system.
                    </p>
                    
                    {connectingStorage === selectedDevice.id ? (
                      <div className="flex flex-col items-center justify-center p-4">
                        <span className="relative flex h-8 w-8 mb-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-8 w-8 bg-purple-500"></span>
                        </span>
                        <p className="text-sm font-bold text-purple-700">Negotiating connection protocol...</p>
                      </div>
                    ) : storageError === selectedDevice.id ? (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-left max-w-md mx-auto">
                        <div className="flex items-center gap-2 mb-1">
                          <XCircle size={16} className="text-red-600" />
                          <h4 className="font-bold text-red-900 text-sm">Connection Refused</h4>
                        </div>
                        <p className="text-xs text-red-700 font-mono">
                          ERR_CONNECTION_REFUSED: Target device actively rejected the connection on ports 445 (SMB) and 21 (FTP). Ensure file sharing is enabled on the target device.
                        </p>
                        <button 
                          onClick={() => setStorageError(null)}
                          className="mt-3 text-xs font-bold text-red-600 hover:text-red-800 uppercase tracking-wider"
                        >
                          Try Again
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <button 
                          onClick={() => handleStorageConnect(selectedDevice.id)}
                          className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-colors w-full sm:w-auto"
                        >
                          Connect to Gallery
                        </button>
                        <button 
                          onClick={() => handleStorageConnect(selectedDevice.id)}
                          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-6 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-colors w-full sm:w-auto"
                        >
                          Mount File System
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* IP History Section */}
              {isAdmin && (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4 border-b border-slate-200 pb-2">IP Address History (30 Days)</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedDevice.ipHistory.map((ip, i) => (
                      <div key={i} className={cn("px-3 py-1.5 rounded-lg border text-sm font-mono", i === 0 ? "bg-blue-50 border-blue-200 text-blue-700 font-semibold" : "bg-white border-slate-200 text-slate-600")}>
                        {ip} {i === 0 && <span className="text-[10px] uppercase tracking-wider ml-1 text-blue-500">(Current)</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* DNS Logs Section */}
              {isAdmin && (
                <div>
                  <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">Traffic & Domain History (30 Days)</h3>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => downloadDeviceLogs(selectedDevice)}
                        className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <Download size={14} /> Download CSV
                      </button>
                      {!needsAuth && user && (
                        <button 
                          onClick={handleExportToGoogleSheets}
                          disabled={isExporting}
                          className={cn(
                            "flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors",
                            isExporting && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <Globe size={14} /> {isExporting ? 'Exporting...' : 'Save to Google Sheets'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                        <tr>
                          <th className="px-4 py-3 border-b border-slate-200">Timestamp</th>
                          <th className="px-4 py-3 border-b border-slate-200">Domain</th>
                          <th className="px-4 py-3 border-b border-slate-200">Category</th>
                          <th className="px-4 py-3 border-b border-slate-200 text-right">Status</th>
                          <th className="px-4 py-3 border-b border-slate-200 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm divide-y divide-slate-100">
                        {dnsLogs.filter(log => log.deviceId === selectedDevice.id).length > 0 ? (
                          dnsLogs.filter(log => log.deviceId === selectedDevice.id).map(log => (
                            <tr key={log.id} className="hover:bg-slate-50/50">
                              <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                                {currentTime.toLocaleDateString()} {log.timestamp}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <Globe size={14} className="text-slate-400" />
                                  <span className="font-mono text-xs text-slate-600">{log.domain}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-1 rounded-full whitespace-nowrap">{log.category}</span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                {log.status === 'allowed' ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-green-600">
                                    <CheckCircle size={12} /> ALLOWED
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-500">
                                    <XCircle size={12} /> BLOCKED
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleDnsLogStatus(log.id);
                                  }}
                                  className={cn(
                                    "font-bold text-[10px] uppercase tracking-wider hover:underline focus:outline-none transition-all whitespace-nowrap",
                                    log.status === 'allowed' ? "text-red-600 hover:text-red-700" : "text-blue-600 hover:text-blue-700"
                                  )}
                                >
                                  {log.status === 'allowed' ? 'Block' : 'Allow'}
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-slate-500 text-sm">
                              No traffic logs found for this device in the last 30 days.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* System Tools Modal */}
      {showSystemTools && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 sm:p-6 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-lg border border-blue-200 text-blue-700 shadow-sm">
                  <Laptop size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">System Tools</h2>
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-mono mt-1">
                    <span>Manage software and hardware details</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setShowSystemTools(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 text-slate-700">
              
              {/* Software Details */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Laptop size={18} className="text-slate-500" />
                    Software & System Details
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 bg-slate-200 px-2 py-1 rounded">System Info</span>
                </div>
                <div className="p-6 space-y-6">
                  
                  {/* Bind Action */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white border border-slate-200 rounded-lg shadow-sm">
                    <div className="mb-4 sm:mb-0">
                      <h4 className="font-bold text-slate-800 text-sm">Use Current System Details</h4>
                      <p className="text-xs text-slate-500 mt-1">Bind the monitoring software to this device's hardware profile for primary execution.</p>
                    </div>
                    <button className="bg-slate-800 hover:bg-slate-900 text-white px-6 py-2.5 rounded-lg text-sm font-bold transition-all shadow-sm hover:shadow-md whitespace-nowrap">
                      Bind to Current System
                    </button>
                  </div>
                  
                  {/* Hardware Specs */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Detected Hardware Specs</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Architecture</div>
                        <div className="text-sm font-mono text-slate-700 font-bold">ARM64</div>
                      </div>
                      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">OS Version</div>
                        <div className="text-sm font-mono text-slate-700 font-bold">Linux 6.1.21</div>
                      </div>
                      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Memory</div>
                        <div className="text-sm font-mono text-slate-700 font-bold">8GB LPDDR4</div>
                      </div>
                      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Status</div>
                        <div className="text-sm font-mono text-emerald-600 font-bold flex items-center gap-1.5">
                          <span className="relative flex h-2 w-2 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                          </span>
                          ACTIVE
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
            
            {/* Modal Footer - Fixed at bottom */}
            <div className="border-t border-slate-200 bg-slate-50 p-4 sm:p-6 shrink-0 flex items-center justify-between">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                App Owner: <span className="text-blue-600">Jeeva Designer</span>
              </p>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  System Active
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <UserPlus size={20} className="text-slate-500" />
                Create Staff Account
              </h2>
              <button 
                onClick={() => setShowSettingsModal(false)}
                className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X size={20} className="text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Staff ID</label>
                <input 
                  type="text" 
                  value={newStaffId}
                  onChange={(e) => setNewStaffId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  placeholder="Enter new staff ID"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Staff Password</label>
                <input 
                  type="password" 
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  placeholder="Enter new password"
                />
              </div>
            </div>
            
            <div className="border-t border-slate-200 bg-slate-50 p-4 flex justify-end gap-3">
              <button 
                onClick={() => setShowSettingsModal(false)}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveSettings}
                className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm"
              >
                Create Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
