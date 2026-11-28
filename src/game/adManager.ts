export const ADMOB_APP_ID = 'ca-app-pub-1889923922299467~1866896147';
export const ADMOB_BANNER_UNIT_ID = 'ca-app-pub-1889923922299467/8087637212';
export const ADMOB_REWARDED_UNIT_ID = 'ca-app-pub-1889923922299467/8087637212';
export const ADMOB_REWARDED_INTERSTITIAL_UNIT_ID = 'ca-app-pub-1889923922299467/9415432267';
export const ADMOB_INTERSTITIAL_UNIT_ID = 'ca-app-pub-1889923922299467/8988500399';
export const ADSENSE_CLIENT_ID = 'ca-pub-1889923922299467';

export type AdRewardKind = 'extra_heart' | 'bonus_coins';

interface AndroidAdMobBridge {
  initialize?: (appId: string) => void;
  loadRewardedAd?: (unitId: string) => void;
  showRewardedAd?: (unitId: string) => Promise<boolean> | boolean;
  loadRewardedInterstitialAd?: (unitId: string) => void;
  showRewardedInterstitialAd?: (unitId: string) => Promise<boolean> | boolean;
  loadInterstitialAd?: (unitId: string) => void;
  showInterstitialAd?: (unitId: string) => Promise<boolean> | boolean;
  showBannerAd?: (unitId: string) => void;
  hideBannerAd?: () => void;
  isRewardedAdLoaded?: () => boolean;
  isRewardedInterstitialAdLoaded?: () => boolean;
  isInterstitialAdLoaded?: () => boolean;
}

interface CapacitorAdMobPlugin {
  initialize?: (opts: { requestTrackingAuthorization?: boolean; initializeForTesting?: boolean }) => Promise<void>;
  prepareRewardVideoAd?: (opts: { adId: string }) => Promise<void>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number } | void>;
  prepareInterstitial?: (opts: { adId: string }) => Promise<void>;
  showInterstitial?: () => Promise<void>;
  addListener?: (eventName: string, handler: (info?: unknown) => void) => Promise<{ remove: () => Promise<void> }>;
}

interface AdBreakPlacementInfo {
  breakType?: string;
  breakName?: string;
  breakFormat?: string;
  breakStatus?: 'notReady' | 'timeout' | 'error' | 'noAdPreloaded' | 'frequencyCapped' | 'ignored' | 'other' | 'dismissed' | 'viewed';
}

interface AdBreakConfig {
  type: 'start' | 'pause' | 'next' | 'browse' | 'reward';
  name: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (placementInfo: AdBreakPlacementInfo) => void;
}

interface AdHostWindow extends Window {
  AndroidAdMob?: AndroidAdMobBridge;
  AdMob?: AndroidAdMobBridge;
  Capacitor?: {
    Plugins?: {
      AdMob?: CapacitorAdMobPlugin;
    };
  };
  adsbygoogle?: unknown[];
  adConfig?: (opts: {
    preloadAdBreaks?: 'on' | 'auto';
    sound?: 'on' | 'off';
    onReady?: () => void;
  }) => void;
  adBreak?: (opts: AdBreakConfig) => void;
  onAdMobRewardEarned?: (unitId?: string) => void;
  onAdMobAdDismissed?: () => void;
}

const NATIVE_BRIDGE_TIMEOUT_MS = 1600;
const H5_AD_READY_TIMEOUT_MS = 1100;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = window.setTimeout(() => reject(new Error('ad_bridge_timeout')), ms);
    promise.then(
      (val) => {
        window.clearTimeout(id);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(id);
        reject(err);
      }
    );
  });
}

class AdManager {
  readonly appId = ADMOB_APP_ID;
  readonly bannerUnitId = ADMOB_BANNER_UNIT_ID;
  readonly rewardedUnitId = ADMOB_REWARDED_UNIT_ID;
  readonly rewardedInterstitialUnitId = ADMOB_REWARDED_INTERSTITIAL_UNIT_ID;
  readonly interstitialUnitId = ADMOB_INTERSTITIAL_UNIT_ID;
  private initialized = false;
  private h5Ready = false;
  private lastInterstitialTimestamp = 0;
  private lastRewardedTimestamp = 0;

