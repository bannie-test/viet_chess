package com.bannie.cosplayedchess;

import android.app.Activity;
import android.content.res.Configuration;
import android.os.Bundle;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import androidx.annotation.NonNull;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.ads.mediation.admob.AdMobAdapter;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.AgeRestrictedTreatment;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

/**
 * AdMob for a game that children play too. Every player is treated as a child: ads for all ages, never
 * personalised, and no advertising ID (the manifest also removes its permission).
 *
 * It uses play-services-ads because Google Play lists that SDK as certified for families. Check
 * https://support.google.com/googleplay/android-developer/answer/9283445 before changing to another one.
 * The page is www/ads.js.
 */
@CapacitorPlugin(name = "Ads")
public class AdsPlugin extends Plugin {

    private boolean started = false;
    private String bannerId;
    private AdView banner;
    private InterstitialAd interstitial;
    private RewardedAd rewarded;

    @PluginMethod
    public void start(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!started) {
                started = true;
                MobileAds.setRequestConfiguration(
                    new RequestConfiguration.Builder()
                        .setAgeRestrictedTreatment(AgeRestrictedTreatment.CHILD)
                        .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G)
                        .build()
                );
                MobileAds.initialize(getContext());
            }
            call.resolve();
        });
    }

    private AdRequest request() {
        Bundle extras = new Bundle();
        extras.putString("npa", "1"); // not personalised
        return new AdRequest.Builder().addNetworkExtrasBundle(AdMobAdapter.class, extras).build();
    }

    /** Shows a banner at the bottom. The event "bannerHeight" tells the page how much room to leave. */
    @PluginMethod
    public void showBanner(PluginCall call) {
        String id = call.getString("adId");
        if (!started || id == null) {
            call.reject("Not started");
            return;
        }
        getActivity().runOnUiThread(() -> {
            bannerId = id;
            loadBanner();
            call.resolve();
        });
    }

    private void loadBanner() {
        removeBanner();
        Activity activity = getActivity();
        ViewGroup root = activity.findViewById(android.R.id.content);
        WindowInsetsCompat all = ViewCompat.getRootWindowInsets(root);
        Insets bars = all == null ? Insets.NONE : all.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
        float density = activity.getResources().getDisplayMetrics().density;
        int width = root.getWidth() > 0 ? root.getWidth() : activity.getResources().getDisplayMetrics().widthPixels;

        AdView view = banner = new AdView(activity);
        view.setAdUnitId(bannerId);
        view.setAdSize(AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, (int) ((width - bars.left - bars.right) / density)));
        view.setAdListener(
            new AdListener() {
                @Override
                public void onAdLoaded() {
                    if (view == banner && view.getAdSize() != null) tellHeight(view.getAdSize().getHeight());
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError error) {
                    if (view == banner) tellHeight(0);
                }
            }
        );
        FrameLayout.LayoutParams place = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
        );
        place.setMargins(bars.left, 0, bars.right, bars.bottom);
        root.addView(view, place);
        view.loadAd(request());
    }

    private void removeBanner() {
        if (banner == null) return;
        if (banner.getParent() instanceof ViewGroup) ((ViewGroup) banner.getParent()).removeView(banner);
        banner.destroy();
        banner = null;
    }

    private void tellHeight(int height) {
        notifyListeners("bannerHeight", new JSObject().put("height", height));
    }

    /** Resolves when a full-screen ad is ready, rejects when there is none. */
    @PluginMethod
    public void prepareInterstitial(PluginCall call) {
        String id = call.getString("adId");
        if (!started || id == null) {
            call.reject("Not started");
            return;
        }
        getActivity().runOnUiThread(() ->
            InterstitialAd.load(
                getContext(),
                id,
                request(),
                new InterstitialAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull InterstitialAd ad) {
                        interstitial = ad;
                        call.resolve();
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError error) {
                        interstitial = null;
                        call.reject(error.getMessage());
                    }
                }
            )
        );
    }

    /** Resolves when the ad has been closed, rejects when it could not be shown. */
    @PluginMethod
    public void showInterstitial(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            InterstitialAd ad = interstitial;
            interstitial = null;
            if (ad == null) {
                call.reject("No ad is ready");
                return;
            }
            ad.setFullScreenContentCallback(
                new FullScreenContentCallback() {
                    @Override
                    public void onAdDismissedFullScreenContent() {
                        call.resolve();
                    }

                    @Override
                    public void onAdFailedToShowFullScreenContent(@NonNull AdError error) {
                        call.reject(error.getMessage());
                    }
                }
            );
            ad.show(getActivity());
        });
    }

    /** Resolves when an ad with a reward is ready, rejects when there is none. */
    @PluginMethod
    public void prepareRewarded(PluginCall call) {
        String id = call.getString("adId");
        if (!started || id == null) {
            call.reject("Not started");
            return;
        }
        getActivity().runOnUiThread(() ->
            RewardedAd.load(
                getContext(),
                id,
                request(),
                new RewardedAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull RewardedAd ad) {
                        rewarded = ad;
                        call.resolve();
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError error) {
                        rewarded = null;
                        call.reject(error.getMessage());
                    }
                }
            )
        );
    }

    /** Resolves when the ad has been closed, with "earned" when it was watched long enough. */
    @PluginMethod
    public void showRewarded(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            RewardedAd ad = rewarded;
            rewarded = null;
            if (ad == null) {
                call.reject("No ad is ready");
                return;
            }
            boolean[] earned = { false };
            ad.setFullScreenContentCallback(
                new FullScreenContentCallback() {
                    @Override
                    public void onAdDismissedFullScreenContent() {
                        call.resolve(new JSObject().put("earned", earned[0]));
                    }

                    @Override
                    public void onAdFailedToShowFullScreenContent(@NonNull AdError error) {
                        call.reject(error.getMessage());
                    }
                }
            );
            ad.show(getActivity(), (reward) -> earned[0] = true);
        });
    }

    @PluginMethod
    public void setMuted(PluginCall call) {
        boolean muted = Boolean.TRUE.equals(call.getBoolean("muted", false));
        getActivity().runOnUiThread(() -> {
            if (started) MobileAds.setAppMuted(muted);
            call.resolve();
        });
    }

    // The phone was turned, or its window changed size: the banner has to fit again.
    @Override
    protected void handleOnConfigurationChanged(Configuration config) {
        super.handleOnConfigurationChanged(config);
        if (banner != null) getActivity().findViewById(android.R.id.content).post(() -> { if (banner != null) loadBanner(); });
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        if (banner != null) banner.pause();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (banner != null) banner.resume();
    }

    @Override
    protected void handleOnDestroy() {
        removeBanner();
        super.handleOnDestroy();
    }
}
