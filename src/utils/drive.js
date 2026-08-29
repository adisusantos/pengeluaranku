// Lightweight helpers for Google Identity Services + Drive upload
// Usage: import { ensureGIS, getAccessToken, uploadJsonToDrive } from './utils/drive';

let tokenClient = null;

// Detect if running in PWA/standalone mode
export function isStandaloneMode() {
  return window.matchMedia && window.matchMedia('(display-mode: standalone)').matches ||
         window.navigator.standalone === true ||
         window.matchMedia('(prefers-display-mode: standalone)').matches;
}

// Check if environment supports GIS properly
export function isGISEnvironmentSupported() {
  // iOS PWA has known issues with GIS
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isStandalone = isStandaloneMode();
  
  // If iOS + PWA, GIS likely won't work properly
  if (isIOS && isStandalone) {
    return false;
  }
  
  return true;
}

// Get detailed environment information
export function getEnvironmentInfo() {
  const isStandalone = isStandaloneMode();
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);
  const isChrome = /Chrome/.test(navigator.userAgent) && !/Edge/.test(navigator.userAgent);
  
  return {
    mode: isStandalone ? 'pwa' : 'chrome',
    platform: isIOS ? 'ios' : (isAndroid ? 'android' : 'chrome'),
    supportsGIS: isGISEnvironmentSupported(),
    isStandalone,
    isIOS,
    isAndroid,
    isChrome
  };
}

// Generate universal backup files for cross-platform compatibility
export function generateUniversalBackupFiles(payload, date) {
  const timestamp = new Date().toISOString();
  
  // Universal format dengan metadata
  const universalData = {
    ...payload,
    _backupMeta: {
      version: '2.1.0',
      timestamp,
      date,
      source: 'universal',
      platform: 'cross-platform'
    }
  };
  
  // Generate single universal file
  const universalFile = {
    name: `my-budget-backup-${date}.json`,
    data: universalData
  };
  
  return [universalFile];
}

// Calculate simple checksum for data integrity validation
export function calculateChecksum(data) {
  const str = JSON.stringify(data);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return hash.toString(36);
}

// Validate that all backup files have identical data
export function validateFilesIntegrity(files) {
  if (!files || files.length === 0) return false;
  
  const checksums = [];
  
  for (const file of files) {
    const checksum = calculateChecksum(file.data);
    checksums.push({ name: file.name, checksum });
  }
  
  // Pastikan semua checksum sama (data identik)
  const uniqueChecksums = [...new Set(checksums.map(c => c.checksum))];
  return uniqueChecksums.length === 1;
}

export async function ensureGIS() {
  if (window.google?.accounts?.oauth2) return;
  await new Promise((resolve, reject) => {
    const id = 'gis-sdk';
    if (document.getElementById(id)) {
      // script tag already present; wait a bit for it to initialize
      const check = () => (window.google?.accounts?.oauth2 ? resolve() : setTimeout(check, 50));
      check();
      return;
    }
    const s = document.createElement('script');
    s.id = id;
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = (e) => reject(e);
    document.head.appendChild(s);
  });
}

export async function getAccessToken({ interactive }) {
  // Check if environment supports GIS
  if (!isGISEnvironmentSupported() && !interactive) {
    // For silent auth in problematic environments, throw specific error
    throw new Error('Silent authentication not supported in this environment. Please use interactive mode.');
  }

  await ensureGIS();
  const gis = window.google.accounts.oauth2;
  if (!tokenClient) {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
    tokenClient = gis.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: () => {},
    });
  }
  return new Promise((resolve, reject) => {
    try {
      tokenClient.callback = (resp) => {
        if (resp?.access_token) resolve(resp.access_token);
        else reject(new Error('No access token'));
      };
      tokenClient.requestAccessToken({ prompt: interactive ? 'consent' : '' });
    } catch (e) {
      reject(e);
    }
  });
}

export async function uploadJsonToDrive(filename, json, accessToken) {
  const boundary = 'mybudget_' + Date.now();
  const metadata = { name: filename, mimeType: 'application/json' };
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
    metadata
  )}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(
    json
  )}\r\n--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  if (!res.ok) throw new Error('Drive upload failed');
  return res.json();
}

