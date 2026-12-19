import {execFileSync} from 'node:child_process'

export function GET() {
  const revision = process.env.WORKERS_CI_COMMIT_SHA ||
    execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).trim()
  return Response.json({revision})
}
