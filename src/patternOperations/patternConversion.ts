import { ExtractFunctionCallsResult } from '../types/ExtractFunctionCallsResult';

/**
 * ---数字（例: ---1, ---2）を正規表現の名前付きキャプチャグループ（例: (?<variable1>[\w-]+)）に置換する処理
 * 初回出現時はキャプチャグループを生成し、2回目以降は変数名のみを参照する
 */
function prep_repl(inputs: string[]): string[] {
  const replLoc: RegExp = /---(\d+)/g;
  let replacedIndexes: { [key: string]: string } = {};
  let firstOccurrences: { [key: string]: boolean } = {};

  return inputs.map((input) => {
    let count = 0;
    return input.replace(replLoc, (match, p1) => {
      count++;
      const varName = `variable${p1}`;
      if (!firstOccurrences.hasOwnProperty(varName)) {
        firstOccurrences[varName] = true;
        // \\w+だと-は取得不可
        replacedIndexes[varName] = `(?<${varName}>[\\w-]+)`;
        return replacedIndexes[varName];
      } else {
        return `${varName}`;
      }
    });
  });
}

/**
 * 正規表現で扱うために、クォート('"`), アスタリスク(*), スラッシュ(/)をエスケープ・抽象化する処理
 * すでに抽象化済みの形跡があれば処理をスキップする
 */
