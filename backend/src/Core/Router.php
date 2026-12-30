<?php

declare(strict_types=1);

namespace MyKids\Core;

final class Router
{
    /** @var array<int, array{method: string, pattern: string, regex: string, handler: callable, middlewares: array<int, callable>}> */
    private array $routes = [];

    /**
     * @param array<int, callable> $middlewares
     */
    public function add(string $method, string $pattern, callable $handler, array $middlewares = []): void
    {
        $normalized = '/' . trim($pattern, '/');
        if ($normalized === '/') {
            $regex = '#^/$#';
        } else {
            $escaped = preg_replace('#\{([a-zA-Z_][a-zA-Z0-9_]*)\}#', '(?P<$1>[^/]+)', $normalized);
            $regex = '#^' . $escaped . '$#';
        }

        $this->routes[] = [
            'method' => strtoupper($method),
            'pattern' => $normalized,
            'regex' => $regex,
            'handler' => $handler,
            'middlewares' => $middlewares,
        ];
    }

    /** @param array<int, callable> $middlewares */
    public function get(string $pattern, callable $handler, array $middlewares = []): void
    {
        $this->add('GET', $pattern, $handler, $middlewares);
    }

    /** @param array<int, callable> $middlewares */
    public function post(string $pattern, callable $handler, array $middlewares = []): void
    {
        $this->add('POST', $pattern, $handler, $middlewares);
    }

    /** @param array<int, callable> $middlewares */
    public function patch(string $pattern, callable $handler, array $middlewares = []): void
    {
        $this->add('PATCH', $pattern, $handler, $middlewares);
    }

    /** @param array<int, callable> $middlewares */
    public function delete(string $pattern, callable $handler, array $middlewares = []): void
    {
        $this->add('DELETE', $pattern, $handler, $middlewares);
    }

    public function dispatch(Request $request): void
    {
        $matchedPath = false;

        foreach ($this->routes as $route) {
            if (!preg_match($route['regex'], $request->path, $matches)) {
                continue;
            }

            $matchedPath = true;

            if ($route['method'] !== $request->method) {
                continue;
            }

            foreach ($matches as $key => $value) {
                if (is_string($key)) {
                    $request->params[$key] = $value;
                }
            }

            foreach ($route['middlewares'] as $middleware) {
                $middleware($request);
            }

            ($route['handler'])($request);
            return;
        }

        if ($matchedPath) {
            Response::error('METHOD_NOT_ALLOWED', 'Metodo HTTP nao permitido para esta rota.', 405);
        }

        Response::error('ROUTE_NOT_FOUND', 'Endpoint nao encontrado.', 404);
    }
}
