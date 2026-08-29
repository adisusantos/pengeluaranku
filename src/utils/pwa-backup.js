// Dedicated PWA Backup & Restore Module
// Terpisah dari Chrome logic untuk menghindari regressi

import { ensureGIS, getAccessToken, uploadJsonToDrive, downloadFileContent } from './drive.js';

// PWA Environment Detection
export function isPWAEnvironment() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true ||
    document.referrer.includes('android-app://')
  );
}

// PWA Backup dengan universal format
export async function pwaBackupToDrive(payload, date, debugCallback = null) {
  const debug = (msg) => {
    if (debugCallback) debugCallback(msg);
    console.log('[PWA Backup]', msg);
  };

  try {
    debug('🔄 Mulai PWA backup...');
    
    // Generate universal backup data
    const timestamp = new Date().toISOString();
    const universalData = {
      ...payload,
      _backupMeta: {
        version: '2.1.0',
        timestamp,
        date,
        source: 'pwa-universal',
        platform: 'pwa'
      }
    };

    const filename = `my-budget-backup-${date}.json`;
    
    // Debug payload content
    debug(`📊 Payload: ${payload.expenses?.length || 0} expenses`);
    debug(`📝 Last expense: ${payload.expenses?.[payload.expenses?.length - 1]?.title || 'N/A'}`);
    
    // Coba upload via Google Drive API
    await ensureGIS();
    const token = await getAccessToken({ interactive: true });
    
    debug('🔑 Token PWA berhasil didapatkan');
    
    const result = await uploadJsonToDrive(filename, universalData, token);
    debug(`✅ Upload berhasil: ${filename}`);
    debug(`📁 Result:`, result);
    
    localStorage.setItem("lastDriveBackupDate", date);
    
    return {
      success: true,
      filename,
      message: `✅ Backup PWA universal berhasil: ${filename}`
    };
    
  } catch (error) {
    debug(`❌ Upload gagal: ${error.message}`);
    
    // Fallback ke navigator.share
    return await pwaBackupFallback(payload, date, debugCallback);
  }
}

// PWA Backup Fallback (navigator.share/download)
async function pwaBackupFallback(payload, date, debugCallback = null) {
  const debug = (msg) => {
    if (debugCallback) debugCallback(msg);
    console.log('[PWA Fallback]', msg);
  };

  try {
    const filename = `my-budget-backup-${date}.json`;
    const universalData = {
      ...payload,
      _backupMeta: {
        version: '2.1.0',
        timestamp: new Date().toISOString(),
        date,
        source: 'pwa-fallback',
        platform: 'pwa'
      }
    };
    
    const blob = new Blob([JSON.stringify(universalData, null, 2)], { type: "application/json" });
    const file = new File([blob], filename, { type: "application/json" });
    
    if (navigator.share && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'My Budget Backup (PWA)',
        text: `Backup data pengeluaran ${date}`,
        files: [file]
      });
      
      debug('📁 Backup di-share via navigator.share');
      return {
        success: true,
        filename,
        message: "📁 Backup di-share. Upload manual ke Google Drive."
      };
    } else {
      // Download fallback
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      
      debug('📁 File di-download');
      return {
        success: true,
        filename,
        message: "📁 File di-download. Upload manual ke Google Drive."
      };
    }
  } catch (fallbackError) {
    debug(`❌ Fallback gagal: ${fallbackError.message}`);
    return {
      success: false,
      message: `❌ Backup gagal: ${fallbackError.message}`
    };
  }
}

