import { useCallback, useEffect, useRef, useState } from 'react';

export function A11yPanel({ open, settings, onUpdate, onReset, stats }) {
  const [tab, setTab] = useState('a11y');
  const [showShortcuts, setShowShortcuts] = useState(false);

  if (!open) return null;

  const toggle = (key) => onUpdate({ ...settings, [key]: !settings[key] });
  const adjustScale = (delta) =>
    onUpdate({
      ...settings,
      scale: Math.max(85, Math.min(130, settings.scale + delta)),
    });

  return (
    <section id="a11y-panel" className="a11y-panel awk-sheet" role="dialog" aria-label="Accessibility and Insights">
      <div className="a11y-tabs">
        <button
          type="button"
          className={`a11y-tab ${tab === 'a11y' ? 'is-active' : ''}`}
          onClick={() => setTab('a11y')}
        >
          Accessibility
        </button>
        <button
          type="button"
          className={`a11y-tab ${tab === 'insights' ? 'is-active' : ''}`}
          onClick={() => setTab('insights')}
        >
          Insights
        </button>
      </div>

      {tab === 'a11y' ? (
        <div>
          <div className="a11y-row">
            <span>Text size</span>
            <div className="a11y-stepper">
              <button type="button" aria-label="Decrease text size" onClick={() => adjustScale(-5)}>
                −
              </button>
              <span>{settings.scale}%</span>
              <button type="button" aria-label="Increase text size" onClick={() => adjustScale(5)}>
                +
              </button>
            </div>
          </div>
          {[
            ['textSpacing', 'Text spacing'],
            ['highContrast', 'High contrast'],
            ['underlineLinks', 'Underline links'],
            ['focusOutline', 'Focus outline'],
            ['standardCursor', 'Standard cursor'],
            ['reduceMotion', 'Reduce motion'],
            ['pause3D', 'Pause 3D background'],
            ['keyboardShortcuts', 'Keyboard shortcuts'],
          ].map(([key, label]) => (
            <div key={key} className="a11y-row">
              <span>{label}</span>
              <button
                type="button"
                className={`a11y-state ${settings[key] ? 'is-on' : ''}`}
                onClick={() => toggle(key)}
              >
                {settings[key] ? '• On' : 'Off'}
              </button>
            </div>
          ))}

          <button
            type="button"
            className="a11y-footer-btn"
            onClick={() => setShowShortcuts((v) => !v)}
          >
            Keyboard shortcut list ?
          </button>
          {showShortcuts && (
            <div style={{ marginTop: '0.5rem', color: 'var(--text-muted)', fontSize: '0.72rem', lineHeight: 1.55 }}>
              <div>T — Toggle Tour</div>
              <div>M — Mute / Unmute Audio</div>
              <div>A — Toggle Accessibility</div>
              <div>Esc — Close Panels</div>
            </div>
          )}
          <button type="button" className="a11y-footer-btn" onClick={onReset}>
            Reset settings
          </button>
        </div>
      ) : (
        <div style={{ color: 'var(--text-body)', lineHeight: 1.5 }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginBottom: '0.75rem' }}>
            Local session insights only. Nothing is sent externally.
          </p>
          <div className="a11y-row">
            <span>Session time</span>
            <span>{stats.minutes} min</span>
          </div>
          <div className="a11y-row">
            <span>Scroll depth</span>
            <span>{stats.scrollPct}%</span>
          </div>
          <div className="a11y-row">
            <span>Interactions</span>
            <span>{stats.interactions}</span>
          </div>
        </div>
      )}
    </section>
  );
}

