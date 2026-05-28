const yaml = require('js-yaml');

/**
 * Validate Paddock configuration YAML string
 * @param {string} yamlString
 * @returns {object} { valid: boolean, config: object, error: string, errors: array }
 */
function validateYaml(yamlString) {
  try {
    const config = yaml.load(yamlString);
    if (!config) {
      return { valid: false, error: 'YAML file is empty.' };
    }
    
    const errors = [];
    
    // 1. Validate project details
    if (!config.project) {
      errors.push('Missing "project" configuration block.');
    } else {
      if (!config.project.repo) errors.push('Missing "project.repo" (must be owner/repo format)');
      if (!config.project.branch) errors.push('Missing "project.branch"');
    }

    const isAndroid = config.android || config.signing || config.firebase || (!config.xcode_cloud && !config.app_store_connect);

    if (isAndroid) {
      // Validate Android parameters
      if (config.android) {
        if (!config.android.package_name) errors.push('Missing "android.package_name"');
      }
      if (config.firebase) {
        if (!config.firebase.app_id) errors.push('Missing "firebase.app_id"');
      }
    } else {
      // Validate iOS parameters
      if (!config.project?.name) {
        errors.push('Missing "project.name"');
      }
      
      // Xcode Cloud build metadata
      if (!config.xcode_cloud) {
        errors.push('Missing "xcode_cloud" configuration block.');
      } else {
        if (!config.xcode_cloud.workflow_id) errors.push('Missing "xcode_cloud.workflow_id" (UUID of Xcode Cloud workflow)');
        if (!config.xcode_cloud.app_id) errors.push('Missing "xcode_cloud.app_id" (Apple App Store ID)');
      }
      
      // App Store Connect details
      if (!config.app_store_connect) {
        errors.push('Missing "app_store_connect" configuration block.');
      } else {
        if (!config.app_store_connect.key_id) errors.push('Missing "app_store_connect.key_id"');
        if (!config.app_store_connect.issuer_id) errors.push('Missing "app_store_connect.issuer_id"');
      }
    }
    
    if (errors.length > 0) {
      return { valid: false, errors };
    }
    
    return { valid: true, config };
  } catch (err) {
    return { valid: false, error: `Invalid YAML formatting: ${err.message}` };
  }
}

module.exports = {
  validateYaml
};
