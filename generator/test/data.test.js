import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractStats, aggregateLanguages } from '../src/data.js'

const graphData = {
  user: {
    repositories: {
      nodes: [
        {
          stargazerCount: 10,
          languages: { edges: [
            { size: 300, node: { name: 'Go', color: '#00ADD8' } },
            { size: 100, node: { name: 'Shell', color: '#89e051' } },
          ] },
        },
        {
          stargazerCount: 5,
          languages: { edges: [
            { size: 50, node: { name: 'Go', color: '#00ADD8' } },
          ] },
        },
      ],
    },
    pullRequests: { totalCount: 7 },
    issues: { totalCount: 3 },
  },
}

test('extractStats sums stars and plucks totals', () => {
  assert.deepEqual(
    extractStats('regancz', graphData.user.repositories.nodes, { commits: 42, prs: 7, issues: 3 }),
    { login: 'regancz', totalStars: 15, totalCommits: 42, totalPRs: 7, totalIssues: 3 },
  )
})

test('aggregateLanguages merges bytes and sorts by bytes desc', () => {
  assert.deepEqual(aggregateLanguages(graphData.user.repositories.nodes), [
    { name: 'Go', color: '#00ADD8', bytes: 350 },
    { name: 'Shell', color: '#89e051', bytes: 100 },
  ])
})

test('aggregateLanguages tie-breaks equal bytes by name asc', () => {
  const nodes = [{ languages: { edges: [
    { size: 10, node: { name: 'Zig', color: '#ec915c' } },
    { size: 10, node: { name: 'Ada', color: '#02f1fa' } },
  ] } }]
  assert.deepEqual(aggregateLanguages(nodes).map((l) => l.name), ['Ada', 'Zig'])
})

test('aggregateLanguages keeps first non-null color on merge', () => {
  const nodes = [{ languages: { edges: [
    { size: 5, node: { name: 'Go', color: null } },
    { size: 5, node: { name: 'Go', color: '#00ADD8' } },
    { size: 5, node: { name: 'Go', color: '#123456' } },
  ] } }]
  assert.deepEqual(aggregateLanguages(nodes), [{ name: 'Go', color: '#00ADD8', bytes: 15 }])
})
