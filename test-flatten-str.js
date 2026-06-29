function flattenRepoStructure(node, currentPath = "") {
  let files = [];
  for (const [key, value] of Object.entries(node)) {
    const newPath = currentPath ? `${currentPath}/${key}` : key;
    if (typeof value === "string") {
      files.push({ path: newPath, content: value });
    } else if (typeof value === "object" && value !== null) {
      files = files.concat(flattenRepoStructure(value, newPath));
    }
  }
  return files;
}
const s = '{"package.json": "..."}';
const f = flattenRepoStructure(s);
console.log(f.length);
