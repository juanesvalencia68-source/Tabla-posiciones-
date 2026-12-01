/**
 * Smart TV Keep-Awake Manager
 * Prevents Smart TV screensavers and auto-standby by combining:
 * 1. Screen Wake Lock API (with auto-reacquire on visibility/release)
 * 2. Looping muted hardware-decoded H.264 video (/tv-keepalive.mp4)
 *    which triggers OS-level "active video playback" on Samsung Tizen,
 *    LG webOS, Android TV / Google TV, Fire TV, and Safari.
 * 3. Periodic self-healing watchdog + first-interaction unlock retry.
 */

class TvKeepAwakeManager {
  private enabled = false;
  private wakeLock: WakeLockSentinel | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private watchdogTimer: ReturnType<typeof setInterval> | null = null;
  private listenersAttached = false;

  private readonly handleVisibilityOrFocus = () => {
    if (!this.enabled) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void this.ensureActive();
    }
  };

  private readonly handleUserGesture = () => {
    if (!this.enabled) return;
    void this.ensureActive();
  };

  private readonly handleWakeLockRelease = () => {
    this.wakeLock = null;
    if (this.enabled && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      // Gently attempt to re-acquire wake lock shortly after release
      setTimeout(() => {
        if (this.enabled) {
          void this.requestWakeLock();
        }
      }, 1000);
    }
  };

  private async requestWakeLock(): Promise<boolean> {
    if (typeof navigator === 'undefined') return false;
    const wakeLockApi = navigator.wakeLock;
    if (!wakeLockApi || typeof wakeLockApi.request !== 'function') {
      return false;
    }
    if (this.wakeLock && !this.wakeLock.released) {
      return true;
    }
    try {
      const sentinel = await wakeLockApi.request('screen');
      this.wakeLock = sentinel;
      sentinel.addEventListener('release', this.handleWakeLockRelease);
      return true;
    } catch {
      return false;
    }
  }

  private ensureVideoElement(): HTMLVideoElement | null {
    if (typeof document === 'undefined' || !document.body) return null;
    if (this.videoEl && document.body.contains(this.videoEl)) {
      return this.videoEl;
    }

    const video = document.createElement('video');
    video.src = '/tv-keepalive.mp4';
    video.loop = true;
    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;

    // Must remain rendered inside the viewport (never display:none) so Smart TV OS keeps decoder active
    video.style.position = 'fixed';
    video.style.right = '0';
    video.style.bottom = '0';
    video.style.width = '2px';
    video.style.height = '2px';
    video.style.opacity = '0.004';
    video.style.pointerEvents = 'none';
    video.style.zIndex = '0';

    document.body.appendChild(video);
    this.videoEl = video;
    return video;
  }

  private async startVideoKeepAlive(): Promise<boolean> {
    const video = this.ensureVideoElement();
    if (!video) return false;
    if (!video.paused && !video.ended && video.readyState >= 2) {
      return true;
    }
    try {
      video.muted = true;
      await video.play();
      return true;
    } catch {
      return false;
    }
  }

  private async ensureActive(): Promise<void> {
    if (!this.enabled) return;
    await Promise.allSettled([this.requestWakeLock(), this.startVideoKeepAlive()]);
  }

  private attachListeners() {
    if (this.listenersAttached || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.listenersAttached = true;
    document.addEventListener('visibilitychange', this.handleVisibilityOrFocus);
    window.addEventListener('focus', this.handleVisibilityOrFocus);
    window.addEventListener('pointerdown', this.handleUserGesture, { passive: true });
    window.addEventListener('touchstart', this.handleUserGesture, { passive: true });
    window.addEventListener('keydown', this.handleUserGesture, { passive: true });
    window.addEventListener('click', this.handleUserGesture, { passive: true });
  }

  private detachListeners() {
    if (!this.listenersAttached || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.listenersAttached = false;
    document.removeEventListener('visibilitychange', this.handleVisibilityOrFocus);
    window.removeEventListener('focus', this.handleVisibilityOrFocus);
    window.removeEventListener('pointerdown', this.handleUserGesture);
    window.removeEventListener('touchstart', this.handleUserGesture);
    window.removeEventListener('keydown', this.handleUserGesture);
    window.removeEventListener('click', this.handleUserGesture);
  }

  public enable(): void {
    this.enabled = true;
    this.attachListeners();
    void this.ensureActive();

    if (!this.watchdogTimer) {
      // Watchdog every 30s re-checks wakeLock and looping video in case TV browser suspended them
      this.watchdogTimer = setInterval(() => {
        if (this.enabled && typeof document !== 'undefined' && document.visibilityState === 'visible') {
          void this.ensureActive();
        }
      }, 30000);
    }
  }

  public disable(): void {
    this.enabled = false;
    this.detachListeners();

    if (this.watchdogTimer) {
      clearInterval(this.watchdogTimer);
      this.watchdogTimer = null;
    }

    if (this.wakeLock) {
      try {
        this.wakeLock.removeEventListener('release', this.handleWakeLockRelease);
        void this.wakeLock.release();
      } catch {
        // ignore release errors
      }
      this.wakeLock = null;
    }

    if (this.videoEl) {
      try {
        this.videoEl.pause();
        this.videoEl.removeAttribute('src');
        this.videoEl.load();
        this.videoEl.remove();
      } catch {
        // ignore cleanup errors
      }
      this.videoEl = null;
    }
  }
}

export const tvKeepAwake = new TvKeepAwakeManager();
