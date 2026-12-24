import { ExtractFunctionCallsResult } from '../types/ExtractFunctionCallsResult';

//重複要素を削除する関数
function removecase(pattern: string[][][]): string[][][] {
  for (let i = pattern.length - 1; i >= 0; i--) {
    if (Array.isArray(pattern[i])) {
      for (let j = pattern[i].length - 1; j >= 0; j--) {
        if (Array.isArray(pattern[i][j])) {
          const uniqueElements = [...new Set(pattern[i][j])];
          pattern[i][j] = uniqueElements;
          if (pattern[i][j].length === 0) {
            pattern[i].splice(j, 1);
          }
        }
      }
      if (pattern[i].length === 0) {
        pattern.splice(i, 1);
      }
    }
  }

  //重複パターンの削除 pattern[i][j]
  for (let i = pattern.length - 1; i >= 0; i--) {
    if (Array.isArray(pattern[i])) {
      for (let j = pattern[i].length - 1; j >= 0; j--) {
        if (Array.isArray(pattern[i][j])) {
          const uniqueElements = [...new Set(pattern[i][j])];
          pattern[i][j] = uniqueElements;
          if (pattern[i][j].length === 0) {
            pattern[i].splice(j, 1);
          }
        }
      }
      if (pattern[i].length === 0) {
        pattern.splice(i, 1);
      }
    }
  }

  //重複パターンの削除 pattern[i]
  const seen = new Map<string, string[][]>();
  for (const subpattern of pattern) {
    const key = JSON.stringify(subpattern);
    if (!seen.has(key)) {
      seen.set(key, subpattern);
    }
  }
  pattern = Array.from(seen.values());
  return pattern;
}

//呼び出しだけのもの削除
function removeCallOnly(pattern: string[][][]): string[][][] {
  for (let i = pattern.length - 1; i >= 0; i--) {
    let isCallOnly = true;

    for (let j = 0; j < pattern[i].length; j++) {
      let allElementsMatch = true;
      for (let k = 0; k < pattern[i][j].length; k++) {
        const element = pattern[i][j][k];
        if (!(element.includes("import") || element.includes("require") || element.includes("_interopRequireDefault"))) {
          allElementsMatch = false;
          break;
        }
      }
      //import,require,_interopRequireDefaultが含まれていない要素がある場合
      if (!allElementsMatch) {
        isCallOnly = false;
        break;
      }
    }

    if (isCallOnly || (pattern[i].length === 1 && pattern[i][0].length === 1) || pattern[i].length === 0) {
      pattern.splice(i, 1);
    }
  }
  return pattern;
}

/**
 * 全 slot が unknown のみで構成される呼び出しを含むパターンを除外
 *
 * 各 argTypes の判定:
 *   - []                              0引数呼び出し                → 残す
 *   - [[]]                            import/require 行            → 残す（対象外）
 *   - [['string']]                    具体型                       → 残す
 *   - [['unknown'], ['object:{cwd}']] 混在 (slot 1 に具体型)        → 残す
 *   - [['unknown', 'string']]         slot 内に concrete 混在       → 残す
 *   - [['unknown']]                   全 slot unknown のみ          → 除外
 *   - [['unknown'], ['unknown']]      全 slot unknown のみ          → 除外
 *
 * 注意: pattern 単位の判定。
 * chain 内に1つでも除外条件の呼び出しがあれば その pattern 全体を除外する。
 */
function filterOnlyUnknownPatterns(
  patterns: ExtractFunctionCallsResult[][][]
): ExtractFunctionCallsResult[][][] {
  return patterns.filter(chain =>
    chain.flat().every(call => {
      if (call.argTypes.length === 0) return true;
      if (call.argTypes.length === 1 && call.argTypes[0].length === 0) return true;
      return call.argTypes.some(slot =>
        slot.some(t => t !== 'unknown' && t !== '')
      );
    })
  );
}

export default {
  removeCallOnly,
  removecase,
  filterOnlyUnknownPatterns
};