export function ContactModal({ open, onClose, onOpenLegal }) {
  const [form, setForm] = useState({ name: '', brand: '', email: '', phone: '', details: '', budget: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Please enter your name.';
    if (!form.brand.trim()) next.brand = 'Please enter your brand name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = 'Please enter a valid email.';
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) next.phone = 'Enter 7–15 digits.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await fetch('https://formsubmit.co/ajax/hello@writopedia.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: `New Project Inquiry from ${form.name} (${form.brand})`,
          ...form,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.success === false || data?.success === 'false') {
        throw new Error('Failed');
      }
      setForm({ name: '', brand: '', email: '', phone: '', details: '', budget: '' });
      setStatus({ kind: 'success', text: 'Sent to hello@writopedia.com. We will reply shortly.' });
    } catch {
      setStatus({ kind: 'error', text: 'Could not send right now. Please email hello@writopedia.com directly.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title" onClick={onClose}>
      <div className="modal-card awk-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 id="contact-modal-title">Have a project in mind?</h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className="contact-field">
            <label htmlFor="c-name">Your name *</label>
            <input
              id="c-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Enter your full name"
            />
            {errors.name && <span className="contact-field__err">{errors.name}</span>}
          </div>

          <div className="contact-field">
            <label htmlFor="c-brand">Brand name *</label>
            <input
              id="c-brand"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="Company or brand"
            />
            {errors.brand && <span className="contact-field__err">{errors.brand}</span>}
          </div>

          <div className="contact-field">
            <label htmlFor="c-email">E-mail *</label>
            <input
              id="c-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@company.com"
            />
            {errors.email && <span className="contact-field__err">{errors.email}</span>}
          </div>

          <div className="contact-field">
            <label htmlFor="c-phone">Mobile Number *</label>
            <input
              id="c-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
            />
            {errors.phone && <span className="contact-field__err">{errors.phone}</span>}
          </div>

          <div className="contact-field">
            <label htmlFor="c-details">Project details</label>
            <textarea
              id="c-details"
              rows={3}
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder="AI visuals, 3D product renders, brand film, or automation..."
            />
          </div>

          <div className="contact-field">
            <label htmlFor="c-budget">Budget range</label>
            <input
              id="c-budget"
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
              placeholder="Estimated budget or timeline"
            />
          </div>

          <button type="submit" className="pill-btn pill-btn--solid" disabled={submitting} style={{ alignSelf: 'flex-start', padding: '0.65rem 1.4rem' }}>
            {submitting ? 'Sending...' : 'Send Message'}
          </button>

          {status && <div className={`contact-status is-${status.kind}`}>{status.text}</div>}

          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            By submitting, you agree to our{' '}
            <button
              type="button"
              style={{ textDecoration: 'underline', color: 'var(--color-primary-dark)' }}
              onClick={() => onOpenLegal('terms')}
            >
              Terms
            </button>{' '}
            and{' '}
            <button
              type="button"
              style={{ textDecoration: 'underline', color: 'var(--color-primary-dark)' }}
              onClick={() => onOpenLegal('privacy')}
            >
              Privacy Policy
            </button>
            .
          </p>
        </form>
      </div>
    </div>
  );
}

function formatVideoTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 2, 0.75];

