"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Helper to recursively transform keys to camelCase and alias _id to id
const snakeToCamel = (str) => str.replace(/(_\w)/g, m => m[1].toUpperCase());
const formatData = (obj, stack = new Set()) => {
    if (obj === null ||
        typeof obj !== 'object' ||
        obj instanceof Date ||
        obj instanceof Buffer) {
        return obj;
    }
    // Handle circular references along the active ancestor path
    if (stack.has(obj)) {
        return undefined;
    }
    // Handle Mongoose documents/Objects
    if (typeof obj.toObject === 'function') {
        obj = obj.toObject();
    }
    // Handle ObjectId (Mongoose)
    if (obj.constructor && obj.constructor.name === 'ObjectId') {
        return obj.toString();
    }
    stack.add(obj);
    try {
        if (Array.isArray(obj)) {
            return obj.map(v => formatData(v, stack));
        }
        return Object.keys(obj).reduce((result, key) => {
            let value = obj[key];
            // Recursive call for nested objects/arrays
            value = formatData(value, stack);
            // Alias _id to id
            const newKey = key === '_id' ? 'id' : snakeToCamel(key);
            result[newKey] = value;
            return result;
        }, {});
    }
    finally {
        stack.delete(obj);
    }
};
const sendResponse = (res, data) => {
    // 👇 store full response data for logger middleware
    res.locals.responsePayload = data;
    const resData = {
        success: data.success,
        statusCode: data.statusCode,
        message: data.message,
        meta: data.meta,
        data: data.data ? formatData(data.data) : data.data,
    };
    res.status(data.statusCode).json(resData);
};
exports.default = sendResponse;
