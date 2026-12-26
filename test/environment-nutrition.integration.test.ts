import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'

import UpstreamServiceError from '../src/errors/UpstreamServiceError'
import environmentNutritionService from '../src/services/environment-nutrition.service'
import {
  toTeqsPayload,
  toTimingPayload,
  validateEnvironmentQuery,
  validateTeqsRequest,
  validateTimingRequest,
} from '../src/utils/environment-nutrition.validation'

import type { AddressInfo } from 'node:net'

void test('environment and nutrition request validation mirrors FastAPI boundaries', () => {
  assert.deepEqual(validateEnvironmentQuery('', 'LK'), {
    valid: false,
    message: 'city is required',
  })
  assert.equal(
    validateTeqsRequest({
      temperature_c: 28,
      humidity_pct: 65,
      air_quality_index: 45,
      sleep_hours: 7.5,
      sleep_quality_1_5: 4,
      mood_readiness_1_5: 4,
    }).valid,
    true,
  )
  assert.equal(
    validateTimingRequest({ planned_duration_min: 0, planned_intensity_1_10: 8 }).valid,
    false,
  )
  assert.deepEqual(validateTimingRequest({ planned_duration_min: 0, planned_intensity_1_10: 8 }), {
    valid: false,
    message: 'planned_duration_min must be greater than 0 and at most 360',
  })
})

void test('only validated fields are forwarded to the engine', () => {
  assert.deepEqual(toTeqsPayload({ temperature_c: 28, environment_type: 'OUTDOOR', url: 'x' }), {
    temperature_c: 28,
    environment_type: 'OUTDOOR',
  })
  assert.deepEqual(toTimingPayload({ planned_duration_min: 75, workout_type: 'Legs', url: 'x' }), {
    planned_duration_min: 75,
    workout_type: 'Legs',
  })
})

void test('service preserves success bodies and maps upstream errors', async () => {
  const upstream = createServer((request, response) => {
    response.setHeader('content-type', 'application/json')
    if (request.url === '/health') {
      response.end(JSON.stringify({ status: 'healthy', version: '1.0.0' }))
      return
    }
    if (request.url === '/api/v1/teqs/evaluate') {
      response.end(
        JSON.stringify({
          overall_teqs_score: 81.5,
          model_status: 'EXPERIMENTAL_UNVALIDATED',
        }),
      )
      return
    }
    if (request.url === '/api/v1/timing/evaluate') {
      setTimeout(() => {
        response.end(JSON.stringify({ evidence_status: 'EXPERIMENTAL_RULE_BASED' }))
      }, 100)
      return
    }
    response.statusCode = 422
    response.end(JSON.stringify({ detail: 'invalid request' }))
  })

  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve))
  const address = upstream.address() as AddressInfo
  process.env.ENVIRONMENT_NUTRITION_SERVICE_URI = `http://127.0.0.1:${address.port}`
  process.env.ENVIRONMENT_NUTRITION_SERVICE_TIMEOUT_MS = '30'

  assert.deepEqual(await environmentNutritionService.getHealth(), {
    status: 'healthy',
    version: '1.0.0',
  })
  assert.deepEqual(await environmentNutritionService.evaluateTeqs({ temperature_c: 28 }), {
    overall_teqs_score: 81.5,
    model_status: 'EXPERIMENTAL_UNVALIDATED',
  })

  await assert.rejects(
    environmentNutritionService.getCurrentEnvironment('Missing'),
    (error: unknown) => {
      assert.ok(error instanceof UpstreamServiceError)
      assert.equal(error.statusCode, 422)
      return true
    },
  )
  await assert.rejects(
    environmentNutritionService.evaluateTiming({ planned_duration_min: 75 }),
    (error: unknown) => {
      assert.ok(error instanceof UpstreamServiceError)
      assert.equal(error.statusCode, 504)
      return true
    },
  )

  await new Promise<void>((resolve, reject) => {
    upstream.close((error) => (error ? reject(error) : resolve()))
  })
  await assert.rejects(environmentNutritionService.getHealth(), (error: unknown) => {
    assert.ok(error instanceof UpstreamServiceError)
    assert.equal(error.statusCode, 503)
    return true
  })
})
