import { app, BrowserWindow, dialog } from 'electron';
import * as path from 'path';
import { spawn, ChildProcess } from 'child_process';
import * as http from 'http';
let rubyServer: ChildProcess;
function startRubyBackend() {
  const backendPath = path.join(__dirname, '../../backend');
  rubyServer = spawn('bundle', ['exec', 'ruby', 'app.rb'], {
    cwd: backendPath,
    shell: true,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  rubyServer.stdout?.on('data', (data: Buffer) => console.log(`[backend] ${data.toString().trim()}`));
  rubyServer.stderr?.on('data', (data: Buffer) => console.error(`[backend] ${data.toString().trim()}`));
  rubyServer.on('error', (error) => console.error('No se pudo iniciar el backend:', error));
}
function waitForBackend(): Promise<void> {
  const deadline = Date.now() + 15000;
  return new Promise((resolve, reject) => {
    const check = () => {
      const request = http.get('http://127.0.0.1:4567/students', (response) => {
        response.resume();
        if (response.statusCode === 200) {
          resolve();
        } else {
          retry(new Error(`El backend respondió con HTTP ${response.statusCode}`));
        }
      });
      request.setTimeout(1000, () => request.destroy(new Error('Tiempo de espera agotado')));
      request.on('error', retry);
    };
    const retry = (error: Error) => {
      if (Date.now() >= deadline) {
        reject(new Error(`El backend no estuvo disponible: ${error.message}`));
        return;
      }
      setTimeout(check, 300);
    };
    check();
  });
}
function createWindow() {
  const win = new BrowserWindow({ width: 980, height: 650, webPreferences: { nodeIntegration: true, contextIsolation: false } });
  win.loadFile(path.join(__dirname, '../index.html'));
}
app.whenReady().then(async () => {
  startRubyBackend();
  try {
    await waitForBackend();
    createWindow();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    dialog.showErrorBox('Error al iniciar', message);
    app.quit();
  }
});
app.on('will-quit', () => {
  if (!rubyServer) return;
  if (process.platform === 'win32' && rubyServer.pid) {
    spawn('taskkill', ['/pid', String(rubyServer.pid), '/t', '/f'], { windowsHide: true });
  } else {
    rubyServer.kill();
  }
});
