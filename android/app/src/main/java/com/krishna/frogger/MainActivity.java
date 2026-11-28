package com.krishna.frogger;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.annotation.NonNull;

import com.getcapacitor.BridgeActivity;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "AdMobNative";

    // Real AdMob IDs
    public static final String APP_ID = "ca-app-pub-1889923922299467~1866896147";
    public static final String BANNER_UNIT_ID = "ca-app-pub-1889923922299467/8087637212";
    public static final String REWARDED_UNIT_ID = "ca-app-pub-1889923922299467/8087637212";
    public static final String REWARDED_INTERSTITIAL_UNIT_ID = "ca-app-pub-1889923922299467/9415432267";
    public static final String INTERSTITIAL_UNIT_ID = "ca-app-pub-1889923922299467/8988500399";

    private RewardedAd rewardedAd;
    private RewardedInterstitialAd rewardedInterstitialAd;
    private InterstitialAd interstitialAd;
    private AdView bannerAdView;
    private FrameLayout bannerContainer;

    private boolean isRewardedLoading = false;
    private boolean isRewardedInterstitialLoading = false;
    private boolean isInterstitialLoading = false;
    private boolean isBannerLoading = false;

    private final Handler handler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR);
        } catch (Exception e) {
            Log.w(TAG, "Could not set screen orientation to fullSensor", e);
        }

        // Initialize Mobile Ads SDK with production App ID
        try {
            MobileAds.initialize(this, initializationStatus -> {
                Log.d(TAG, "Real AdMob SDK Initialized successfully");
                handler.post(() -> {
                    loadRewardedAd(REWARDED_UNIT_ID);
                    loadRewardedInterstitialAd(REWARDED_INTERSTITIAL_UNIT_ID);
                    loadInterstitialAd(INTERSTITIAL_UNIT_ID);
                    loadBannerAd(BANNER_UNIT_ID);
                });
            });
        } catch (Exception e) {
            Log.e(TAG, "Error initializing MobileAds", e);
        }

        setupWebViewInterface();
    }

    @Override
    public void onStart() {
        super.onStart();
        setupWebViewInterface();
    }

    @Override
    public void onResume() {
        super.onResume();
        if (bannerAdView != null) {
            bannerAdView.resume();
        }
        setupWebViewInterface();
    }

    @Override
    public void onPause() {
        if (bannerAdView != null) {
            bannerAdView.pause();
        }
        super.onPause();
    }

    @Override
    public void onDestroy() {
        if (bannerAdView != null) {
            bannerAdView.destroy();
        }
        super.onDestroy();
    }

    private void setupWebViewInterface() {
        handler.post(() -> {
            try {
                if (getBridge() != null) {
                    WebView webView = getBridge().getWebView();
                    if (webView != null) {
                        webView.addJavascriptInterface(new AndroidAdMobInterface(), "AndroidAdMob");
                        Log.d(TAG, "AndroidAdMob JavascriptInterface attached");
                    }
                }
            } catch (Exception e) {
                Log.e(TAG, "Error attaching AndroidAdMob JavascriptInterface", e);
            }
        });
    }

    public void loadRewardedAd(final String unitId) {
        final String primaryUnit = (unitId != null && !unitId.isEmpty()) ? unitId : REWARDED_UNIT_ID;
        if (isRewardedLoading || rewardedAd != null) return;
        isRewardedLoading = true;

        handler.post(() -> {
            AdRequest adRequest = new AdRequest.Builder().build();
            RewardedAd.load(MainActivity.this, primaryUnit, adRequest, new RewardedAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull RewardedAd ad) {
                    rewardedAd = ad;
                    isRewardedLoading = false;
                    Log.d(TAG, "Real Rewarded Ad Loaded: " + primaryUnit);
                    rewardedAd.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            rewardedAd = null;
                            notifyJsAdDismissed();
                            loadRewardedAd(REWARDED_UNIT_ID);
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                            rewardedAd = null;
                            notifyJsAdDismissed();
                            loadRewardedAd(REWARDED_UNIT_ID);
                        }
                    });
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                    rewardedAd = null;
                    isRewardedLoading = false;
                    Log.w(TAG, "Real Rewarded Ad failed to load (" + primaryUnit + "): " + loadAdError.getMessage());
                    handler.postDelayed(() -> loadRewardedAd(REWARDED_UNIT_ID), 5000);
                }
            });
        });
    }

    public void loadRewardedInterstitialAd(final String unitId) {
        final String primaryUnit = (unitId != null && !unitId.isEmpty()) ? unitId : REWARDED_INTERSTITIAL_UNIT_ID;
        if (isRewardedInterstitialLoading || rewardedInterstitialAd != null) return;
        isRewardedInterstitialLoading = true;

        handler.post(() -> {
            AdRequest adRequest = new AdRequest.Builder().build();
            RewardedInterstitialAd.load(MainActivity.this, primaryUnit, adRequest, new RewardedInterstitialAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull RewardedInterstitialAd ad) {
                    rewardedInterstitialAd = ad;
                    isRewardedInterstitialLoading = false;
                    Log.d(TAG, "Real Rewarded Interstitial Ad Loaded: " + primaryUnit);
                    rewardedInterstitialAd.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            rewardedInterstitialAd = null;
                            notifyJsAdDismissed();
                            loadRewardedInterstitialAd(REWARDED_INTERSTITIAL_UNIT_ID);
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                            rewardedInterstitialAd = null;
                            notifyJsAdDismissed();
                            loadRewardedInterstitialAd(REWARDED_INTERSTITIAL_UNIT_ID);
                        }
                    });
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                    rewardedInterstitialAd = null;
                    isRewardedInterstitialLoading = false;
                    Log.w(TAG, "Real Rewarded Interstitial Ad failed to load (" + primaryUnit + "): " + loadAdError.getMessage());
                    handler.postDelayed(() -> loadRewardedInterstitialAd(REWARDED_INTERSTITIAL_UNIT_ID), 5000);
                }
            });
        });
    }

    public void loadInterstitialAd(final String unitId) {
        final String primaryUnit = (unitId != null && !unitId.isEmpty()) ? unitId : INTERSTITIAL_UNIT_ID;
        if (isInterstitialLoading || interstitialAd != null) return;
        isInterstitialLoading = true;

        handler.post(() -> {
            AdRequest adRequest = new AdRequest.Builder().build();
            InterstitialAd.load(MainActivity.this, primaryUnit, adRequest, new InterstitialAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull InterstitialAd ad) {
                    interstitialAd = ad;
                    isInterstitialLoading = false;
                    Log.d(TAG, "Real Interstitial Ad Loaded: " + primaryUnit);
                    interstitialAd.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override
                        public void onAdDismissedFullScreenContent() {
                            interstitialAd = null;
                            notifyJsAdDismissed();
                            loadInterstitialAd(INTERSTITIAL_UNIT_ID);
                        }

                        @Override
                        public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                            interstitialAd = null;
                            notifyJsAdDismissed();
                            loadInterstitialAd(INTERSTITIAL_UNIT_ID);
                        }
                    });
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                    interstitialAd = null;
                    isInterstitialLoading = false;
                    Log.w(TAG, "Real Interstitial Ad failed to load (" + primaryUnit + "): " + loadAdError.getMessage());
                    handler.postDelayed(() -> loadInterstitialAd(INTERSTITIAL_UNIT_ID), 5000);
                }
            });
        });
    }

    public void loadBannerAd(final String unitId) {
        final String primaryUnit = (unitId != null && !unitId.isEmpty()) ? unitId : BANNER_UNIT_ID;
        handler.post(() -> {
            try {
                if (bannerAdView != null || isBannerLoading) return;
                isBannerLoading = true;

                bannerAdView = new AdView(MainActivity.this);
                bannerAdView.setAdUnitId(primaryUnit);
                bannerAdView.setAdSize(AdSize.BANNER);

                bannerAdView.setAdListener(new AdListener() {
                    @Override
                    public void onAdLoaded() {
                        isBannerLoading = false;
                        Log.d(TAG, "Real Banner Ad Loaded successfully");
                        showBannerAdView();
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                        isBannerLoading = false;
                        Log.w(TAG, "Real Banner Ad failed to load: " + loadAdError.getMessage());
                        handler.postDelayed(() -> {
                            if (bannerAdView != null) {
                                bannerAdView.loadAd(new AdRequest.Builder().build());
                            }
                        }, 8000);
                    }
                });

                bannerAdView.loadAd(new AdRequest.Builder().build());
            } catch (Exception e) {
                Log.e(TAG, "Error creating banner ad", e);
            }
        });
    }

    public void showBannerAdView() {
        handler.post(() -> {
            try {
                if (bannerAdView == null) {
                    loadBannerAd(BANNER_UNIT_ID);
                    return;
                }

                ViewGroup rootView = findViewById(android.R.id.content);
                if (rootView != null) {
                    if (bannerContainer == null) {
                        bannerContainer = new FrameLayout(MainActivity.this);
                        FrameLayout.LayoutParams containerParams = new FrameLayout.LayoutParams(
                                ViewGroup.LayoutParams.MATCH_PARENT,
                                ViewGroup.LayoutParams.WRAP_CONTENT
                        );
                        containerParams.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
                        bannerContainer.setLayoutParams(containerParams);
                        rootView.addView(bannerContainer);
                    }

                    if (bannerAdView.getParent() == null) {
                        FrameLayout.LayoutParams adParams = new FrameLayout.LayoutParams(
                                ViewGroup.LayoutParams.WRAP_CONTENT,
                                ViewGroup.LayoutParams.WRAP_CONTENT
                        );
                        adParams.gravity = Gravity.CENTER_HORIZONTAL;
                        bannerContainer.addView(bannerAdView, adParams);
                    }
                    bannerContainer.setVisibility(View.VISIBLE);
                    bannerAdView.setVisibility(View.VISIBLE);
                }
            } catch (Exception e) {
                Log.e(TAG, "Error showing banner ad view", e);
            }
        });
    }

    public void hideBannerAdView() {
        handler.post(() -> {
            try {
                if (bannerContainer != null) {
                    bannerContainer.setVisibility(View.GONE);
                }
                if (bannerAdView != null) {
                    bannerAdView.setVisibility(View.GONE);
                }
            } catch (Exception e) {
                Log.e(TAG, "Error hiding banner ad view", e);
            }
        });
    }

    private void notifyJsRewardEarned() {
        try {
            if (getBridge() != null) {
                final WebView webView = getBridge().getWebView();
                if (webView != null) {
                    webView.post(() -> webView.evaluateJavascript("window.onAdMobRewardEarned && window.onAdMobRewardEarned();", null));
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Error notifying JS reward earned", e);
        }
    }

    private void notifyJsAdDismissed() {
        try {
            if (getBridge() != null) {
                final WebView webView = getBridge().getWebView();
                if (webView != null) {
                    webView.post(() -> webView.evaluateJavascript("window.onAdMobAdDismissed && window.onAdMobAdDismissed();", null));
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Error notifying JS ad dismissed", e);
        }
    }

    public class AndroidAdMobInterface {
        @JavascriptInterface
        public void initialize(String appId) {
            handler.post(() -> {
                try {
                    MobileAds.initialize(MainActivity.this, status -> {});
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void loadRewardedAd(String unitId) {
            MainActivity.this.loadRewardedAd(unitId);
        }

        @JavascriptInterface
        public void loadRewardedInterstitialAd(String unitId) {
            MainActivity.this.loadRewardedInterstitialAd(unitId);
        }

        @JavascriptInterface
        public void loadInterstitialAd(String unitId) {
            MainActivity.this.loadInterstitialAd(unitId);
        }

        @JavascriptInterface
        public void showBannerAd(String unitId) {
            MainActivity.this.showBannerAdView();
        }

        @JavascriptInterface
        public void hideBannerAd() {
            MainActivity.this.hideBannerAdView();
        }

        @JavascriptInterface
        public boolean isRewardedAdLoaded() {
            return rewardedAd != null;
        }

        @JavascriptInterface
        public boolean isRewardedInterstitialAdLoaded() {
            return rewardedInterstitialAd != null;
        }

        @JavascriptInterface
        public boolean isInterstitialAdLoaded() {
            return interstitialAd != null;
        }

        @JavascriptInterface
        public boolean showRewardedAd(final String unitId) {
            if (rewardedAd != null) {
                handler.post(() -> {
                    if (rewardedAd != null) {
                        rewardedAd.show(MainActivity.this, rewardItem -> {
                            Log.d(TAG, "User earned reward: " + rewardItem.getAmount() + " " + rewardItem.getType());
                            notifyJsRewardEarned();
                        });
                    }
                });
                return true;
            } else if (rewardedInterstitialAd != null) {
                return showRewardedInterstitialAd(unitId);
            } else {
                Log.d(TAG, "Rewarded ad null, triggering load");
                loadRewardedAd(unitId);
                loadRewardedInterstitialAd(REWARDED_INTERSTITIAL_UNIT_ID);
                return false;
            }
        }

        @JavascriptInterface
        public boolean showRewardedInterstitialAd(final String unitId) {
            if (rewardedInterstitialAd != null) {
                handler.post(() -> {
                    if (rewardedInterstitialAd != null) {
                        rewardedInterstitialAd.show(MainActivity.this, rewardItem -> {
                            Log.d(TAG, "User earned reward from Rewarded Interstitial: " + rewardItem.getAmount() + " " + rewardItem.getType());
                            notifyJsRewardEarned();
                        });
                    }
                });
                return true;
            } else {
                Log.d(TAG, "Rewarded Interstitial ad null, triggering load");
                loadRewardedInterstitialAd(unitId);
                return false;
            }
        }

        @JavascriptInterface
        public boolean showInterstitialAd(final String unitId) {
            if (interstitialAd != null) {
                handler.post(() -> {
                    if (interstitialAd != null) {
                        interstitialAd.show(MainActivity.this);
                    }
                });
                return true;
            } else {
                Log.d(TAG, "Interstitial ad null, triggering load");
                loadInterstitialAd(unitId);
                return false;
            }
        }
    }
}
