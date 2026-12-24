// Materialises google-services.json on EAS Build workers.
//
// google-services.json is gitignored, so it never reaches EAS Build as part of
// the upload archive. We store its content in the GOOGLE_SERVICES_JSON env var
// (EAS environment variable, visibility: secret) and write it back out here.
//
// Runs on the build worker via the "eas-build-pre-install" npm hook, i.e. before
// `npm install`, which is early enough for the Android Gradle plugin to see it.
const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'google-services.json');
const content = process.env.GOOGLE_SERVICES_JSON;

if (!content || !content.trim()) {
  // Local builds keep the real file in the repo working tree, so nothing to do.
  console.log('[ensure-google-services] GOOGLE_SERVICES_JSON not set, skipping.');
  process.exit(0);
}

try {
  // Fail fast if the secret is malformed instead of letting Gradle error out later.
  JSON.parse(content);
} catch (error) {
  console.error('[ensure-google-services] GOOGLE_SERVICES_JSON is not valid JSON.');
  console.error(error.message);
  process.exit(1);
}

fs.writeFileSync(target, content.endsWith('\n') ? content : `${content}\n`, 'utf8');
console.log(`[ensure-google-services] wrote ${path.relative(process.cwd(), target)}`);
