// Express 4 does not forward rejected promises from async route handlers by itself.
// Wrap router callbacks so database and validation failures reach the JSON error handler.
export function wrapAsyncRoutes(router) {
  const methods = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'all', 'use']
  for (const method of methods) {
    const original = router[method].bind(router)
    router[method] = (...args) => {
      const wrapped = args.map((arg) => {
        if (Array.isArray(arg)) return arg.map(wrapHandler)
        return wrapHandler(arg)
      })
      return original(...wrapped)
    }
  }
  return router
}

function wrapHandler(handler) {
  if (typeof handler !== 'function' || handler.length === 4 || handler.__asyncRouteWrapped) return handler
  const wrapped = function asyncRouteHandler(req, res, next) {
    try {
      const result = handler(req, res, next)
      if (result && typeof result.then === 'function') result.catch(next)
      return result
    } catch (error) {
      return next(error)
    }
  }
  wrapped.__asyncRouteWrapped = true
  return wrapped
}