export async function findOrCreateFolder(name, accessToken) {
  // 1) Try cached folderId to avoid duplicates
  try {
    const cached = localStorage.getItem('driveFolderId');
    if (cached) {
      const check = await fetch(`https://www.googleapis.com/drive/v3/files/${cached}?fields=id,name,mimeType,trashed`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (check.ok) {
        const meta = await check.json();
        if (!meta.trashed && meta.mimeType === 'application/vnd.google-apps.folder') {
          return cached;
        }
      }
    }
  } catch {}

  // 2) Search by name (limited by drive.file scope to files the app can access)
  const q = encodeURIComponent(`name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Failed to search folder');
  const data = await res.json();
  if (data.files && data.files.length) {
    const id = data.files[0].id;
    try { localStorage.setItem('driveFolderId', id); } catch {}
    return id;
  }

  // 2b) Fallback: try to locate parent folder of the latest backup file created by this app
  try {
    const q2 = encodeURIComponent("name contains 'my-budget-backup-' and mimeType='application/json' and trashed=false");
    const res2 = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q2}&orderBy=modifiedTime desc&spaces=drive&pageSize=1&fields=files(id,name,parents)`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res2.ok) {
      const d2 = await res2.json();
      const f = d2.files && d2.files[0];
      const parent = f && Array.isArray(f.parents) && f.parents[0];
      if (parent) {
        try { localStorage.setItem('driveFolderId', parent); } catch {}
        return parent;
      }
    }
  } catch {}

  // 3) Create folder
  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder' }),
  });
  if (!createRes.ok) throw new Error('Failed to create folder');
  const created = await createRes.json();
  try { localStorage.setItem('driveFolderId', created.id); } catch {}
  return created.id;
}


export async function listLatestInFolder(folderId, accessToken, pageSize = 1) {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name,createdTime,modifiedTime)&pageSize=${pageSize}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error('Failed to list files');
  const data = await res.json();
  return data.files || [];
}

