const API = 'http://localhost:4000/api';

const el = (id) => document.getElementById(id);

function toast(node, msg) {
  node.textContent = msg;
  setTimeout(() => (node.textContent = ''), 4000);
}

el('btnRegister').onclick = async () => {
  const email = el('email').value;
  const password = el('password').value;
  const r = await fetch(`${API}/register`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ email, password })
  });
  const data = await r.json();
  if (r.ok) toast(el('authStatus'), 'Registered. Now login.'); else toast(el('authStatus'), data.error || 'Error');
};

el('btnLogin').onclick = async () => {
  const email = el('email').value;
  const password = el('password').value;
  const r = await fetch(`${API}/login`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ email, password })
  });
  const data = await r.json();
  if (r.ok) toast(el('authStatus'), `Logged in as ${data.email}`); else toast(el('authStatus'), data.error || 'Error');
};

el('btnRTP').onclick = async () => {
  const payer = el('rtp_msisdn').value;
  const amount = el('rtp_amount').value;
  const currency = el('rtp_currency').value || 'ZAR';
  const r = await fetch(`${API}/pay/request`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ payer, amount, currency })
  });
  const data = await r.json();
  if (r.ok) {
    el('rtpResult').textContent = `Reference: ${data.referenceId} (PENDING)`;
    setTimeout(() => checkStatus(data.referenceId), 1500);
  } else el('rtpResult').textContent = data.error || 'Error';
};

el('btnSend').onclick = async () => {
  const payee = el('send_msisdn').value;
  const amount = el('send_amount').value;
  const currency = el('send_currency').value || 'ZAR';
  const r = await fetch(`${API}/pay/send`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ payee, amount, currency })
  });
  const data = await r.json();
  if (r.ok) {
    el('sendResult').textContent = `Reference: ${data.referenceId} (PENDING)`;
    setTimeout(() => checkStatus(data.referenceId), 1500);
  } else el('sendResult').textContent = data.error || 'Error';
};

async function checkStatus(ref) {
  const r = await fetch(`${API}/status/${ref}`);
  const data = await r.json();
  if (r.ok) {
    refreshTx();
  }
}

async function refreshTx() {
  const r = await fetch(`${API}/transactions`);
  const arr = await r.json();
  const list = el('txList');
  list.innerHTML = '';
  arr.forEach(t => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${t.type.toUpperCase()} • ${t.amount} ${t.currency} • ${t.party}</span><span class="badge">${t.status}</span>`;
    list.appendChild(li);
  });
}

el('btnRefresh').onclick = refreshTx;
refreshTx();
