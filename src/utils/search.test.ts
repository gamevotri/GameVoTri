import assert from 'node:assert/strict';
import test from 'node:test';
import {compactSearchText, matchesSearchQuery, normalizeSearchText} from './search';

test('normalizeSearchText strips Vietnamese diacritics and converts đ to d', () => {
  assert.equal(normalizeSearchText('Đua Vịt Lớp Học'), 'dua vit lop hoc');
  assert.equal(normalizeSearchText('  Vòng   Quay  đã chọn  '), 'vong quay da chon');
});

test('compactSearchText removes all spaces after normalization', () => {
  assert.equal(compactSearchText('Đua Vịt Lớp Học'), 'duavitlophoc');
  assert.equal(compactSearchText('flash card'), 'flashcard');
});

test('matchesSearchQuery handles empty queries, accents, missing spaces, and extra spaces', () => {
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
});
