const axios = require('axios');

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const GITHUB_CALLBACK_URL = process.env.GITHUB_CALLBACK_URL;
const DEMO_MODE = process.env.DEMO_MODE === 'true';

const WORKFLOW_TEMPLATE = `name: Paddock iOS Build
on:
  workflow_dispatch:
    inputs:
      paddock_build_id:
        description: "Paddock build ID"
        required: true

jobs:
  build-ios:
    runs-on: macos-latest
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: \${{ secrets.NODE_VERSION }}
      - name: Install JS dependencies
        run: npm install
      - name: Install CocoaPods
        run: cd ios && pod install
      - name: Setup keychain
        run: |
          KEYCHAIN_PATH=$RUNNER_TEMP/app-signing.keychain-db
          KEYCHAIN_PASSWORD=$(openssl rand -base64 32)
          echo "KEYCHAIN_PATH=$KEYCHAIN_PATH" >> $GITHUB_ENV
          echo "KEYCHAIN_PASSWORD=$KEYCHAIN_PASSWORD" >> $GITHUB_ENV
          security create-keychain -p "$KEYCHAIN_PASSWORD" "$KEYCHAIN_PATH"
          security set-keychain-settings -lut 21600 "$KEYCHAIN_PATH"
          security unlock-keychain -p "$KEYCHAIN_PASSWORD" "$KEYCHAIN_PATH"
          security list-keychains -d user -s "$KEYCHAIN_PATH"
      - name: Install certificate
        run: |
          echo "\${{ secrets.CM_CERTIFICATE }}" | base64 --decode > /tmp/cert.p12
          security import /tmp/cert.p12 -k "$KEYCHAIN_PATH" \\
            -P "\${{ secrets.CM_CERTIFICATE_PASSWORD }}" -T /usr/bin/codesign -A
      - name: Install provisioning profile
        run: |
          mkdir -p "$HOME/Library/MobileDevice/Provisioning Profiles"
          echo "\${{ secrets.CM_PROVISIONING_PROFILE }}" | base64 --decode \\
            > "$HOME/Library/MobileDevice/Provisioning Profiles/paddock.mobileprovision"
      - name: Archive
        run: |
          xcodebuild \\
            -workspace "\${{ secrets.XCODE_WORKSPACE }}" \\
            -scheme "\${{ secrets.XCODE_SCHEME }}" \\
            -configuration Release \\
            -archivePath "$RUNNER_TEMP/App.xcarchive" \\
            archive
      - name: Export IPA
        run: |
          xcodebuild -exportArchive \\
            -archivePath "$RUNNER_TEMP/App.xcarchive" \\
            -exportOptionsPlist ExportOptions.plist \\
            -exportPath "$RUNNER_TEMP/ipa"
      - name: Prepare App Store Connect key
        run: |
          mkdir -p "$RUNNER_TEMP/private_keys"
          echo "\${{ secrets.APP_STORE_CONNECT_PRIVATE_KEY }}" \\
            > "$RUNNER_TEMP/private_keys/AuthKey_\${{ secrets.APP_STORE_CONNECT_KEY_IDENTIFIER }}.p8"
      - name: Upload to TestFlight
        run: |
          xcrun altool --upload-app \\
            --type ios \\
            --file $RUNNER_TEMP/ipa/*.ipa \\
            --apiKey "\${{ secrets.APP_STORE_CONNECT_KEY_IDENTIFIER }}" \\
            --apiIssuer "\${{ secrets.APP_STORE_CONNECT_ISSUER_ID }}"
        env:
          API_PRIVATE_KEYS_DIR: $RUNNER_TEMP/private_keys
      - name: Upload artifact
        uses: actions/upload-artifact@v4
        with:
          name: ios-ipa-\${{ github.run_id }}
          path: \${{ runner.temp }}/ipa/*.ipa
      - name: Notify Paddock
        if: always()
        run: |
          curl -X POST "\${{ secrets.PADDOCK_WEBHOOK_URL }}" \\
            -H "Content-Type: application/json" \\
            -H "X-Paddock-Token: \${{ secrets.PADDOCK_WEBHOOK_TOKEN }}" \\
            -d "{\\"buildId\\":\\"\${{ github.event.inputs.paddock_build_id }}\\",\\"runId\\":\\"\${{ github.run_id }}\\",\\"status\\":\\"\${{ job.status }}\\"}"
`;

/**
 * Exchange OAuth authorization code for GitHub access token
 */
async function getOAuthToken(code) {
  if (DEMO_MODE) {
    return 'mock_github_access_token_abc123';
  }
  
  const response = await axios.post('https://github.com/login/oauth/access_token', {
    client_id: GITHUB_CLIENT_ID,
    client_secret: GITHUB_CLIENT_SECRET,
    code,
    redirect_uri: GITHUB_CALLBACK_URL
  }, {
    headers: { Accept: 'application/json' }
  });
  
  if (response.data.error) {
    throw new Error(response.data.error_description || response.data.error);
  }
  
  return response.data.access_token;
}

/**
 * Fetch GitHub user profile
 */
