const REDACTED = "[redacted]";

const SENSITIVE_KEY = /password|secret|token|otp|authorization|cookie|api[_-]?key/i;

const redact = (value) => {
    if (value === null || value === undefined) return value;
    if (typeof value === "string") {
        return value
            .replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, `$1${REDACTED}`)
            .replace(/((?:password|secret|token|authorization|api[_-]?key)\s*[:=]\s*)([^\s,;]+)/gi, `$1${REDACTED}`);
    }
    if (Array.isArray(value)) return value.map(redact);
    if (typeof value === "object") {
        const out = {};
        for (const [key, val] of Object.entries(value)) {
            out[key] = SENSITIVE_KEY.test(key) ? REDACTED : redact(val);
        }
        return out;
    }
    return value;
};

const format = (args) => args.map((arg) => (typeof arg === "string" ? redact(arg) : redact(arg)));

const info = (...args) => console.log(...format(args));
const warn = (...args) => console.warn(...format(args));
const error = (...args) => console.error(...format(args));

module.exports = { info, warn, error, redact };
