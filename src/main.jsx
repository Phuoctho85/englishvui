import React from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import '@fontsource/baloo-2/500.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './index.css';
import App from './App.jsx';

// WebView của Android không có window.speechSynthesis: thay bằng giọng đọc gốc của máy qua plugin, App.jsx giữ nguyên.
if (Capacitor.isNativePlatform()) {
  class Utterance { constructor(text) { this.text = text; this.lang = 'en-US'; this.rate = 1; this.voice = null; } }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true });
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: {
      getVoices: () => [],
      cancel: () => {}, // queueStrategy 0 (Flush) tự ngắt câu đang đọc
      speak: u => TextToSpeech.speak({ text: u.text, lang: u.lang, rate: u.rate, queueStrategy: 0 }).catch(() => {}),
    },
  });
} else if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

createRoot(document.getElementById('root')).render(<App />);
