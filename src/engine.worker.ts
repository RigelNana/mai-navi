import { Graph } from './graph.ts'
let graph: Graph,
  tree: ReturnType<Graph['tree']>,
  key = ''
self.onmessage = ({ data }) => {
  try {
    const { req, raw, start, goal, rules } = data
    if (raw) {
      graph = new Graph(JSON.parse(raw), rules.cut)
      key = ''
    }
    const k = JSON.stringify([start, rules])
    if (k !== key) {
      tree = graph.tree(start, rules)
      key = k
    }
    self.postMessage({ req, route: tree.route(goal) })
  } catch (e) {
    self.postMessage({ req: data.req, error: String(e) })
  }
}
