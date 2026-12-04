const { withAppBuildGradle } = require("expo/config-plugins");

const releaseCertificateSha256 =
  "4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827";
const alias = "funrun-release";
const signingBlock =
  /(^[ \t]*signingConfigs\s*\{[ \t]*\r?\n)(?:[ \t]*\/\/ @generated funrun signing start[\s\S]*?\/\/ @generated funrun signing end[ \t]*\r?\n)?/m;
const releaseSigning =
  /(\bbuildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?\bsigningConfig\s+)signingConfigs\.(?:debug|funrunRelease)\b/;
const guardBlock =
  /\r?\n\/\/ @generated funrun release guard start[\s\S]*?\/\/ @generated funrun release guard end\r?\n/g;

function applyReleaseSigning(source, signedCandidate) {
  if (!signingBlock.test(source) || !releaseSigning.test(source))
    throw Error(
      "Could not find the Android release signing configuration. Review the generated Gradle file.",
    );
  const edited = source
    .replace(guardBlock, "")
    .replace(
      signingBlock,
      `$1        // @generated funrun signing start
        funrunRelease {
            def releaseStore = System.getenv('FUNRUN_ANDROID_RELEASE_KEYSTORE')
            def releasePassword = System.getenv('FUNRUN_ANDROID_RELEASE_PASSWORD')
            if (releaseStore && releasePassword) {
                storeFile file(releaseStore)
                storePassword releasePassword
                keyAlias '${alias}'
                keyPassword releasePassword
                storeType 'PKCS12'
            }
        }
        // @generated funrun signing end
`,
    )
    .replace(releaseSigning, "$1signingConfigs.funrunRelease");
  return (
    edited.trimEnd() +
    `

// @generated funrun release guard start
tasks.configureEach { task ->
    if (task.name in ['preReleaseBuild', 'validateSigningRelease', 'packageRelease', 'signReleaseBundle']) {
        task.doFirst {
            if (!${signedCandidate}) {
                throw new GradleException('Generate the dedicated FunRun native release candidate before assembling a release.')
            }
            def store = System.getenv('FUNRUN_ANDROID_RELEASE_KEYSTORE')
            def password = System.getenv('FUNRUN_ANDROID_RELEASE_PASSWORD')
            if (!store || !password || !file(store).isFile()) {
                throw new GradleException('The dedicated FunRun release signing identity is required.')
            }
            def configuredCertificate
            try {
                def keyStore = java.security.KeyStore.getInstance('PKCS12')
                file(store).withInputStream { keyStore.load(it, password.toCharArray()) }
                if (!keyStore.isKeyEntry('${alias}')) throw new IllegalArgumentException()
                configuredCertificate = keyStore.getCertificate('${alias}').encoded
            } catch (Exception ignored) {
                throw new GradleException('Could not verify the FunRun release identity.')
            }
            def digest = java.security.MessageDigest.getInstance('SHA-256').digest(configuredCertificate).encodeHex().toString()
            if (digest != '${releaseCertificateSha256}') {
                throw new GradleException('The configured certificate does not match the approved FunRun release identity.')
            }
        }
    }
}
// @generated funrun release guard end
`
  );
}

const withReleaseSigning = (config, signedCandidate) =>
  withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy")
      throw Error(
        "FunRun Android signing requires a Groovy Gradle build file.",
      );
    mod.modResults.contents = applyReleaseSigning(
      mod.modResults.contents,
      signedCandidate,
    );
    return mod;
  });

module.exports = {
  applyReleaseSigning,
  releaseCertificateSha256,
  withReleaseSigning,
};
