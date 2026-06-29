const mockRepoStructure = {
  "package.json": "{\n  \"name\": \"ledger-api\",\n  \"version\": \"1.0.0\",\n  \"scripts\": {\n    \"start\": \"node src/index.js\"\n  },\n  \"dependencies\": {\n    \"express\": \"^4.18.2\"\n  }\n}",
  "src": {
    "index.js": "const express = require('express');\nconst app = express();\n\napp.get('/', (req, res) => res.send('Ledger API online'));\napp.listen(3000, () => console.log('Listening on 3000'));"
  },
  "docs": {
    "README.md": "# Ledger API\n\nHigh-performance distributed ledger."
  }
};

function flattenRepoStructure(node, currentPath = "") {
  let files = [];
  for (const [key, value] of Object.entries(node)) {
    const newPath = currentPath ? `${currentPath}/${key}` : key;
    if (typeof value === "string") {
      const ext = key.split('.').pop() || "txt";
      const language = ext === "js" || ext === "jsx" ? "javascript" :
                       ext === "ts" || ext === "tsx" ? "typescript" :
                       ext === "json" ? "json" :
                       ext === "md" ? "markdown" :
                       ext === "html" ? "html" :
                       ext === "css" ? "css" :
                       "plaintext";
      files.push({
        path: newPath,
        name: key,
        language,
        content: value,
      });
    } else if (typeof value === "object" && value !== null) {
      files = files.concat(flattenRepoStructure(value, newPath));
    }
  }
  return files;
}

const files = flattenRepoStructure(mockRepoStructure);
console.log(files);
