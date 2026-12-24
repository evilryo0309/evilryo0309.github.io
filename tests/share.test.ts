import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sharePicture, shareText, shareTitle } from '../src/core/share.ts'

test('the title of a link preview is in both languages, and names Ian once', () => {
  assert.equal(shareTitle({ zh: '清單｜Ian Ho', en: 'List | Ian Ho' }), 'List｜清單｜Ian Ho')
  assert.equal(shareTitle({ zh: 'Ian Ho 的作品展', en: 'Ian Ho, a gallery of side projects' }), 'Ian Ho, a gallery of side projects｜Ian Ho 的作品展')
})

test('a name that is the same in both languages stands once', () => {
  assert.equal(shareTitle({ zh: 'paper-boat｜Ian Ho', en: 'paper-boat | Ian Ho' }), 'paper-boat｜Ian Ho')
})

test('the text of a link preview is English and then Chinese', () => {
  assert.equal(shareText({ zh: '一艘紙船。', en: 'A paper boat.' }), 'A paper boat. 一艘紙船。')
})

test('a long text gives a link preview its first sentences, so both languages fit', () => {
  const en = 'It sails on rebel.software and takes 0.6 seconds to fold. The second sentence still fits in the space that a preview has for it. The third one is what no longer fits.'
  const zh = '它在水盆裡航行，摺一艘只要 0.6 秒。第二句還放得下，因為前兩句加起來不到六十個字。第三句就放不下了，所以不會出現在預覽裡。'
  assert.equal(shareText({ zh, en }), 'It sails on rebel.software and takes 0.6 seconds to fold. The second sentence still fits in the space that a preview has for it. 它在水盆裡航行，摺一艘只要 0.6 秒。第二句還放得下，因為前兩句加起來不到六十個字。')
})

test('a first sentence too long for a link preview is cut between words', () => {
  const text = shareText({ zh: '一艘紙船。', en: `${'A boat of paper, '.repeat(12)}and no more.` })
  assert.equal(text, `${'A boat of paper, '.repeat(8)}A… 一艘紙船。`)
})

test('the share picture of a page lies under its own address', () => {
  assert.equal(sharePicture('/work/paper-boat/'), '/share/work/paper-boat.png')
  assert.equal(sharePicture('/articles/folds/'), '/share/articles/folds.png')
})
