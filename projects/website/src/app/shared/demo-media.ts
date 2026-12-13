/**
 * Media for the docs demos, made at run time so the site ships no media files and has no licence to track.
 * Everything here needs a browser (Blob, canvas, MediaRecorder) and returns null when the browser cannot do it.
 */

const NOTES: Record<string, number> = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25 };

/** A short mono 16-bit WAV with a simple tune; `shift` changes the pitch (in semitones) so playlist items sound different. */
export function makeToneWav(seconds = 9, shift = 0): Blob {
  const rate = 22050;
  const tune = ['C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'D4', 'F4', 'A4', 'B4', 'A4', 'F4'];
  const noteLen = seconds / tune.length;
  const total = Math.floor(seconds * rate);
  const data = new DataView(new ArrayBuffer(44 + total * 2));
  const write = (o: number, s: string) => [...s].forEach((c, i) => data.setUint8(o + i, c.charCodeAt(0)));
  write(0, 'RIFF');
  data.setUint32(4, 36 + total * 2, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, rate, true);
  data.setUint32(28, rate * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  write(36, 'data');
  data.setUint32(40, total * 2, true);
  for (let i = 0; i < total; i++) {
    const t = i / rate;
    const n = Math.min(tune.length - 1, Math.floor(t / noteLen));
    const local = t - n * noteLen;
    const f = NOTES[tune[n]] * Math.pow(2, shift / 12);
    const env = Math.min(1, local * 40) * Math.exp(-local * 2.2);
    const v = (Math.sin(2 * Math.PI * f * t) * 0.7 + Math.sin(4 * Math.PI * f * t) * 0.2) * env * 0.6;
    data.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true);
  }
  return new Blob([data], { type: 'audio/wav' });
}

/** A WebVTT file for the demo video, in two languages. */
export function makeVtt(lang: 'en' | 'es'): Blob {
  const en = ['Welcome to the Tesserang media player.', 'These captions are plain WebVTT text.', 'They are parsed by tngParseVtt<br>and drawn by the player itself.', 'Press C to switch them on and off.'];
  const es = ['Bienvenido al reproductor de Tesserang.', 'Estos subtitulos son texto WebVTT.', 'Los analiza tngParseVtt\ny los dibuja el propio reproductor.', 'Pulse C para activarlos o apagarlos.'];
  const lines = lang === 'en' ? en : es;
  const stamp = (s: number) => `00:${String(Math.floor(s)).padStart(2, '0')}.${String(Math.round((s % 1) * 1000)).padStart(3, '0')}`;
  const body = lines.map((l, i) => `${i + 1}\n${stamp(i * 2.4 + 0.2)} --> ${stamp(i * 2.4 + 2.3)}\n${l.replace('<br>', '\n')}`).join('\n\n');
  return new Blob([`WEBVTT\n\n${body}\n`], { type: 'text/vtt' });
}

/** Records a few seconds of an animated canvas to a WebM blob; resolves to null where MediaRecorder or WebM is not available. */
export function makeVideo(seconds = 10): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
      if (!ctx || !type || !canvas.captureStream) return resolve(null);
      const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 1_200_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      rec.onerror = () => resolve(null);
      const start = performance.now();
      const draw = () => {
        const t = (performance.now() - start) / 1000;
        const g = ctx.createLinearGradient(0, 0, 640, 360);
        g.addColorStop(0, `hsl(${(200 + t * 20) % 360} 70% 32%)`);
        g.addColorStop(1, `hsl(${(260 + t * 20) % 360} 70% 18%)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 640, 360);
        for (let i = 0; i < 6; i++) {
          const x = 320 + Math.cos(t * 1.2 + i * 1.05) * (110 + i * 22);
          const y = 180 + Math.sin(t * 1.6 + i * 1.05) * (60 + i * 12);
          ctx.beginPath();
          ctx.arc(x, y, 18 + i * 3, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${40 + i * 40} 90% 62% / 0.85)`;
          ctx.fill();
        }
        ctx.fillStyle = '#fff';
        ctx.font = '600 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Demo clip  ${t.toFixed(1)} s`, 320, 52);
        // A timer, not requestAnimationFrame: frames stop in a hidden tab and the clip would never finish.
        if (t < seconds) setTimeout(draw, 33);
        else rec.stop();
      };
      rec.start(250);
      draw();
    } catch {
      resolve(null);
    }
  });
}

/** A picture for the cropper demo, drawn on a canvas: sky, sun, hills and a tilted sign so rotation is easy to see. */
export function makePicture(width = 1600, height = 1000): Promise<Blob | null> {
  return new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const x = c.getContext('2d');
    if (!x) return resolve(null);
    const sky = x.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#1e3a8a');
    sky.addColorStop(0.55, '#f59e0b');
    sky.addColorStop(1, '#fde68a');
    x.fillStyle = sky;
    x.fillRect(0, 0, width, height);
    x.fillStyle = '#fff7d6';
    x.beginPath();
    x.arc(width * 0.7, height * 0.42, height * 0.1, 0, Math.PI * 2);
    x.fill();
    const hills = ['#7c3aed', '#4c1d95', '#1e1b4b'];
    hills.forEach((col, i) => {
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(0, height);
      for (let px = 0; px <= width; px += 40) x.lineTo(px, height * (0.62 + i * 0.1) + Math.sin(px / (180 - i * 30) + i) * height * 0.05);
      x.lineTo(width, height);
      x.fill();
    });
    x.fillStyle = '#fff';
    x.font = `700 ${height * 0.1}px system-ui, sans-serif`;
    x.textAlign = 'center';
    x.fillText('Tesserang', width * 0.3, height * 0.3);
    x.strokeStyle = '#fff';
    x.lineWidth = 6;
    x.strokeRect(width * 0.05, height * 0.05, width * 0.9, height * 0.9);
    c.toBlob((b) => resolve(b), 'image/png');
  });
}
