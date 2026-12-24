// AdMob ads for the Android app. On the web nothing here does anything.
//
// Children play too, so every player gets ads for all ages that are not personalised (see AdsPlugin.java).
// The banner sits below the panel, never over the board, and comes with the first board, not when the
// app opens. A full-screen ad may appear only between a finished game and the next one, and not more
// often than ADS.interstitialMinMinutes.

import { Capacitor, registerPlugin } from './vendor/capacitor-core.js';
import { ADS } from './config.js';

const Native = registerPlugin('Ads');

export class Ads {
  constructor({ onBannerHeight = () => {} } = {}) {
    this.onBannerHeight = onBannerHeight;
    this.begun = false;
    this.started = false;
    this.muted = false;
    this.interstitialReady = false;
    this.lastShown = Date.now(); // no full-screen ad in the first minutes either
  }

  get available() {
    return ADS.enabled && Capacitor.isNativePlatform();
  }

  async start() {
    if (!this.available || this.begun) return;
    this.begun = true;
    try {
      await Native.start();
      this.started = true;
      this.setMuted(this.muted);
      await Native.addListener('bannerHeight', ({ height }) => this.onBannerHeight(height));
      this.prepareInterstitial();
      await Native.showBanner({ adId: ADS.bannerId });
    } catch (err) {
      console.warn('Ads are off:', err); // the game does not need them
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.started) Native.setMuted({ muted }).catch(() => {});
  }

  async prepareInterstitial() {
    try {
      await Native.prepareInterstitial({ adId: ADS.interstitialId });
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
    try { await Native.showInterstitial(); } catch { /* it could not be shown */ }
    this.lastShown = Date.now();
    this.prepareInterstitial();
  }
}
