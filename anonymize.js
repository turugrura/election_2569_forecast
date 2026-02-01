const fs = require('fs');
const path = './election_result_2566.json';

try {
    let content = fs.readFileSync(path, 'utf8');
    console.log('Original size:', content.length);

    // Regex to find "fullName":"any value" with optional trailing comma
    // Handles escaped quotes within the name as well
    const regex = /"fullName"\s*:\s*"[^"\\]*(?:\\.[^"\\]*)*"\s*,?/g;
    content = content.replace(regex, '');

    // Cleanup: Remove any trailing commas that were left before a closing brace
    content = content.replace(/,\s*}/g, '}');
    // Cleanup: Remove any double commas
    content = content.replace(/,(\s*,)+/g, ',');

    fs.writeFileSync(path, content, 'utf8');
    console.log('New size:', content.length);
    console.log('Successfully stripped all fullName fields recursively via regex.');
} catch (err) {
    console.error('Anonymization failed:', err);
    process.exit(1);
}