const replaceQuoteAndasterisk = (inputs: string[]): string[] => {
  for (let i = 0; i < inputs.length; i++) {
    if (inputs[i].includes("[\"'`]") || inputs[i].includes('["\'`]')) {
      continue;
    }

    inputs[i] = inputs[i].replace(/\//g, `\\/`);
    inputs[i] = inputs[i].replace(/['"`]/g, `["'\`]`);
    inputs[i] = inputs[i].replace(/ \* /g, ' \\* ');
  }
  return inputs;
}


/**
 * メソッドチェーンなど後続の呼び出しを許容しないよう、パターンの末尾に [^.]*$ を付与する処理
 */
const checkDot = (inputs: string[]): string[] => {
  for (let i = 0; i < inputs.length; i++) {
    if (!inputs[i].endsWith("[^.]*$")) {
      inputs[i] = inputs[i].concat("[^.]*$");
    }
  }
  return inputs;
};


/**
 * 文字列中の括弧 () を正規表現のエスケープ文字 \( \) に変換する処理
 * ただし、名前付きグループ (?<name>) や 否定先読み (?!...) など特殊な正規表現構文内の括弧はエスケープ対象から除外する
 */
function escapeFunc(str: string): string {
  let escapedStr = '';
  let i = 0;
  const length = str.length;
  let insideSpecialPart = false;

  // 名前付きグループ(?<name>) または 否定先読み(?!...) の開始を検出
  const specialPartStart = /^\(\?(\<[\w-]+\>|!)/;

  while (i < length) {
    const char = str[i];

    // 特定の部分の検出と処理
    if (insideSpecialPart) {
      if (char === ')') {
        insideSpecialPart = false;
      }
      escapedStr += char;
    } else {
      // 普通の括弧処理
      if (char === '(') {
        // 特殊なパターンの開始かどうかチェック
        if (str.substring(i).match(specialPartStart)) {
          insideSpecialPart = true;
          escapedStr += char;
        } else {
          // 開き括弧のエスケープ
          escapedStr += '\\(';
        }
      } else if (char === ')') {
        // 閉じ括弧のエスケープ
        escapedStr += '\\)';
      } else {
        escapedStr += char;
      }
    }
    i++;
  }
  return escapedStr;
}

/**
 * 関数呼び出しの引数部分を抽象化し、引数の数に応じた正規表現（[^,]*）に置き換える処理
 * ネストされた括弧や文字列リテラル内のカンマは無視してトップレベルの引数のみをカウントする
 */
function transformArgumrnt(str: string): string {
  str = str.replace(/[\r\n]/g, '');
  const match = str.match(/^(.*?)\((.*?)\)$/);
  if (!match) return str;

  const functionName = match[1];
  const args = match[2];

  if (args.trim().length === 0) {
    return str;
  }

  // ネストとクォートを考慮して引数を分割
  let argCount = 1;
  let depth = 0;
  let inQuote = false;
  let quoteChar = '';

  for (let i = 0; i < args.length; i++) {
    const char = args[i];

    if (inQuote) {
      if (char === quoteChar && args[i - 1] !== '\\') {
        inQuote = false;
      }
    } else {
      if (char === '"' || char === "'" || char === '`') {
        inQuote = true;
        quoteChar = char;
      } else if (char === '[' || char === '{' || char === '(') {
        depth++;
      } else if (char === ']' || char === '}' || char === ')') {
        depth--;
      } else if (char === ',' && depth === 0) {
        // トップレベルのカンマでのみ分割カウントを増やす
        argCount++;
      }
    }
  }

  // 引数の数だけ [^,]* を生成して結合
  const transformedArgs = new Array(argCount).fill('[^,]*').join(',');
  return `${functionName}\(${transformedArgs}\)`;
}

/**
 * 文字列配列(string[][][])に対して、変数の置換(prep_repl)、引数の抽象化(transformArgumrnt)、エスケープ(replaceQuoteAndasterisk)などを一括適用し、正規表現パターンへと変換する処理
 * @param respattern 処理対象の文字列パターン
 */
function abstStr(respattern: string[][][]): string[][][] {
  let copiedRespattern: string[][][] = respattern.map(arr2d => arr2d.map(arr1d => [...arr1d]));
  for (let i = 0; copiedRespattern.length > i; i++) {
    for (let j = 0; copiedRespattern[i].length > j; j++) {
      copiedRespattern[i][j] = prep_repl(copiedRespattern[i][j]);
      for (let k = 1; copiedRespattern[i][j].length > k; k++) {
        if (typeof copiedRespattern[i][j][k] === 'string' && (copiedRespattern[i][j][k].includes('require') || copiedRespattern[i][j][k].includes('import') || copiedRespattern[i][j][k].includes('_interopRequireDefault'))) {
          continue;
        }
        copiedRespattern[i][j][k] = transformArgumrnt(copiedRespattern[i][j][k]);
      }
      const needsReplacement = copiedRespattern[i][j].some(str => {
        if (typeof str !== 'string') return false;
        // 否定後読み(?<!\\)を使い、直前にバックスラッシュが無い '"* を探索
        return /(?<!\\)['"*]/.test(str);
      });
      if (needsReplacement) {
        copiedRespattern[i][j] = replaceQuoteAndasterisk(copiedRespattern[i][j]);
      }
      copiedRespattern[i][j] = checkDot(copiedRespattern[i][j]);
    }
  }

  return copiedRespattern;
}

/**
 * 型情報(ExtractFunctionCallsResult)を保持したまま、内部のFunctionCallCodeに対して abstStr(抽象化処理) を適用するラッパー関数
 */
function typeAwareAbstStr(respattern: ExtractFunctionCallsResult[][][]): ExtractFunctionCallsResult[][][] {
  let copiedRespattern: ExtractFunctionCallsResult[][][] = respattern.map(arr2d =>
    arr2d.map(arr1d =>
      arr1d.map(item => ({
        FunctionCallCode: item.FunctionCallCode,
        filePath: item.filePath,
        line: item.line,
        argTypes: item.argTypes ? item.argTypes.map(types => [...types]) : [],
        argContexts: item.argContexts ? item.argContexts.map(ctx => [...ctx]) : []
      }))
    )
  );
  // string[][][]に変換してabstStrを適用
  let tempStringPattern: string[][][] = copiedRespattern.map(patternGroup =>
    patternGroup.map(block =>
      block.map(item => item.FunctionCallCode)
    ));
  tempStringPattern = abstStr(tempStringPattern);

  for (let i = 0; i < copiedRespattern.length; i++) {
    for (let j = 0; j < copiedRespattern[i].length; j++) {
      for (let k = 0; k < copiedRespattern[i][j].length; k++) {
        copiedRespattern[i][j][k].FunctionCallCode = tempStringPattern[i][j][k];
      }
    }
  }
  return copiedRespattern;
}

export default {
  escapeFunc,
  abstStr,
  typeAwareAbstStr,
};