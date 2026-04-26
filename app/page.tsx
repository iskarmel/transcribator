'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

type Status = 'idle' | 'recording' | 'done' | 'processing' | 'translating';
type Lang = 'en-US' | 'ru-RU';
type TargetLang = 'English' | 'Russian' | 'Chinese' | 'German' | 'Italian' | 'Spanish' | 'French';

// ── Filler words ────────────────────────────────────────────────────────────
const FILLER_EN = ['um', 'uh', 'er', 'ah', 'like', 'you know', 'i mean', 'sort of', 'kind of', 'basically', 'literally', 'actually', 'so', 'well', 'right', 'okay', 'ok', 'just', 'yeah', 'yep'];
const FILLER_RU = ['ну', 'эм', 'э', 'ах', 'вот', 'значит', 'типа', 'как бы', 'короче', 'собственно', 'в общем', 'ладно', 'да', 'нет'];
const PROFANITY_EN = ['fuck', 'shit', 'ass', 'damn', 'crap', 'hell', 'bitch', 'bastard'];
const PROFANITY_RU = ['хуй', 'пизда', 'ёбаный', 'блядь', 'блять', 'сука', 'ебать', 'нахуй', 'пиздец', 'хуйня'];

// ── Clean ───────────────────────────────────────────────────────────────────
function cleanText(text: string, lang: Lang): string {
  let result = text;
  const fillers = lang === 'ru-RU' ? FILLER_RU : FILLER_EN;
  const profanity = lang === 'ru-RU' ? PROFANITY_RU : PROFANITY_EN;

  profanity.forEach((word) => {
    const re = new RegExp(`\\b${word}\\b`, 'gi');
    result = result.replace(re, '*'.repeat(word.length));
  });
  fillers.forEach((filler) => {
    const re = new RegExp(`\\b${filler}\\b[,.]?\\s*`, 'gi');
    result = result.replace(re, ' ');
  });
  result = result.replace(/\s{2,}/g, ' ').trim();
  result = result.replace(/(^|\.\s+)([a-zа-яё])/gu, (_, sep, char) => sep + char.toUpperCase());
  if (result.length > 0) result = result.charAt(0).toUpperCase() + result.slice(1);
  return result;
}

// ── Summarise ───────────────────────────────────────────────────────────────
function summariseText(text: string, lang: Lang): string {
  if (!text.trim()) return '';
  const sentences = text.match(/[^.!?]+[.!?]*/g) ?? [text];
  const highlights: string[] = [];

  const numberMatches = text.match(
    /\b\d[\d,.]*(?: ?(?:миллион|миллиард|тысяч|млн|млрд|тыс|million|billion|thousand|k|m|%|percent|dollars?|usd|eur|hrs?|hours?|mins?|minutes?|days?|weeks?|months?|years?))?\b/gi
  );
  if (numberMatches) highlights.push(...numberMatches.filter((v, i, a) => a.indexOf(v) === i));

  const keyWords = lang === 'ru-RU'
    ? /\b(важно|главное|ключевой|необходимо|нужно|итого|вывод|цель|задача|план|результат|увеличить|уменьшить|достичь|срок)\b/i
    : /\b(important|key|main|critical|must|should|need|result|conclusion|goal|objective|action|note|total|deadline|target|plan|strategy)\b/i;

  const important = sentences.filter(s => /\d/.test(s) || keyWords.test(s));
  let summary = important.length > 0 ? important.join(' ') : sentences.slice(0, 2).join(' ').trim();

  if (highlights.length > 0) {
    const label = lang === 'ru-RU' ? 'Ключевые цифры' : 'Key figures';
    summary += `\n\n${label}: (${highlights.slice(0, 6).join(', ')})`;
  }
  return summary.trim();
}


// ── Translation ─────────────────────────────────────────────────────────────
async function translateText(text: string, targetLanguage: string): Promise<string> {
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'x-user-id': 'd7637cc8-8d0d-458b-9602-0ca048d21c83' // Specific Demo UUID
    },
    body: JSON.stringify({ text, targetLanguage }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Translation request failed');
  }

  const data = await res.json();
  return data.translation;
}

