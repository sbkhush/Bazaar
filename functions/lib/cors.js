"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CALLABLE_CORS_OPTIONS = exports.CORS_HEADERS = exports.CORS_ALLOW_HEADERS = exports.CORS_ALLOW_METHODS = exports.CORS_ALLOW_ORIGIN = void 0;
exports.withCallableCors = withCallableCors;
exports.applyCorsHeaders = applyCorsHeaders;
exports.handleCorsPreflight = handleCorsPreflight;
exports.withCors = withCors;
exports.CORS_ALLOW_ORIGIN = '*';
exports.CORS_ALLOW_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
exports.CORS_ALLOW_HEADERS = 'Content-Type, Authorization, X-Requested-With';
exports.CORS_HEADERS = {
    'Access-Control-Allow-Origin': exports.CORS_ALLOW_ORIGIN,
    'Access-Control-Allow-Methods': exports.CORS_ALLOW_METHODS,
    'Access-Control-Allow-Headers': exports.CORS_ALLOW_HEADERS,
    'Access-Control-Max-Age': '3600',
};
exports.CALLABLE_CORS_OPTIONS = {
    cors: exports.CORS_ALLOW_ORIGIN,
};
function withCallableCors(options) {
    return {
        ...(options || {}),
        cors: exports.CORS_ALLOW_ORIGIN,
    };
}
function applyCorsHeaders(res) {
    Object.entries(exports.CORS_HEADERS).forEach(([key, value]) => {
        res.setHeader(key, value);
    });
}
function handleCorsPreflight(req, res) {
    applyCorsHeaders(res);
    if ((req.method || '').toUpperCase() === 'OPTIONS') {
        res.status(204).send('');
        return true;
    }
    return false;
}
function withCors(handler) {
    return async (req, res) => {
        if (handleCorsPreflight(req, res)) {
            return;
        }
        await handler(req, res);
    };
}
//# sourceMappingURL=cors.js.map