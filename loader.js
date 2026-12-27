// Arranque. Si hay un tema privado activado, lo descifra en el teléfono y lo usa; si no, carga el normal.
const TEMA = (() => {
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const file = async () => { const r = await fetch('tema.bin'); if (!r.ok) throw new Error('tema'); return new Uint8Array(await r.arrayBuffer()); };
  const open = async (key, d) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(16, 28) }, key, d.slice(28))));
  const saved = () => { try { return localStorage.getItem('plan-tema'); } catch { return null; } };
  return {
    get on() { return !!saved(); },
    async load() { const k = saved(); return k ? open(await crypto.subtle.importKey('raw', raw(k), 'AES-GCM', false, ['decrypt']), await file()) : null; },
    // La clave escrita nunca se guarda ni sale del teléfono: solo queda la llave derivada
    async unlock(text) {
      const d = await file(), pass = await crypto.subtle.importKey('raw', new TextEncoder().encode(text.toUpperCase().replace(/[^A-Z0-9]/g, '')), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: d.slice(0, 16), iterations: 600000 }, pass, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
      await open(key, d); localStorage.setItem('plan-tema', b64(await crypto.subtle.exportKey('raw', key)));
    },
    off() { localStorage.removeItem('plan-tema'); },
  };
})();
(async () => {
  const add = (src, code) => new Promise((ok, no) => { const s = document.createElement('script'); if (code) { s.textContent = code; document.body.append(s); ok(); } else { s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); } });
  let t = null; try { t = await TEMA.load(); } catch { }
  if (t) { const c = document.createElement('style'); c.textContent = t.css; document.head.append(c); await add('', t.datos); await add('', t.arte); } else await add('art.js');
  await add('app.js');
})();
