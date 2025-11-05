"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateOne = exports.findOne = exports.create = void 0;
const create = async ({ model, data, options, }) => {
    return await model.create(data, options);
};
exports.create = create;
const findOne = async ({ model, filter, }) => {
    return await model.findOne(filter);
};
exports.findOne = findOne;
const updateOne = async ({ model, filter, data, }) => {
    return await model.updateOne(filter, data);
};
exports.updateOne = updateOne;
