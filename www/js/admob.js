// Auto-injected by setup script. Requires admob-plus-cordova plugin.
// Make sure to install the plugin with your AdMob App ID before building:
// cordova plugin add admob-plus-cordova --save \
/*   --variable APP_ID_ANDROID=ca-app-pub-xxxxxxxx~yyyyyyyy \
     --variable APP_ID_IOS=ca-app-pub-aaaaaaaa~bbbbbbbb
*/

document.addEventListener('deviceready', async () => {
  // Banner Test Ad
  const banner = new admob.BannerAd({
    adUnitId: 'ca-app-pub-3630800191137815/9743488375', // Test Banner ID
    position: 'bottom',
  });

  await banner.load();

  // Interstitial Test Ad
  const interstitial = new admob.InterstitialAd({
    adUnitId: 'ca-app-pub-3630800191137815/7911531952' // Test Interstitial ID
  });

  await interstitial.load();

  // Example: show interstitial after 10s
  setTimeout(async () => {
    try {
      await interstitial.show();
    } catch (e) {
      console.log('No interstitial ready:', e);
    }
  }, 10000);
});
