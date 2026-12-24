import { createAstFromFile } from '../astRelated/base/createAstFromFile';
import { checkAst } from '../astRelated/base/checkAst';
import { hasSourceExtension } from '../utils/getAllFiles';

const errorsOf = (ast: unknown): unknown[] => ((ast as { errors?: unknown[] } | null)?.errors ?? []);

describe('createAstFromFile', () => {
  test('JS の比較演算子を型引数として読まない', () => {
    // typescript の設定で読むと a<b, c>(d) が型引数つきの呼び出し 1 つになる
    const ast = createAstFromFile('a.js', 'f(a < b, c > (d));');
    const stmt = ast!.program.body[0] as any;
    expect(stmt.expression.arguments.map((a: any) => a.type)).toEqual(['BinaryExpression', 'BinaryExpression']);
  });

  test('TS の型引数を読む', () => {
    const ast = createAstFromFile('a.ts', 'const m = new Map<string, number>(); const x = f<number>(1);');
    expect(ast).not.toBeNull();
    expect(errorsOf(ast)).toHaveLength(0);
  });

  test('JSX を読む（.jsx・.tsx・JSX を含む .js）', () => {
    expect(errorsOf(createAstFromFile('a.jsx', 'const e = <div>{x}</div>;'))).toHaveLength(0);
    expect(errorsOf(createAstFromFile('a.tsx', 'const n: number = 1; const e = <div>{n}</div>;'))).toHaveLength(0);
    expect(errorsOf(createAstFromFile('a.js', 'const e = <div>{x}</div>;'))).toHaveLength(0);
  });

  test('Flow の型注釈を含む JS を読む', () => {
    const ast = createAstFromFile('a.js', '// @flow\nfunction f(x: ?number): string { return String(x); }');
    expect(ast).not.toBeNull();
  });
});

describe('hasSourceExtension', () => {
  test('getAllFiles と同じ 6 種類', () => {
    for (const f of ['a.js', 'a.ts', 'a.jsx', 'a.tsx', 'a.mjs', 'a.cjs']) expect(hasSourceExtension(f)).toBe(true);
    for (const f of ['a.json', 'a.md', 'a.coffee']) expect(hasSourceExtension(f)).toBe(false);
  });
});

describe('checkAst', () => {
  test('.jsx も構文木を作れれば true', async () => {
    await expect(checkAst('./src/__tests__/inputFiles/astSample/component.jsx')).resolves.toBe(true);
  });
});
