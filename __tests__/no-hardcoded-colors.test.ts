import fs from 'fs';
import path from 'path';

function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(file) : /\.(ts|tsx)$/.test(entry.name) ? [file] : [];
  });
}

test('componentes e features não possuem cores hexadecimais hardcoded', () => {
  const roots = [
    path.join(process.cwd(), 'src/components'),
    path.join(process.cwd(), 'src/features'),
  ];
  const invalid = roots
    .flatMap(sourceFiles)
    .filter((file) => /#[0-9a-f]{3,8}\b/i.test(fs.readFileSync(file, 'utf8')));
  expect(invalid).toEqual([]);
});