// ── UI text by language ──────────────────────────────────────────────────────
const UI = {
  'en-US': {
    title: 'Transcribator',
    subtitle: 'Voice → Text, instantly',
    tapStart: 'Tap the button to start recording',
    tapStop: 'Tap to stop recording',
    tapAgain: 'Tap to record again',
    transcript: 'Transcript',
    words: (n: number) => `${n} ${n === 1 ? 'word' : 'words'}`,
    placeholder: 'Your transcription will appear here…\nYou can also type or paste text directly.',
    clean: '✨ Clean',
    summarize: '📋 Summarize',
    translate: '🌐 Translate',
    copy: '📋 Copy',
    share: '↗ Share / Save',
    clear: '🗑️ Clear',
    tip: '✨ Clean removes filler words (um, uh, like…) and profanity.\n📋 Summarize extracts key sentences and highlights numbers.\n🌐 Translate translates text to selected language.\n↗ Share opens the native share sheet on mobile, or saves a .txt file on desktop.',
    status: { idle: 'Ready', recording: 'Recording', done: 'Done', processing: 'Processing…', translating: 'Translating…' },
    toast: { nothing: 'Nothing to process', copied: '📋 Copied!', cleaned: '✨ Cleaned', summarized: '📋 Summary ready', translated: '🌐 Translated', cleared: '🗑️ Cleared', micError: '❌ Mic error', noSupport: '❌ Speech recognition not supported', transError: '❌ Translation error' },
  },
  'ru-RU': {
    title: 'Транскрибатор',
    subtitle: 'Голос → Текст, мгновенно',
    tapStart: 'Нажмите кнопку для записи',
    tapStop: 'Нажмите для остановки',
    tapAgain: 'Нажмите для новой записи',
    transcript: 'Стенограмма',
    words: (n: number) => `${n} ${n === 1 ? 'слово' : n < 5 ? 'слова' : 'слов'}`,
    placeholder: 'Ваш текст появится здесь…\nМожно также ввести или вставить текст напрямую.',
    clean: '✨ Фильтровать',
    summarize: '📋 Резюме',
    translate: '🌐 Перевести',
    copy: '📋 Копия',
    share: '💾 Сохранить',
    clear: '🗑️ Очистить',
    tip: '✨ Фильтровать убирает слова-паразиты (ну, эм, типа…) и ненормативную лексику.\n📋 Резюме выделяет ключевые предложения и цифры.\n🌐 Перевести переводит текст на выбранный язык.\n💾 Сохранить скачивает текстовый файл (на ПК) или открывает меню отправки (на телефоне).',
    status: { idle: 'Готово', recording: 'Запись', done: 'Готово', processing: 'Обработка…', translating: 'Перевод…' },
    toast: { nothing: 'Нечего обрабатывать', copied: '📋 Скопировано!', cleaned: '✨ Отфильтровано', summarized: '📋 Резюме готово', translated: '🌐 Переведено', cleared: '🗑️ Очищено', micError: '❌ Ошибка микрофона', noSupport: '❌ Распознавание речи не поддерживается', transError: '❌ Ошибка перевода' },
  },
};

const TARGET_LANGUAGES = [
  { id: 'English', label: '🇬🇧 EN' },
  { id: 'Russian', label: '🇷🇺 RU' },
  { id: 'Chinese', label: '🇨🇳 ZH' },
  { id: 'German', label: '🇩🇪 DE' },
  { id: 'Italian', label: '🇮🇹 IT' },
  { id: 'Spanish', label: '🇪🇸 ES' },
  { id: 'French', label: '🇫🇷 FR' },
] as const;

