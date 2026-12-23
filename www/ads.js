// AdMob ads for the Android app. On the web nothing here does anything.
//
// The banner sits below the panel, never over the board. A full-screen ad may appear only between
// a finished game and the next one, and not more often than ADS.interstitialMinMinutes.

import { Capacitor, registerPlugin } from './vendor/capacitor-core.js';
import { ADS } from './config.js';

const AdMob = registerPlugin('AdMob');

export class Ads {
  constructor({ onBannerHeight = () => {}, onPrivacyOptions = () => {} } = {}) {
    this.onBannerHeight = onBannerHeight;
    this.onPrivacyOptions = onPrivacyOptions;
    this.started = false;
    this.interstitialReady = false;
    this.lastShown = Date.now(); // no full-screen ad in the first minutes either
    this.finish = null;
  }

  get available() {
    return ADS.enabled && Capacitor.isNativePlatform();
  }

  // Asks for consent where the law requires it, then starts ads if they are allowed.
  async start() {
    if (!this.available) return;
    try {
      let info = await AdMob.requestConsentInfo();
      if (info.status === 'REQUIRED' && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
      await this.applyConsent(info);
    } catch (err) {
      console.warn('Ads are off:', err); // offline, or AdMob is not set up yet; the game does not need them
    }
  }

  async applyConsent(info) {
    this.onPrivacyOptions(info.privacyOptionsRequirementStatus === 'REQUIRED');
    if (!info.canRequestAds || this.started) return;
    this.started = true;
    await AdMob.initialize({ maxAdContentRating: 'General' });
    await AdMob.addListener('bannerAdSizeChanged', ({ height }) => this.onBannerHeight(height));
    await AdMob.addListener('bannerAdFailedToLoad', () => this.onBannerHeight(0));
    await AdMob.addListener('interstitialAdDismissed', () => this.interstitialDone());
    await AdMob.addListener('interstitialAdFailedToShow', () => this.interstitialDone());
    this.prepareInterstitial();
    await AdMob.showBanner({ adId: ADS.bannerId, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER' });
  }

  async showPrivacyOptions() {
    try {
      await AdMob.showPrivacyOptionsForm();
      await this.applyConsent(await AdMob.requestConsentInfo());
    } catch (err) {
      console.warn('Privacy options are not available:', err);
    }
  }

  setMuted(muted) {
    if (this.started) AdMob.setApplicationMuted({ muted }).catch(() => {});
  }

  async prepareInterstitial() {
    try {
      await AdMob.prepareInterstitial({ adId: ADS.interstitialId });
      this.interstitialReady = true;
    } catch {
      this.interstitialReady = false; // no ad to show: try again after the next game
    }
  }

  // Resolves when the player can go on: after the ad is closed, or at once when there is none.
  async betweenGames() {
    if (!this.started) return;
    if (!this.interstitialReady) { this.prepareInterstitial(); return; }
    if (Date.now() - this.lastShown < ADS.interstitialMinMinutes * 60000) return;
    this.interstitialReady = false;
    await new Promise((resolve) => {
      this.finish = resolve;
      AdMob.showInterstitial().catch(() => this.interstitialDone());
    });
  }

  interstitialDone() {
    if (!this.finish) return;
    this.finish();
    this.finish = null;
    this.lastShown = Date.now();
    this.prepareInterstitial();
  }
}
