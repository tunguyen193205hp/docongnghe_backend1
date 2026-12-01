const productService = require('../services/product.service');

async function list(req, res, next) {
  try {
    const result = await productService.list(req.query);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const data = await productService.getById(req.params.id);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById };
