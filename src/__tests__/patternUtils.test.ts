import patternUtils from '../patternOperations/patternUtils'; // モジュールのパスを正確に指定してください

describe('removeCallOnly', () => {
  it('remove only the call', () => {
    const input = [[["import something"], ["require something"]], [["a"], ["b"]], [["a"]], [["c"], ["_interopRequireDefault something"]]];
    const expected = [[["a"], ["b"]], [["c"], ["_interopRequireDefault something"]]];
    expect(patternUtils.removeCallOnly(input)).toEqual(expected);
  });
});

describe('removecase', () => {
  it('remove duplicate elements and empty arrays', () => {
    const input = [
      [["a", "a"], ["b"]], [[]], [["c", "c"], ["d", "d"]], [["e", "e"]], [["f"]]];
    const expected = [[["a"], ["b"]], [["c"], ["d"]], [["e"]], [["f"]]];
    expect(patternUtils.removecase(input)).toEqual(expected);
  });
});
