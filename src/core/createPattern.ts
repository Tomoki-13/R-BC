import fs from 'fs';
import path from "path";
import { useAst } from "./useAst";
import { checkAst } from "../astRelated/base/checkAst";
import { getAllFiles } from "../utils/getAllFiles";
import { getSubDir } from "../utils/getSubDir";
import output_json from "../utils/output_json";
import { ExtractFunctionCallsResult } from '../types/ExtractFunctionCallsResult';
import patternConversion from '../patternOperations/patternConversion';
import { extractLibFunctionCoverage } from '../patternOperations/extractLibFunctionCoverage';

interface RawJsonRow {
  failureclient: string;
  detectPatterns: ExtractFunctionCallsResult[][];
}

/**
 * ASTを用いて型情報を考慮した関数呼び出しのパターンを抽出・変換する。
 * @param patternDir データセットの入力ディレクトリ
 * @param libName 対象ライブラリ名
 * @param outputDir 出力先ディレクトリ
 * @returns 変換前のパターン(rawPattern)と変換後のパターン(convertedPattern)を含むオブジェクト
 */
export const createPattern = async (
  patternDir: string,
  libName: string,
  outputDir: string,
): Promise<{ rawPattern: ExtractFunctionCallsResult[][][]; convertedPattern: ExtractFunctionCallsResult[][][]; stats: { totalClients: number, validClients: number } }> => {
  let JsonRows: RawJsonRow[] = [];
  let respattern: ExtractFunctionCallsResult[][][] = [];

  const alldirs: string[] = await getSubDir(patternDir);
  let validClientsCount = 0;

  for (const subdir of alldirs) {
    let extract_pattern1: ExtractFunctionCallsResult[][] = [];
    let judge: boolean = true;
    const allFiles: string[] = await getAllFiles(subdir);

    for (const file of allFiles) {
      if (await checkAst(file) === false) {
        judge = false;
        break;
      }
    }
    if (judge === false) {
      continue;
    }

    validClientsCount++;

    extract_pattern1 = await useAst(allFiles, libName, 1);

    if (extract_pattern1.length > 0) {
      const hasContent = extract_pattern1.some(fileResult => fileResult.length > 0);
      let flag = false;
      for (const pattern of extract_pattern1) {
        if (pattern.length > 1) flag = true;
      }

      if (hasContent && flag) {
        JsonRows.push({
          failureclient: subdir,
          detectPatterns: extract_pattern1
        });
        respattern.push(extract_pattern1);
      }
    }
  }

  const outputPath = output_json.getUniqueOutputPath(outputDir, path.basename(patternDir), 'rawpattern');
  fs.writeFileSync(outputPath, JSON.stringify(JsonRows, null, 4), 'utf8');

  await extractLibFunctionCoverage(respattern, libName, outputDir, path.basename(patternDir));

  // 失敗クライアントごとのパターン（クライアント間の集約はしない．どの検出モードも同じパターンを使う）
  const convertedPatterns: ExtractFunctionCallsResult[][][] = patternConversion.typeAwareAbstStr(respattern);

  const outputPath2 = output_json.getUniqueOutputPath(outputDir, path.basename(patternDir), 'patternList');
  fs.writeFileSync(outputPath2, JSON.stringify(convertedPatterns, null, 4), 'utf8');

  console.log('========== createPattern (Raw Output) ============');
  console.log('failure alldirs:', alldirs.length);
  console.log('make failure pattern (clients):', respattern.length);
  console.log('patterns:', convertedPatterns.length);
  console.log('Raw Output saved to:', outputPath);
  console.log('patternList:', outputPath2);
  console.log('==================================================');

  return { rawPattern: respattern, convertedPattern: convertedPatterns, stats: { totalClients: alldirs.length, validClients: validClientsCount } };
}
