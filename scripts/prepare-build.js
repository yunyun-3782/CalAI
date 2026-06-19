const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BUILD_APP = path.join(ROOT, 'build', 'app');

// 清理旧的 build/app
if (fs.existsSync(BUILD_APP)) {
  fs.rmSync(BUILD_APP, { recursive: true, force: true });
}

fs.mkdirSync(BUILD_APP, { recursive: true });

// 复制文件/目录
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const item of fs.readdirSync(src)) {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);
    if (fs.statSync(srcPath).isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function copyFile(src, dest) {
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
  }
}

// 1. 复制 dist/main/
console.log('Copying dist/main/...');
copyDir(path.join(ROOT, 'dist', 'main'), path.join(BUILD_APP, 'dist', 'main'));

// 2. 复制 src/renderer/dist/
console.log('Copying src/renderer/dist/...');
copyDir(path.join(ROOT, 'src', 'renderer', 'dist'), path.join(BUILD_APP, 'dist', 'renderer'));

// 3. 复制 package.json（只保留生产依赖）
console.log('Preparing package.json...');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
const prodPkg = {
  name: pkg.name,
  version: pkg.version,
  description: pkg.description,
  main: pkg.main,
  author: pkg.author,
  license: pkg.license,
  dependencies: pkg.dependencies || {},
};
fs.writeFileSync(path.join(BUILD_APP, 'package.json'), JSON.stringify(prodPkg, null, 2));

// 4. 复制 node_modules（生产依赖）
console.log('Installing production dependencies...');
const { execSync } = require('child_process');
execSync('npm install --production --ignore-scripts', {
  cwd: BUILD_APP,
  stdio: 'inherit',
});

console.log('Build app prepared at build/app/');
