// State
let currentNota = {
  nomor: '',
  customer: '',
  tanggal: '',
  items: [],
  total: 0
};

let itemCounter = 0;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  // Set nomor nota dan tanggal default
  generateNomorNota();
  setDefaultDate();
  
  // Add first item row
  addItemRow();
  
  // Event listeners
  document.getElementById('btnTambahItem').addEventListener('click', addItemRow);
  document.getElementById('btnPreview').addEventListener('click', previewNota);
  document.getElementById('btnReset').addEventListener('click', resetForm);
  document.getElementById('btnEditLagi').addEventListener('click', editLagi);
  document.getElementById('btnExport').addEventListener('click', exportNota);
  document.getElementById('btnExportModal').addEventListener('click', exportNotaModal);
  
  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  
  // Search history
  document.getElementById('searchHistory').addEventListener('input', (e) => {
    renderHistory(e.target.value);
  });
  
  // Modal close
  document.querySelector('.close').addEventListener('click', closeModal);
  window.addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalView')) {
      closeModal();
    }
  });
  
  // Load history on tab switch
  renderHistory();
}

function generateNomorNota() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');
  
  const nomor = `${year}${month}${day}-${hour}${minute}${second}`;
  document.getElementById('nomorNota').value = nomor;
  currentNota.nomor = nomor;
}

function setDefaultDate() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('tanggalNota').value = today;
}

function addItemRow() {
  const itemList = document.getElementById('itemList');
  const itemId = `item-${itemCounter++}`;
  
  const itemRow = document.createElement('div');
  itemRow.className = 'item-row';
  itemRow.id = itemId;
  itemRow.innerHTML = `
    <input type="text" placeholder="Nama barang" class="item-name">
    <input type="number" placeholder="Qty" class="item-qty" value="1" min="1">
    <input type="number" placeholder="Harga" class="item-price" min="0">
    <button class="btn-remove" onclick="removeItem('${itemId}')">×</button>
  `;
  
  itemList.appendChild(itemRow);
  
  // Add event listeners for auto-calculate
  itemRow.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', calculateTotal);
  });
}

function removeItem(itemId) {
  const item = document.getElementById(itemId);
  if (item) {
    item.remove();
    calculateTotal();
  }
}

function calculateTotal() {
  let total = 0;
  document.querySelectorAll('.item-row').forEach(row => {
    const qty = parseInt(row.querySelector('.item-qty').value) || 0;
    const price = parseInt(row.querySelector('.item-price').value) || 0;
    total += qty * price;
  });
  
  document.getElementById('totalAmount').textContent = total.toLocaleString('id-ID');
  currentNota.total = total;
}

function collectFormData() {
  currentNota.customer = document.getElementById('namaCustomer').value.trim();
  currentNota.tanggal = document.getElementById('tanggalNota').value;
  currentNota.items = [];
  
  document.querySelectorAll('.item-row').forEach(row => {
    const name = row.querySelector('.item-name').value.trim();
    const qty = parseInt(row.querySelector('.item-qty').value) || 0;
    const price = parseInt(row.querySelector('.item-price').value) || 0;
    
    if (name && qty > 0 && price > 0) {
      currentNota.items.push({ name, qty, price });
    }
  });
  
  calculateTotal();
}

function validateForm() {
  if (!currentNota.customer) {
    alert('Nama customer harus diisi!');
    return false;
  }
  
  if (currentNota.items.length === 0) {
    alert('Minimal harus ada 1 item!');
    return false;
  }
  
  return true;
}

function previewNota() {
  collectFormData();
  
  if (!validateForm()) return;
  
  const strukHTML = generateStrukHTML(currentNota);
  document.getElementById('strukPreview').innerHTML = strukHTML;
  document.getElementById('previewSection').style.display = 'block';
  
  // Scroll to preview
  document.getElementById('previewSection').scrollIntoView({ behavior: 'smooth' });
}

