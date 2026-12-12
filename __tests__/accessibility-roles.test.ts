declare const require: (moduleName: string) => any;
const fs: any = require('fs');
const path: any = require('path');

const validRoles = new Set([
  'none',
  'button',
  'link',
  'search',
  'image',
  'keyboardkey',
  'text',
  'adjustable',
  'imagebutton',
  'header',
  'summary',
  'alert',
  'checkbox',
  'combobox',
  'menu',
  'menubar',
  'menuitem',
  'progressbar',
  'radio',
  'radiogroup',
  'scrollbar',
  'spinbutton',
  'switch',
  'tab',
  'tabbar',
  'tablist',
  'timer',
  'list',
  'toolbar',
  'grid',
]);

function tsxFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry: any) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? tsxFiles(full) : full.endsWith('.tsx') ? [full] : [];
  });
}

test('todos os accessibilityRole literais são válidos no Android', () => {
  const files = [
    ...tsxFiles(path.join(process.cwd(), 'src')),
    ...tsxFiles(path.join(process.cwd(), 'app')),
  ];
  const invalid = files.flatMap((file) => {
    const source = fs.readFileSync(file, 'utf8');
    return [...source.matchAll(/accessibilityRole\s*=\s*["']([^"']+)["']/g)]
      .map((match) => ({ file: path.relative(process.cwd(), file), role: match[1] }))
      .filter(({ role }) => !validRoles.has(role));
  });
  expect(invalid).toEqual([]);
});
