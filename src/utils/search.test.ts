import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compactIdText,
  compactSearchText,
  getMatchedTags,
  matchesSearchQuery,
  normalizeSearchText,
} from './search';

test('normalizeSearchText strips Vietnamese diacritics and converts đ to d', () => {
  assert.equal(normalizeSearchText('Đua Vịt Lớp Học'), 'dua vit lop hoc');
  assert.equal(normalizeSearchText('  Vòng   Quay  đã chọn  '), 'vong quay da chon');
});

test('compactSearchText removes all spaces after normalization', () => {
  assert.equal(compactSearchText('Đua Vịt Lớp Học'), 'duavitlophoc');
  assert.equal(compactSearchText('flash card'), 'flashcard');
});

test('compactIdText strips hyphens and spaces for ID matching', () => {
  assert.equal(compactIdText('vn-02-xit-rua-heo-bun'), 'vn02xitruaheobun');
  assert.equal(compactIdText('m007'), 'm007');
});

test('matchesSearchQuery handles empty queries, accents, missing spaces, IDs, and tags', () => {
  const fields = ['Đua Vịt Lớp Học', 'Trò chơi đua vịt kịch tính', 'Cho lớp học'];
  assert.equal(matchesSearchQuery('', fields), true);
  assert.equal(matchesSearchQuery('   ', fields), true);
  assert.equal(matchesSearchQuery('dua vit', fields), true);
  assert.equal(matchesSearchQuery('duavit', fields), true);
  assert.equal(matchesSearchQuery('ĐUA VỊT', fields), true);
  assert.equal(matchesSearchQuery('lophoc', fields), true);
  assert.equal(matchesSearchQuery('kich tinh', fields), true);
  assert.equal(matchesSearchQuery('duavitlophoc', fields), true);
  assert.equal(matchesSearchQuery('dua rua', fields), false);

  assert.equal(matchesSearchQuery('flash card', ['Thẻ Ghi Nhớ (Flashcard)']), true);
  assert.equal(matchesSearchQuery('theghinho', ['Thẻ Ghi Nhớ (Flashcard)']), true);
  assert.equal(matchesSearchQuery('vongquay', ['Vòng Quay Tên Lớp Học']), true);
  assert.equal(matchesSearchQuery('ca ca', ['Câu Cá Chọn Tên']), false);
  assert.equal(matchesSearchQuery('cauca', ['Câu Cá Chọn Tên']), true);

  // Game ID matching (field[0] is the game ID)
  assert.equal(
    matchesSearchQuery('vn02', ['vn-02-xit-rua-heo-bun', 'Xịt Rửa Heo Bùn', 'Tắm heo', 'Heo', 'Vệ sinh']),
    true,
  );
  assert.equal(
    matchesSearchQuery('m044', ['m-044', 'Mê Cung 3D', 'Giải mê cung']),
    true,
  );
  assert.equal(
    matchesSearchQuery('clsfishing', ['cls-fishing-game', 'Câu Cá Chọn Tên']),
    true,
  );
  assert.equal(
    matchesSearchQuery('lua va nuoc', ['ext-y8-fireboy', 'Fireboy and Watergirl', 'Co-op', 'Lửa và nước']),
    true,
  );
});

test('getMatchedTags returns accent-insensitive matched tags', () => {
  const tags = ['Một người chơi', 'Máy tính', 'Vệ sinh', 'ASMR', 'Heo', '3D'];
  assert.deepEqual(getMatchedTags('ve sinh', tags), ['Vệ sinh']);
  assert.deepEqual(getMatchedTags('heo', tags), ['Heo']);
  assert.deepEqual(getMatchedTags('asmr', tags), ['ASMR']);
  assert.deepEqual(getMatchedTags('', tags), []);
});