function editLagi() {
  document.getElementById('previewSection').style.display = 'none';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm() {
  if (!confirm('Reset form? Data yang sudah diisi akan hilang.')) return;
  
  document.getElementById('namaCustomer').value = '';
  document.getElementById('itemList').innerHTML = '';
  itemCounter = 0;
  generateNomorNota();
  setDefaultDate();
  addItemRow();
  calculateTotal();
  document.getElementById('previewSection').style.display = 'none';
}

function generateStrukHTML(nota) {
  const tanggalFormatted = new Date(nota.tanggal).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  
  let itemsHTML = '';
  nota.items.forEach(item => {
    const subtotal = item.qty * item.price;
    itemsHTML += `
      <div class="struk-item">
        <div class="struk-item-name">${item.name}</div>
        <div class="struk-item-qty">${item.qty}x</div>
        <div class="struk-item-price">Rp ${item.price.toLocaleString('id-ID')}</div>
      </div>
      <div class="struk-item" style="border: none; margin-top: -8px; padding-bottom: 8px;">
        <div></div>
        <div></div>
        <div class="struk-item-price">Rp ${subtotal.toLocaleString('id-ID')}</div>
      </div>
    `;
  });
  
  return `
    <div class="struk">
      <div class="struk-header">
        <div class="struk-logo">🛒</div>
        <h3>NOTA PEMBELIAN</h3>
        <p style="font-weight: 600; margin-top: 8px;">Toko Kelontong Mbah Karso</p>
        <p>Jl. Kenangan Mantan No. 7, RT 03 RW 04</p>
        <p>Ngawi - Jawa Timur</p>
        <p>Telp: 0800-123-SAYANG</p>
        <div class="struk-divider" style="margin-top: 10px;">-------------------------------</div>
        <p style="margin-top: 8px; font-size: 11px;">No: ${nota.nomor}</p>
        <p style="font-size: 11px;">${tanggalFormatted}</p>
        <p style="font-size: 11px;">Customer: ${nota.customer}</p>
      </div>
      
      <div class="struk-body">
        ${itemsHTML}
      </div>
      
      <div class="struk-footer">
        <div class="struk-divider">-------------------------------</div>
        <div class="struk-total">
          <span>TOTAL</span>
          <span>Rp ${nota.total.toLocaleString('id-ID')}</span>
        </div>
        <div class="struk-divider">-------------------------------</div>
        <div class="struk-thanks">
          <p>Terima kasih telah berbelanja!</p>
          <p style="margin-top: 5px;">Barang yang sudah dibeli<br>tidak dapat ditukar/dikembalikan</p>
        </div>
      </div>
    </div>
  `;
}

async function exportNota() {
  // Save to history first
  saveToHistory();
  
  // Export to image
  const strukElement = document.querySelector('#strukPreview .struk');
  
  try {
    const canvas = await html2canvas(strukElement, {
      backgroundColor: '#ffffff',
      scale: 2
    });
    
    // Convert to blob and download
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nota-${currentNota.nomor}.png`;
      a.click();
      URL.revokeObjectURL(url);
      
      alert('Nota berhasil disimpan dan diexport!');
      
      // Reset form
      setTimeout(() => {
        resetForm();
      }, 500);
    });
  } catch (error) {
    console.error('Error exporting:', error);
    alert('Gagal export gambar. Silakan coba lagi.');
  }
}

async function exportNotaModal() {
  const strukElement = document.querySelector('#modalStruk .struk');
  
  try {
    const canvas = await html2canvas(strukElement, {
      backgroundColor: '#ffffff',
      scale: 2
    });
    
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const nomor = strukElement.dataset.nomor || 'nota';
      a.download = `nota-${nomor}.png`;
      a.click();
      URL.revokeObjectURL(url);
      
      alert('Nota berhasil diexport!');
    });
  } catch (error) {
    console.error('Error exporting:', error);
    alert('Gagal export gambar. Silakan coba lagi.');
  }
}

function saveToHistory() {
  const history = getHistory();
  history.unshift({
    ...currentNota,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem('notaHistory', JSON.stringify(history));
}

function getHistory() {
  const data = localStorage.getItem('notaHistory');
  return data ? JSON.parse(data) : [];
}

function renderHistory(searchQuery = '') {
  const history = getHistory();
  const historyList = document.getElementById('historyList');
  
  // Filter by search query
  const filtered = searchQuery
    ? history.filter(nota => 
        nota.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        nota.nomor.includes(searchQuery)
      )
    : history;
  
  if (filtered.length === 0) {
    historyList.innerHTML = `
      <div class="history-empty">
        <p>📋</p>
        <p>${searchQuery ? 'Tidak ada hasil pencarian' : 'Belum ada history nota'}</p>
      </div>
    `;
    return;
  }
  
  historyList.innerHTML = filtered.map(nota => {
    const tanggal = new Date(nota.tanggal).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    
    return `
      <div class="history-item" onclick="viewNota('${nota.nomor}')">
        <div class="history-item-header">
          <div class="history-item-customer">${nota.customer}</div>
          <div class="history-item-total">Rp ${nota.total.toLocaleString('id-ID')}</div>
        </div>
        <div class="history-item-meta">
          <span>📅 ${tanggal}</span>
          <span>🧾 ${nota.nomor}</span>
          <span>📦 ${nota.items.length} item</span>
        </div>
      </div>
    `;
  }).join('');
}

function viewNota(nomorNota) {
  const history = getHistory();
  const nota = history.find(n => n.nomor === nomorNota);
  
  if (!nota) return;
  
  const strukHTML = generateStrukHTML(nota);
  const modalStruk = document.getElementById('modalStruk');
  modalStruk.innerHTML = strukHTML;
  modalStruk.querySelector('.struk').dataset.nomor = nota.nomor;
  
  document.getElementById('modalView').classList.add('active');
}

function closeModal() {
  document.getElementById('modalView').classList.remove('active');
}

function switchTab(tabName) {
  // Update tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  
  // Update tab content
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  document.getElementById(`tab-${tabName}`).classList.add('active');
  
  // Refresh history if switching to history tab
  if (tabName === 'history') {
    renderHistory();
  }
}
