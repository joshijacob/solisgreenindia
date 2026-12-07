// Minimal SMTP sender for Gmail (smtp.gmail.com:465, TLS from the start).
// No npm packages, so nothing extra is installed or published with the site.

const tls = require('tls');

function b64(text) {
  return Buffer.from(String(text), 'utf8').toString('base64');
}

// One SMTP reply can span several lines ("250-..." then "250 ...").
function replyReader(socket) {
  let buffer = '';
  let waiting = null;
  let failure = null;

  function check() {
    if (!waiting) return;
    if (failure) { const w = waiting; waiting = null; return w.reject(failure); }
    const lines = buffer.split('\r\n');
    for (let i = 0; i < lines.length - 1; i++) {
      if (/^\d{3} /.test(lines[i])) {
        const reply = lines.slice(0, i + 1).join('\n');
        buffer = lines.slice(i + 1).join('\r\n');
        const w = waiting; waiting = null;
        return w.resolve({ code: parseInt(lines[i].slice(0, 3), 10), text: reply });
      }
    }
  }

  socket.on('data', chunk => { buffer += chunk.toString('utf8'); check(); });
  socket.on('error', err => { failure = err; check(); });
  socket.on('close', () => { failure = failure || new Error('connection closed'); check(); });

  return function next() {
    return new Promise((resolve, reject) => { waiting = { resolve, reject }; check(); });
  };
}

async function sendMail({ user, pass, to, subject, text, host = 'smtp.gmail.com', port = 465, tlsOptions = {}, timeoutMs = 15000 }) {
  const socket = tls.connect({ host, port, servername: host, ...tlsOptions });
  socket.setTimeout(timeoutMs, () => socket.destroy(new Error('timeout')));
  const next = replyReader(socket);

  async function expect(codes, command) {
    if (command !== undefined) socket.write(command + '\r\n');
    const reply = await next();
    if (!codes.includes(reply.code)) {
      const step = command === undefined ? 'greeting' : command.split(' ')[0].split(':')[0];
      throw new Error(`SMTP ${step} failed: ${reply.code}`);
    }
    return reply;
  }

  try {
    await expect([220]);
    await expect([250], 'EHLO solisgreenindia.in');
    await expect([235], 'AUTH PLAIN ' + b64('\0' + user + '\0' + pass));
    await expect([250], `MAIL FROM:<${user}>`);
    await expect([250, 251], `RCPT TO:<${to}>`);
    await expect([354], 'DATA');

    const body = b64(text).replace(/.{1,76}/g, '$&\r\n');
    const message = [
      `From: Solis Website <${user}>`,
      `To: <${to}>`,
      `Subject: =?UTF-8?B?${b64(subject)}?=`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@solisgreenindia.in>`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: base64',
      '',
      body
    ].join('\r\n');
    // Base64 never starts a line with ".", so no dot-stuffing is needed.
    await expect([250], message + '.');
    socket.write('QUIT\r\n');
  } finally {
    socket.end();
  }
}

module.exports = { sendMail };
