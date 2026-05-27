const fs = require('fs');
const path = require('path');

const CLIENT_DIR = "c:\\paddock\\client";

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.vite') {
        processDirectory(filePath);
      }
    } else {
      const ext = path.extname(file).toLowerCase();
      if (['.json', '.js', '.jsx', '.css', '.html', '.env', '.config'].includes(ext) || file.includes('config')) {
        let content = fs.readFileSync(filePath, 'utf8').trim();
        
        if (content.startsWith('"') && content.endsWith('"')) {
          try {
            // Unescape the JSON string literal
            const unescaped = JSON.parse(content);
            fs.writeFileSync(filePath, unescaped, 'utf8');
            console.log(`Successfully unescaped: ${filePath}`);
          } catch (err) {
            // If standard JSON.parse fails, try evaluating it or removing wrapping quotes
            console.error(`Failed to unescape JSON string in ${filePath}:`, err.message);
          }
        }
      }
    }
  }
}

console.log("🚀 Starting escape clean up in client...");
processDirectory(CLIENT_DIR);
console.log("✅ Escape clean up complete!");
process.exit(0);