// PWA Restore dengan universal compatibility
export async function pwaRestoreFromDrive(debugCallback = null) {
  const debug = (msg) => {
    if (debugCallback) debugCallback(msg);
    console.log('[PWA Restore]', msg);
  };

  try {
    debug('🔄 Mulai PWA restore...');
    
    // Get token dengan interactive mode
    await ensureGIS();
    const token = await getAccessToken({ interactive: true });
    debug('✅ PWA auth berhasil');
    
    // List backup files
    const files = await listPWABackupFiles(token, debugCallback);
    
    if (!files.length) {
      debug('❌ Tidak ada backup files');
      return {
        success: false,
        message: "❌ Tidak ada backup di Google Drive"
      };
    }
    
    // Download file terbaru
    const selectedFile = files[0];
    debug(`📁 Selected: ${selectedFile.name}`);
    debug(`🆔 File ID: ${selectedFile.id}`);
    
    const data = await downloadFileContent(selectedFile.id, token, 3);
    debug(`📥 Download successful: ${data.expenses?.length || 0} expenses`);
    
    // Debug downloaded data
    const lastExpense = data.expenses?.[data.expenses?.length - 1];
    debug(`📝 Last expense: ${lastExpense?.title || 'N/A'} - ${lastExpense?.amount || 0}`);
    
    return {
      success: true,
      data,
      filename: selectedFile.name,
      message: `✅ Restore berhasil: ${data.expenses?.length || 0} pengeluaran`
    };
    
  } catch (error) {
    debug(`❌ Restore gagal: ${error.message}`);
    return {
      success: false,
      message: `❌ Gagal restore: ${error.message}`
    };
  }
}

// List PWA backup files dengan smart priority
async function listPWABackupFiles(token, debugCallback = null) {
  const debug = (msg) => {
    if (debugCallback) debugCallback(msg);
    console.log('[PWA List]', msg);
  };

  try {
    // List all backup files
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=name%20contains%20'my-budget-backup-'%20and%20mimeType%3D'application/json'%20and%20trashed%3Dfalse&orderBy=modifiedTime%20desc&pageSize=20&fields=files(id,name,modifiedTime,createdTime)`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    
    if (!response.ok) throw new Error('Failed to list files');
    
    const data = await response.json();
    const files = data.files || [];
    
    debug(`📋 Found ${files.length} backup files`);
    files.forEach(f => debug(`  - ${f.name} (${f.modifiedTime})`));
    
    // Priority: universal > pwa > chrome > legacy
    let priorityFiles = [];
    
    // 1. Universal files
    priorityFiles = files.filter(f => 
      f.name.includes('my-budget-backup-') && 
      !f.name.includes('chrome-') && 
      !f.name.includes('pwa-')
    );
    
    if (priorityFiles.length) {
      debug(`✅ Found ${priorityFiles.length} universal files`);
    }
    
    // 2. PWA files
    if (!priorityFiles.length) {
      priorityFiles = files.filter(f => f.name.includes('pwa-my-budget-backup'));
      if (priorityFiles.length) {
        debug(`🔄 Fallback to pwa: ${priorityFiles.length} files`);
      }
    }
    
    // 3. Chrome files
    if (!priorityFiles.length) {
      priorityFiles = files.filter(f => f.name.includes('chrome-my-budget-backup'));
      if (priorityFiles.length) {
        debug(`🔄 Fallback to chrome: ${priorityFiles.length} files`);
      }
    }
    
    // 4. Legacy files
    if (!priorityFiles.length) {
      priorityFiles = files;
      debug(`🔄 Fallback to all: ${priorityFiles.length} files`);
    }
    
    // Sort by modified time
    priorityFiles.sort((a, b) => new Date(b.modifiedTime) - new Date(a.modifiedTime));
    
    debug(`📊 Sorted files (newest first):`);
    priorityFiles.forEach((f, index) => debug(`  ${index + 1}. ${f.name} (${f.modifiedTime})`));
    
    return priorityFiles;
    
  } catch (error) {
    debug(`❌ List files failed: ${error.message}`);
    return [];
  }
}

// PWA Environment Info
export function getPWAEnvironmentInfo() {
  return {
    isPWA: isPWAEnvironment(),
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    supportsShare: !!(navigator.share && navigator.canShare),
    supportsInstall: !!(window.beforeinstallprompt),
    isStandalone: window.matchMedia('(display-mode: standalone)').matches
  };
}
