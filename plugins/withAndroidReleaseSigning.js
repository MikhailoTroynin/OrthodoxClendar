// Expo config plugin: release-підпис власним ключем і versionCode зі змінних середовища.
//
// Під час `npx expo prebuild` дописує в кінець android/app/build.gradle блок, який
// під час збирання Gradle читає змінні середовища:
//   ANDROID_KEYSTORE_FILE      шлях до keystore (.jks); якщо не задано — лишається debug-підпис
//   ANDROID_KEYSTORE_PASSWORD  пароль keystore
//   ANDROID_KEY_ALIAS          псевдонім ключа
//   ANDROID_KEY_PASSWORD       пароль ключа
//   ANDROID_VERSION_CODE       versionCode (Google Play вимагає, щоб він зростав з кожним завантаженням)
//
// Ключі в репозиторій не потрапляють: у CI вони беруться з GitHub Secrets
// (див. .github/workflows/android-apk.yml).
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER_START = '// @generated begin withAndroidReleaseSigning';
const MARKER_END = '// @generated end withAndroidReleaseSigning';

const BLOCK = [
  MARKER_START,
  'android {',
  '    def releaseKeystore = System.getenv("ANDROID_KEYSTORE_FILE")',
  '    if (releaseKeystore) {',
  '        signingConfigs {',
  '            upload {',
  '                storeFile file(releaseKeystore)',
  '                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")',
  '                keyAlias System.getenv("ANDROID_KEY_ALIAS")',
  '                keyPassword System.getenv("ANDROID_KEY_PASSWORD")',
  '            }',
  '        }',
  '        buildTypes.release.signingConfig = signingConfigs.upload',
  '    }',
  '    def envVersionCode = System.getenv("ANDROID_VERSION_CODE")',
  '    if (envVersionCode) {',
  '        defaultConfig.versionCode = envVersionCode.toInteger()',
  '    }',
  '}',
  MARKER_END,
].join('\n');

module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error('withAndroidReleaseSigning: only Groovy app/build.gradle is supported');
    }
    let contents = cfg.modResults.contents;
    const start = contents.indexOf(MARKER_START);
    if (start !== -1) {
      const end = contents.indexOf(MARKER_END, start);
      contents = contents.slice(0, start).trimEnd() + contents.slice(end + MARKER_END.length);
    }
    cfg.modResults.contents = `${contents.trimEnd()}\n\n${BLOCK}\n`;
    return cfg;
  });
};