export async function downloadFileContent(fileId, accessToken, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Add cache-busting parameter to avoid stale content
      const timestamp = Date.now();
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media&t=${timestamp}`, {
        headers: { 
          Authorization: `Bearer ${accessToken}`,
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        },
      });
      
      if (!res.ok) throw new Error('Failed to download file');
      
      const data = await res.json();
      
      // Verify data integrity
      if (!data || (typeof data !== 'object' && !Array.isArray(data))) {
        throw new Error('Invalid data format');
      }
      
      // Check if data has expected structure
      if (Array.isArray(data) || (data.expenses && Array.isArray(data.expenses))) {
        console.log(`Download successful on attempt ${attempt}/${maxRetries}`);
        return data;
      } else {
        throw new Error('Data structure validation failed');
      }
      
    } catch (error) {
      console.error(`Download attempt ${attempt}/${maxRetries} failed:`, error.message);
      
      if (attempt === maxRetries) {
        throw new Error(`Failed to download file after ${maxRetries} attempts: ${error.message}`);
      }
      
      // Wait before retry (exponential backoff)
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
      console.log(`Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

// Get latest backup file with universal compatibility
export async function getLatestUniversalBackup(accessToken, debugCallback = null) {
  const debug = (msg) => {
    if (debugCallback) debugCallback(msg);
    console.log(msg);
  };
  
  try {
    // Get all backup files (universal, chrome, pwa, legacy)
    const files = await listLatestBackupsInRoot(accessToken, 20);
    
    if (!files.length) {
      debug("❌ No files found in Drive");
      return [];
    }
    
    debug(`📋 Found ${files.length} backup files`);
    files.forEach(f => debug(`  - ${f.name} (${f.modifiedTime})`));
    
    // Priority order: universal > chrome > pwa > legacy
    let priorityFiles = [];
    
    // 1. Universal files (highest priority)
    priorityFiles = files.filter(f => f.name.includes('my-budget-backup-') && !f.name.includes('chrome-') && !f.name.includes('pwa-'));
    if (priorityFiles.length) {
      debug(`✅ Found ${priorityFiles.length} universal files`);
    }
    
    // 2. Chrome files
    if (!priorityFiles.length) {
      priorityFiles = files.filter(f => f.name.includes('chrome-my-budget-backup'));
      if (priorityFiles.length) {
        debug(`🔄 Fallback to chrome: ${priorityFiles.length} files`);
      }
    }
    
    // 3. PWA files  
    if (!priorityFiles.length) {
      priorityFiles = files.filter(f => f.name.includes('pwa-my-budget-backup'));
      if (priorityFiles.length) {
        debug(`🔄 Fallback to pwa: ${priorityFiles.length} files`);
      }
    }
    
    // 4. Legacy files
    if (!priorityFiles.length) {
      priorityFiles = files.filter(f => f.name.includes('my-budget-backup'));
      debug(`🔄 Fallback to all: ${priorityFiles.length} files`);
    }
    
    // Sort by modified time (newest first)
    priorityFiles.sort((a, b) => new Date(b.modifiedTime) - new Date(a.modifiedTime));
    
    debug(`📊 Sorted files (newest first):`);
    priorityFiles.forEach((f, index) => debug(`  ${index + 1}. ${f.name} (${f.modifiedTime})`));
    
    if (priorityFiles.length > 0) {
      debug(`🎯 Selected: ${priorityFiles[0].name}`);
      return [priorityFiles[0]];
    } else {
      debug("❌ No files selected");
      return [];
    }
    
  } catch (e) {
    debug("❌ Failed to get universal backup: " + e.message);
    return [];
  }
}

// List latest backup files in Drive root (not inside a specific folder)
export async function listLatestBackupsInRoot(accessToken, pageSize = 1) {
  const q = encodeURIComponent("name contains 'my-budget-backup-' and mimeType='application/json' and trashed=false");
  // Use modifiedTime desc to get the most recently modified files
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&spaces=drive&pageSize=${pageSize}&fields=files(id,name,modifiedTime,createdTime)`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error('Failed to list root backups');
  const data = await res.json();
  return data.files || [];
}

// Get latest backup file for specific mode with smart fallback
export async function getLatestBackupForMode(accessToken, mode = 'auto', debugCallback = null) {
  const env = getEnvironmentInfo();
  let files = [];
  
  const debug = (msg) => {
    if (debugCallback) debugCallback(msg);
    console.log(msg);
  };
  
  try {
    files = await listLatestBackupsInRoot(accessToken, 20);
  } catch (e) {
    debug("❌ Failed to list backups: " + e.message);
    return [];
  }
  
  if (!files.length) {
    debug("❌ No files found in Drive");
    return [];
  }
  
  debug(`📋 Found ${files.length} backup files`);
  files.forEach(f => debug(`  - ${f.name} (${f.modifiedTime}) [${new Date(f.modifiedTime).toISOString()}]`));
  
  // Filter dan prioritaskan file berdasarkan mode
  let modeFiles = [];
  
  if (mode === 'auto') {
    const currentMode = env.mode;
    debug(`🔍 Current mode: ${currentMode}`);
    
    modeFiles = files.filter(f => f.name.includes(`${currentMode}-my-budget-backup`));
    if (modeFiles.length) {
      debug(`✅ Found ${modeFiles.length} ${currentMode} files`);
    }
    
    if (!modeFiles.length) {
      modeFiles = files.filter(f => f.name.includes('chrome-my-budget-backup'));
      if (modeFiles.length) {
        debug(`🔄 Fallback to chrome: ${modeFiles.length} files`);
      }
    }
    
    if (!modeFiles.length) {
      modeFiles = files.filter(f => f.name.includes('pwa-my-budget-backup'));
      if (modeFiles.length) {
        debug(`🔄 Fallback to pwa: ${modeFiles.length} files`);
      }
    }
    
    if (!modeFiles.length) {
      modeFiles = files.filter(f => f.name.includes('my-budget-backup'));
      debug(`🔄 Fallback to all: ${modeFiles.length} files`);
    }
  }
  
  modeFiles.sort((a, b) => new Date(b.modifiedTime) - new Date(a.modifiedTime));
  
  debug(`📊 Sorted files (newest first):`);
  modeFiles.forEach((f, index) => debug(`  ${index + 1}. ${f.name} (${f.modifiedTime})`));
  
  if (modeFiles.length > 0) {
    debug(`🎯 Selected: ${modeFiles[0].name}`);
  } else {
    debug("❌ No files selected");
  }
  
  return modeFiles.length > 0 ? [modeFiles[0]] : [];
}
