import assert from 'node:assert/strict'
import test from 'node:test'
import { getBritishPhonetic } from '../src/data/britishPhonetics.js'

for (const book of ['1Ans', '1Bns', '2Ans', '2Bns', '3A', '3B', '4A', '4B', 'nce1']) {
  test(`${book} 的所有词条均有英式音标`, async () => {
    const { data } = await import(`../src/data/${book}.js`)
    assert.ok(data.length)
    for (const lesson of data) {
      for (const item of lesson.words) {
        const message = `${book} 第 ${lesson.lesson ?? lesson.unit} 课 ${item.word}`
        const ipa = getBritishPhonetic(item)
        assert.match(ipa, /^\/[^/\s]+(?: [^/\s]+)*\/$/u, message)
        assert.doesNotMatch(ipa, /oʊ|ɚ|ɝ|r\//u, message)
      }
    }
  })
}

test('区分英美读音、保留同音词，并保持教材原音标不变', () => {
  for (const [word, phoneticSymbol, uk] of [
    ['hello', '/həˈloʊ/', '/həˈləʊ/'],
    ['water', '/ˈwɔːtər/', '/ˈwɔːtə/'],
    ['earache', '/ˈɪreɪk/', '/ˈɪəreɪk/'],
    ['deer', '/dɪr/', '/dɪə/'],
    ['lantern', '/ˈlæntərn/', '/ˈlæntən/'],
    ['paper-cut', '/ˈpeɪpərˌkʌt/', '/ˈpeɪpəˌkʌt/'],
    ['Spring Festival', '/ˌsprɪŋ ˈfestəvl/', '/ˌsprɪŋ ˈfestɪvl/'],
    ['robot', '/ˈroʊbɑːt/', '/ˈrəʊbɒt/'],
    ['shorts', '/ʃɔːrts/', '/ʃɔːts/'],
    ['Sid', '/sɪd/', '/sɪd/'],
    ['bathroom', '/ˈbæθruːm/', '/ˈbɑːθruːm/'],
    ['go home', '/ɡoʊ ˈhoʊm/', '/ɡəʊ ˈhəʊm/'],
    ['clear the table', '/klɪr ðə ˈteɪbl/', '/klɪə ðə ˈteɪbl/'],
    ['thirty', '/ˈθɜːrti/', '/ˈθɜːti/'],
    ['student', '/ˈstuːdnt/', '/ˈstjuːdnt/'],
    ['tomato', '/təˈmeɪtoʊ/', '/təˈmɑːtəʊ/'],
    ['grass', '/ɡræs/', '/ɡrɑːs/'],
    ['grass', '/ɡrɑːs/', '/ɡrɑːs/'],
    ['cat', '/kæt/', '/kæt/'],
    ['blouse', '/blaʊz/', '/blaʊz/'],
    ['in class', '/ɪn klæs/', '/ɪn ˈklɑːs/'],
    ["o'clock", '/əˈklɑːk/', '/əˈklɒk/'],
    ['Peugeot', '/ˈpuːʒoʊ/', '/ˈpɜːʒəʊ/'],
    ['Moscow', '/ˈmɑːskaʊ/', '/ˈmɒskəʊ/'],
  ]) {
    const item = Object.freeze({ word, phoneticSymbol })
    assert.equal(getBritishPhonetic(item), uk, word)
  }
})

test('同形异音词按词性或原音标选择读法', () => {
  assert.equal(getBritishPhonetic({ word: 'excuse', partSpeech: 'v.' }), '/ɪkˈskjuːz/')
  assert.equal(getBritishPhonetic({ word: 'excuse', partSpeech: 'n.' }), '/ɪkˈskjuːs/')
  assert.equal(getBritishPhonetic({ word: 'live', partSpeech: 'v.' }), '/lɪv/')
  assert.equal(getBritishPhonetic({ word: 'live', partSpeech: 'adj.' }), '/laɪv/')
  assert.equal(getBritishPhonetic({ word: 'minute', partSpeech: 'n.' }), '/ˈmɪnɪt/')
  assert.equal(getBritishPhonetic({ word: 'minute', partSpeech: 'adj.' }), '/maɪˈnjuːt/')
  assert.equal(getBritishPhonetic({ word: 'read', partSpeech: 'v.', phoneticSymbol: '/riːd/' }), '/riːd/')
  assert.equal(getBritishPhonetic({ word: 'read', partSpeech: 'v.', phoneticSymbol: '/red/' }), '/red/')
})

test('空值、未收录词和缺乏消歧信息的词不显示猜测的音标', () => {
  for (const item of [null, undefined, {}, { word: 'toString' }, { word: 'read' },
    { word: 'unlisted', phoneticSymbol: '/ʌnˈlɪstɪd/' }]) {
    assert.equal(getBritishPhonetic(item), '')
  }
})