export function ShowreelModal({ open, onClose, src = '/videos/showreel.mp4', poster = '/videos/showreel-poster.webp' }) {
  const cardRef = useRef(null);
  const stageRef = useRef(null);
  const videoRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [videoAspect, setVideoAspect] = useState(16 / 9);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canPiP =
    typeof document !== 'undefined' &&
    Boolean(document.pictureInPictureEnabled) &&
    typeof HTMLVideoElement !== 'undefined' &&
    Boolean(HTMLVideoElement.prototype?.requestPictureInPicture);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      if (v.ended) v.currentTime = 0;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !v.muted;
    v.muted = nextMuted;
    if (!nextMuted && v.volume === 0) {
      v.volume = 0.7;
      setVolume(0.7);
    }
    setMuted(nextMuted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const target = stageRef.current?.closest('.showreel-player-shell') || videoRef.current;
    const v = videoRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
      return;
    }
    if (target.requestFullscreen) {
      target.requestFullscreen().catch(() => {
        v?.webkitEnterFullscreen?.();
      });
    } else if (v?.webkitEnterFullscreen) {
      v.webkitEnterFullscreen();
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const v = videoRef.current;
    setIsEnded(false);
    setIsBuffering(true);
    setCurrentTime(0);
    setBufferedPct(0);
    setPlaybackRate(1);
    if (v) {
      v.volume = volume;
      v.muted = muted;
      v.playbackRate = 1;
      v.play().catch(() => {
        // Fallback to muted autoplay if audio policy blocks initial sound
        if (!v) return;
        v.muted = true;
        setMuted(true);
        v.play().catch(() => {});
      });
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
        return;
      }
      const tag = document.activeElement?.tagName;
      const inRange = tag === 'INPUT' && document.activeElement?.type === 'range';
      const inButton = tag === 'BUTTON';
      if ((e.code === 'Space' && !inButton && !inRange) || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (!inRange && e.key === 'ArrowRight' && videoRef.current) {
        e.preventDefault();
        videoRef.current.currentTime = Math.min(videoRef.current.duration || 0, videoRef.current.currentTime + 5);
      } else if (!inRange && e.key === 'ArrowLeft' && videoRef.current) {
        e.preventDefault();
        videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
      }
    };

    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement && cardRef.current?.contains(document.fullscreenElement)) {
        document.exitFullscreen?.().catch(() => {});
      }
      if (v) {
        v.pause();
      }
    };
  }, [open, onClose, togglePlay, toggleMute, toggleFullscreen]);

  if (!open) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
    if (v.videoWidth > 0 && v.videoHeight > 0) {
      setVideoAspect(v.videoWidth / v.videoHeight);
    }
  };

  const handleProgress = () => {
    const v = videoRef.current;
    if (!v || !v.duration || !v.buffered?.length) return;
    const end = v.buffered.end(v.buffered.length - 1);
    setBufferedPct(Math.min(100, (end / v.duration) * 100));
  };

  const handleSeek = (e) => {
    const v = videoRef.current;
    const next = Number(e.target.value);
    if (!v || !Number.isFinite(next)) return;
    v.currentTime = next;
    setCurrentTime(next);
    if (next < (v.duration || 0)) setIsEnded(false);
  };

  const handleVolumeChange = (e) => {
    const v = videoRef.current;
    const nextVol = Number(e.target.value);
    if (!v || !Number.isFinite(nextVol)) return;
    v.volume = nextVol;
    v.muted = nextVol === 0;
    setVolume(nextVol);
    setMuted(nextVol === 0);
  };

  const cycleSpeed = () => {
    const v = videoRef.current;
    const idx = SPEED_OPTIONS.indexOf(playbackRate);
    const nextRate = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(nextRate);
    if (v) v.playbackRate = nextRate;
  };

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (v.requestPictureInPicture) {
        await v.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP rejection gracefully
    }
  };

  return (
    <div
      className="showreel-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="showreel-modal-title"
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className={`showreel-card awk-sheet ${videoAspect < 0.9 ? 'is-portrait' : ''}`}
        style={{ '--video-aspect': String(videoAspect) }}
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="showreel-head">
          <div className="showreel-title-wrap">
            <span className="showreel-eyebrow">WRITOPEDIA · SHOWREEL</span>
            <h3 id="showreel-modal-title" className="showreel-title">
              AI Visuals &amp; Creative Reel
            </h3>
          </div>
          <button
            type="button"
            className="modal-close showreel-close"
            aria-label="Close showreel"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="showreel-player-shell">
          <div
            ref={stageRef}
            className={`showreel-stage ${isPlaying ? 'is-playing' : 'is-paused'}`}
            style={{ '--video-aspect': String(videoAspect) }}
          >
            <video
              ref={videoRef}
              className="showreel-video"
              src={src}
              poster={poster}
              preload="metadata"
              playsInline
              webkit-playsinline="true"
              onClick={togglePlay}
              onDoubleClick={toggleFullscreen}
              onLoadedMetadata={handleLoadedMetadata}
              onCanPlay={() => setIsBuffering(false)}
              onWaiting={() => setIsBuffering(true)}
              onPlaying={() => {
                setIsBuffering(false);
                setIsPlaying(true);
                setIsEnded(false);
              }}
              onPause={() => setIsPlaying(false)}
              onEnded={() => {
                setIsPlaying(false);
                setIsEnded(true);
              }}
              onTimeUpdate={() => {
                if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
              }}
              onSeeked={() => {
                if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
              }}
              onProgress={handleProgress}
            />

            {isBuffering && (
              <div className="showreel-buffer" aria-hidden="true">
                <span className="showreel-spinner" />
              </div>
            )}

            {(!isPlaying || isEnded) && !isBuffering && (
              <button
                type="button"
                className="showreel-center-play"
                aria-label={isEnded ? 'Replay showreel' : 'Play showreel'}
                onClick={togglePlay}
              >
                {isEnded ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                ) : (
                  <svg width="22" height="24" viewBox="0 0 20 22" fill="currentColor">
                    <polygon points="3,1 19,11 3,21" />
                  </svg>
                )}
              </button>
            )}
          </div>

          <div className="showreel-controls">
            <div className="showreel-progress-row">
              <div className="showreel-progress-track">
                <div className="showreel-progress-buffered" style={{ width: `${bufferedPct}%` }} />
                <div className="showreel-progress-fill" style={{ width: `${progressPct}%` }} />
                <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  step={0.05}
                  value={currentTime}
                  aria-label="Seek showreel timeline"
                  aria-valuetext={`${formatVideoTime(currentTime)} of ${formatVideoTime(duration)}`}
                  onChange={handleSeek}
                  className="showreel-scrubber"
                />
              </div>
            </div>

            <div className="showreel-actions-row">
              <div className="showreel-actions-left">
                <button
                  type="button"
                  className="showreel-btn"
                  aria-label={isPlaying ? 'Pause showreel' : isEnded ? 'Replay showreel' : 'Play showreel'}
                  onClick={togglePlay}
                >
                  {isPlaying ? (
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
                      <rect x="3" y="2.5" width="3.5" height="11" rx="0.8" />
                      <rect x="9.5" y="2.5" width="3.5" height="11" rx="0.8" />
                    </svg>
                  ) : (
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
                      <polygon points="3.5,2 14,8 3.5,14" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  className="showreel-btn"
                  aria-label={muted ? 'Unmute showreel audio' : 'Mute showreel audio'}
                  onClick={toggleMute}
                >
                  {muted || volume === 0 ? (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06m7.137 2.096a.5.5 0 0 1 0 .708L12.207 8l1.647 1.646a.5.5 0 0 1-.708.708L11.5 8.707l-1.646 1.647a.5.5 0 0 1-.708-.708L10.793 8 9.146 6.354a.5.5 0 1 1 .708-.708L11.5 7.293l1.646-1.647a.5.5 0 0 1 .708 0" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M11.536 14.01A8.47 8.47 0 0 0 14.026 8a8.47 8.47 0 0 0-2.49-6.01l-.708.707A7.48 7.48 0 0 1 13.025 8c0 2.071-.84 3.946-2.197 5.303z" />
                      <path d="M8.707 11.182A4.5 4.5 0 0 0 10.025 8a4.5 4.5 0 0 0-1.318-3.182L8 5.525A3.5 3.5 0 0 1 9.025 8 3.5 3.5 0 0 1 8 10.475zM6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06" />
                    </svg>
                  )}
                </button>

                <div className="showreel-volume-wrap">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    aria-label="Showreel volume"
                    onChange={handleVolumeChange}
                    className="showreel-volume-slider"
                  />
                </div>

                <span className="showreel-time">
                  {formatVideoTime(currentTime)} <span className="showreel-time-sep">/</span> {formatVideoTime(duration)}
                </span>
              </div>

              <div className="showreel-actions-right">
                <button
                  type="button"
                  className="showreel-speed-btn"
                  aria-label={`Playback speed ${playbackRate}x`}
                  onClick={cycleSpeed}
                >
                  {playbackRate}×
                </button>

                {canPiP && (
                  <button
                    type="button"
                    className="showreel-btn"
                    aria-label="Picture in picture"
                    onClick={togglePiP}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <rect x="12" y="11" width="7.5" height="5.5" rx="1" fill="currentColor" stroke="none" />
                    </svg>
                  </button>
                )}

                <button
                  type="button"
                  className="showreel-btn"
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  onClick={toggleFullscreen}
                >
                  {isFullscreen ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                    </svg>
                  ) : (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LegalModal({ kind, onClose }) {
  if (!kind) return null;
  const isPrivacy = kind === 'privacy';
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card awk-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{isPrivacy ? 'Privacy Policy' : 'Terms of Service'}</h3>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', fontSize: '0.875rem', lineHeight: 1.6, color: 'var(--text-body)' }}>
          {isPrivacy ? (
            <>
              <p>
                Writopedia collects your name, brand name, email, phone number, and project details solely to respond to your inquiry and prepare tailored recommendations.
              </p>
              <p>
                We never sell or rent your contact details to third parties. To update or delete your inquiry data, write to hello@writopedia.com.
              </p>
            </>
          ) : (
            <>
              <p>
                By submitting a project inquiry through Writopedia, you agree that project estimates, timelines, and deliverables remain subject to mutual scope confirmation in writing.
              </p>
              <p>
                All creative concepts, AI workflows, and proposals shared during discovery remain confidential to both parties.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
