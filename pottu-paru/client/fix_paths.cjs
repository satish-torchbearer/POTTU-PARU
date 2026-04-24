const fs = require('fs');
const path = require('path');
const srcDir = path.resolve('c:/Users/SATISH/Pottu Paru/pottu-paru/client/src');

function walk(dir) {
  fs.readdirSync(dir).forEach(f => {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) {
      walk(p);
    } else if (p.endsWith('.jsx') || p.endsWith('.js')) {
      let content = fs.readFileSync(p, 'utf-8');
      const newContent = content.replace(/from\s+['"](\.\.[\/\.\w-]+)['"]/g, (match, p1) => {
        const isComponent = p1.includes('components');
        const isHook = p1.includes('hooks');
        const isUtil = p1.includes('utils');
        const isContext = p1.includes('context');
        
        if (isComponent || isHook || isUtil || isContext) {
          let targetFolder = isComponent ? 'components' : isHook ? 'hooks' : isUtil ? 'utils' : 'context';
          let restOfPath = p1.split(targetFolder)[1];
          let targetPath = path.join(srcDir, targetFolder, restOfPath);
          let relPath = path.relative(path.dirname(p), targetPath).replace(/\\/g, '/');
          if (!relPath.startsWith('.')) relPath = './' + relPath;
          return `from '${relPath}'`;
        }
        return match;
      });
      if (content !== newContent) {
        fs.writeFileSync(p, newContent);
        console.log('Fixed auto paths', p);
      }
    }
  });
}

walk(srcDir);
console.log('Done fixing paths');
