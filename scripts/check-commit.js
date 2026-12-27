// Stops a commit that would publish a recorded ride, or a route through a private place. Git runs it before every commit
// (see .githooks/pre-commit). It looks at what is about to be committed, not at the files in the folder.
import {execFileSync} from 'node:child_process'
import process from 'node:process'
import {findRouteProblem, isRideFile} from './route-files.js'

const git = (...args) => execFileSync('git', args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024})

const staged = git('diff', '--cached', '--name-only', '--diff-filter=d', '-z').split('\0').filter(Boolean)

const problems = staged.flatMap(path => {
  if (isRideFile(path)) return [`${path} is a recorded ride, with times and the way home.`]
  if (!path.startsWith('src/constants/routes/')) return []
  const problem = findRouteProblem(git('show', `:${path}`))
  return problem ? [`${path} ${problem}.`] : []
})

if (problems.length) {
  console.error(`Not committed, because the repo is public:\n${problems.map(text => `- ${text}`).join('\n')}`)
  process.exit(1)
}
