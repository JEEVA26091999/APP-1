import React, { useState, useEffect } from 'react';
import NetworkDashboard from './components/NetworkDashboard';
import { Shield, UserPlus, LogIn } from 'lucide-react';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(true);
  const [currentUserId, setCurrentUserId] = useState('');
  
  const [adminId, setAdminId] = useState('0000');
  const [adminPassword, setAdminPassword] = useState('0000');
  
  // Users array
  const [users, setUsers] = useState<{id: string, password: string}[]>([]);

  const [inputId, setInputId] = useState('');
  const [inputPassword, setInputPassword] = useState('');
  const [error, setError] = useState('');
  const [isSignup, setIsSignup] = useState(false);

  useEffect(() => {
    const storedId = localStorage.getItem('adminId');
    const storedPass = localStorage.getItem('adminPassword');
    const storedUsers = localStorage.getItem('network_users');
    if (storedId) setAdminId(storedId);
    if (storedPass) setAdminPassword(storedPass);
    if (storedUsers) {
      try {
        setUsers(JSON.parse(storedUsers));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSignup) {
      // Create user
      if (!inputId || !inputPassword) {
        setError('Please fill in all fields');
        return;
      }
      if (inputId === adminId || users.find(u => u.id === inputId)) {
        setError('User ID already exists');
        return;
      }
      const newUsers = [...users, { id: inputId, password: inputPassword }];
      setUsers(newUsers);
      localStorage.setItem('network_users', JSON.stringify(newUsers));
      setIsLoggedIn(true);
      setIsAdmin(false);
      setCurrentUserId(inputId);
      setError('');
    } else {
      // Login
      if (inputId === adminId && inputPassword === adminPassword) {
        setIsLoggedIn(true);
        setIsAdmin(true);
        setCurrentUserId(inputId);
        setError('');
      } else {
        const foundUser = users.find(u => u.id === inputId && u.password === inputPassword);
        if (foundUser) {
          setIsLoggedIn(true);
          setIsAdmin(false);
          setCurrentUserId(inputId);
          setError('');
        } else {
          setError('Invalid ID or Password');
        }
      }
    }
  };

  const handleCreateStaff = (newId: string, newPass: string) => {
    if (isAdmin) {
      if (newId === adminId || users.find(u => u.id === newId)) {
        alert('User ID already exists');
        return;
      }
      const newUsers = [...users, { id: newId, password: newPass, role: 'staff' }];
      setUsers(newUsers);
      localStorage.setItem('network_users', JSON.stringify(newUsers));
      alert('Staff account created successfully!');
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans">
        <div className="bg-slate-800 p-8 rounded-xl shadow-2xl w-full max-w-md border border-slate-700">
          <div className="flex justify-center mb-6">
            <div className="bg-blue-600/20 p-4 rounded-full">
              <Shield size={48} className="text-blue-500" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-center text-white mb-2">Network Hub Dashboard</h1>
          <p className="text-slate-400 text-center mb-8 text-sm px-4">
            {isSignup 
              ? "Create a standard user profile" 
              : "Enter the custom password you set up inside the terminal using the pihole -a -p command."}
          </p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">User ID</label>
              <input 
                type="text" 
                value={inputId}
                onChange={(e) => setInputId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 transition-colors"
                placeholder="Enter ID"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
              <input 
                type="password" 
                value={inputPassword}
                onChange={(e) => setInputPassword(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 transition-colors"
                placeholder="Enter Password"
              />
            </div>
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <button 
              type="submit" 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors mt-4 flex justify-center items-center gap-2"
            >
              {isSignup ? <><UserPlus size={18}/> Create Profile</> : <><LogIn size={18}/> Login to Dashboard</>}
            </button>
            <div className="text-center mt-4">
              <button
                type="button"
                onClick={() => { setIsSignup(!isSignup); setError(''); }}
                className="text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors"
              >
                {isSignup ? "Already have an account? Log in" : "Need an account? Create user profile"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <NetworkDashboard 
      userId={currentUserId}
      isAdmin={isAdmin}
      adminPassword={adminPassword} 
      onCreateStaff={handleCreateStaff} 
      onLogout={() => { setIsLoggedIn(false); setInputPassword(''); }}
    />
  );
}
