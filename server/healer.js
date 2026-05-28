require('dotenv').config();
const mongoose = require('mongoose');
const Project = require('./src/models/Project');

async function run() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/paddock';
  console.log('Connecting to MongoDB:', uri.split('@')[1] || uri); // safe print
  await mongoose.connect(uri);
  console.log('Connected successfully!');
  
  const project = await Project.findOne({ name: /NearMind/i });
  if (project) {
    console.log('Found project:', project.name, 'Old Platform:', project.platform);
    
    project.platform = 'android';
    project.xcodeCloudWorkflowId = 'android-workflow-id';
    project.appStoreAppId = 'android-app-id';
    
    const pName = project.name ? project.name.replace(/\s+/g, '-').toLowerCase() : 'nearmind';
    project.yamlConfig = `android:
  package_name: com.${pName}
  build_type: apk             # apk or aab
  gradle_command: ./gradlew assembleRelease
  java_version: 17
  node_version: 20            # only if react native

signing:
  keystore_secret: KEYSTORE_FILE
  key_alias_secret: KEY_ALIAS
  key_password_secret: KEY_PASSWORD
  store_password_secret: STORE_PASSWORD

firebase:
  app_id: "1:123456789:android:abc123"
  service_account_secret: FIREBASE_SERVICE_ACCOUNT
  tester_groups: "qa-team, beta-testers"
  release_notes: "Latest build from Paddock"

project:
  repo: ${project.githubRepo}
  branch: ${project.githubBranch}
`;
    
    await project.save();
    console.log('Successfully self-healed and forced platform to android with proper paddock.yml structure!');
  } else {
    console.log('Project NearMind not found.');
  }
  
  mongoose.connection.close();
}

run().catch(console.error);