// ── Component ────────────────────────────────────────────────────────────────
export default function Home() {
  const [status, setStatus] = useState<Status>('idle');
  const [lang, setLang] = useState<Lang>('ru-RU');
  const [targetLang, setTargetLang] = useState<TargetLang>('English');
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [toastShow, setToastShow] = useState(false);
  const [timer, setTimer] = useState(0);

  const displayText = transcript + interimText;

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const t = UI[lang];

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastShow(true);
    setTimeout(() => setToastShow(false), 2800);
  }, []);

  useEffect(() => {
    if (status === 'recording') {
      timerRef.current = setInterval(() => setTimer((s) => s + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [status]);

  // Auto-scroll transcription area
  useEffect(() => {
    if (textareaRef.current) {
      const el = textareaRef.current;
      // Use requestAnimationFrame to ensure the DOM has updated before calculating scrollHeight
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }, [displayText]);

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const startRecording = useCallback(() => {
    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      showToast(t.toast.noSupport);
      return;
    }

    const launchRecognition = () => {
      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setStatus('recording');

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let final = '';
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const seg = event.results[i][0].transcript;
          if (event.results[i].isFinal) final += seg + ' ';
          else interim += seg;
        }
        if (final) setTranscript((prev) => prev + final);
        setInterimText(interim);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        if (event.error !== 'no-speech') {
          console.error('Speech recognition error:', event.error);
        }
        const msgs: Record<string, string> = {
          'not-allowed': lang === 'ru-RU' ? '❌ Нет доступа к микрофону' : '❌ Microphone permission denied',
          'network': lang === 'ru-RU' ? '❌ Нет интернета для распознавания' : '❌ No internet connection for recognition',
          'no-speech': lang === 'ru-RU' ? '⚠️ Речь не обнаружена' : '⚠️ No speech detected',
          'aborted': '',
        };
        const msg = msgs[event.error] ?? `${t.toast.micError}: ${event.error}`;
        if (msg) showToast(msg);
        setStatus('idle');
      };

      recognition.onend = () => {
        setInterimText('');
        setStatus((prev) => (prev === 'recording' ? 'done' : prev));
      };

      recognitionRef.current = recognition;
      recognition.start();
    };

    launchRecognition();
  }, [lang, showToast, t.toast]);

  const stopRecording = useCallback(() => { recognitionRef.current?.stop(); }, []);

  const handleRecordBtn = () => {
    if (status === 'recording') stopRecording();
    else { 
      setTranscript(''); 
      setInterimText(''); 
      setTimer(0);
      startRecording(); 
    }
  };

  const toggleLang = () => {
    if (status === 'recording') stopRecording();
    setLang((l) => l === 'en-US' ? 'ru-RU' : 'en-US');
    setTranscript('');
    setInterimText('');
    setStatus('idle');
  };

  const handleClean = () => {
    if (!transcript.trim()) { showToast(t.toast.nothing); return; }
    setStatus('processing');
    setTimeout(() => { setTranscript(cleanText(transcript, lang)); setStatus('done'); showToast(t.toast.cleaned); }, 500);
  };

  const handleSummarise = () => {
    if (!transcript.trim()) { showToast(t.toast.nothing); return; }
    setStatus('processing');
    setTimeout(() => { setTranscript(summariseText(transcript, lang)); setStatus('done'); showToast(t.toast.summarized); }, 600);
  };

  const handleTranslate = async () => {
    if (!transcript.trim()) { showToast(t.toast.nothing); return; }
    setStatus('translating');
    try {
      const result = await translateText(transcript, targetLang);
      setTranscript(result);
      setStatus('done');
      showToast(t.toast.translated);
    } catch (error: unknown) {
      console.error(error);
      setStatus('done');
      const errorMessage = error instanceof Error ? error.message : '';
      if (errorMessage.includes('402')) {
        if (confirm(lang === 'ru-RU' ? 'Недостаточно кредитов. Перейти к пополнению?' : 'Insufficient credits. Go to top-up?')) {
            window.open('https://randoran.com/dashboard', '_blank');
        }
      } else {
        showToast(t.toast.transError);
      }
    }
  };

  const handleCopy = () => {
    if (!transcript.trim()) { showToast(t.toast.nothing); return; }
    navigator.clipboard.writeText(transcript).then(() => showToast(t.toast.copied));
  };

  const handleShare = async () => {
    if (!transcript.trim()) { showToast(t.toast.nothing); return; }

    // Check if we are on a mobile device where native share makes sense
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (isMobile && navigator.share) {
      try { await navigator.share({ title: t.title, text: transcript }); } catch { /* cancelled */ }
    } else {
      // Fallback for desktop: Save as .txt file
      const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Generate filename based on date
      const dateStr = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      link.download = `transcription_${dateStr}.txt`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast(lang === 'ru-RU' ? '💾 Файл скачан в Загрузки' : '💾 File saved to Downloads');
    }
  };

  const handleClear = () => { setTranscript(''); setInterimText(''); setStatus('idle'); showToast(t.toast.cleared); };

  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
  const statusClass: Record<Status, string> = { idle: 'idle', recording: 'rec', done: 'done', processing: 'loading', translating: 'loading' };
  const isDisabled = !transcript.trim() || status === 'recording' || status === 'processing' || status === 'translating';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', padding: '1.5rem 1rem 5rem' }}>

      {/* ── Header ── */}
      <header style={{ width: '100%', maxWidth: '640px', marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: '1.375rem', fontWeight: '700', letterSpacing: '-0.03em', color: 'var(--text-primary)' }}>
            🎙 {t.title}
          </h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>{t.subtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {/* Language toggle */}
          <button
            id="lang-toggle"
            onClick={toggleLang}
            style={{
              background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)',
              padding: '0.3rem 0.75rem', borderRadius: '100px', fontSize: '0.8rem', fontWeight: '600',
              cursor: 'pointer', transition: 'all 0.18s', letterSpacing: '0.03em',
            }}
          >
            {lang === 'ru-RU' ? '🇷🇺 RU' : '🇬🇧 EN'}
          </button>
          <span className={`status-badge ${statusClass[status]}`}>
            <span className={`status-dot${status === 'recording' ? ' pulse' : ''}`} />
            {t.status[status]}
          </span>
        </div>
      </header>

      {/* ── Main Card ── */}
      <main style={{ width: '100%', maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

        {/* Record */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
          <button
            id="record-button"
            className={`record-btn ${status === 'recording' ? 'recording' : 'idle'}`}
            onClick={handleRecordBtn}
            aria-label={status === 'recording' ? 'Stop' : 'Record'}
          >
            {status === 'recording' ? (
              <div className="wave-bars">{[0, 1, 2, 3, 4].map(i => <div key={i} className="wave-bar" />)}</div>
            ) : (
              <svg className="mic-icon" viewBox="0 0 24 24">
                <path d="M12 1a4 4 0 0 0-4 4v7a4 4 0 0 0 8 0V5a4 4 0 0 0-4-4zm-2 4a2 2 0 0 1 4 0v7a2 2 0 0 1-4 0V5zM6.5 10A.5.5 0 0 0 6 10.5a6 6 0 0 0 5.5 5.98V18H9a.5.5 0 0 0 0 1h6a.5.5 0 0 0 0-1h-2.5v-1.52A6 6 0 0 0 18 10.5a.5.5 0 0 0-1 0 5 5 0 0 1-10 0 .5.5 0 0 0-.5-.5z" />
              </svg>
            )}
          </button>
          {status === 'recording' && (
            <span style={{ fontSize: '1.5rem', fontWeight: '600', fontVariantNumeric: 'tabular-nums', color: 'var(--red)', letterSpacing: '0.04em' }}>
              {formatTime(timer)}
            </span>
          )}
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            {status === 'recording' ? t.tapStop : status === 'done' ? t.tapAgain : t.tapStart}
          </p>
        </div>

        {/* Transcript */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.transcript}</span>
            {wordCount > 0 && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.words(wordCount)}</span>}
          </div>
          {status === 'processing' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', padding: '0.5rem 0' }}>
              {[100, 75, 55].map((w, i) => <div key={i} className="shimmer" style={{ width: `${w}%` }} />)}
            </div>
          ) : (
            <textarea
              id="transcript-area"
              ref={textareaRef}
              className="transcript-area"
              value={displayText}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={t.placeholder}
              rows={8}
            />
          )}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <button id="clean-button" className="btn btn-primary" onClick={handleClean} disabled={isDisabled}>{t.clean}</button>
          <button id="summarise-button" className="btn btn-primary" onClick={handleSummarise} disabled={isDisabled}>{t.summarize}</button>
        </div>

        {/* Translation Row */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value as TargetLang)}
            disabled={isDisabled}
            style={{
              flex: '1', padding: '0.75rem', borderRadius: '0.75rem',
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              color: 'var(--text-primary)', fontSize: '0.9rem',
              outline: 'none', cursor: isDisabled ? 'not-allowed' : 'pointer'
            }}
          >
            {TARGET_LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label} ({l.id})</option>)}
          </select>
          <button
            id="translate-button"
            className="btn btn-primary"
            onClick={handleTranslate}
            disabled={isDisabled}
            style={{ flex: '2', background: 'var(--accent)', color: '#fff', border: 'none' }}
          >
            {t.translate}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
          <button id="copy-button" className="btn btn-ghost" onClick={handleCopy} disabled={!transcript.trim()}>{t.copy}</button>
          <button id="share-button" className="btn btn-success" onClick={handleShare} disabled={!transcript.trim()}>{t.share}</button>
          <button id="clear-button" className="btn btn-danger" onClick={handleClear} disabled={!transcript.trim() && status === 'idle'}>{t.clear}</button>
        </div>

        {/* Tip */}
        <div style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)', borderRadius: '0.875rem', padding: '1rem 1.25rem' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
            {t.tip.split('\n').map((line, i) => {
              const [bold, ...rest] = line.split(' ');
              return <span key={i}><strong style={{ color: 'var(--accent-light)' }}>{bold}</strong>{' ' + rest.join(' ')}{i < 2 ? '\n' : ''}</span>;
            })}
          </p>
        </div>
      </main>

      {/* Toast */}
      <div className={`toast${toastShow ? ' show' : ''}`} role="status" aria-live="polite">{toastMsg}</div>
    </div>
  );
}