  init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    const w = window as AdHostWindow;

    // 1. Initialize Google H5 Games Ads when adsbygoogle script loads
    try {
      w.adConfig?.({
        preloadAdBreaks: 'on',
        sound: 'on',
        onReady: () => {
          this.h5Ready = true;
        },
      });
    } catch {
      // Ignore in restricted webviews
    }

    // 2. Initialize Native Android / Capacitor AdMob SDK bridges with production IDs
    try {
      const bridge = w.AndroidAdMob ?? w.AdMob;
      bridge?.initialize?.(this.appId);
      bridge?.loadRewardedAd?.(this.rewardedUnitId);
      bridge?.loadRewardedInterstitialAd?.(this.rewardedInterstitialUnitId);
      bridge?.loadInterstitialAd?.(this.interstitialUnitId);
      bridge?.showBannerAd?.(this.bannerUnitId);

      if (w.Capacitor?.Plugins?.AdMob) {
        void w.Capacitor.Plugins.AdMob.initialize?.({}).then(async () => {
          await w.Capacitor?.Plugins?.AdMob?.prepareRewardVideoAd?.({ adId: this.rewardedUnitId });
          await w.Capacitor?.Plugins?.AdMob?.prepareInterstitial?.({ adId: this.interstitialUnitId });
        });
      }
    } catch {
      // Native AdMob bridge not present in browser preview
    }
  }

  showNativeBanner(): void {
    if (typeof window === 'undefined') return;
    const w = window as AdHostWindow;
    const bridge = w.AndroidAdMob ?? w.AdMob;
    bridge?.showBannerAd?.(this.bannerUnitId);
  }

  hideNativeBanner(): void {
    if (typeof window === 'undefined') return;
    const w = window as AdHostWindow;
    const bridge = w.AndroidAdMob ?? w.AdMob;
    bridge?.hideBannerAd?.();
  }

  hasNativeRewardedBridge(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as AdHostWindow;
    return Boolean(
      w.AndroidAdMob?.showRewardedAd ||
        w.AndroidAdMob?.showRewardedInterstitialAd ||
        w.AdMob?.showRewardedAd ||
        w.AdMob?.showRewardedInterstitialAd ||
        w.Capacitor?.Plugins?.AdMob?.showRewardVideoAd
    );
  }

  hasNativeInterstitialBridge(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as AdHostWindow;
    return Boolean(
      w.AndroidAdMob?.showInterstitialAd ||
        w.AdMob?.showInterstitialAd ||
        w.Capacitor?.Plugins?.AdMob?.showInterstitial
    );
  }

  hasNativeAdMobBridge(): boolean {
    return this.hasNativeRewardedBridge() || this.hasNativeInterstitialBridge();
  }

  isH5GamesAdsReady(): boolean {
    return this.h5Ready;
  }

  markRewardedShown(): void {
    this.lastRewardedTimestamp = Date.now();
  }

  markInterstitialShown(): void {
    this.lastInterstitialTimestamp = Date.now();
  }

  markAdShown(): void {
    this.lastInterstitialTimestamp = Date.now();
  }

  getLastRewardedTimestamp(): number {
    return this.lastRewardedTimestamp;
  }

  shouldShowInterstitial(cooldownMs = 10000): boolean {
    if (this.lastInterstitialTimestamp === 0) return true;
    return Date.now() - this.lastInterstitialTimestamp >= cooldownMs;
  }

  private tryShowH5RewardedAd(): Promise<'rewarded' | 'dismissed' | 'ad_unavailable'> {
    if (typeof window === 'undefined') return Promise.resolve('ad_unavailable');
    const w = window as AdHostWindow;
    if (!this.h5Ready || typeof w.adBreak !== 'function') {
      return Promise.resolve('ad_unavailable');
    }

    return new Promise((resolve) => {
      let settled = false;
      let showingGoogleAd = false;
      const done = (res: 'rewarded' | 'dismissed' | 'ad_unavailable') => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(res);
      };

      const timer = window.setTimeout(() => {
        if (!showingGoogleAd) done('ad_unavailable');
      }, H5_AD_READY_TIMEOUT_MS);

      try {
        w.adBreak!({
          type: 'reward',
          name: 'frogger_rewarded',
          beforeReward: (showAdFn) => {
            showingGoogleAd = true;
            window.clearTimeout(timer);
            showAdFn();
          },
          adViewed: () => {
            this.markRewardedShown();
            done('rewarded');
          },
          adDismissed: () => {
            this.markRewardedShown();
            done('dismissed');
          },
          adBreakDone: (info) => {
            if (info?.breakStatus === 'viewed') {
              this.markRewardedShown();
              done('rewarded');
            } else if (info?.breakStatus === 'dismissed') {
              done('dismissed');
            } else {
              done('ad_unavailable');
            }
          },
        });
      } catch {
        done('ad_unavailable');
      }
    });
  }

  private tryShowH5InterstitialAd(): Promise<'shown' | 'ad_unavailable'> {
    if (typeof window === 'undefined') return Promise.resolve('ad_unavailable');
    const w = window as AdHostWindow;
    if (!this.h5Ready || typeof w.adBreak !== 'function') {
      return Promise.resolve('ad_unavailable');
    }

    return new Promise((resolve) => {
      let settled = false;
      let showingGoogleAd = false;
      const done = (res: 'shown' | 'ad_unavailable') => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(res);
      };

      const timer = window.setTimeout(() => {
        if (!showingGoogleAd) done('ad_unavailable');
      }, H5_AD_READY_TIMEOUT_MS);

      try {
        w.adBreak!({
          type: 'next',
          name: 'frogger_interstitial',
          beforeAd: () => {
            showingGoogleAd = true;
            window.clearTimeout(timer);
          },
          adBreakDone: (info) => {
            if (info?.breakStatus === 'viewed' || info?.breakStatus === 'dismissed') {
              this.markInterstitialShown();
              done('shown');
            } else {
              done('ad_unavailable');
            }
          },
        });
      } catch {
        done('ad_unavailable');
      }
    });
  }

  async tryShowRewardedAd(): Promise<'rewarded' | 'dismissed' | 'ad_unavailable'> {
    this.init();
    if (typeof window === 'undefined') return 'ad_unavailable';
    const w = window as AdHostWindow;

    const bridge = w.AndroidAdMob ?? w.AdMob;
    if (bridge) {
      return new Promise((resolve) => {
        let timeoutId: number;

        const cleanup = () => {
          window.clearTimeout(timeoutId);
          w.onAdMobRewardEarned = undefined;
          w.onAdMobAdDismissed = undefined;
        };

        w.onAdMobRewardEarned = () => {
          cleanup();
          this.markRewardedShown();
          resolve('rewarded');
        };

        w.onAdMobAdDismissed = () => {
          cleanup();
          this.markRewardedShown();
          resolve('dismissed');
        };

        timeoutId = window.setTimeout(() => {
          cleanup();
          resolve('ad_unavailable');
        }, 60000);

        try {
          let result = false;
          if (bridge.showRewardedInterstitialAd) {
            result = Boolean(bridge.showRewardedInterstitialAd(this.rewardedInterstitialUnitId));
          }
          if (!result && bridge.showRewardedAd) {
            result = Boolean(bridge.showRewardedAd(this.rewardedUnitId));
          }
          if (!result) {
            cleanup();
            resolve('ad_unavailable');
          }
        } catch {
          cleanup();
          resolve('ad_unavailable');
        }
      });
    }

    try {
      const capAdMob = w.Capacitor?.Plugins?.AdMob;
      if (capAdMob?.showRewardVideoAd) {
        let earnedByEvent = false;
        const listener = await capAdMob
          .addListener?.('onRewardedVideoAdReward', () => {
            earnedByEvent = true;
          })
          .catch(() => undefined);
        try {
          await withTimeout(
            capAdMob.prepareRewardVideoAd?.({ adId: this.rewardedUnitId }) ?? Promise.resolve(),
            NATIVE_BRIDGE_TIMEOUT_MS
          );
          const res = await capAdMob.showRewardVideoAd();
          this.markRewardedShown();
          void capAdMob.prepareRewardVideoAd?.({ adId: this.rewardedUnitId }).catch(() => {});
          return res || earnedByEvent ? 'rewarded' : 'dismissed';
        } catch {
          return 'ad_unavailable';
        } finally {
          void listener?.remove?.().catch(() => {});
        }
      }
    } catch {
      // Fall through
    }

    return this.tryShowH5RewardedAd();
  }

  async tryShowRewardedInterstitialAd(): Promise<'rewarded' | 'dismissed' | 'ad_unavailable'> {
    this.init();
    if (typeof window === 'undefined') return 'ad_unavailable';
    const w = window as AdHostWindow;

    const bridge = w.AndroidAdMob ?? w.AdMob;
    const showRewardedFn = bridge?.showRewardedInterstitialAd;
    if (bridge && showRewardedFn) {
      return new Promise((resolve) => {
        let timeoutId: number;

        const cleanup = () => {
          window.clearTimeout(timeoutId);
          w.onAdMobRewardEarned = undefined;
          w.onAdMobAdDismissed = undefined;
        };

        w.onAdMobRewardEarned = () => {
          cleanup();
          this.markRewardedShown();
          resolve('rewarded');
        };

        w.onAdMobAdDismissed = () => {
          cleanup();
          this.markRewardedShown();
          resolve('dismissed');
        };

        timeoutId = window.setTimeout(() => {
          cleanup();
          resolve('ad_unavailable');
        }, 60000);

        try {
          const result = showRewardedFn.call(bridge, this.rewardedInterstitialUnitId);
          if (result === false) {
            cleanup();
            resolve('ad_unavailable');
          }
        } catch {
          cleanup();
          resolve('ad_unavailable');
        }
      });
    }

    return this.tryShowRewardedAd();
  }

  async tryShowInterstitialAd(): Promise<'shown' | 'ad_unavailable'> {
    this.init();
    if (typeof window === 'undefined') return 'ad_unavailable';
    const w = window as AdHostWindow;

    const bridge = w.AndroidAdMob ?? w.AdMob;
    const showInterstitialFn = bridge?.showInterstitialAd;
    if (bridge && showInterstitialFn) {
      return new Promise((resolve) => {
        let timeoutId: number;

        const cleanup = () => {
          window.clearTimeout(timeoutId);
          w.onAdMobAdDismissed = undefined;
        };

        w.onAdMobAdDismissed = () => {
          cleanup();
          this.markInterstitialShown();
          resolve('shown');
        };

        timeoutId = window.setTimeout(() => {
          cleanup();
          resolve('shown');
        }, 40000);

        try {
          const result = showInterstitialFn.call(bridge, this.interstitialUnitId);
          if (result === false) {
            cleanup();
            resolve('ad_unavailable');
          }
        } catch {
          cleanup();
          resolve('ad_unavailable');
        }
      });
    }

    try {
      const capAdMob = w.Capacitor?.Plugins?.AdMob;
      if (capAdMob?.showInterstitial) {
        await withTimeout(
          capAdMob.prepareInterstitial?.({ adId: this.interstitialUnitId }) ?? Promise.resolve(),
          NATIVE_BRIDGE_TIMEOUT_MS
        );
        await capAdMob.showInterstitial();
        this.markInterstitialShown();
        void capAdMob.prepareInterstitial?.({ adId: this.interstitialUnitId }).catch(() => {});
        return 'shown';
      }
    } catch {
      // Fall through
    }

    return this.tryShowH5InterstitialAd();
  }

  tryShowNativeRewardedAd() {
    return this.tryShowRewardedAd();
  }

  tryShowNativeInterstitialAd() {
    return this.tryShowInterstitialAd();
  }
}

export const adManager = new AdManager();
