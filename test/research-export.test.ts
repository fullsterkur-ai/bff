import assert from 'node:assert/strict'
import test from 'node:test'
import { pseudonymize, toCsv } from '../src/utils/research-export'

test('research CSV escapes formula text and preserves numeric measurements', () => {
  const csv = toCsv([{participantId:'P-fixture',kind:'=1+1',occurredAt:'2026-01-01T00:00:00Z',payload:{temperature_c:-5},provenance:'@fixture'}])
  assert.ok(csv.includes("'=1+1"))
  assert.ok(csv.includes("'@fixture"))
  assert.ok(csv.includes('""temperature_c"":-5'))
})

test('participant pseudonyms require a configured secret', () => {
  const research=process.env.RESEARCH_PSEUDONYM_SECRET
  const jwt=process.env.JWT_SECRET
  try {
    delete process.env.RESEARCH_PSEUDONYM_SECRET
    delete process.env.JWT_SECRET
    assert.throws(()=>pseudonymize('fixture'),/unavailable/)
    process.env.RESEARCH_PSEUDONYM_SECRET='verification-only-secret'
    assert.equal(pseudonymize('fixture'),pseudonymize('fixture'))
    assert.notEqual(pseudonymize('fixture'),pseudonymize('another-fixture'))
  } finally {
    if(research===undefined)delete process.env.RESEARCH_PSEUDONYM_SECRET
    else process.env.RESEARCH_PSEUDONYM_SECRET=research
    if(jwt===undefined)delete process.env.JWT_SECRET
    else process.env.JWT_SECRET=jwt
  }
})
