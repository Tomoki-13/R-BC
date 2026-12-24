import patternConversion from '../patternOperations/patternConversion';
import { ExtractFunctionCallsResult } from '../types/ExtractFunctionCallsResult';

// patternUtils をモック化（formatAndIntegratePattern の単体テストを独立させるため）
jest.mock('../patternOperations/patternUtils', () => ({
  alignNumbersInPattern: jest.fn((pattern: string[][]) => ({
    after: pattern // テスト用に入力をそのまま返すモック
  }))
}));

describe('patternConversion モジュールのテスト', () => {

  describe('escapeFunc', () => {
    it('通常の括弧をエスケープする', () => {
      const input = 'console.log(variable)';
      const expected = 'console.log\\(variable\\)';
      expect(patternConversion.escapeFunc(input)).toBe(expected);
    });

    it('名前付きキャプチャグループ (?<name>...) はエスケープしない', () => {
      const input = 'import (?<variable1>[\\w-]+) from "uuid"';
      expect(patternConversion.escapeFunc(input)).toContain('(?<variable1>[\\w-]+)');
    });

    it('否定先読み (?!...) はエスケープしない', () => {
      const input = 'variable1(?!\\d)';
      expect(patternConversion.escapeFunc(input)).toBe('variable1(?!\\d)');
    });
  });

  describe('abstStr & typeAwareAbstStr', () => {
    it('---数字 を正規表現キャプチャグループに変換し、末尾に [^.]*$ を付与する', () => {
      const input: ExtractFunctionCallsResult[][][] = [
        [
          [
            { FunctionCallCode: 'import * as ---1 from "lib"', filePath: '', line: 0, argTypes: [], argContexts: [] }
          ]
        ]
      ];

      const result = patternConversion.typeAwareAbstStr(input);
      const code = result[0][0][0].FunctionCallCode;

      // ---1 が (?<variable1>[\\w-]+) になり、() は抽象化され、末尾に [^.]*$ が付く
      expect(code).toContain('as (?<variable1>[\\w-]+)');
      expect(code).toContain('[^.]*$');
    });

    it('同じクライアントの同じ呼び出しが複数あっても，行を消さずに残す', () => {
      const result = patternConversion.abstStr([[['---1 = require("lib")', '---1(a)', '---1(b)']]]);
      expect(result[0][0]).toHaveLength(3);
      expect(result[0][0][1]).toBe(result[0][0][2]);
    });
  });
});
