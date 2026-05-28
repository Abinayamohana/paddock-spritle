const axios = require('axios');
const secretsService = require('./secretsService');
const DEMO_MODE = process.env.DEMO_MODE === 'true';

const WORKFLOW_TEMPLATE = `name: Paddock Android Build

on:
  workflow_dispatch:
    inputs:
      paddock_build_id:
        description: "Paddock build ID"
        required: true

jobs:
  build-android:
    runs-on: ubuntu-latest
    timeout-minutes: 45

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Java
        uses: actions/setup-java@v4
        with:
          java-version: \${{ secrets.JAVA_VERSION }}
          distribution: temurin

      - name: Setup Node (React Native only)
        uses: actions/setup-node@v4
        with:
          node-version: \${{ secrets.NODE_VERSION }}

      - name: Install JS dependencies
        run: npm install || true

      - name: Decode keystore file
        run: |
          echo "\${{ secrets.KEYSTORE_FILE }}" | base64 --decode \
            > android/app/paddock.keystore || echo "Keystore decode skipped or placeholder"

      - name: Build APK/AAB
        run: |
          cd android || true
          chmod +x gradlew || true
          ./gradlew assembleRelease \\
            -Pandroid.injected.signing.store.file=app/paddock.keystore \\
            -Pandroid.injected.signing.store.password=\${{ secrets.STORE_PASSWORD }} \\
            -Pandroid.injected.signing.key.alias=\${{ secrets.KEY_ALIAS }} \\
            -Pandroid.injected.signing.key.password=\${{ secrets.KEY_PASSWORD }}

      - name: Upload to Firebase App Distribution
        uses: wzieba/Firebase-Distribution-Github-Action@v1
        with:
          appId: \${{ secrets.FIREBASE_APP_ID }}
          serviceCredentialsFileContent: \${{ secrets.FIREBASE_SERVICE_ACCOUNT }}
          groups: \${{ secrets.FIREBASE_TESTER_GROUPS }}
          releaseNotes: \${{ secrets.FIREBASE_RELEASE_NOTES }}
          file: android/app/build/outputs/apk/release/app-release.apk

      - name: Upload artifact
        uses: actions/upload-artifact@v4
        with:
          name: android-apk-\${{ github.run_id }}
          path: android/app/build/outputs/apk/release/*.apk

      - name: Notify Paddock
        if: always()
        run: |
          curl -X POST "\${{ secrets.PADDOCK_WEBHOOK_URL }}" \\
            -H "Content-Type: application/json" \\
            -H "X-Paddock-Token: \${{ secrets.PADDOCK_WEBHOOK_TOKEN }}" \\
            -d "{\\"buildId\\":\\"\${{ github.event.inputs.paddock_build_id }}\\",\\"platform\\":\\"android\\",\\"runId\\":\\"\${{ github.run_id }}\\",\\"status\\":\\"\${{ job.status }}\\"}"
`;

/**
 * Ensures the Android GitHub actions workflow is present on the specified branch.
 */
async function ensureWorkflowExists(accessToken, repoFullName, branch) {
  if (DEMO_MODE) {
    console.log(`[Demo] Verified workflow .github/workflows/paddock-android.yml on ${repoFullName}:${branch}`);
    return true;
  }

  const workflowPath = '.github/workflows/paddock-android.yml';
  const url = `https://api.github.com/repos/${repoFullName}/contents/${workflowPath}`;
  
  let currentFileSha = null;
  
  try {
    const fileResponse = await axios.get(`${url}?ref=${branch}`, {
      headers: { Authorization: `token ${accessToken}` }
    });
    currentFileSha = fileResponse.data.sha;
    
    const currentContent = Buffer.from(fileResponse.data.content, 'base64').toString('utf8');
    if (currentContent.trim() === WORKFLOW_TEMPLATE.trim()) {
      return true;
    }
  } catch (err) {
    if (err.response && err.response.status !== 404) {
      throw err;
    }
  }

  console.log(`Committing .github/workflows/paddock-android.yml to ${repoFullName}:${branch}`);
  const payload = {
    message: 'chore: configure Paddock Android CI build pipeline',
    content: Buffer.from(WORKFLOW_TEMPLATE).toString('base64'),
    branch
  };
  
  if (currentFileSha) {
    payload.sha = currentFileSha;
  }
  
  await axios.put(url, payload, {
    headers: { Authorization: `token ${accessToken}` }
  });
  
  return true;
}

/**
 * Triggers the paddock-android.yml workflow dispatch.
 */
async function triggerWorkflowDispatch(accessToken, repoFullName, branch, buildId) {
  if (DEMO_MODE) {
    console.log(`[Demo] Triggered Android workflow dispatch for ${repoFullName}:${branch} with build ID: ${buildId}`);
    return true;
  }

  const url = `https://api.github.com/repos/${repoFullName}/actions/workflows/paddock-android.yml/dispatches`;
  await axios.post(url, {
    ref: branch,
    inputs: {
      paddock_build_id: buildId.toString()
    }
  }, {
    headers: { Authorization: `token ${accessToken}` }
  });
  
  return true;
}

module.exports = {
  ensureWorkflowExists,
  triggerWorkflowDispatch
};