async function getUserProfile(accessToken) {
  if (DEMO_MODE) {
    return {
      githubId: '9999999',
      username: 'paddock-developer',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'
    };
  }

  const response = await axios.get('https://api.github.com/user', {
    headers: { Authorization: `token ${accessToken}` }
  });

  return {
    githubId: response.data.id.toString(),
    username: response.data.login,
    avatar: response.data.avatar_url
  };
}

/**
 * List repos user has write access to
 */
async function getUserRepos(accessToken) {
  if (DEMO_MODE) {
    return [
      { id: 101, name: 'owner/quantum-pay-ios', private: true, default_branch: 'main' },
      { id: 102, name: 'owner/fitcheck-tracker', private: false, default_branch: 'develop' },
      { id: 103, name: 'owner/paddock-ios-app', private: true, default_branch: 'master' }
    ];
  }

  const response = await axios.get('https://api.github.com/user/repos?per_page=100&sort=updated', {
    headers: { Authorization: `token ${accessToken}` }
  });

  // Filter repos where user has push permissions
  return response.data
    .filter(repo => repo.permissions && repo.permissions.push)
    .map(repo => ({
      id: repo.id,
      name: repo.full_name,
      private: repo.private,
      default_branch: repo.default_branch
    }));
}

/**
 * List branches of a repo
 */
async function getRepoBranches(accessToken, repoFullName) {
  if (DEMO_MODE) {
    if (repoFullName.includes('quantum-pay')) {
      return ['main', 'feature/stripe-terminal', 'release/1.2.0'];
    }
    if (repoFullName.includes('fitcheck')) {
      return ['develop', 'main', 'hotfix/widget-crash'];
    }
    return ['master', 'staging', 'production'];
  }

  const response = await axios.get(`https://api.github.com/repos/${repoFullName}/branches`, {
    headers: { Authorization: `token ${accessToken}` }
  });

  return response.data.map(branch => branch.name);
}

/**
 * Ensure paddock-ios.yml is present in user's repo on specified branch
 */
async function ensureWorkflowExists(accessToken, repoFullName, branch) {
  if (DEMO_MODE) {
    console.log(`[Demo] Verified workflow .github/workflows/paddock-ios.yml on ${repoFullName}:${branch}`);
    return true;
  }

  const workflowPath = '.github/workflows/paddock-ios.yml';
  const url = `https://api.github.com/repos/${repoFullName}/contents/${workflowPath}`;
  
  let currentFileSha = null;
  
  try {
    const fileResponse = await axios.get(`${url}?ref=${branch}`, {
      headers: { Authorization: `token ${accessToken}` }
    });
    currentFileSha = fileResponse.data.sha;
    
    // Read current content and see if we need to update it
    const currentContent = Buffer.from(fileResponse.data.content, 'base64').toString('utf8');
    if (currentContent.trim() === WORKFLOW_TEMPLATE.trim()) {
      // Content matches, no commit needed
      return true;
    }
  } catch (err) {
    if (err.response && err.response.status !== 404) {
      throw err;
    }
    // File doesn't exist
  }

  // Commit or update the workflow file
  console.log(`Committing .github/workflows/paddock-ios.yml to ${repoFullName}:${branch}`);
  const payload = {
    message: 'chore: configure Paddock iOS CI build pipeline',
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
 * Trigger the paddock-ios.yml workflow via workflow_dispatch
 */
async function triggerWorkflowDispatch(accessToken, repoFullName, branch, buildId) {
  if (DEMO_MODE) {
    console.log(`[Demo] Triggered workflow dispatch for ${repoFullName}:${branch} with build ID: ${buildId}`);
    return 'demo_run_123456';
  }

  const url = `https://api.github.com/repos/${repoFullName}/actions/workflows/paddock-ios.yml/dispatches`;
  await axios.post(url, {
    ref: branch,
    inputs: {
      paddock_build_id: buildId.toString()
    }
  }, {
    headers: { Authorization: `token ${accessToken}` }
  });
  
  // Note: workflow_dispatch returns status 204 with no body, and does not return the runId immediately.
  // We will listen for the callback webhook to link the runId. We return true here.
  return true;
}

/**
 * Retrieve file content from a repository branch
 */
async function getRepoFileContent(accessToken, repoFullName, branch, filePath) {
  if (DEMO_MODE) {
    return JSON.stringify({
      type: "service_account",
      project_id: "demo-paddock-app",
      private_key_id: "demo_private_key_id_123456",
      private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC3c...\n-----END PRIVATE KEY-----\n",
      client_email: "firebase-adminsdk@demo-paddock-app.iam.gserviceaccount.com"
    });
  }

  const url = `https://api.github.com/repos/${repoFullName}/contents/${filePath}?ref=${branch}`;
  const response = await axios.get(url, {
    headers: { Authorization: `token ${accessToken}` }
  });

  return Buffer.from(response.data.content, 'base64').toString('utf8');
}

module.exports = {
  getOAuthToken,
  getUserProfile,
  getUserRepos,
  getRepoBranches,
  ensureWorkflowExists,
  triggerWorkflowDispatch,
  getRepoFileContent
};
